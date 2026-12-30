// LinkedIn oficial (producto gratuito "Share on LinkedIn"). Publica en tu perfil personal con tu permiso.
// No usa robots ni tu contraseña: autorizas en la página de LinkedIn y el permiso dura 60 días.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { guardarLlaves, llave, PUERTO, SERVICIOS } from '../config.mjs';
import { ErrorConector, pedir, unaVez } from './http.mjs';

export const VUELTA = `http://localhost:${PUERTO}/oauth/linkedin`;
const estados = new Map();

export function direccionDePermiso() {
  if (!llave('LINKEDIN_CLIENT_ID') || !llave('LINKEDIN_CLIENT_SECRET')) throw new ErrorConector('Primero pega el Client ID y el Client Secret de tu app de LinkedIn.', { codigo: 409 });
  const state = crypto.randomBytes(18).toString('hex');
  estados.set(state, Date.now() + 10 * 60e3);
  return `${SERVICIOS.linkedinOauth}/oauth/v2/authorization?` + new URLSearchParams({ response_type: 'code', client_id: llave('LINKEDIN_CLIENT_ID'), redirect_uri: VUELTA, state, scope: 'openid profile w_member_social' });
}

export async function terminarPermiso({ code, state, error, error_description }) {
  const vigente = estados.get(state); estados.delete(state);
  if (!vigente || vigente < Date.now()) throw new ErrorConector('El permiso venció o no salió de este panel. Vuelve a intentar desde Conexiones.', { codigo: 400 });
  if (error || !code) throw new ErrorConector(`LinkedIn no dio el permiso: ${error_description || error || 'sin código'}`, { codigo: 400 });
  const r = await pedir(`${SERVICIOS.linkedinOauth}/oauth/v2/accessToken`, {
    servicio: 'LinkedIn', method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: VUELTA, client_id: llave('LINKEDIN_CLIENT_ID'), client_secret: llave('LINKEDIN_CLIENT_SECRET') }),
  });
  if (!r.cuerpo?.access_token) throw new ErrorConector(`LinkedIn no entregó el permiso: ${r.cuerpo?.error_description || r.estado}`);
  const yo = await pedir(`${SERVICIOS.linkedin}/v2/userinfo`, { servicio: 'LinkedIn', headers: { authorization: `Bearer ${r.cuerpo.access_token}` } });
  if (!yo.cuerpo?.sub) throw new ErrorConector('LinkedIn no dijo de quién es el perfil. Revisa que tu app tenga el producto "Sign In with LinkedIn using OpenID Connect".');
  guardarLlaves({ LINKEDIN_TOKEN: r.cuerpo.access_token, LINKEDIN_PERSONA: `urn:li:person:${yo.cuerpo.sub}`, LINKEDIN_VENCE: new Date(Date.now() + r.cuerpo.expires_in * 1000).toISOString() });
  return yo.cuerpo.name || '';
}

export const conectado = () => Boolean(llave('LINKEDIN_TOKEN') && llave('LINKEDIN_PERSONA')) && (!llave('LINKEDIN_VENCE') || new Date(llave('LINKEDIN_VENCE')) > new Date());

const cabeceras = () => ({ authorization: `Bearer ${llave('LINKEDIN_TOKEN')}`, 'x-restli-protocol-version': '2.0.0', 'content-type': 'application/json' });
async function ir(ruta, cuerpo) {
  const r = await pedir(`${SERVICIOS.linkedin}${ruta}`, { servicio: 'LinkedIn', method: 'POST', headers: cabeceras(), body: JSON.stringify(cuerpo) });
  if (r.estado === 401) throw new ErrorConector('El permiso de LinkedIn venció (dura 60 días). Vuelve a conectarlo en Conexiones.', { codigo: 401 });
  if (r.estado === 429) throw new ErrorConector('LinkedIn pidió bajar el ritmo. Intenta más tarde.', { codigo: 429, reintentar: true });
  if (!r.ok) throw new ErrorConector(`LinkedIn respondió: ${r.cuerpo?.message || r.estado}`, { codigo: 422 });
  return r;
}

async function subirImagen(archivo) {
  const { cuerpo } = await ir('/v2/assets?action=registerUpload', { registerUploadRequest: {
    recipes: ['urn:li:digitalmediaRecipe:feedshare-image'], owner: llave('LINKEDIN_PERSONA'),
    serviceRelationships: [{ relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' }] } });
  const destino = cuerpo.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].uploadUrl;
  const r = await pedir(destino, { servicio: 'LinkedIn', espera: 120e3, method: 'POST', headers: { authorization: `Bearer ${llave('LINKEDIN_TOKEN')}` }, body: fs.readFileSync(archivo) });
  if (!r.ok) throw new ErrorConector(`LinkedIn no recibió la imagen (${r.estado}).`);
  return cuerpo.value.asset;
}

export async function publicar({ texto, enlace, archivo }) {
  if (!conectado()) throw new ErrorConector('Falta conectar LinkedIn.', { codigo: 409 });
  if (archivo && /\.(mp4|mov)$/i.test(archivo)) throw new ErrorConector('Por la conexión directa de LinkedIn salen textos, enlaces e imágenes. Para video usa Buffer.', { codigo: 422 });
  const contenido = { shareCommentary: { text: texto }, shareMediaCategory: 'NONE' };
  if (archivo) { contenido.shareMediaCategory = 'IMAGE'; contenido.media = [{ status: 'READY', media: await subirImagen(archivo) }]; }
  else if (enlace) { contenido.shareMediaCategory = 'ARTICLE'; contenido.media = [{ status: 'READY', originalUrl: enlace }]; }
  const r = await unaVez(() => ir('/v2/ugcPosts', {
    author: llave('LINKEDIN_PERSONA'), lifecycleState: 'PUBLISHED', specificContent: { 'com.linkedin.ugc.ShareContent': contenido },
    visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' } }));
  const id = r.cabeceras.get('x-restli-id') || r.cuerpo?.id || '';
  return { id, url: id ? `https://www.linkedin.com/feed/update/${id}/` : '' };
}

export async function probar() {
  if (!conectado()) throw new ErrorConector('Todavía no has autorizado el panel en LinkedIn.', { codigo: 409 });
  const r = await pedir(`${SERVICIOS.linkedin}/v2/userinfo`, { servicio: 'LinkedIn', headers: { authorization: `Bearer ${llave('LINKEDIN_TOKEN')}` } });
  if (!r.ok) throw new ErrorConector('LinkedIn ya no acepta el permiso. Vuelve a conectarlo.', { codigo: 401 });
  return { detalle: `Publica en el perfil de ${r.cuerpo.name || 'tu cuenta'}.` };
}
