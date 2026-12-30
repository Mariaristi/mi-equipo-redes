// Servicios de mentira que se portan como Buffer, Instagram, LinkedIn y Perplexity. Nada de esto sale a internet.
import fs from 'node:fs';
import http from 'node:http';
import { leer, proyectar, validar } from './graphql-minimo.mjs';

const esquema = JSON.parse(fs.readFileSync(new URL('./buffer-esquema.json', import.meta.url), 'utf8'));
const hace = (h) => new Date(Date.now() - h * 36e5).toISOString();
export const ENVIADO = []; // todo lo que el panel mandó, para revisarlo en las pruebas
const fallas = {}; export const fallar = (servicio, respuesta, veces = 1) => { fallas[servicio] = { respuesta, veces }; };
let serie = 0; const publicaciones = new Map(); const archivos = new Map();

const CANALES = ['tiktok', 'instagram', 'linkedin'].map((s) => ({ id: `canal-${s}`, name: `prueba_${s}`, displayName: 'Cuenta de prueba', service: s, type: s === 'instagram' ? 'business' : 'profile', avatar: '', externalLink: `https://example.com/${s}`, isDisconnected: false, isLocked: false, isQueuePaused: false, hasActiveMemberDevice: true }));
const AUDIOS = [['a1', 'Canción de prueba uno', 'Grupo Ficticio', 'music', 31000], ['a2', 'Teclas y café', 'Sala de Ensayo', 'music', 45200], ['a3', 'Audio original', 'creadora_ejemplo', 'originalSound', 12800], ['a4', 'Un título de canción larguísimo para ver cómo se acomoda en la lista', 'Una Orquesta Con Nombre Muy Largo', 'music', 60000]];
export const simulado = { canales: CANALES, conFacebook: true, tarda: Infinity, cupo: { '15m': [150, 900], '24h': [600, 86400], '30d': [3000, 2592000] }, gastadas: 0, comentariosBuffer: [
  ['cb1', 'tiktok', 'ana.pruebas', '¿Con qué programa hiciste la oficina?', 3], ['cb2', 'tiktok', 'dani_ejemplo', 'EQUIPO', 5], ['cb3', 'linkedin', 'Camilo Ejemplo', 'Muy bueno. ¿Esto sirve para un negocio de tres personas?', 20],
], medios: [
  { id: 'ig1', caption: 'Le dicté el día a mi celular\nY lo encontré todo después.', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/prueba1/', timestamp: hace(50), like_count: 214, comments_count: 2, _: [5230, 4102, 214, 2, 61, 118, 9400] },
  { id: 'ig2', caption: 'Tres cosas que Claude hace en Excel', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/prueba2/', timestamp: hace(170), like_count: 71, comments_count: 1, _: [1610, 1302, 71, 1, 12, 40, 6100] },
], comentariosIg: { ig1: [{ id: 'ci1', text: '¿Eso funciona en el celular?', username: 'laura.ficticia', timestamp: hace(8) }, { id: 'ci2', text: 'Gracias!', username: 'cuenta_prueba', timestamp: hace(7) }], ig2: [{ id: 'ci3', text: 'MEMORIA', username: 'otro_ejemplo', timestamp: hace(30) }] } };

const raices = {
  account: () => ({ id: 'cuenta-1', timezone: 'America/Bogota', organizations: [{ id: 'org-1', name: 'Pruebas', limits: { channels: 3, scheduledPosts: 10, scheduledStoriesPerChannel: 10 } }] }),
  channels: () => simulado.canales,
  createPost: ({ input }) => {
    if (input.text.includes('RECHAZAME')) return { __typename: 'InvalidInputError', message: 'Post is not valid' };
    for (const a of input.assets || []) { const id = (a.video || a.image).id; if (!archivos.has(id)) return { __typename: 'InvalidInputError', message: `Asset ${id} not found` }; }
    const id = `post-${++serie}`; const ahora = input.mode === 'shareNow'; const p = { id, status: ahora ? 'sending' : 'scheduled', text: input.text, dueAt: input.dueAt || new Date().toISOString(), sentAt: null, externalLink: null, channelId: input.channelId, channelService: input.channelId.replace('canal-', ''), error: null, metrics: null, metricsUpdatedAt: null, input, creado: Date.now() };
    publicaciones.set(id, p); return { __typename: 'PostActionSuccess', post: p };
  },
  deletePost: ({ input }) => (publicaciones.delete(input.id) ? { __typename: 'DeletePostSuccess', id: input.id } : { __typename: 'VoidMutationError', message: 'Post not found' }),
  posts: ({ input }) => { for (const p of publicaciones.values()) if (p.status === 'sending' && Date.now() - p.creado > simulado.tarda) publicarYa(p.id); const l = [...publicaciones.values()].filter((p) => (!input.filter?.status || input.filter.status.includes(p.status)) && (!input.filter?.dueAt?.start || p.dueAt >= input.filter.dueAt.start)).sort((a, b) => b.dueAt.localeCompare(a.dueAt)); return { edges: l.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } }; },
  engagementInboxByChannelIds: () => ({ edges: simulado.comentariosBuffer.map(([id, red, autor, text, h]) => ({ node: { __typename: 'Comment', id, text, publicUrl: `https://example.com/c/${id}`, publishedAt: hace(h), channelId: `canal-${red}`, serviceType: red, isOwnEngagement: false, parentId: null, status: 'unreplied', author: { name: autor, username: autor }, postId: 'p' } })), pageInfo: { hasNextPage: false, endCursor: null } }),
  replyToEngagement: ({ input }) => { const i = simulado.comentariosBuffer.findIndex((c) => c[0] === input.engagementId); if (i < 0) return { __typename: 'VoidMutationError', message: 'Engagement not found' }; simulado.comentariosBuffer.splice(i, 1); return { __typename: 'ReplyToEngagementSuccess', engagement: { __typename: 'Comment', id: input.engagementId, status: 'replied' }, usageLimit: { used: 1, limit: 100 } }; },
  instagramAudioCatalog: () => audios(''), searchInstagramAudioCatalog: ({ input }) => audios(input.query),
};
const audios = (q) => (simulado.conFacebook ? { __typename: 'InstagramAudioCatalogSuccess', failedAudioTypes: [], audio: AUDIOS.filter(([, t, a]) => `${t} ${a}`.toLowerCase().includes(q.toLowerCase())).map(([id, title, quien, type, duration]) => ({ id, title, displayArtist: type === 'music' ? quien : null, creatorUsername: type === 'music' ? null : quien, type, duration, coverArtworkUrl: null, previewUrl: null })) } : { __typename: 'ChannelRefreshRequired', message: 'Channel needs Facebook Login', channelIds: ['canal-instagram'] });
// Las mismas cabeceras con las que Buffer cuenta lo que llevas gastado
const cabecerasCupo = () => ({ ratelimit: Object.entries(simulado.cupo).map(([n, [q, w]]) => `"${n}"; r=${Math.max(0, q - simulado.gastadas)}; t=${w - 60}`).join(', '), 'ratelimit-policy': Object.entries(simulado.cupo).map(([n, [q, w]]) => `"${n}"; q=${q}; w=${w}; pk=:cHJ1ZWJh:`).join(', ') });
export function publicarYa(id, { url = `https://www.tiktok.com/@prueba/video/${id}`, metricas } = {}) { const p = publicaciones.get(id); Object.assign(p, { status: 'sent', sentAt: new Date().toISOString(), externalLink: url, metrics: metricas || null }); }
export const enBuffer = () => [...publicaciones.values()];

const cuerpoDe = async (req) => { const l = []; for await (const c of req) l.push(c); return Buffer.concat(l); };
export function abrirSimulados(puerto = 0) {
  const s = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'); const [, servicio] = url.pathname.split('/'); const ruta = url.pathname.slice(servicio.length + 1); const datos = await cuerpoDe(req);
    const f = fallas[servicio]; const perder = f?.respuesta === 'perder' && f.veces-- > 0; // hace el trabajo, pero la respuesta nunca llega
    const json = (x, estado = 200, cab = {}) => { if (perder) return req.socket.destroy(); res.writeHead(estado, { 'content-type': 'application/json', ...cab }); res.end(JSON.stringify(x)); };
    if (f && !perder && f.veces-- > 0) { if (f.respuesta === 'cortar') return req.socket.destroy(); return json(f.respuesta.cuerpo ?? {}, f.respuesta.estado ?? 500); }
    const texto = datos.length < 5e5 ? datos.toString('utf8') : `[${datos.length} bytes]`; const auth = req.headers.authorization || ''; ENVIADO.push({ servicio, metodo: req.method, ruta, query: Object.fromEntries(url.searchParams), auth, cabeceras: req.headers, peso: datos.length, cuerpo: texto });
    try {
      if (servicio === 'buffer') {
        if (auth !== 'Bearer llave-de-prueba') return json({ errors: [{ message: 'Not authenticated', extensions: { code: 'UNAUTHENTICATED' } }] }, 401);
        const { query, variables } = JSON.parse(texto); let doc; let abrir; try { doc = leer(query); abrir = validar(doc, esquema, variables); } catch (e) { console.error('[simulado buffer]', e.message); return json({ errors: [{ message: e.message, extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }] }, 400); }
        simulado.gastadas++; const c = doc.campos[0]; const args = Object.fromEntries(Object.entries(c.args).map(([k, v]) => [k, abrir(v)])); const tipo = esquema.tipos[doc.operacion === 'query' ? 'Query' : 'Mutation'].f[c.campo][0].replace(/[![\]]/g, '');
        return json({ data: { [c.alias]: proyectar(c.campos, raices[c.campo](args), tipo, esquema) } }, 200, cabecerasCupo());
      }
      if (servicio === 'subidas') {
        if (auth !== 'Bearer llave-de-prueba' || req.headers['tus-resumable'] !== '1.0.0' || req.headers['content-type'] !== 'application/offset+octet-stream') return json({ message: 'Bad request' }, 400);
        const meta = Object.fromEntries((req.headers['upload-metadata'] || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split(' '); return [k, Buffer.from(v, 'base64').toString()]; }));
        const id = req.method === 'POST' ? `arch-${++serie}` : ruta.split('/').pop(); const a = archivos.get(id) || { total: Number(req.headers['upload-length']), tiene: 0, meta }; if (req.method === 'POST' && (!meta.filename || !meta.organizationId)) return json({ message: 'Missing metadata' }, 400);
        if (req.method === 'PATCH' && Number(req.headers['upload-offset']) !== a.tiene) return json({ message: 'Offset mismatch' }, 409); a.tiene += datos.length; archivos.set(id, a);
        return a.tiene >= a.total ? json({ id, type: 'video' }, 201, { location: `/subidas/uploads/${id}` }) : json({}, 201, { location: `/subidas/uploads/${id}`, 'upload-offset': String(a.tiene) });
      }
      if (servicio === 'ig' || servicio === 'fb') {
        if (ruta === '/refresh_access_token') return json({ access_token: 'IGnueva-de-prueba', token_type: 'bearer', expires_in: 5184000 });
        if (!/^Bearer (IG|EAA)/.test(auth)) return json({ error: { message: 'Invalid OAuth access token', code: 190 } }, 400); const [, , nodo, borde] = ruta.split('/'); const campos = url.searchParams.get('fields') || '';
        if (nodo === 'me' && borde === 'accounts') return json({ data: [{ name: 'Página de prueba', instagram_business_account: { id: '178', username: 'cuenta_prueba', followers_count: 512, media_count: 9 } }] });
        if (nodo === 'me') return json({ user_id: '178', username: 'cuenta_prueba', account_type: 'BUSINESS', followers_count: 512, media_count: 9 });
        if (campos.startsWith('business_discovery')) return json({ business_discovery: { username: 'referente_ejemplo', name: 'Referente', followers_count: 48200, media_count: 310, media: { data: Array.from({ length: 12 }, (_, i) => ({ id: `d${i}`, caption: `Video de ejemplo ${i + 1}`, like_count: i === 3 ? 9400 : 700 + i * 13, comments_count: 20, view_count: i === 3 ? 310000 : i === 7 ? 61000 : 21000 + i * 300, timestamp: hace(24 * (i + 1)), permalink: `https://www.instagram.com/reel/ej${i}/`, media_type: 'VIDEO', media_product_type: 'REELS' })) } } });
        if (borde === 'media') return json({ data: simulado.medios.map(({ _, ...m }) => m) });
        if (borde === 'insights') { const m = simulado.medios.find((x) => x.id === nodo); const pide = url.searchParams.get('metric').split(','); const v = { views: m._[0], reach: m._[1], likes: m._[2], comments: m._[3], shares: m._[4], saved: m._[5], ig_reels_avg_watch_time: m._[6] }; const mala = pide.find((k) => !(k in v)); if (mala) return json({ error: { message: `metric ${mala} is not supported`, code: 100 } }, 400); return json({ data: pide.map((k) => ({ name: k, period: 'lifetime', values: [{ value: v[k] }] })) }); }
        if (borde === 'comments') return json({ data: simulado.comentariosIg[nodo] || [] });
        if (borde === 'replies' && req.method === 'POST') { const message = new URLSearchParams(texto).get('message'); return message ? json({ id: `r-${++serie}` }) : json({ error: { message: 'message required', code: 100 } }, 400); }
      }
      if (servicio === 'liw') { if (ruta === '/oauth/v2/authorization') { const v = new URL(url.searchParams.get('redirect_uri')); v.searchParams.set('code', 'codigo-prueba'); v.searchParams.set('state', url.searchParams.get('state')); res.writeHead(302, { location: v.href }); return res.end(); } const p = new URLSearchParams(texto); return p.get('code') === 'codigo-prueba' && p.get('client_secret') === 'secreto-prueba' ? json({ access_token: 'li-prueba', expires_in: 5184000, scope: 'openid,profile,w_member_social' }) : json({ error: 'invalid_request', error_description: 'bad code' }, 400); }
      if (servicio === 'li') {
        if (auth !== 'Bearer li-prueba') return json({ message: 'Unauthorized', status: 401 }, 401); if (ruta === '/v2/userinfo') return json({ sub: 'abc123', name: 'Persona de Prueba' });
        if (ruta === '/v2/assets') return json({ value: { asset: 'urn:li:digitalmediaAsset:1', uploadMechanism: { 'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': { uploadUrl: `http://${req.headers.host}/li/subir`, headers: {} } } } }); if (ruta === '/subir') { res.writeHead(201); return res.end(); }
        if (ruta === '/v2/ugcPosts') { const c = JSON.parse(texto); if (!c.author?.startsWith('urn:li:person:') || c.lifecycleState !== 'PUBLISHED') return json({ message: 'Invalid author' }, 422); return json({ id: `urn:li:share:${++serie}` }, 201, { 'x-restli-id': `urn:li:share:${serie}` }); }
      }
      if (servicio === 'pplx' && ruta === '/search') { if (auth !== 'Bearer pplx-prueba') return json({ error: { message: 'Unauthorized' } }, 401); const { query } = JSON.parse(texto); return json({ id: 'b1', results: [{ title: `Resultado sobre ${query}`, url: 'https://example.com/noticia-1', snippet: '## Un **resumen** de prueba\ncon formato', date: hace(20).slice(0, 10) }, { title: 'Otra fuente que lo confirma', url: 'https://example.org/noticia-2', snippet: 'Más contexto.', date: null }] }); }
      json({ error: { message: 'Ruta simulada inexistente' } }, 404);
    } catch (e) { console.error('[simulados]', servicio, ruta, e); json({ error: { message: e.message } }, 500); }
  });
  return new Promise((ok) => s.listen(puerto, '127.0.0.1', () => { const b = `http://127.0.0.1:${s.address().port}`; Object.assign(process.env, { BUFFER_API: `${b}/buffer`, BUFFER_SUBIDAS: `${b}/subidas`, INSTAGRAM_API: `${b}/ig`, FACEBOOK_API: `${b}/fb`, LINKEDIN_API: `${b}/li`, LINKEDIN_OAUTH: `${b}/liw`, PERPLEXITY_API: `${b}/pplx` }); ok(s); }));
}
