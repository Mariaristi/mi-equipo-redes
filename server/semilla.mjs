// Contenido inicial. Se escribe una sola vez, cuando la base está vacía.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DATOS, MEDIOS } from './config.mjs';
import { ahora, ajuste, correr, guardarAjuste, insertar, transaccion } from './db.mjs';

// Lo de cada persona vive en datos/, que nunca se sube. Sin ese archivo, el panel estrena con un ejemplo.
const PROPIO = path.join(DATOS, 'contenido-inicial.mjs');
const { CEREBRO, REFERENCIAS, GUIONES, PIEZAS } = await import(fs.existsSync(PROPIO) ? pathToFileURL(PROPIO).href : './semilla-ejemplo.mjs');

export function sembrar() {
  if (ajuste('sembrado', false)) return;
  const t = ahora();
  const en = (dias, hora) => { const d = new Date(); d.setDate(d.getDate() + dias); d.setHours(hora, 0, 0, 0); return d.toISOString(); };
  transaccion(() => {
    CEREBRO.forEach(([seccion, titulo, estado, origen, contenido], i) => correr('INSERT OR IGNORE INTO cerebro (seccion, titulo, contenido, estado, origen, orden, actualizado) VALUES (?,?,?,?,?,?,?)', seccion, titulo, contenido, estado, origen, i, t));
    const ids = REFERENCIAS.map((x) => {
      const falta = x.archivo && !fs.existsSync(path.join(MEDIOS, x.archivo));
      return insertar('referencias', { ...x, ...(falta ? { archivo: '', portada: '', hoja: '' } : {}), desglose: x.desglose.map(([desde, hasta, funcion, dice, pantalla, truco]) => ({ desde, hasta, funcion, dice, pantalla, truco })), creado: t });
    });
    for (const { dia, hora, ...g } of GUIONES) insertar('guiones', { ...g, tomas: g.tomas.map((x) => ({ ...x, refs: x.refs.map((k) => ({ ...k, id: ids[k.id - 1] })) })), duracion: Math.round(g.tomas.at(-1).hasta), fecha: en(dia, hora), autor: 'Tomás', creado: t, actualizado: t });
    for (const { dia, hora, ...p } of PIEZAS) insertar('piezas', { red: 'instagram', autor: 'Luna', ...p, fecha: en(dia, hora), envio: p.diseno?.sticker ? 'recordatorio' : 'automatico', creado: t, actualizado: t });
    const avisos = [
      ['bienvenida-estilo', 'estilo', 'olmo', 'Dime cómo suenas', 'Diez pares de frases, dos minutos. Con eso los guiones dejan de sonar a cualquiera.', '#/estilo'],
      ['bienvenida-guiones', 'guion', 'tomas', 'Tienes guiones listos para empezar', 'Cada toma trae al lado el fragmento de video que muestra cómo editarla.', '#/guiones'],
      ['bienvenida-conexion', 'conexion', 'abril', 'Conecta Buffer para publicar y programar', 'Es gratis hasta tres redes. Mientras tanto puedes copiar y publicar a mano.', '#/conexiones'],
    ];
    for (const [clave, tipo, agente, titulo, detalle, enlace] of avisos) correr('INSERT OR IGNORE INTO notificaciones (clave, tipo, agente, titulo, detalle, enlace, creado) VALUES (?,?,?,?,?,?,?)', clave, tipo, agente, titulo, detalle, enlace, t);
    guardarAjuste('sembrado', true);
  });
}
