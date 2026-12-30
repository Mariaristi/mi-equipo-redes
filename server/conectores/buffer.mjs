// Buffer: publica y programa en Instagram, TikTok y LinkedIn, y trae comentarios. Plan gratis: 3 canales.
// Documentación: https://developers.buffer.com · Las consultas se validan contra su esquema en tests/esquema.test.mjs
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { llave, SERVICIOS } from '../config.mjs';
import { ajuste, guardarAjuste } from '../db.mjs';
import { RED } from '../equipo.mjs';
import { ErrorConector, pedir, unaVez } from './http.mjs';

export const CONSULTAS = {
  cuenta: `query Cuenta { account { id timezone organizations { id name limits { channels scheduledPosts scheduledStoriesPerChannel } } } }`,
  canales: `query Canales($org: OrganizationId!) {
    channels(input: { organizationId: $org }) { id name displayName service type avatar externalLink isDisconnected isLocked isQueuePaused hasActiveMemberDevice }
  }`,
  crear: `mutation Crear($input: CreatePostInput!) {
    createPost(input: $input) { __typename ... on PostActionSuccess { post { id status dueAt externalLink } } ... on MutationError { message } }
  }`,
  borrar: `mutation Borrar($input: DeletePostInput!) { deletePost(input: $input) { __typename ... on MutationError { message } } }`,
  publicaciones: `query Publicaciones($org: OrganizationId!, $canales: [ChannelId!], $estados: [PostStatus!], $desde: DateTime, $despues: String) {
    posts(first: 50, after: $despues, input: { organizationId: $org, filter: { channelIds: $canales, status: $estados, dueAt: { start: $desde } }, sort: [{ field: dueAt, direction: desc }] }) {
      edges { node { id text status dueAt sentAt externalLink channelId channelService error { message } metrics { type value } metricsUpdatedAt } }
      pageInfo { hasNextPage endCursor }
    }
  }`,
  comentarios: `query Comentarios($org: OrganizationId!, $canales: [ChannelId!], $despues: String) {
    engagementInboxByChannelIds(first: 50, after: $despues, input: { organizationId: $org, channelIds: $canales, engagementType: comment, filters: { status: unreplied } }) {
      edges { node { __typename id text publicUrl publishedAt channelId serviceType isOwnEngagement parentId status author { name username } ... on Comment { postId } } }
      pageInfo { hasNextPage endCursor }
    }
  }`,
  responder: `mutation Responder($input: ReplyToEngagementInput!) {
    replyToEngagement(input: $input) { __typename ... on ReplyToEngagementSuccess { engagement { id status } usageLimit { used limit } } ... on LimitReachedError { message } ... on VoidMutationError { message } }
  }`,
  audios: `query Audios($canal: ChannelId!) {
    instagramAudioCatalog(input: { channelId: $canal }) { __typename ... on InstagramAudioCatalogSuccess { audio { id title displayArtist creatorUsername duration type coverArtworkUrl previewUrl } } ... on ChannelRefreshRequired { message } }
  }`,
  buscarAudio: `query BuscarAudio($canal: ChannelId!, $busca: String!) {
    searchInstagramAudioCatalog(input: { channelId: $canal, query: $busca }) { __typename ... on InstagramAudioCatalogSuccess { audio { id title displayArtist creatorUsername duration type coverArtworkUrl previewUrl } } ... on ChannelRefreshRequired { message } }
  }`,
};

