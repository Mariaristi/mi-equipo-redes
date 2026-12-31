// La oficina es una foto hecha en 3D (los guiones están en pagina/oficina). Aquí va lo que se mueve encima: las pantallas, los tableros y el camino.
import type { Todo } from "../tipos";
import plano from "./plano.json";

export interface DatosOficina { radar: number; referencias: number; vistas: number[]; estilo: number; guiones: number; semana: number[]; linkedin: number; grabar: number; historias: number; comentarios: number; aprobar: number }
type Punto = [number, number];
interface Lugar { centro: Punto; frente: Punto; letrero: Punto; suelo: Punto[] }
export const ANCHO = plano.ancho; export const ALTO = plano.alto; export const VISTA = `0 0 ${ANCHO} ${ALTO}`;
export const METRO = plano.metro;
export const PUESTO = plano.puestos as unknown as Record<string, Lugar>;
export const LINEA = plano.linea as unknown as [number, number, number][];
const PANTALLA = plano.pantallas as unknown as Record<string, Punto[]>;
export const foto = (noche: boolean, grande = false) => `/oficina/${noche ? "noche" : "dia"}${grande ? "-grande" : ""}.webp`;
export const MASCARA = "/oficina/pantallas.webp"; export const objeto = (id: string) => `/oficina/objetos/${id}.webp`;

export function datosOficina(d: Todo): DatosOficina {
  const semana: number[] = Array(7).fill(0); const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  for (const p of [...d.piezas.filter((x) => x.estado !== "publicada" || x.fecha), ...d.guiones]) { if (!p.fecha) continue; const i = Math.floor((new Date(p.fecha).getTime() - lunes.getTime()) / 864e5); if (i >= 0 && i < 7) semana[i]++; }
  const c = d.estado.cuenta;
  return { radar: c.radar, referencias: d.referencias.length, vistas: d.vistas || [], estilo: d.cerebro.filter((s) => s.estado === "confirmado").length, guiones: c.porGrabar, semana, linkedin: d.piezas.filter((p) => p.red === "linkedin" && p.estado !== "publicada").length, grabar: c.porGrabar, historias: c.historias, comentarios: c.comentarios, aprobar: c.aprobar };
}

// La zona de cada puesto, desde el piso hasta la altura de una persona sentada: es lo que se puede tocar.
export function zona(id: string) { const [a, b, c, e] = PUESTO[id].suelo; const sube = METRO * 0.9; return [[a[0], a[1] - sube], [b[0], b[1] - sube], b, c, e, [e[0], e[1] - sube]].map((p) => p.join(",")).join(" "); }
export const suelo = (id: string) => PUESTO[id].suelo.map((p) => p.join(",")).join(" ");

const n2 = (v: number) => Math.round(v * 100) / 100;
const VINO = "#6b1630"; const ROSA = "#d69aa8"; const CLARO = "#f7e9e4"; const CHAMPAN = "#ead9bd"; const FONDO = "#210a13";
const r = (x: number, y: number, w: number, h: number, color: string, extra = "", rx = 1) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${rx}" fill="${color}"${extra}/>`;
// Dibuja "pegado" a la superficie: ancho y alto salen en la misma unidad, y el contenido se inclina con la pared.
function enPantalla(id: string, pinta: (w: number, h: number) => string) {
  const [a, b, , e] = PANTALLA[id]; const w = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.18; const h = Math.hypot(e[0] - a[0], e[1] - a[1]) * 1.21;
  return `<g transform="matrix(${[(b[0] - a[0]) / w, (b[1] - a[1]) / w, (e[0] - a[0]) / h, (e[1] - a[1]) / h].map((v) => v.toFixed(5)).join(" ")} ${a[0]} ${a[1]})">${pinta(w, h)}</g>`;
}
const lista = (n: number, tope: number) => Array.from({ length: Math.max(0, Math.min(n, tope)) }, (_, i) => i);

