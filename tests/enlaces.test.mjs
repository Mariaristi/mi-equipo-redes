// Los enlaces que la persona pega de sus referentes, como los da cada aplicación.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { limpiar } from './carpeta.mjs';

const { alargar, leerEnlace } = await import('../server/api.mjs'); const real = globalThis.fetch; after(async () => { globalThis.fetch = real; await limpiar(); });
const largo = 'https://www.tiktok.com/@alguien.co/video/7588888888888888888';
const redirige = (mapa) => { const pedidos = []; globalThis.fetch = async (u) => { pedidos.push(String(u)); const a = mapa[u]; return new Response(null, a ? { status: 302, headers: { location: a } } : { status: 200 }); }; return pedidos; };

test('entiende los enlaces de TikTok, Instagram y YouTube', () => {
  const t = leerEnlace(`${largo}?is_from_webapp=1&sender_device=pc`); assert.deepEqual([t.red, t.autor, t.codigo, t.url], ['tiktok', '@alguien.co', '7588888888888888888', largo]); assert.match(t.publicado, /^20\d\d-/);
  for (const u of ['https://www.instagram.com/reel/DAbc_12-x/?igsh=abc==', 'https://instagram.com/reels/DAbc_12-x', 'https://www.instagram.com/alguien/reel/DAbc_12-x/']) assert.equal(leerEnlace(u).url, 'https://www.instagram.com/reel/DAbc_12-x/');
  for (const u of ['https://youtu.be/jNQXAC9IVRw?si=x', 'https://www.youtube.com/shorts/jNQXAC9IVRw', 'https://m.youtube.com/watch?v=jNQXAC9IVRw&t=3']) assert.equal(leerEnlace(u).codigo, 'jNQXAC9IVRw');
  for (const u of ['hola', 'https://www.tiktok.com/@alguien', 'https://www.instagram.com/alguien/', 'https://youtube.com/@canal', 'https://example.com/video/1']) assert.throws(() => leerEnlace(u), (e) => e.name === 'ErrorPedido' || /enlace|video|reel|TikTok/.test(e.message));
});

test('sigue el enlace corto del botón Compartir, y solo dentro de TikTok', async () => {
  let p = redirige({ 'https://vm.tiktok.com/ZMcorto/': `${largo}?_t=1` }); assert.equal(leerEnlace(await alargar('https://vm.tiktok.com/ZMcorto/')).url, largo); assert.equal(p.length, 1);
  p = redirige({ 'https://www.tiktok.com/t/ZTcorto/': 'https://vm.tiktok.com/ZTcorto/', 'https://vm.tiktok.com/ZTcorto/': largo }); assert.equal(await alargar('https://www.tiktok.com/t/ZTcorto/'), largo); assert.equal(p.length, 2);
  p = redirige({ 'https://vm.tiktok.com/ZMmalo/': 'http://127.0.0.1:4545/api/todo' }); assert.equal(await alargar('https://vm.tiktok.com/ZMmalo/'), 'https://vm.tiktok.com/ZMmalo/'); assert.deepEqual(p, ['https://vm.tiktok.com/ZMmalo/'], 'no entra a otro sitio');
  p = redirige({}); for (const u of [largo, 'https://www.instagram.com/reel/DAbc/', 'https://tiktok.com.example.com/t/x', 'no es enlace']) assert.equal(await alargar(u), u); assert.equal(p.length, 0, 'lo que ya está completo no se consulta');
  globalThis.fetch = async () => { throw new TypeError('sin internet'); }; await assert.rejects(async () => leerEnlace(await alargar('https://vm.tiktok.com/ZMcorto/')), /no llega a un video/);
});
