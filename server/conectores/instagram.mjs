// Instagram oficial. Con acceso estándar basta para tu propia cuenta: no necesita revisión de Meta.
// Llave "IG…" (Instagram Login) → comentarios y estadísticas. Llave "EAA…" (Facebook Login) → además, analizar otras cuentas.
import { guardarLlaves, llave, SERVICIOS } from '../config.mjs';
import { ErrorConector, pedir, unaVez } from './http.mjs';

const VERSION = 'v27.0';
const esFacebook = () => llave('INSTAGRAM_TOKEN').startsWith('EAA');
export const puedeVerOtrasCuentas = () => esFacebook();

async function ir(ruta, { metodo = 'GET', datos = {}, sinVersion = false } = {}) {
  const token = llave('INSTAGRAM_TOKEN');
  if (!token) throw new ErrorConector('Falta conectar Instagram.', { codigo: 409 });
  const base = esFacebook() ? SERVICIOS.facebook : SERVICIOS.instagram;
  const url = new URL(`${base}/${sinVersion ? '' : VERSION + '/'}${ruta}`);
  const opciones = { servicio: 'Instagram', method: metodo };
  if (metodo === 'GET') for (const [k, v] of Object.entries(datos)) url.searchParams.set(k, v);
  else { opciones.body = new URLSearchParams(datos); }
  // La renovación exige la llave como parámetro; lo demás va en la cabecera.
  if (sinVersion) url.searchParams.set('access_token', token); else opciones.headers = { authorization: `Bearer ${token}` };
  const r = await pedir(url, opciones);
  const e = r.cuerpo?.error;
  if (e) {
    if (e.code === 190) throw new ErrorConector('La llave de Instagram venció o cambió. Genera otra en tu app de Meta y pégala en Conexiones.', { codigo: 401 });
    if (e.code === 10 || e.code === 200) throw new ErrorConector(`A la llave de Instagram le falta un permiso: ${e.message}`, { codigo: 403 });
    if ([4, 17, 32, 613].includes(e.code)) throw new ErrorConector('Instagram pidió bajar el ritmo. El panel vuelve a intentar más tarde.', { codigo: 429, reintentar: true });
    throw new ErrorConector(`Instagram respondió: ${e.error_user_msg || e.message}`);
  }
  if (!r.ok || !r.cuerpo) throw new ErrorConector(`Instagram respondió con un error (${r.estado}).`, { reintentar: r.estado >= 500 });
  return r.cuerpo;
}

let memoria = { token: '', valor: null };
export async function perfil({ fresco = false } = {}) {
  const token = llave('INSTAGRAM_TOKEN');
  if (!fresco && memoria.valor && memoria.token === token) return memoria.valor;
  let valor;
  if (esFacebook()) {
    const { data = [] } = await ir('me/accounts', { datos: { fields: 'name,instagram_business_account{id,username,followers_count,media_count}' } });
    const ig = data.map((p) => p.instagram_business_account).find(Boolean);
    if (!ig) throw new ErrorConector('Esa llave no tiene una cuenta profesional de Instagram vinculada a una página de Facebook.', { codigo: 409 });
    valor = { id: ig.id, usuario: ig.username, seguidores: ig.followers_count, publicaciones: ig.media_count };
  } else {
    const p = await ir('me', { datos: { fields: 'user_id,username,account_type,followers_count,media_count' } });
    valor = { id: p.user_id || p.id, usuario: p.username, seguidores: p.followers_count, publicaciones: p.media_count, tipo: p.account_type };
  }
  memoria = { token, valor };
  return valor;
}

const CAMPOS = 'id,caption,media_type,media_product_type,permalink,thumbnail_url,timestamp,like_count,comments_count';
export async function medios(cuantos = 25) {
  const { id } = await perfil();
  const { data = [] } = await ir(`${id}/media`, { datos: { fields: CAMPOS, limit: cuantos } });
  return data;
}

const aMapa = (r) => Object.fromEntries((r.data || []).map((m) => [m.name, m.values?.[0]?.value ?? m.total_value?.value ?? null]));
export async function estadisticas(medio) {
  const reel = medio.media_product_type === 'REELS';
  const base = 'reach,likes,comments,shares,saved,views';
  // Si Instagram rechaza una métrica rechaza todo el pedido: por eso las de reel van aparte.
  const comunes = aMapa(await ir(`${medio.id}/insights`, { datos: { metric: base } }));
  let propias = {};
  if (reel) { try { propias = aMapa(await ir(`${medio.id}/insights`, { datos: { metric: 'ig_reels_avg_watch_time' } })); } catch (e) { if (!(e instanceof ErrorConector) || e.codigo === 401) throw e; } }
  return { vistas: comunes.views, alcance: comunes.reach, me_gusta: comunes.likes, comentarios: comunes.comments, compartidos: comunes.shares, guardados: comunes.saved, seg_vistos: propias.ig_reels_avg_watch_time != null ? propias.ig_reels_avg_watch_time / 1000 : null };
}

export async function comentarios(mediaId) {
  const { data = [] } = await ir(`${mediaId}/comments`, { datos: { fields: 'id,text,username,timestamp,replies{id,username}', limit: 50 } });
  return data;
}
export const responder = (comentarioId, texto) => unaVez(() => ir(`${comentarioId}/replies`, { metodo: 'POST', datos: { message: texto } }));

// Datos públicos de otra cuenta profesional (tus referentes). Solo con Facebook Login.
export async function descubrir(usuario) {
  if (!esFacebook()) throw new ErrorConector('Para analizar otras cuentas, Meta exige una llave de Facebook Login (empieza por EAA).', { codigo: 409 });
  const { id } = await perfil();
  const campos = `business_discovery.username(${usuario}){username,name,followers_count,media_count,media.limit(30){id,caption,like_count,comments_count,view_count,timestamp,permalink,media_type,media_product_type,thumbnail_url}}`;
  return (await ir(id, { datos: { fields: campos } })).business_discovery;
}

export async function renovar() {
  if (esFacebook()) return null;
  const r = await ir('refresh_access_token', { sinVersion: true, datos: { grant_type: 'ig_refresh_token' } });
  const vence = new Date(Date.now() + r.expires_in * 1000).toISOString();
  guardarLlaves({ INSTAGRAM_TOKEN: r.access_token, INSTAGRAM_VENCE: vence });
  return vence;
}

export async function probar() {
  const p = await perfil({ fresco: true });
  return { detalle: `@${p.usuario}${p.seguidores != null ? `, ${p.seguidores} seguidores` : ''}. ${esFacebook() ? 'También puedes analizar a tus referentes.' : 'Comentarios y estadísticas listos.'}`, perfil: p };
}
