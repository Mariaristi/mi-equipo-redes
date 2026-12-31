// Los efectos de sonido, hechos con cuentas: no son de nadie más, así que se pueden usar sin pedir permiso.
import type { TipoEfecto } from "./linea.ts";

export const DURA_EFECTO: Record<TipoEfecto, number> = { golpe: 0.42, barrido: 0.38, clic: 0.06, aparece: 0.16 };
export function muestras(tipo: TipoEfecto, hz: number): Float32Array {
  const n = Math.round(DURA_EFECTO[tipo] * hz); const s = new Float32Array(n); let fase = 0; let filtro = 0; let suelo = 0; let semilla = 7; const ruido = () => { semilla = (semilla * 16807) % 2147483647; return (semilla / 2147483647) * 2 - 1; };
  for (let i = 0; i < n; i++) {
    const t = i / hz; const p = i / n; const borde = Math.min(1, (n - i) / (hz * 0.01));
    if (tipo === "golpe") { fase += (2 * Math.PI * (46 + 90 * Math.exp(-t * 26))) / hz; s[i] = (Math.sin(fase) * Math.exp(-t * 9) * 0.9 + ruido() * Math.exp(-t * 120) * 0.12) * borde; }
    else if (tipo === "barrido") { const corte = 0.02 + 0.32 * Math.sin(Math.PI * p) ** 2; filtro += corte * (ruido() - filtro); suelo += 0.015 * (filtro - suelo); s[i] = (filtro - suelo) * Math.sin(Math.PI * p) ** 1.6 * 0.75 * borde; }
    else if (tipo === "clic") { s[i] = (Math.sin(2 * Math.PI * 2100 * t) * Math.exp(-t * 260) + ruido() * Math.exp(-t * 520) * 0.5) * 0.5 * borde; }
    else { fase += (2 * Math.PI * (420 + 620 * p)) / hz; s[i] = Math.sin(fase) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.42 * borde; }
  }
  return s;
}