// El plan gratis da 1.000 consultas al mes por canal, hasta 3.000. Cada respuesta dice cuántas quedan y aquí se anota.
function anotarCupo(cabeceras) {
  const trozos = (t) => (t || '').split(/,\s*(?=")/).map((x) => [x.match(/"([^"]+)"/)?.[1], x]); const hay = cabeceras.get('ratelimit'); if (!hay) return;
  const topes = Object.fromEntries(trozos(cabeceras.get('ratelimit-policy')).map(([n, x]) => [n, Number(x.match(/\bq=(\d+)/)?.[1]) || null])); const c = {};
  for (const [n, x] of trozos(hay)) { const quedan = Number(x.match(/\br=(-?\d+)/)?.[1]); const falta = Number(x.match(/\bt=(\d+)/)?.[1]); if (n && Number.isFinite(quedan) && Number.isFinite(falta)) c[n] = { quedan, de: topes[n] || null, vuelve: new Date(Date.now() + falta * 1000).toISOString() }; }
  if (Object.keys(c).length) guardarAjuste('buffer_cupo', c);
}
const vigente = (x) => (x && new Date(x.vuelve) > new Date() ? x : null);
export const cupo = () => vigente(ajuste('buffer_cupo', {})['30d']);
// Cuánto espaciar lo que se revisa solo para que el mes alcance: 1 es lo normal, Infinity es "guarda lo que queda para publicar y responder".
const AL_DIA = 70;
export function freno() {
  const c = ajuste('buffer_cupo', {}); const dia = vigente(c['24h']); const mes = vigente(c['30d']);
  if (dia && dia.quedan < 60) return Infinity; if (!mes) return 1;
  const libres = mes.quedan - (mes.de || 3000) * 0.12; if (libres <= 0) return Infinity;
  return Math.min(12, Math.max(1, AL_DIA / (libres / Math.max(1, (new Date(mes.vuelve) - Date.now()) / 864e5))));
}

async function consultar(nombre, variables = {}) {
  const clave = llave('BUFFER_API_KEY');
  if (!clave) throw new ErrorConector('Falta conectar Buffer.', { codigo: 409 });
  const r = await pedir(SERVICIOS.buffer, {
    servicio: 'Buffer', method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${clave}` },
    body: JSON.stringify({ query: CONSULTAS[nombre], variables }),
  });
  anotarCupo(r.cabeceras);
  const error = r.cuerpo?.errors?.[0];
  const codigo = error?.extensions?.code || '';
  if (r.estado === 401 || codigo === 'UNAUTHENTICATED') throw new ErrorConector('Buffer no aceptó la llave. Crea una nueva en publish.buffer.com/settings/api y pégala en Conexiones.', { codigo: 401 });
  if (codigo === 'FORBIDDEN') throw new ErrorConector('A la llave de Buffer le faltan permisos. Créala de nuevo marcando publicaciones, archivos e interacciones.', { codigo: 403 });
  if (r.estado === 429 || codigo === 'RATE_LIMIT_EXCEEDED') {
    const v = error?.extensions?.window; const largo = v === '30d' || v === '24h';
    throw new ErrorConector(largo ? 'Se acabaron las consultas de Buffer por ahora. Publica a mano desde la app mientras se renuevan.' : 'Buffer pidió bajar el ritmo. Intenta otra vez en unos minutos.', { codigo: 429, reintentar: true });
  }
  if (error) throw new ErrorConector(`Buffer respondió: ${error.message}`);
  if (!r.ok || !r.cuerpo?.data) throw new ErrorConector(`Buffer respondió con un error (${r.estado}).`, { reintentar: r.estado >= 500 });
  return r.cuerpo.data;
}

const REDES = { instagram: 'instagram', tiktok: 'tiktok', linkedin: 'linkedin' };
const huellaDe = (clave) => createHash('sha256').update(clave).digest('hex').slice(0, 16);
const guardada = () => { const g = ajuste('buffer_cuenta', null); const clave = llave('BUFFER_API_KEY'); return g && clave && g.huella === huellaDe(clave) ? g : null; };
export const canalesGuardados = () => (guardada()?.valor.canales || []).map(({ red, nombre, activo, avisaAlCelular }) => ({ red, nombre, activo, avisaAlCelular }));

// Los canales casi nunca cambian: se guardan medio día para no gastar consultas.
export async function cuenta({ fresco = false } = {}) {
  const g = guardada();
  if (!fresco && g && Date.now() - g.cuando < 12 * 36e5) return g.valor;
  const { account } = await consultar('cuenta');
  const org = account.organizations?.[0];
  if (!org) throw new ErrorConector('Tu cuenta de Buffer todavía no tiene una organización. Entra una vez a buffer.com y termina el registro.');
  const { channels } = await consultar('canales', { org: org.id });
  const canales = channels.filter((c) => REDES[c.service]).map((c) => ({
    id: c.id, red: c.service, nombre: c.displayName || c.name, tipo: c.type, enlace: c.externalLink || '',
    activo: !c.isDisconnected && !c.isLocked, enPausa: c.isQueuePaused, avisaAlCelular: c.hasActiveMemberDevice,
  }));
  const valor = { org: org.id, limites: org.limits, canales };
  guardarAjuste('buffer_cuenta', { huella: huellaDe(llave('BUFFER_API_KEY')), cuando: Date.now(), valor });
  return valor;
}

export async function canalDe(red) {
  if (!llave('BUFFER_API_KEY')) return null;
  const buscar = ({ canales }) => canales.find((c) => c.red === red && c.activo) || null;
  const hallado = buscar(await cuenta());
  // Si no está, quizá la conectaste en Buffer hace poco: se mira otra vez, pero no más de una vez por hora.
  return hallado || Date.now() - (guardada()?.cuando || 0) < 36e5 ? hallado : buscar(await cuenta({ fresco: true }));
}

const TIPOS_MIME = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

// Sube un archivo del computador directamente a Buffer (protocolo tus). Así no hace falta un servidor público.
export async function subir(archivo, org) {
  const peso = fs.statSync(archivo).size;
  const nombre = path.basename(archivo);
  const b64 = (s) => Buffer.from(String(s)).toString('base64');
  const TROZO = 90 * 1024 * 1024;
  const base = { authorization: `Bearer ${llave('BUFFER_API_KEY')}`, 'tus-resumable': '1.0.0', 'content-type': 'application/offset+octet-stream' };
  const mime = TIPOS_MIME[path.extname(archivo).toLowerCase()] || 'application/octet-stream';
  const f = await fs.promises.open(archivo, 'r');
  try {
    const leer = async (desde) => { const b = Buffer.alloc(Math.min(TROZO, peso - desde)); await f.read(b, 0, b.length, desde); return b; };
    let trozo = await leer(0);
    let r = await pedir(`${SERVICIOS.bufferSubidas}/uploads`, {
      servicio: 'Buffer', espera: 10 * 60e3, method: 'POST',
      headers: { ...base, 'upload-length': String(peso), 'upload-metadata': `filename ${b64(nombre)},filetype ${b64(mime)},organizationId ${b64(org)}` },
      body: trozo,
    });
    let enviado = trozo.length;
    const destino = r.cabeceras.get('location');
    while (r.ok && enviado < peso) {
      if (!destino) throw new ErrorConector('Buffer no devolvió dónde seguir la subida.');
      trozo = await leer(enviado);
      r = await pedir(new URL(destino, SERVICIOS.bufferSubidas).href, { servicio: 'Buffer', espera: 10 * 60e3, method: 'PATCH', headers: { ...base, 'upload-offset': String(enviado) }, body: trozo });
      enviado += trozo.length;
    }
    if (!r.ok) throw new ErrorConector(`Buffer no recibió el archivo (${r.estado}). ${r.cuerpo?.message || ''}`.trim(), { reintentar: r.estado >= 500 });
    if (!r.cuerpo?.id) throw new ErrorConector('Buffer recibió el archivo pero no devolvió su identificador.');
    return r.cuerpo.id;
  } finally { await f.close(); }
}

// tipo: reel | video | post | historia · envio: automatico | recordatorio
// archivos: varias imágenes, en orden, para un carrusel. Con una sola basta archivo.
export async function publicar({ red, tipo, texto, archivo, archivos = [], enlace, fecha, envio, conIA, audio, sticker }) {
  const { org } = await cuenta();
  const canal = await canalDe(red);
  if (!canal) throw new ErrorConector(`En tu Buffer no hay un canal de ${RED[red]} conectado.`, { codigo: 409 });
  const assets = [];
  for (const a of archivos.length > 1 ? archivos : [archivo].filter(Boolean)) {
    const id = await subir(a, org);
    assets.push(/\.(mp4|mov)$/i.test(a) ? { video: { id } } : { image: { id } });
  }
  const metadata = {};
  if (red === 'instagram') {
    const m = { type: tipo === 'historia' ? 'story' : tipo === 'reel' ? 'reel' : 'post', shouldShareToFeed: tipo !== 'historia', ...(conIA ? { isAiGenerated: true } : {}) };
    if (envio === 'recordatorio') { // lo que se pega a mano en la app cuando llega el aviso
      const campos = { ...(audio ? { music: [audio.titulo, audio.artista].filter(Boolean).join(' · ') } : {}), ...(sticker ? { other: `Sticker: ${sticker}` } : {}) };
      if (Object.keys(campos).length) m.stickerFields = campos;
    } else if (audio && tipo === 'reel') m.audio = { audioId: audio.id, title: audio.titulo, duration: audio.duracion, type: audio.tipo, audioVolume: audio.volumen, videoVolume: 100, ...(audio.tipo === 'music' ? { displayArtist: audio.artista } : { creatorUsername: audio.artista.replace(/^@/, '') }) };
    metadata.instagram = m;
  }
  if (red === 'tiktok' && conIA) metadata.tiktok = { isAiGenerated: true };
  if (red === 'linkedin' && enlace && !assets.length) metadata.linkedin = { linkAttachment: { url: enlace } };
  const cuando = fecha && new Date(fecha).getTime() > Date.now() + 60e3 ? new Date(fecha).toISOString() : null;
  const { createPost: r } = await unaVez(() => consultar('crear', { input: {
    channelId: canal.id, text: texto || '', assets, schedulingType: envio === 'recordatorio' ? 'notification' : 'automatic',
    mode: cuando ? 'customScheduled' : 'shareNow', ...(cuando ? { dueAt: cuando } : {}), ...(Object.keys(metadata).length ? { metadata } : {}),
  } }));
  if (r.__typename !== 'PostActionSuccess') throw new ErrorConector(`Buffer no aceptó la publicación: ${r.message}`, { codigo: 422 });
  return { id: r.post.id, url: r.post.externalLink || '', estado: r.post.status, fecha: r.post.dueAt };
}

export async function borrar(id) {
  const { deletePost: r } = await consultar('borrar', { input: { id } });
  if (r.message && !/not found/i.test(r.message)) throw new ErrorConector(`Buffer no la pudo quitar: ${r.message}`, { codigo: 422 });
}

async function paginas(nombre, variables, campo, tope = 4) {
  const filas = []; let despues = null;
  for (let i = 0; i < tope; i++) {
    const bloque = (await consultar(nombre, { ...variables, despues }))[campo];
    filas.push(...(bloque.edges || []).map((e) => e.node));
    if (!bloque.pageInfo.hasNextPage) break;
    despues = bloque.pageInfo.endCursor;
  }
  return filas;
}

export async function publicaciones({ estados = ['sent'], dias = 95 } = {}) {
  const { org, canales } = await cuenta();
  if (!canales.length) return [];
  return paginas('publicaciones', { org, canales: canales.map((c) => c.id), estados, desde: new Date(Date.now() - dias * 864e5).toISOString() }, 'posts');
}

export async function buscarIgual({ red, texto }) {
  const canal = texto && await canalDe(red); if (!canal) return null; // sin texto no hay cómo reconocerla
  return (await publicaciones({ estados: ['scheduled', 'sending', 'sent'], dias: 2 })).find((p) => p.channelId === canal.id && p.text.trim() === texto.trim()) || null;
}

export async function comentariosSinResponder() {
  const { org, canales } = await cuenta();
  if (!canales.length) return [];
  const filas = await paginas('comentarios', { org, canales: canales.map((c) => c.id) }, 'engagementInboxByChannelIds', 2);
  return filas.filter((c) => !c.isOwnEngagement && c.text);
}

export async function responder(id, texto) {
  const { replyToEngagement: r } = await unaVez(() => consultar('responder', { input: { engagementId: id, engagementType: 'comment', text: texto } }));
  if (r.__typename === 'LimitReachedError') throw new ErrorConector('Llegaste al tope de respuestas por hoy en esa red (100 con Buffer gratis). Mañana se renueva; mientras tanto responde desde la app.', { codigo: 429 });
  if (r.__typename !== 'ReplyToEngagementSuccess') throw new ErrorConector(/not found/i.test(r.message) ? 'Ese comentario ya no está: puede que lo hayan borrado o que ya lo hayas respondido.' : `Buffer no envió la respuesta: ${r.message}`, { codigo: 422 });
}

// Audios en tendencia de Instagram, para ponerle uno a un reel que sale solo. Las direcciones de muestra vencen: por eso se guardan poco tiempo.
const oidos = new Map(); const segura = (u) => (/^https:\/\//.test(u || '') ? u : '');
export async function audios(busca = '') {
  const q = String(busca).trim().toLowerCase().slice(0, 80); const g = oidos.get(q); if (g && Date.now() - g.cuando < 2 * 36e5) return g.lista;
  const canal = await canalDe('instagram'); if (!canal) throw new ErrorConector('Primero conecta tu Instagram dentro de Buffer.', { codigo: 409 });
  const r = q ? (await consultar('buscarAudio', { canal: canal.id, busca: q })).searchInstagramAudioCatalog : (await consultar('audios', { canal: canal.id })).instagramAudioCatalog;
  if (r.__typename === 'ChannelRefreshRequired') throw new ErrorConector('Instagram solo presta sus audios si conectaste la cuenta a Buffer entrando con Facebook. Vuelve a conectarla por ahí, o elige "Me avisa y la subo yo".', { codigo: 409 });
  const lista = r.audio.map((a) => ({ id: a.id, titulo: a.title, artista: a.displayArtist || (a.creatorUsername ? `@${a.creatorUsername}` : ''), tipo: a.type, duracion: a.duration, portada: segura(a.coverArtworkUrl), muestra: segura(a.previewUrl) }));
  if (oidos.size > 30) oidos.clear(); oidos.set(q, { cuando: Date.now(), lista }); return lista;
}

export async function probar() {
  const { canales, limites } = await cuenta({ fresco: true });
  return { detalle: canales.length ? `Canales: ${canales.map((c) => `${RED[c.red]} (${c.nombre})${c.activo ? '' : ', desconectado'}`).join(', ')}.` : 'La llave sirve, pero todavía no has conectado canales dentro de Buffer.', canales, limites };
}
