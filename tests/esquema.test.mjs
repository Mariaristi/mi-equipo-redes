// Las consultas que el panel le hace a Buffer existen en su esquema real y con los tipos correctos.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { limpiar } from './carpeta.mjs';
import { leer, validar } from './graphql-minimo.mjs';

const { CONSULTAS } = await import('../server/conectores/buffer.mjs');
const esquema = JSON.parse(fs.readFileSync(`${import.meta.dirname}/buffer-esquema.json`, 'utf8'));
test.after(limpiar);

for (const [nombre, texto] of Object.entries(CONSULTAS)) test(`Buffer acepta la consulta "${nombre}"`, () => { validar(leer(texto), esquema); });
test('el validador sí detecta errores', () => {
  assert.throws(() => validar(leer('query X { account { apodo } }'), esquema), /Account\.apodo no existe/);
  assert.throws(() => validar(leer(CONSULTAS.crear), esquema, { input: { channelId: 'c', schedulingType: 'automatic', mode: 'inventado' } }), /inventado/);
  assert.throws(() => validar(leer(CONSULTAS.crear), esquema, { input: { channelId: 'c', schedulingType: 'automatic' } }), /mode: falta/);
  assert.throws(() => validar(leer(CONSULTAS.crear), esquema, { input: { channelId: 'c', schedulingType: 'automatic', mode: 'shareNow', videos: [] } }), /videos: ese campo no existe/);
});
