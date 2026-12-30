// Lo personal vive en datos/contenido-inicial.mjs: si está, el panel estrena con eso y no con el ejemplo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { DATOS, limpiar } from './carpeta.mjs';

after(limpiar);

test('estrena con el contenido propio, una sola vez', async () => {
  fs.writeFileSync(path.join(DATOS, 'contenido-inicial.mjs'), "export const CEREBRO = [['quien', 'Quién eres', 'por_confirmar', 'Propio', 'Solo en este computador.']]; export const REFERENCIAS = []; export const GUIONES = []; export const PIEZAS = [];");
  const { sembrar } = await import('../server/semilla.mjs'); const { todos } = await import('../server/db.mjs'); sembrar(); sembrar();
  assert.deepEqual(todos('SELECT seccion, contenido FROM cerebro').map((x) => ({ ...x })), [{ seccion: 'quien', contenido: 'Solo en este computador.' }]); assert.equal(todos('SELECT id FROM guiones').length, 0);
});

test('el ejemplo no trae nada de nadie', async () => {
  const e = JSON.stringify(await import('../server/semilla-ejemplo.mjs')); assert.doesNotMatch(e, /tiktok\.com\/@|instagram\.com\/|linkedin\.com\/in/i); assert.match(e, /por_confirmar/);
});
