// Qué cambió entre dos textos, en pedazos que se pueden aceptar o dejar uno por uno.
// La parte por palabras viene de RewriteDiff, de React Bits.
export type Part = { before: string; after: string; id: number; linea?: boolean };

const tokens = (text: string) => text.match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*|[^\s]/gu) ?? [];

function porPalabras(original: string, suggestion: string) {
  const a = tokens(original),
    b = tokens(suggestion);
  const parts: Part[] = [];
  let count = 0;
  const push = (before: string, after: string) => {
    const changed = before !== after;
    const last = parts[parts.length - 1];
    if (last && (changed ? last.id >= 0 : last.id < 0)) {
      last.before += before;
      last.after += after;
    } else if (changed && last && parts.length > 1 && !last.before.trim()) {
      const prev = parts[parts.length - 2];
      prev.before += last.before + before;
      prev.after += last.before + after;
      parts.pop();
    } else {
      parts.push({ before, after, id: changed ? count++ : -1 });
    }
  };
  let i = 0,
    j = 0,
    m = a.length,
    n = b.length;
  while (i < m && j < n && a[i] === b[j]) {
    i++;
    j++;
  }
  if (i) push(a.slice(0, i).join(''), b.slice(0, j).join(''));
  while (m > i && n > j && a[m - 1] === b[n - 1]) {
    m--;
    n--;
  }
  const cols = n - j + 1,
    rows = m - i + 1;
  if (rows * cols > 1000000 || i === m || j === n) {
    if (i < m || j < n) push(a.slice(i, m).join(''), b.slice(j, n).join(''));
  } else {
    const lengths = new Uint32Array(rows * cols);
    const at = (x: number, y: number) => (m - x) * cols + n - y;
    for (let x = m - 1; x >= i; x--) {
      for (let y = n - 1; y >= j; y--) {
        lengths[at(x, y)] =
          a[x] === b[y] ? 1 + lengths[at(x + 1, y + 1)] : Math.max(lengths[at(x + 1, y)], lengths[at(x, y + 1)]);
      }
    }
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) push(a[i++], b[j++]);
      else if (j === n || (i < m && lengths[at(i + 1, j)] >= lengths[at(i, j + 1)])) push(a[i++], '');
      else push('', b[j++]);
    }
  }
  if (m < a.length) push(a.slice(m).join(''), b.slice(n).join(''));
  return { parts, count };
}

// Cada renglón lleva por delante el salto que lo separa del anterior: así quitar o agregar uno no deja huecos.
const renglones = (text: string) => text.split('\n').map((t, i) => ({ sep: i ? '\n' : '', t }));
const seParecen = (x: string, y: string) => {
  const palabras = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  const a = palabras(x),
    b = palabras(y),
    hay = new Set(b);
  return a.length > 0 && b.length > 0 && a.filter(p => hay.has(p)).length / Math.max(a.length, b.length) >= 0.5;
};

/** Una lista se decide renglón por renglón. Por palabras se comparan solo dos renglones que se parecen. */
export function compare(original: string, suggestion: string) {
  const a = renglones(original),
    b = renglones(suggestion);
  if ((a.length < 2 && b.length < 2) || a.length * b.length > 40000) return porPalabras(original, suggestion);
  const parts: Part[] = [];
  let count = 0;
  const cambio = (before: string, after: string, linea = true) => parts.push({ before, after, id: count++, linea });
  const igual = (x: (typeof a)[number], y: (typeof a)[number]) => {
    const last = parts[parts.length - 1];
    if (x.sep !== y.sep && last) {
      last.before += x.sep;
      last.after += y.sep;
      parts.push({ before: x.t, after: x.t, id: -1 });
    } else if (last && last.id < 0) {
      last.before += x.sep + x.t;
      last.after = last.before;
    } else parts.push({ before: x.sep + x.t, after: x.sep + x.t, id: -1 });
  };
  const bloque = (quita: typeof a, pone: typeof a) => {
    if (quita.length === 1 && pone.length === 1 && !seParecen(quita[0].t, pone[0].t)) return void cambio(quita[0].sep + quita[0].t, pone[0].sep + pone[0].t);
    let k = 0;
    for (const x of quita) {
      const y = pone.findIndex((q, i) => i >= k && seParecen(x.t, q.t));
      if (y < 0) {
        cambio(x.sep + x.t, '');
        continue;
      }
      for (; k < y; k++) cambio('', pone[k].sep + pone[k].t);
      k = y + 1;
      for (const q of porPalabras(x.sep + x.t, pone[y].sep + pone[y].t).parts) {
        if (q.id >= 0) cambio(q.before, q.after, false);
        else parts.push({ ...q });
      }
    }
    for (; k < pone.length; k++) cambio('', pone[k].sep + pone[k].t);
  };
  const cols = b.length + 1,
    largo = new Uint16Array((a.length + 1) * cols);
  for (let x = a.length - 1; x >= 0; x--)
    for (let y = b.length - 1; y >= 0; y--)
      largo[x * cols + y] = a[x].t === b[y].t ? 1 + largo[(x + 1) * cols + y + 1] : Math.max(largo[(x + 1) * cols + y], largo[x * cols + y + 1]);
  let i = 0,
    j = 0;
  while (i < a.length || j < b.length) {
    const quita: typeof a = [],
      pone: typeof a = [];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i].t === b[j].t)) {
      if (j === b.length || (i < a.length && largo[(i + 1) * cols + j] >= largo[i * cols + j + 1])) quita.push(a[i++]);
      else pone.push(b[j++]);
    }
    if (quita.length || pone.length) bloque(quita, pone);
    while (i < a.length && j < b.length && a[i].t === b[j].t) igual(a[i++], b[j++]);
  }
  return { parts, count };
}
