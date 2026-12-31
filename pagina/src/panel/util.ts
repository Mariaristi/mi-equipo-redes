// Fechas, números y textos cortos, como se dicen en Colombia.
const DIA = 864e5;
type Fecha = string | number | Date | null | undefined;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const mayuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const fecha = (d: Fecha, op: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => {
  if (!d) return "";
  const x = new Date(d).toLocaleDateString("es-CO", op).replace(/\./g, "");
  return op.month === "long" ? x.replace(",", "") : x.replace(/ de /g, " ");
};
export const fechaLarga = (d: Fecha) => mayuscula(new Date(d as string).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }).replace(",", ""));
export const hora = (d: Fecha) =>
  d ? new Date(d).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" }).replace(/\s?([ap])\.?\s?m\.?/i, (_, x) => ` ${x.toLowerCase()}. m.`) : "";
export const aLas = (d: Fecha) => `${new Date(d as string).getHours() % 12 === 1 ? "a la" : "a las"} ${hora(d)}`;
export const duracion = (min: number) => (min < 60 ? `${min} minutos` : min === 60 ? "una hora" : `${min / 60} horas`);
export const cuando = (d: Fecha) => {
  if (!d) return "Sin fecha";
  const dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DIA);
  return `${({ "-1": "Ayer", "0": "Hoy", "1": "Mañana" } as Record<string, string>)[String(dias)] || mayuscula(fecha(d))}, ${hora(d)}`;
};
export const hace = (d: Fecha) => {
  if (!d) return "";
  const m = Math.round((Date.now() - +new Date(d)) / 60e3);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  if (m < 1440) return `hace ${Math.round(m / 60)} h`;
  if (m < 1440 * 14) { const n = Math.round(m / 1440); return n === 1 ? "ayer" : `hace ${n} días`; }
  return fecha(d, { day: "numeric", month: "short", year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};
export const paraCampo = (d: Fecha) => { if (!d) return ""; const x = new Date(d); return new Date(+x - x.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
export const deCampo = (v: string) => (v ? new Date(v).toISOString() : null);
export const enLista = (cosas: string[]) => new Intl.ListFormat("es", { type: "conjunction" }).format(cosas);
export const numero = (n: number | null | undefined) => (n === null || n === undefined ? "—" : Math.round(n).toLocaleString("es-CO"));
export const corto = (n: number | null | undefined) => {
  if (n === null || n === undefined) return "—";
  const f = (x: number) => x.toLocaleString("es-CO", { maximumFractionDigits: x < 10 ? 1 : 0 });
  return n >= 1e6 ? `${f(n / 1e6)} M` : n >= 1e4 ? `${f(n / 1e3)} mil` : numero(n);
};
export const veces = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString("es-CO");
export const decimal = (n: number, d = 1) => n.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const segundos = (s: number | string | null | undefined) => {
  const n = Number(s) || 0; const m = Math.floor(n / 60); const r = Math.round((n - m * 60) * 10) / 10;
  return `${m}:${String(Math.floor(r)).padStart(2, "0")}${r % 1 ? `,${Math.round((r % 1) * 10)}` : ""}`;
};
export const plural = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;
export const arroba = (autor: string, red = "") => (!autor ? "Alguien" : red === "linkedin" || /\s/.test(autor) ? autor : `@${autor.replace(/^@/, "")}`);
export const mismoDia = (a: Fecha, b: Fecha) => Boolean(a && b) && new Date(a as string).toDateString() === new Date(b as string).toDateString();
// Mañana a las 8, saltando el fin de semana: una hora sensata para arrancar en LinkedIn.
export const proximaManana = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString(); };
export const saludo = (h = new Date().getHours()) => (h < 5 || h >= 19 ? "Buenas noches" : h < 12 ? "Buenos días" : "Buenas tardes");
// Un título dentro de una frase: sin el punto final, para que no queden dos seguidos.
export const enFrase = (t: string) => t.trim().replace(/[.…]+$/, "");
export const oficio = (o: string) => (/^linkedin$/i.test(o) ? "LinkedIn" : o.toLowerCase());
export const esSonido = (n?: string) => /\.(mp3|m4a|wav)$/i.test(n || "");
export const esVideo = (n?: string) => /\.(mp4|mov|webm)$/i.test(n || "");
export const huecos = (t: string) => t.match(/\{[^{}\n]{2,80}\}/g) || [];

// Un gancho en dos voces: lo que prepara va en letra recta y lo que remata va en cursiva.
export function partirGancho(t: string): [string, string] {
  const x = (t || "").trim(); if (!x) return ["", ""];
  const frases = x.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [x];
  if (frases.length > 1 && frases.at(-1)!.length <= 26) return [frases.slice(0, -1).join(" "), frases.at(-1)!];
  const p = x.split(/\s+/); if (p.length < 3) return ["", x];
  // Remata con las últimas palabras que quepan, sin empezar la cursiva en una palabra que no dice nada sola.
  const suelta = /^(de|del|la|el|los|las|un|una|que|y|o|a|al|en|con|mi|mis|tu|tus|su|sus|por|lo|se|no|es|me|te)$/i;
  let n = 1; while (n < 4 && n < p.length - 1 && p.slice(-(n + 1)).join(" ").length <= 20) n++;
  while (n > 1 && suelta.test(p[p.length - n])) n--;
  return [p.slice(0, -n).join(" "), p.slice(-n).join(" ")];
}

export const RED: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", archivo: "Archivo" };
export const TIPO: Record<string, string> = { reel: "Reel", video: "Video", post: "Publicación", historia: "Historia", carrusel: "Carrusel" };
export const TOPE: Record<string, number> = { linkedin: 3000, instagram: 2200, tiktok: 2200 };
export const ESTADO: Record<string, string> = { por_aprobar: "Espera tu OK", enviando: "Enviando", saliendo: "Saliendo", en_celular: "En tu celular", aprobada: "Publícala tú", programada: "Programada", publicada: "Publicada", rechazada: "Descartada", error: "No salió" };
export const ESTADO_GUION: Record<string, string> = { idea: "Idea", listo: "Por grabar", grabado: "Grabado", editado: "Editado", publicado: "Publicado", archivado: "Archivado" };
export const PASOS_GUION = ["listo", "grabado", "editado", "publicado"] as const;

export async function copiarTexto(t: string) { await navigator.clipboard.writeText(t); }
export const quieto = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