/** Lo que muestran las pantallas y los tableros, con los datos del panel. Va recortado con la máscara, para no pintar encima de nadie. */
export function pantallas(d: DatosOficina) {
  const max = Math.max(1, ...d.vistas); const vistas = d.vistas.slice(-7);
  return [
    enPantalla("radar", (w, h) => { const x = w / 2; const y = h / 2; const R = Math.min(w, h) / 2; return `${r(0, 0, w, h, FONDO)}${[0.32, 0.6, 0.88].map((k) => `<circle cx="${x}" cy="${y}" r="${n2(R * k)}" fill="none" stroke="${ROSA}" stroke-opacity=".4" stroke-width=".5"/>`).join("")}<g class="barrido" style="transform-origin:${n2(x)}px ${n2(y)}px"><path d="M${x} ${y}V${y - R}A${R} ${R} 0 0 1 ${n2(x + R * 0.77)} ${n2(y - R * 0.64)}Z" fill="${ROSA}" opacity=".34"/></g>${lista(d.radar, 9).map((i) => { const g = i * 2.4 + 0.7; const l = R * (0.28 + ((i * 37) % 55) / 100); return `<circle cx="${n2(x + Math.cos(g) * l)}" cy="${n2(y + Math.sin(g) * l)}" r="1.5" fill="${CHAMPAN}"/>`; }).join("")}`; }),
    enPantalla("radar-notas", (w, h) => `${r(0, 0, w, h, FONDO)}${[0.2, 0.42, 0.64].map((k, i) => r(w * 0.14, h * k, w * (0.7 - i * 0.14), h * 0.1, i ? ROSA : CLARO, "", 0.5)).join("")}`),
    enPantalla("referentes", (w, h) => { const a = (h - 14) * 0.5625; const cabe = 5; const j = (w - 10 - a * cabe) / (cabe - 1); return `${r(0, 0, w, h, FONDO)}${lista(cabe, cabe).map((i) => { const x = 5 + i * (a + j); const hay = i < d.referencias; return hay ? `${r(x, 7, a, h - 14, [VINO, "#b8707f", CHAMPAN, "#8e2644", "#dcb0b8"][i], "", 2)}<path d="M${n2(x + a / 2 - 2.2)} ${n2(h / 2 - 3)}l5 3-5 3z" fill="${i === 2 || i === 4 ? VINO : "#fff"}"/>` : `<rect x="${n2(x)}" y="7" width="${n2(a)}" height="${n2(h - 14)}" rx="2" fill="none" stroke="${ROSA}" stroke-opacity=".5" stroke-width=".7" stroke-dasharray="2 2"/>`; }).join("")}`; }),
    enPantalla("estadisticas", (w, h) => `${[0.28, 0.52, 0.76].map((k) => r(8, h * k, w - 16, 0.4, "#24151a", ' opacity=".16"')).join("")}${r(8, h - 9, w - 16, 0.8, "#24151a", ' opacity=".6"')}${vistas.map((v, i) => { const a = Math.max(2, (v / max) * (h - 22)); const p = (w - 20) / 7; return r(12 + i * p, h - 9 - a, p * 0.56, a, v === max ? VINO : "#d3a0a9", "", 1); }).join("")}`),
    enPantalla("estadisticas-tabla", (w, h) => `${r(0, 0, w, h, FONDO)}<path d="M${n2(w * 0.12)} ${n2(h * 0.72)}L${n2(w * 0.36)} ${n2(h * 0.5)}L${n2(w * 0.58)} ${n2(h * 0.6)}L${n2(w * 0.86)} ${n2(h * 0.24)}" fill="none" stroke="${ROSA}" stroke-width="1.1"/>`),
    enPantalla("direccion", (w, h) => { const p = (w - 12) / 7; return `${lista(7, 7).map((i) => `${i ? r(6 + i * p, 7, 0.4, h - 14, "#24151a", ' opacity=".22"') : ""}${r(6 + i * p + p * 0.18, 8, p * 0.4, 1.5, "#24151a", ' opacity=".55"', 0.7)}${lista(d.semana[i] || 0, 3).map((k) => r(6 + i * p + p * 0.12, 15 + k * 11, p * 0.76, 8.4, [VINO, "#d69aa8", "#dcc39c"][(i + k) % 3], "", 1.4)).join("")}`).join("")}`; }),
    enPantalla("estilo", (w, h) => lista(8, 8).map((i) => { const x = 6 + (i % 2) * (w / 2 - 3); const y = 7 + Math.floor(i / 2) * ((h - 10) / 4); const si = i < d.estilo; return `<circle cx="${n2(x + 2)}" cy="${n2(y + 2)}" r="1.8" fill="${si ? VINO : "none"}" stroke="${VINO}" stroke-width=".5"/>${r(x + 6, y + 1.2, (w / 2 - 16) * (0.68 + ((i * 31) % 32) / 100), 1.7, "#24151a", ` opacity="${si ? 0.62 : 0.2}"`, 0.8)}`; }).join("")),
    enPantalla("edicion-video", (w, h) => `${r(0, 0, w, h, FONDO)}${r(w * 0.36, h * 0.12, w * 0.28, h * 0.76, "#b8707f", "", 0.8)}<path d="M${n2(w * 0.47)} ${n2(h * 0.4)}l${n2(w * 0.08)} ${n2(h * 0.1)}-${n2(w * 0.08)} ${n2(h * 0.1)}z" fill="#fff"/>`),
    enPantalla("edicion-linea", (w, h) => `${r(0, 0, w, h, FONDO)}${[[0.08, 0.3, ROSA], [0.4, 0.2, CHAMPAN], [0.62, 0.3, ROSA]].map(([x, a, c]) => r(w * (x as number), h * 0.24, w * (a as number), h * 0.18, c as string, "", 0.6)).join("")}${r(w * 0.08, h * 0.54, w * 0.5, h * 0.13, "#8e2644", "", 0.6)}${r(w * 0.6, h * 0.54, w * 0.24, h * 0.13, "#8e2644", "", 0.6)}<g class="aguja">${r(w * 0.3, h * 0.12, 0.7, h * 0.7, "#fff")}</g>`),
    enPantalla("salida", (w, h) => `${r(0, 0, w, h, d.aprobar ? CHAMPAN : FONDO)}`),
    ...[1, 2, 3].map((k) => enPantalla(`historias-${k}`, (w, h) => { const hay = d.historias >= k; const f = [VINO, "#dcb0b8", CHAMPAN][k - 1]; const t = k === 1 ? "#fff" : VINO; return hay ? `${r(0, 0, w, h, f)}${r(w * 0.12, h * 0.05, w * 0.76, 0.8, t, ' opacity=".6"')}${r(w * 0.14, h * 0.2, w * 0.66, h * 0.05, t)}${r(w * 0.14, h * 0.29, w * 0.46, h * 0.05, t)}<circle cx="${n2(w / 2)}" cy="${n2(h * 0.64)}" r="${n2(w * 0.22)}" fill="${t}" opacity=".28"/>` : `${r(0, 0, w, h, FONDO)}<circle cx="${n2(w / 2)}" cy="${n2(h / 2)}" r="${n2(w * 0.2)}" fill="none" stroke="${ROSA}" stroke-opacity=".6" stroke-width=".8" stroke-dasharray="2 1.6"/>`; })),
    enPantalla("linkedin", (w, h) => lista(6, 6).map((i) => { const a = (w - 22) / 3; const b = (h - 17) / 2; const x = 7 + (i % 3) * (a + 4); const y = 6 + Math.floor(i / 3) * (b + 5); const hay = i < d.linkedin; return hay ? `${r(x, y, a, b, ["#dcb0b8", "#ead9bd", VINO][i % 3], "", 1)}${[0.24, 0.46, 0.68].map((k, z) => r(x + 2.4, y + b * k, a * (0.7 - z * 0.14), 1, i % 3 === 2 ? "#fff" : VINO, ' opacity=".7"', 0.5)).join("")}` : r(x, y, a, b, "#24151a", ' opacity=".07"', 1); }).join("")),
  ].join("");
}
/** Los comentarios que esperan flotan junto a Pipe. No llevan máscara: van por delante. */
export function flotantes(d: DatosOficina) {
  const [x, y] = PUESTO.comunidad.centro;
  return lista(d.comentarios, 3).map((i) => `<g transform="translate(${n2(x + 64 + i * 14)} ${n2(y - 30 - (i % 2) * 10)}) scale(.76)"><g class="burbuja" style="animation-delay:-${i * 1.1}s"><path d="M-7-6h14a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H-2l-4 4V5h-1a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3Z" fill="${i === 1 ? "#fff" : VINO}"/>${[-4, 0, 4].map((k) => `<circle cx="${k}" cy="-.5" r="1.1" fill="${i === 1 ? VINO : "#fff"}"/>`).join("")}</g></g>`).join("");
}
