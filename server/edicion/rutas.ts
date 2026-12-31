// Lo que la pantalla de edición le pide al panel.
import type { RedVideo } from '../../pagina/src/panel/edicion/linea.ts';
import * as op from '../../pagina/src/panel/edicion/operaciones.ts';
import { estadoMotor, motorOcupado, trabajar } from '../motor.mjs';
import { ErrorPedido } from '../nucleo.mjs';
import { armar, mirarEdicion } from './armar.ts';
import { apuntar, aprobarEdicion, borrarEdicion, cambiarEdicion, cambiarNota, crearEdicion, detalle, pedirEdicion, preparar, resumenes, sacarClip, sumarClips, tocar, volver } from './mesa.ts';
import { terminarDibujo, turno } from './pintor.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pedido = { p: string[]; q: URLSearchParams; c: any };
type Ruta = [string, RegExp, (x: Pedido) => unknown];
/** Los cambios que puedes hacer a mano son los mismos que hace Claude. */
const A_MANO: Record<string, (m: op.Mesa, c: never) => op.Hecho> = { ajustar_corte: op.ajustarCorte, montar: op.montar, poner_capa: op.ponerCapa, poner_texto: op.ponerTexto, poner_subtitulos: op.ponerSubtitulos, poner_enfasis: op.ponerEnfasis, poner_sonido: op.ponerSonido, quitar_de_edicion: op.quitar, adaptar_red: op.adaptarRed };
const red = (v: unknown): RedVideo | null => (v === 'instagram' || v === 'tiktok' ? v : null);
const alFondo = () => { preparar().catch((e) => console.error('[edición]', e.message)); };

export const RUTAS_EDICION: Ruta[] = [
  ['GET', /^\/api\/ediciones$/, () => resumenes()],
  ['POST', /^\/api\/ediciones$/, ({ c }) => { const e = crearEdicion(c); alFondo(); return e; }],
  ['GET', /^\/api\/ediciones\/(\d+)$/, ({ p: [id] }) => detalle(id)],
  ['POST', /^\/api\/ediciones\/(\d+)$/, ({ p: [id], c }) => cambiarEdicion(Number(id), c)],
  ['DELETE', /^\/api\/ediciones\/(\d+)$/, ({ p: [id] }) => { borrarEdicion(Number(id)); return { ok: true }; }],
  ['POST', /^\/api\/ediciones\/(\d+)\/clips$/, ({ p: [id], c }) => { const e = sumarClips(Number(id), [].concat(c.ids || [])); alFondo(); return e; }],
  ['DELETE', /^\/api\/ediciones\/(\d+)\/clips\/(\d+)$/, ({ p: [id, clip] }) => sacarClip(Number(id), Number(clip))],
  ['POST', /^\/api\/ediciones\/preparar$/, () => { alFondo(); return { ok: true }; }],
  ['POST', /^\/api\/ediciones\/(\d+)\/pedir$/, async ({ p: [id], c }) => {
    const e = pedirEdicion(Number(id), c); const m = await estadoMotor(); if (!m.instalado || !m.conSesion) return { encargo: e.id, quien: 'chat' }; if (motorOcupado()) return { encargo: e.id, quien: 'espera' };
    trabajar(e.id).catch((x: Error) => console.error('[motor]', x.message)); return { encargo: e.id, quien: 'panel' };
  }],
  ['POST', /^\/api\/ediciones\/(\d+)\/tocar$/, ({ p: [id], c }) => { const h = A_MANO[c.que]; if (!h) throw new ErrorPedido('Ese cambio no existe.'); const { que, ...x } = c; tocar(Number(id), que, (m) => h(m, x as never), { quien: 'tú' }); return detalle(id); }],
  ['POST', /^\/api\/ediciones\/(\d+)\/volver$/, ({ p: [id], c }) => volver(Number(id), Number(c.n))],
  ['POST', /^\/api\/ediciones\/(\d+)\/notas$/, ({ p: [id], c }) => apuntar(Number(id), c)],
  ['POST', /^\/api\/ediciones\/(\d+)\/notas\/(\d+)$/, ({ p: [id, nota], c }) => { cambiarNota(Number(id), Number(nota), { estado: c.estado === 'hecho' ? 'hecho' : c.estado === 'abierto' ? 'abierto' : undefined, borrar: Boolean(c.borrar) }); return detalle(id); }],
  ['POST', /^\/api\/ediciones\/(\d+)\/armar$/, ({ p: [id] }) => armar(Number(id))],
  ['POST', /^\/api\/ediciones\/(\d+)\/aprobar$/, ({ p: [id], c }) => aprobarEdicion(Number(id), { redes: c.redes, fecha: c.fecha })],
  ['GET', /^\/api\/ediciones\/(\d+)\/mirar$/, ({ p: [id], q }) => mirarEdicion(Number(id), red(q.get('red')), (q.get('en') || '').split(',').filter(Boolean).map(Number))],
  ['GET', /^\/api\/pintor\/turno$/, ({ q }) => turno(q.get('llave'))],
  ['POST', /^\/api\/pintor\/(\w+)\/fin$/, ({ p: [id], c }) => terminarDibujo(id, c)],
];
