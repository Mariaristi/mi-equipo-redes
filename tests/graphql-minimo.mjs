// Un GraphQL pequeñito, sin librerías: lee una consulta, la valida contra el esquema real de Buffer y responde solo lo pedido.
// Sirve para saber, sin gastar llamadas ni tocar tu cuenta, que lo que enviamos existe y tiene el tipo correcto.
export function leer(fuente) {
  const fichas = []; const re = /\s+|,|#[^\n]*|(\.{3}|[!$()[\]{}:=|])|([_A-Za-z]\w*)|(-?\d+(?:\.\d+)?)|"((?:[^"\\]|\\.)*)"/y;
  while (re.lastIndex < fuente.length) { const i = re.lastIndex; const m = re.exec(fuente); if (!m) throw new Error(`Carácter inesperado en ${i}: ${fuente.slice(i, i + 20)}`); if (m[1]) fichas.push(['s', m[1]]); else if (m[2]) fichas.push(['n', m[2]]); else if (m[3]) fichas.push(['num', Number(m[3])]); else if (m[4] !== undefined) fichas.push(['t', JSON.parse(`"${m[4]}"`)]); }
  let i = 0; const ve = (v) => fichas[i]?.[1] === v && fichas[i][0] !== 't'; const come = (v) => { if (!ve(v)) throw new Error(`Esperaba "${v}" y encontré "${fichas[i]?.[1]}"`); i++; }; const nombre = () => { if (fichas[i]?.[0] !== 'n') throw new Error(`Esperaba un nombre y encontré "${fichas[i]?.[1]}"`); return fichas[i++][1]; };
  const tipo = () => { let t; if (ve('[')) { come('['); t = `[${tipo()}]`; come(']'); } else t = nombre(); if (ve('!')) { come('!'); t += '!'; } return t; };
  const valor = () => { if (ve('$')) { come('$'); return { variable: nombre() }; } if (ve('[')) { come('['); const l = []; while (!ve(']')) l.push(valor()); come(']'); return { lista: l }; } if (ve('{')) { come('{'); const o = {}; while (!ve('}')) { const k = nombre(); come(':'); o[k] = valor(); } come('}'); return { objeto: o }; } const [c, v] = fichas[i++]; if (c === 'n') return ['true', 'false'].includes(v) ? { literal: v === 'true' } : v === 'null' ? { literal: null } : { enumerado: v }; return { literal: v }; };
  const seleccion = () => { come('{'); const l = []; while (!ve('}')) { if (ve('...')) { come('...'); come('on'); l.push({ en: nombre(), campos: seleccion() }); continue; } let n = nombre(); let alias = n; if (ve(':')) { come(':'); n = nombre(); } const args = {}; if (ve('(')) { come('('); while (!ve(')')) { const k = nombre(); come(':'); args[k] = valor(); } come(')'); } l.push({ campo: n, alias, args, campos: ve('{') ? seleccion() : null }); } come('}'); return l; };
  const operacion = nombre(); if (!['query', 'mutation'].includes(operacion)) throw new Error('Solo query o mutation.'); nombre(); const variables = {}; if (ve('(')) { come('('); while (!ve(')')) { come('$'); const k = nombre(); come(':'); variables[k] = tipo(); } come(')'); }
  const campos = seleccion(); if (i !== fichas.length) throw new Error('Sobra texto al final.'); return { operacion, variables, campos };
}
const pelar = (t) => t.replace(/[![\]]/g, ''); const ESCALARES = { String: 'string', Boolean: 'boolean', Int: 'number', Float: 'number' };
function revisarValor(v, t, esquema, donde) {
  if (t.endsWith('!')) { if (v === null || v === undefined) throw new Error(`${donde}: falta y es obligatorio (${t}).`); t = t.slice(0, -1); } if (v === null || v === undefined) return;
  if (t.startsWith('[')) { const l = Array.isArray(v) ? v : [v]; l.forEach((x, i) => revisarValor(x, t.slice(1, -1), esquema, `${donde}[${i}]`)); return; }
  if (ESCALARES[t]) { if (typeof v !== ESCALARES[t]) throw new Error(`${donde}: ${t} no admite ${JSON.stringify(v)}.`); return; } const d = esquema.tipos[t]; if (!d) throw new Error(`${donde}: no conozco el tipo ${t}.`);
  if (d.k === 'SCALAR') { if (typeof v !== 'string') throw new Error(`${donde}: ${t} va como texto.`); if (t === 'DateTime' && Number.isNaN(Date.parse(v))) throw new Error(`${donde}: fecha inválida.`); return; }
  if (d.k === 'ENUM') { if (!d.v.includes(v)) throw new Error(`${donde}: "${v}" no está en ${t} (${d.v.join(', ')}).`); return; }
  if (d.k !== 'INPUT_OBJECT' || typeof v !== 'object') throw new Error(`${donde}: esperaba ${t}.`);
  for (const k of Object.keys(v)) if (!d.e[k]) throw new Error(`${donde}.${k}: ese campo no existe en ${t}.`);
  for (const [k, [tk, defecto]] of Object.entries(d.e)) if (v[k] !== undefined || defecto === undefined) revisarValor(v[k], tk, esquema, `${donde}.${k}`);
}
export function validar(doc, esquema, valores) {
  const abrir = (v) => (v.variable ? valores?.[v.variable] : v.lista ? v.lista.map(abrir) : v.objeto ? Object.fromEntries(Object.entries(v.objeto).map(([k, x]) => [k, abrir(x)]).filter(([, x]) => x !== undefined)) : v.enumerado ?? v.literal);
  const usadas = new Set(); const anotar = (v) => { if (v.variable) { if (!doc.variables[v.variable]) throw new Error(`$${v.variable} no está declarada.`); usadas.add(v.variable); } (v.lista || Object.values(v.objeto || {})).forEach(anotar); };
  const bajar = (campos, nombreTipo) => { const t = esquema.tipos[nombreTipo]; for (const c of campos) {
    if (c.en) { if (!esquema.tipos[c.en]) throw new Error(`No existe el tipo ${c.en}.`); if (c.en !== nombreTipo && !t.p?.includes(c.en) && !esquema.tipos[c.en].p?.some((x) => t.p?.includes(x))) throw new Error(`${c.en} nunca aparece dentro de ${nombreTipo}.`); bajar(c.campos, c.en); continue; }
    if (c.campo === '__typename') continue; const f = t.f?.[c.campo]; if (!f) throw new Error(`${nombreTipo}.${c.campo} no existe.`);
    for (const [k, v] of Object.entries(c.args)) { if (!f[1]?.[k]) throw new Error(`${nombreTipo}.${c.campo} no recibe "${k}".`); anotar(v); } if (valores) for (const [k, ta] of Object.entries(f[1] || {})) revisarValor(c.args[k] && abrir(c.args[k]), ta, esquema, k); else for (const [k, ta] of Object.entries(f[1] || {})) if (ta.endsWith('!') && !c.args[k]) throw new Error(`${c.campo}: falta ${k}.`);
    const dentro = pelar(f[0]); const compuesto = ['OBJECT', 'INTERFACE', 'UNION'].includes(esquema.tipos[dentro]?.k); if (compuesto && !c.campos) throw new Error(`${c.campo} necesita sus campos.`); if (!compuesto && c.campos) throw new Error(`${c.campo} no tiene campos adentro.`); if (c.campos) bajar(c.campos, dentro); } };
  bajar(doc.campos, doc.operacion === 'query' ? 'Query' : 'Mutation'); for (const v of Object.keys(doc.variables)) if (!usadas.has(v)) throw new Error(`$${v} no se usa.`);
  if (valores) for (const [k, t] of Object.entries(doc.variables)) revisarValor(valores[k], t, esquema, `$${k}`);
  return abrir;
}
// Devuelve solo lo que la consulta pidió. Si al simulado le falta un campo obligatorio, se nota aquí y no en producción.
export function proyectar(campos, valor, nombreTipo, esquema) {
  if (valor === null || valor === undefined) return null; if (Array.isArray(valor)) return valor.map((v) => proyectar(campos, v, nombreTipo, esquema)); const real = valor.__typename || nombreTipo; const salida = {};
  for (const c of campos) { if (c.en) { if (c.en === real || esquema.tipos[c.en].p?.includes(real)) Object.assign(salida, proyectar(c.campos, valor, esquema.tipos[real] ? real : c.en, esquema)); continue; } if (c.campo === '__typename') { salida.__typename = real; continue; } const f = (esquema.tipos[real] || esquema.tipos[nombreTipo]).f[c.campo]; const v = valor[c.campo]; if ((v === undefined || v === null) && f[0].endsWith('!')) throw new Error(`Al simulado le falta ${real}.${c.campo}.`); salida[c.alias] = c.campos ? proyectar(c.campos, v, pelar(f[0]), esquema) : v ?? null; }
  return salida;
}
