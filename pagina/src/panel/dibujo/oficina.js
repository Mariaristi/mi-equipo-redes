// La oficina: una maqueta isométrica dibujada en SVG. Todo lo que cambia sale de los datos reales:
// piso iluminado = tiene algo entre manos; burbujas = comentarios; sobres = piezas que esperan tu OK; barras = tus vistas.
const U = 74; const C = Math.sqrt(3) / 2; const OX = 508; const OY = 150; const PASO = 2.24;
const P = (x, y, z = 0) => [OX + (x - y) * C * U, OY + (x + y) * 0.5 * U - z * U];
const n1 = (v) => Math.round(v * 10) / 10;
const pts = (ps) => ps.map((p) => P(...p).map(n1).join(',')).join(' ');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mezcla = (a, b, t) => { const x = rgb(a); const y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };

export const PALETA = {
  dia: { noche: false, base: ['#FFF4F8', '#F7DDE7', '#EECBD9'], muro: ['#FFF7FA', '#FBE9F0', '#FFFFFF'], corte: '#F4A6C4', piso: '#FFFCFD', tinte: 0.2, madera: ['#EBC3A2', '#D6A683', '#BF8D6A'], blanco: ['#FFFFFF', '#F6E9EF', '#E6D3DC'], oscuro: ['#573A4A', '#412937', '#301D28'], cielo: ['#CDE7F7', '#FDF1F6'], letra: '#2A1722', letraOp: 0.42, planta: ['#58AE79', '#3F9262', '#7BC596'], luz: '#FFDD85', luzOp: 0.46, sombra: '#2A1722', sombraOp: 0.14, pantalla: '#35202D', apagar: 0 },
  noche: { noche: true, base: ['#331F2B', '#281722', '#1E111A'], muro: ['#4A3040', '#3A2432', '#5B3F50'], corte: '#C98DA9', piso: '#3A2432', tinte: 0.24, madera: ['#8E6A54', '#6F5141', '#563E33'], blanco: ['#E3CFD8', '#B79FAB', '#947C88'], oscuro: ['#25151F', '#1C0F17', '#140A10'], cielo: ['#1B1836', '#4A2F5C'], letra: '#FBEAF1', letraOp: 0.46, planta: ['#3C8459', '#2D6946', '#55A274'], luz: '#FFC978', luzOp: 0.6, sombra: '#000000', sombraOp: 0.34, pantalla: '#140A10', apagar: 0.3 },
};

// ————— Trazos básicos —————
const cara = (color, ps, extra = '') => `<polygon points="${pts(ps)}" fill="${color}" stroke="${color}" stroke-width=".7" stroke-linejoin="round"${extra}/>`;
const caja = (x, y, z, w, d, a, [arriba, izq, der]) => cara(izq, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + a], [x, y + d, z + a]]) + cara(der, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + a], [x + w, y, z + a]]) + cara(arriba, [[x, y, z + a], [x + w, y, z + a], [x + w, y + d, z + a], [x, y + d, z + a]]);
// Dibujar "pegado" a una superficie: en la pared del fondo (y fija), en la pared izquierda (x fija) o en el piso.
const enFondo = (x, y, z, dentro) => { const [a, b] = P(x, y, z); return `<g transform="matrix(${n1(C * 100) / 100} .5 0 1 ${n1(a)} ${n1(b)})">${dentro}</g>`; };
const enIzquierda = (x, y, z, dentro) => { const [a, b] = P(x, y, z); return `<g transform="matrix(${n1(C * 100) / 100} -.5 0 1 ${n1(a)} ${n1(b)})">${dentro}</g>`; };
// Letras acostadas en el piso que se leen subiendo hacia la derecha
const enBorde = (x, y, dentro) => { const [a, b] = P(x, y); return `<g transform="matrix(${n1(C * 100) / 100} -.5 ${n1(C * 100) / 100} .5 ${n1(a)} ${n1(b)})">${dentro}</g>`; };
const enPiso = (x, y, z, dentro) => { const [a, b] = P(x, y, z); return `<g transform="matrix(${n1(C * 100) / 100} .5 -${n1(C * 100) / 100} .5 ${n1(a)} ${n1(b)})">${dentro}</g>`; };
const r = (x, y, w, a, color, rx = 2, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${a}" rx="${rx}" fill="${color}"${extra}/>`;
const cilindro = (x, y, z, radio, alto, [arriba, izq, der]) => { const [a, b] = P(x, y, z); const rx = radio * U * 1.225; const ry = radio * U * 0.707; const t = alto * U; return `<path d="M${n1(a - rx)} ${n1(b - t)}V${n1(b)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(a + rx)} ${n1(b)}V${n1(b - t)}Z" fill="${izq}"/><path d="M${n1(a)} ${n1(b - t)}V${n1(b + ry)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(a + rx)} ${n1(b)}V${n1(b - t)}Z" fill="${der}"/><ellipse cx="${n1(a)}" cy="${n1(b - t)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${arriba}"/>`; };

// ————— Personas: muñecos de madera, cada quien con su seña —————
const PIEL = { abril: '#E8B58C', simon: '#8A5A3C', greta: '#F0CBA8', tomas: '#D9A27A', vera: '#C68A5E', luna: '#F3D0B2', pipe: '#6E442C', julia: '#EBC09A', iris: '#B47A52', olmo: '#E0AE86', tu: '#EBC19C' };
const TINTA = '#24140E';
const pelo = {
  abril: { detras: '<path d="M-10.800 3.500C-13-13.500 13-13.500 10.800 3.500Q8 6.500 5.500 4H-5.500Q-8 6.500-10.800 3.500Z" fill="#6B3F22"/>', delante: '<path d="M-9.600-1.500C-9-12.500 9-12.500 9.600-1.500C6-3 3-6.500-1-7.500C-3-4.500-6.500-2.200-9.600-1.500Z" fill="#7C4B2A"/>' },
  simon: { detras: '', delante: '<path d="M-9.500-1C-11.500-8-6-12.500 0-12.300 6-12.500 11.500-8 9.500-1 8-4.500 5-5.800 0-5.800-5-5.800-8-4.500-9.500-1Z" fill="#1F1714"/><path d="M-10.300-.5C-11.500-15 11.500-15 10.300-.5" fill="none" stroke="#F7F9F7" stroke-width="2"/><rect x="-12.300" y="-3.500" width="4.300" height="7.500" rx="2" fill="#2E7DBF"/><rect x="8" y="-3.500" width="4.300" height="7.500" rx="2" fill="#2E7DBF"/>' },
  greta: { detras: '<path d="M-10.500 1C-12-13 12-13 10.500 1Z" fill="#20242A"/>', delante: '<path d="M-9.700.500C-10.500-12.500 10.500-12.500 9.700.500L8.600-3.300H-8.600Z" fill="#2C323A"/><g fill="none" stroke="#D94F73" stroke-width="1.300"><circle cx="-3.700" cy=".6" r="2.900"/><circle cx="3.700" cy=".6" r="2.900"/><path d="M-.8.300h1.600"/></g>' },
  tomas: { detras: '', delante: '<path d="M-9.600-1.500C-12-6-9-12-4-10.800-2-14 4-13.500 5-10.800 10-11.500 11.500-5.500 9.600-1.500 7.500-3 6-5.500 3.500-5.800 0-4.500-5.500-6-9.600-1.500Z" fill="#8C5A2E"/><path d="M8 -6.500 14 -10.500" stroke="#F2B632" stroke-width="2.200" stroke-linecap="round"/><path d="M14 -10.500l1.600-1.100" stroke="#24140E" stroke-width="1.600" stroke-linecap="round"/>' },
  vera: { detras: '<path d="M-10 4.500C-12-10 12-10 10 4.500Q7 6 6 2H-6Q-7 6-10 4.500Z" fill="#2B1A33"/>', delante: '<path d="M-9.500-2C-8-6 8-6 9.500-2 6-3.800-6-3.800-9.500-2Z" fill="#3A2445"/><path d="M-12-5.500C-12-13 6-15.500 11-9.500 13.500-6-1-3-12-5.500Z" fill="#7A5CCB"/><circle cx="-.5" cy="-13" r="1.300" fill="#7A5CCB"/>' },
  luna: { detras: '<circle cx="-8.500" cy="-9" r="4.300" fill="#4A2A3A"/><circle cx="8.500" cy="-9" r="4.300" fill="#4A2A3A"/>', delante: '<path d="M-9.600-.5C-11-12.500 11-12.500 9.600-.5 8.500-4 5-6.200 0-6.200-5-6.200-8.500-4-9.600-.5Z" fill="#5B3648"/><circle cx="-8.500" cy="-9" r="1.200" fill="#EE8DB4"/><circle cx="8.500" cy="-9" r="1.200" fill="#EE8DB4"/>' },
  pipe: { detras: '', delante: '<path d="M-9.800-2.500C-10.500-13 10.500-13 9.800-2.500 5-4.500-5-4.500-9.800-2.500Z" fill="#35A06B"/><path d="M-9.800-3C-5-6 5-6 9.800-3 13-2 14 .5 12.500.8 8-2-4-3.500-9.800-1.800Z" fill="#26804F"/>' },
  julia: { detras: '<path d="M-10.500 9C-13-13.500 13-13.500 10.500 9 8.500 11 6.500 9 6 5H-6C-6.500 9-8.500 11-10.500 9Z" fill="#B98A4A"/>', delante: '<path d="M-9.600.500C-10.500-12 10.500-12 9.600.500 8-3 6-6.500 2-7.500-1-4-6-3-9.600.500Z" fill="#CFA05D"/>' },
  iris: { detras: '<path d="M4-9C12-16 18-6 13 3 12 5.500 9.500 4 10 1 11-4 8-6 4-6Z" fill="#17120F"/>', delante: '<path d="M-9.600-1C-11-12.500 11-12.500 9.600-1 7-5 3-7-1-7-5-6.500-8-4.500-9.600-1Z" fill="#241B16"/><circle cx="6.600" cy="-8.700" r="1.700" fill="#1D9C97"/>' },
  tu: { detras: '', delante: '<circle cy="-13.800" r="3" fill="#fff"/><circle cx="1" cy="-13.500" r="2.300" fill="#FCE3EC"/><path d="M-10-2.600C-11.500-14 11.500-14 10-2.600 5-4.800-5-4.800-10-2.600Z" fill="#EC5594"/><path d="M-10.700-1.600C-10.700-5-5-6.300 0-6.300 5-6.300 10.700-5 10.700-1.600Q10.600-.4 9.400-.7 5-2.300 0-2.300-5-2.300-9.400-.7-10.600-.4-10.700-1.600Z" fill="#F9A9C8"/>' },
  olmo: { detras: '', delante: '<path d="M-9.300 0C-9.500 9.500-4.500 12.500 0 12.500 4.500 12.500 9.500 9.500 9.300 0 8 3.500 5 4 3.200 3.600 1.500 2.800-1.500 2.800-3.200 3.600-5 4-8 3.500-9.300 0Z" fill="#7A4E2A"/><path d="M-2.200 6.300Q0 7.600 2.200 6.300" fill="none" stroke="#24140E" stroke-width="1" stroke-linecap="round"/>' },
};
const rostro = (id) => `<circle r="9.600" fill="${PIEL[id]}"/><path d="M0-9.600A9.600 9.600 0 0 1 3 9.100 13 13 0 0 0 0-9.600Z" fill="#7A3A12" opacity=".13"/><ellipse class="ojo" cx="-3.500" cy=".7" rx="1.100" ry="1.350" fill="${TINTA}"/><ellipse class="ojo" cx="3.500" cy=".7" rx="1.100" ry="1.350" fill="${TINTA}"/>${id === 'olmo' ? '' : `<path d="M-2.300 4.300Q0 6.200 2.300 4.300" fill="none" stroke="${TINTA}" stroke-width="1.050" stroke-linecap="round"/>`}<circle cx="-5.800" cy="3.400" r="1.400" fill="#E4572E" opacity=".25"/><circle cx="5.800" cy="3.400" r="1.400" fill="#E4572E" opacity=".25"/>`;
const cabezaSvg = (id) => `${pelo[id].detras}${rostro(id)}${pelo[id].delante}`;
export function cabeza(id, tam = 26) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-15 -15.500 30 29'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('class', 'cabeza'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = cabezaSvg(id); return s; }

const PRENDA = { tu: '<path d="M-3-23v7M3-23v7" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/><path d="M-6-4.500 -4-10H4L6-4.500Z" fill="#C93A77" opacity=".55"/>', julia: '<path d="M-4.300-24 0-16.500 4.300-24Z" fill="#fff"/><path d="M-1-20h2l.7 5.500L0-12.500-1.700-14.500Z" fill="#EC5594"/>', tomas: '<path d="M-6.500-12h13" stroke="#fff" stroke-width="2.600" opacity=".55"/>', abril: '<rect x="-5.800" y="-20" width="11.600" height="14" rx="1.600" fill="#fff"/><rect x="-2.400" y="-21.400" width="4.800" height="2.800" rx="1" fill="#5B3348"/><path d="M-3.300-15.500h6.600M-3.300-12.700h6.600M-3.300-9.900h4" stroke="#E5A91F" stroke-width="1.300" stroke-linecap="round"/>', olmo: '<path d="M-4.500-25.500Q-7.500-15-6-7M4.500-25.500Q7.500-13 6-3.500" fill="none" stroke="#F2B632" stroke-width="2.200" stroke-linecap="round"/>', iris: '<path d="M-4-9v-4M0-9v-8M4-9v-6" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>', luna: '<path d="M2.500-18.500a4 4 0 1 0 1.500 6.500 5 5 0 0 1-1.500-6.500Z" fill="#fff"/>', pipe: '<path d="M-4.500-18h9v6h-5l-2.500 2.500V-12h-1.500Z" fill="#fff"/>', greta: '<path d="M-2.500-18v7l6-3.500Z" fill="#fff"/>', vera: '<path d="M-5-15h10M-5-11h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', simon: '<circle cy="-14.500" r="4.300" fill="none" stroke="#fff" stroke-width="1.500"/><circle cy="-14.500" r="1.300" fill="#fff"/>' };
const mano = (id, x, y) => `<circle cx="${x}" cy="${y}" r="2.900" fill="${PIEL[id]}"/>`;
const EN_MANO = {
  abril: mano('abril', -6.4, -11.5) + mano('abril', 6.4, -11.5),
  greta: `<g transform="rotate(8 10 -14)"><rect x="5.500" y="-21" width="10" height="12.500" rx="1.300" fill="#fff"/><path d="M8-17.500h5M8-14.800h5M8-12.100h3" stroke="#D94F73" stroke-width="1.100" stroke-linecap="round"/></g>${mano('greta', 8.6, -9.6)}${mano('greta', -9.4, -9)}`,
  vera: `<g fill="none" stroke="#7A5CCB" stroke-width="1.500"><path d="M11.200-13.200 15.800-24.500M14.400-13.200 9.800-24.500" stroke="#F6E9EF" stroke-width="1.900" stroke-linecap="round"/><circle cx="9.800" cy="-10.800" r="2.300"/><circle cx="15.800" cy="-10.800" r="2.300"/></g>${mano('vera', 9.4, -10.2)}${mano('vera', -9.4, -9)}`,
  luna: `<rect x="8.200" y="-27" width="8" height="14" rx="1.800" fill="#3A1F2D"/><rect x="9.400" y="-25.700" width="5.600" height="10.400" rx=".8" fill="#EC5594"/>${mano('luna', 10.8, -12.6)}${mano('luna', -9.4, -9)}`,
  pipe: `${mano('pipe', 13, -25)}<path d="M9-17.500 12.400-23.500" stroke="#2C8659" stroke-width="4.200" stroke-linecap="round"/>${mano('pipe', -9.4, -9)}`,
  olmo: mano('olmo', -9.4, -9) + mano('olmo', 9.4, -9),
  tu: mano('tu', -9.4, -9) + mano('tu', 9.4, -9),
};
const GRANDE = 1.42;
function muneco(x, y, a, p, z = 0, sinSombra = false, escala = GRANDE) {
  const [fx, fy] = P(x, y, z); const c = p.apagar ? mezcla(a.color, '#190D14', 0.12) : a.color;
  return `<g transform="translate(${n1(fx)} ${n1(fy)})${escala === 1 ? '' : ` scale(${escala})`}">${sinSombra ? '' : `<ellipse rx="13" ry="6.200" fill="${p.sombra}" opacity="${p.sombraOp + 0.06}"/>`}<g class="muneco m-${a.id}${a.trabaja ? ' trabaja' : ''}"><path d="M-10-1.500C-10.500-10-8.500-24-5.500-26.500H5.500C8.500-24 10.500-10 10-1.500 7 2.300-7 2.300-10-1.500Z" fill="${c}"/><path d="M1.500-26.500H5.500C8.500-24 10.500-10 10-1.500 8.500.300 5.500 1.200 2 1.400 5-7 4.500-19 1.500-26.500Z" fill="#2A1722" opacity=".17"/>${PRENDA[a.id]}${EN_MANO[a.id] || ''}<g class="cabeza-m" transform="translate(0 -33.500)">${cabezaSvg(a.id)}</g></g></g>`;
}

// El mismo muñeco, suelto, para usarlo en las historias
export const AGENTES_COLOR = { abril: '#E5A91F', simon: '#2E7DBF', greta: '#D94F73', tomas: '#F0682C', vera: '#7A5CCB', luna: '#EE8DB4', pipe: '#35A06B', julia: '#27597F', iris: '#1D9C97', olmo: '#97683C' };
const TU = { id: 'tu', color: '#EC5594' };
export function munecoSuelto(id, noche) { const p = PALETA[noche ? 'noche' : 'dia']; const [x, y] = P(0, 0); return `<g transform="translate(${-n1(x)} ${-n1(y)})">${muneco(0, 0, { id, color: AGENTES_COLOR[id] }, { ...p, apagar: 0 }, 0, false, 1)}</g>`; }

// ————— Muebles —————
const mesa = (x, y, w, d, p, alto = 0.36) => { const m = p.madera; const pata = (a, b) => caja(a, b, 0, 0.07, 0.07, alto - 0.05, m.map((c) => mezcla(c, '#24140E', 0.25))); return pata(x + 0.05, y + 0.05) + pata(x + w - 0.12, y + 0.05) + pata(x + 0.05, y + d - 0.12) + pata(x + w - 0.12, y + d - 0.12) + caja(x, y, alto - 0.05, w, d, 0.06, m); };
// Pantalla parada, mirando hacia el frente (y crece). "dentro" se dibuja en píxeles de 0..w*U por 0..a*U
const monitor = (x, y, z, w, a, p, dentro = '', encendida = true) => `${caja(x + w / 2 - 0.06, y - 0.02, z, 0.12, 0.09, 0.1, p.oscuro)}${caja(x, y, z + 0.08, w, 0.05, a, p.oscuro)}${enFondo(x, y + 0.055, z + 0.08 + a, r(2.500, 2.500, n1(w * U - 5), n1(a * U - 5), encendida ? p.pantalla : p.oscuro[2], 1.500) + dentro)}`;
const portatil = (x, y, z, p, color) => caja(x, y, z, 0.34, 0.24, 0.02, p.blanco) + caja(x, y - 0.02, z, 0.34, 0.025, 0.23, p.oscuro) + enFondo(x, y + 0.008, z + 0.23, r(2, 2, 21, 13, mezcla(color, '#FFFFFF', p.noche ? 0.15 : 0.35), 1));
const planta = (x, y, p, e = 1) => { const [a, b] = P(x, y); const [c1, c2, c3] = p.planta; return `<g transform="translate(${n1(a)} ${n1(b)}) scale(${e})"><ellipse rx="9" ry="4.300" fill="${p.sombra}" opacity="${p.sombraOp}"/><path d="M-6.500-9H6.500L5-0C3 1.500-3 1.500-5 0Z" fill="${p.madera[1]}"/><path d="M0-9C-3-20-13-22-15-21-14-14-8-9 0-9Z" fill="${c2}"/><path d="M0-9C3-22 13-25 16-23 15-15 9-9 0-9Z" fill="${c1}"/><path d="M0-9C-5-22-2-32 1-34 5-30 5-20 0-9Z" fill="${c3}"/></g>`; };
const pila = (x, y, z, cuantas, p, color) => { let t = ''; for (let i = 0; i < Math.min(cuantas, 9); i++) t += caja(x + (i % 3) * 0.012, y - (i % 2) * 0.014, z + i * 0.035, 0.26, 0.2, 0.03, i % 3 === 1 && color ? [mezcla(color, '#FFFFFF', 0.25), color, mezcla(color, '#2A1722', 0.25)] : p.blanco); return t; };
const cubo = (x, y, z, l, color, p) => caja(x, y, z, l, l, l, [mezcla(color, '#FFFFFF', p.noche ? 0.05 : 0.28), color, mezcla(color, '#2A1722', 0.28)]);

// ————— Las doce salas —————
// Van en el orden en que se hace un video y forman una ese: la línea rosada del piso pasa por todas.
// Cada una recibe su esquina (x, y), la paleta, a su agente y los datos.
const hueco = (x, y, w, a, p, rx = 1.5) => r(x, y, w, a, p.noche ? '#573A4A' : '#F8E3EB', rx);
const claro = (c, p) => [mezcla(c, '#FFFFFF', p.noche ? 0.02 : 0.24), mezcla(c, '#2A1722', p.noche ? 0.25 : 0.04), mezcla(c, '#2A1722', p.noche ? 0.42 : 0.22)];
const ventana = (x, y, p) => enIzquierda(x + 0.085, y + 0.78, 1.14, `<rect x="-2.500" y="-2.500" width="47" height="45" rx="3" fill="${p.muro[2]}"/><rect width="42" height="40" rx="1.500" fill="${p.cielo[0]}"/><path d="M4 13a4 4 0 0 1 7-2.500 5 5 0 0 1 9 1.500 3.500 3.500 0 0 1-1 6.900H7.500A3.500 3.500 0 0 1 4 13Z" fill="#fff" opacity="${p.noche ? 0.12 : 0.9}"/><path d="M21 0V40M0 20H42" stroke="${p.muro[2]}" stroke-width="2.400"/>`);
const marco = (w, h, p) => `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="2.600" fill="none" stroke="${p.noche ? '#6B4D5C' : '#E9C3D3'}" stroke-width="1.200"/>`;
const SALAS = [
  { id: 'radar', agente: 'simon', nombre: 'Radar', c: 0, f: 0, vista: 'radar', dibujar: (x, y, p, a, d) => {
    let puntos = ''; for (let i = 0; i < Math.min(9, d.radar); i++) { const ang = i * 2.4 + 0.6; const rad = 8 + ((i * 7) % 20); puntos += `<circle cx="${n1(Math.cos(ang) * rad)}" cy="${n1(Math.sin(ang) * rad)}" r="2" fill="${i < 3 ? '#FF77AE' : '#F9C6DA'}"/>`; }
    return enFondo(x + 0.62, y + 0.085, 1.25, `<g transform="translate(45 40) scale(1.18)"><circle r="34" fill="${p.pantalla}"/><circle r="31" fill="none" stroke="#A8557C" stroke-width="1"/><circle r="20" fill="none" stroke="#A8557C" stroke-width=".8"/><circle r="9.500" fill="none" stroke="#A8557C" stroke-width=".8"/><path d="M-31 0H31M0-31V31" stroke="#A8557C" stroke-width=".7"/><g class="barrido"><path d="M0 0 31 0A31 31 0 0 0 21.900-21.900Z" fill="#F7A8C8" opacity=".34"/><path d="M0 0H31" stroke="#FDE0EC" stroke-width="1.400"/></g>${puntos}</g>`)
      + ventana(x, y + 0.02, p) + enIzquierda(x + 0.085, y + 1.62, 1.08, r(0, 0, 28, 36, p.blanco[0], 1.5) + r(4, 5, 20, 3, '#2E7DBF', 1) + r(4, 12, 15, 2, p.blanco[2], 1) + r(4, 17, 19, 2, p.blanco[2], 1) + r(4, 22, 12, 2, p.blanco[2], 1) + r(4, 27, 17, 2, p.blanco[2], 1))
      + muneco(x + 0.92, y + 0.78, a, p) + mesa(x + 0.5, y + 1.0, 1.1, 0.44, p) + portatil(x + 1.14, y + 1.1, 0.37, p, a.color) + pila(x + 0.56, y + 1.12, 0.37, 2, p) + planta(x + 0.3, y + 1.42, p, 0.86); } },
  { id: 'referentes', agente: 'greta', nombre: 'Referentes', c: 1, f: 0, vista: 'referentes', dibujar: (x, y, p, a, d) => {
    let tiras = ''; for (let i = 0; i < 5; i++) tiras += i < d.referencias ? r(5 + i * 19.6, 54, 16.5, 11, ['#D94F73', '#F2B632', '#2E7DBF', '#35A06B', '#7A5CCB'][i], 1.5) : r(5 + i * 19.6, 54, 16.5, 11, mezcla(p.pantalla, '#FFFFFF', 0.12), 1.5);
    return enFondo(x + 0.28, y + 0.085, 1.25, r(0, 0, 107, 71, p.pantalla, 3) + r(4, 4, 99, 46, mezcla(a.color, p.pantalla, 0.3), 2) + '<circle cx="53.500" cy="27" r="13" fill="#fff"/><path d="M49.500 20.500v13l11-6.500Z" fill="#D94F73"/>' + tiras)
      + cilindro(x + 0.42, y + 1.12, 0, 0.21, 0.2, claro(a.color, p)) + cilindro(x + 1.62, y + 0.74, 0, 0.17, 0.2, claro('#F2B632', p)) + muneco(x + 1.02, y + 1.12, a, p); } },
  { id: 'estadisticas', agente: 'iris', nombre: 'Estadísticas', c: 2, f: 0, vista: 'estadisticas', dibujar: (x, y, p, a, d) => {
    const v = d.vistas.slice(-7); const max = Math.max(1, ...v); const VACIAS = [18, 25, 22, 32, 28, 38, 45]; let barras = '';
    for (let i = 0; i < 7; i++) { const alto = v[i] === undefined ? 0 : 7 + (v[i] / max) * 42; const px = 9 + i * 13.4; barras += alto ? r(px, n1(61 - alto), 9.5, n1(alto), v[i] === max ? '#EC5594' : a.color, 1.8) : hueco(px, 61 - VACIAS[i], 9.5, VACIAS[i], p, 1.8); }
    return enFondo(x + 0.28, y + 0.085, 1.25, r(0, 0, 107, 71, p.blanco[0], 3) + marco(107, 71, p) + `<path d="M6 62.500H101" stroke="${p.oscuro[0]}" stroke-width="1.600" stroke-linecap="round"/>${barras}`)
      + muneco(x + 0.92, y + 0.78, a, p) + mesa(x + 0.5, y + 1.0, 1.1, 0.44, p) + portatil(x + 1.14, y + 1.1, 0.37, p, a.color) + cubo(x + 0.58, y + 1.12, 0.37, 0.17, '#1D9C97', p) + cubo(x + 0.6, y + 1.14, 0.54, 0.12, '#EC5594', p) + planta(x + 0.3, y + 1.42, p, 0.8); } },
  { id: 'direccion', agente: 'abril', nombre: 'Dirección', c: 3, f: 0, vista: 'calendario', dibujar: (x, y, p, a, d) => {
    let dias = ''; for (let i = 0; i < 7; i++) { const px = 5.5 + i * 13.9; dias += r(px + 2.5, 17, 7, 2.4, p.blanco[2], 1) + (d.semana[i] > 0 ? r(px, 23, 12, 19, d.semana[i] > 1 ? '#EC5594' : a.color, 2) : hueco(px, 23, 12, 19, p, 2)) + (d.semana[i] > 2 ? r(px, 45, 12, 19, a.color, 2) : hueco(px, 45, 12, 19, p, 2)); }
    return enFondo(x + 0.28, y + 0.085, 1.25, r(0, 0, 107, 71, p.blanco[0], 3) + marco(107, 71, p) + `<path d="M0 3a3 3 0 0 1 3-3H104a3 3 0 0 1 3 3V12H0Z" fill="${a.color}"/>` + r(6, 4.5, 30, 3.4, '#fff', 1.7) + dias)
      + cilindro(x + 1.2, y + 1.1, 0, 0.09, 0.32, p.oscuro) + cilindro(x + 1.2, y + 1.1, 0.32, 0.38, 0.05, p.madera) + pila(x + 1.14, y + 0.98, 0.38, 2, p, a.color) + muneco(x + 0.56, y + 1.08, a, p); } },

  { id: 'estilo', agente: 'olmo', nombre: 'Mi estilo', c: 3, f: 1, vista: 'estilo', dibujar: (x, y, p, a, d) => {
    const COLORES = ['#F0682C', '#F2B632', '#35A06B', '#1D9C97', '#2E7DBF', '#7A5CCB', '#D94F73', '#EE8DB4', '#97683C', '#27597F']; let m = '';
    for (let i = 0; i < 10; i++) { const px = 3 + (i % 5) * 14.6; const py = 3 + Math.floor(i / 5) * 21; m += r(px, py, 13, 19, i < d.estilo ? COLORES[i] : p.blanco[0], 1.8) + r(px + 4, py + 7.5, 5, 2.2, i < d.estilo ? '#fff' : p.blanco[2], 1.1); }
    return caja(x + 0.2, y + 0.46, 0, 1.04, 0.34, 0.62, [p.madera[0], p.blanco[1], p.blanco[2]]) + enFondo(x + 0.2, y + 0.805, 0.6, m) + pila(x + 0.28, y + 0.52, 0.62, 3, p, a.color) + cubo(x + 0.86, y + 0.54, 0.62, 0.15, '#EC5594', p)
      + caja(x + 1.34, y + 0.5, 0, 0.42, 0.05, 1.0, p.madera) + enFondo(x + 1.34, y + 0.555, 0.97, r(2.5, 2.5, 26, 66, p.noche ? '#3C6A74' : '#CDE6EE', 2) + '<path d="M8 30 21 8M8 52 23 26" stroke="#fff" stroke-width="2.800" stroke-linecap="round" opacity=".75"/>')
      + planta(x + 1.74, y + 1.02, p, 0.86) + muneco(x + 0.5, y + 1.36, a, p); } },
  { id: 'guiones', agente: 'tomas', nombre: 'Guiones', c: 2, f: 1, vista: 'guiones', dibujar: (x, y, p, a, d) => {
    let libros = ''; const L = ['#F0682C', '#27597F', '#F2B632', '#35A06B', '#D94F73', '#7A5CCB', '#1D9C97', '#97683C']; for (let e = 0; e < 2; e++) { let px = 4; for (let i = 0; i < 9; i++) { const w = 5 + ((i * 3 + e) % 4); const t = 15 + ((i * 5 + e * 3) % 6); if (px + w > 78) break; libros += r(px, 27 + e * 28 - t, w, t, mezcla(L[(i + e * 3) % 8], p.noche ? '#190D14' : '#FFFFFF', p.noche ? 0.25 : 0.1), 1); px += w + 1.5; } libros += r(2, 27 + e * 28, 77, 2.6, p.madera[2], 1); }
    return caja(x + 0.1, y + 0.46, 0, 0.2, 1.1, 0.8, p.madera) + enIzquierda(x + 0.305, y + 1.56, 0.78, r(2, 2, 77.4, 56, mezcla(p.madera[2], '#24140E', 0.28), 1) + libros)
      + muneco(x + 1.14, y + 0.72, a, p) + mesa(x + 0.7, y + 0.96, 1.1, 0.46, p) + pila(x + 1.48, y + 1.08, 0.37, 1 + d.guiones * 2, p, a.color) + caja(x + 0.88, y + 1.04, 0.37, 0.36, 0.26, 0.09, claro('#EC5594', p)) + caja(x + 0.94, y + 1.03, 0.46, 0.24, 0.04, 0.17, p.blanco); } },
  { id: 'set', agente: null, nombre: 'Tu set', c: 1, f: 1, vista: 'set', dibujar: (x, y, p, a, d) => {
    const [ax, ay] = P(x + 0.74, y + 1.0, 0); const [cx, cy] = P(x + 1.6, y + 1.06, 0); const vivo = d.grabar > 0; const t = 0.94;
    return cara(p.noche ? '#A83F6D' : '#F48BB4', [[x + 0.12, y + 0.42, t], [x + 0.12, y + 1.54, t], [x + 0.12, y + 1.54, 0.12], [x + 0.12, y + 0.42, 0.12]]) + cara(p.noche ? '#BB4C7D' : '#F79FC1', [[x + 0.12, y + 0.42, 0.12], [x + 0.12, y + 1.54, 0.12], [x + 0.32, y + 1.54, 0.012], [x + 0.32, y + 0.42, 0.012]]) + cara(p.noche ? '#C65A89' : '#F9B3CE', [[x + 0.32, y + 0.42, 0.012], [x + 0.32, y + 1.54, 0.012], [x + 1.24, y + 1.54, 0.012], [x + 1.24, y + 0.42, 0.012]])
      + `<g transform="translate(${n1(ax)} ${n1(ay)}) scale(1.15)"><ellipse rx="12" ry="5.800" fill="#2A1722" opacity=".2"/><path d="M-6-14-8.500 0M6-14 8.500 0M0-13V2.500" stroke="${p.oscuro[1]}" stroke-width="2.200" stroke-linecap="round"/><ellipse cy="-14.500" rx="10.500" ry="5" fill="${p.blanco[2]}"/><ellipse cy="-16.500" rx="10.500" ry="5" fill="${p.blanco[0]}"/></g>` + muneco(x + 0.74, y + 1.0, TU, p, 0.25, true)
      + `<g transform="translate(${n1(cx)} ${n1(cy)}) scale(1.16)"><ellipse rx="13" ry="6" fill="${p.sombra}" opacity="${p.sombraOp}"/><path d="M0-38-10 1M0-38 10 1M0-38 1 5" stroke="${p.oscuro[0]}" stroke-width="2" stroke-linecap="round"/><circle cy="-49" r="16" fill="none" stroke="${vivo ? '#FFE9B8' : p.blanco[0]}" stroke-width="4.500" class="${vivo ? 'aro' : ''}"/><circle cy="-49" r="18.300" fill="none" stroke="${p.oscuro[0]}" stroke-width=".8" opacity=".3"/><rect x="-5.500" y="-59" width="11" height="20" rx="2.200" fill="${p.oscuro[1]}"/><rect x="-4" y="-57" width="8" height="15" rx="1" fill="${vivo ? '#EC5594' : '#6B4D5C'}"/></g>`; } },
  { id: 'edicion', agente: 'vera', nombre: 'Edición', c: 0, f: 1, vista: 'edicion', dibujar: (x, y, p, a) => {
    const linea = ['#7A5CCB', '#F2B632', '#35A06B', '#D94F73']; let t = ''; for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) t += r(5 + i * 15 + (f % 2) * 3, 8 + f * 7, 12.5 - ((i * f) % 5), 5, linea[(f + i) % 4], 1);
    let cuadros = ''; for (let i = 0; i < 6; i++) cuadros += r((i % 3) * 27, Math.floor(i / 3) * 30, 23, 26, p.blanco[0], 2) + r((i % 3) * 27 + 3, Math.floor(i / 3) * 30 + 3, 17, 14, mezcla(['#7A5CCB', '#F9B3CE', '#F2B632', '#CDE6EE', '#EE8DB4', '#BFE3CC'][i], '#FFFFFF', p.noche ? 0 : 0.2), 1.5) + r((i % 3) * 27 + 3, Math.floor(i / 3) * 30 + 20, 12, 2.2, p.blanco[2], 1);
    return enIzquierda(x + 0.085, y + 1.3, 1.2, cuadros)
      + mesa(x + 0.36, y + 0.44, 1.38, 0.46, p) + monitor(x + 0.42, y + 0.56, 0.37, 0.6, 0.48, p, `${r(5, 5, 14, 26, mezcla(a.color, '#FFFFFF', 0.25), 1.5)}<path d="M10 14v8l6-4Z" fill="#fff"/>${r(23, 7, 16, 3.4, '#9A6F84', 1)}${r(23, 14, 11, 3.4, '#9A6F84', 1)}${r(23, 21, 14, 3.4, '#9A6F84', 1)}`) + monitor(x + 1.08, y + 0.56, 0.37, 0.66, 0.48, p, `${t}<path class="aguja" d="M20 4V36" stroke="#fff" stroke-width="1.400"/>`)
      + muneco(x + 1.0, y + 1.2, a, p) + planta(x + 0.42, y + 1.3, p, 0.82); } },

  { id: 'salida', agente: null, nombre: 'Tu OK', c: 0, f: 2, vista: 'salida', dibujar: (x, y, p, a, d) => {
    const n = Math.min(d.aprobar, 8); let sobres = ''; for (let i = 0; i < n; i++) sobres += caja(x + 0.72 + (i % 2) * 0.03, y + 0.78 - (i % 3) * 0.02, 0.5 + i * 0.045, 0.4, 0.28, 0.038, p.blanco);
    const [sx, sy] = P(x + 1.5, y + 0.92, 0.5); const rosado = ['#F58AB5', '#EC5594', '#BD2D6B'];
    return enIzquierda(x + 0.085, y + 1.36, 1.2, `<circle cx="40" cy="36" r="31" fill="${p.noche ? '#6B2F4C' : '#FFFFFF'}"/><circle cx="40" cy="36" r="31" fill="none" stroke="#EC5594" stroke-width="4"/><path d="M26 37 36 47 55 26" fill="none" stroke="#EC5594" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`)
      + muneco(x + 1.02, y + 0.4, TU, p) + caja(x + 0.56, y + 0.62, 0, 1.24, 0.56, 0.5, p.blanco) + enFondo(x + 0.56, y + 1.185, 0.42, `<text x="8" y="20" style="font-family:var(--fuente-panel),'Segoe UI',sans-serif" font-size="16.500" font-weight="650" fill="${p.oscuro[1]}">${d.aprobar ? `${Math.min(d.aprobar, 99)} por ver` : 'Al día'}</text>`) + sobres + (n ? enPiso(x + 0.74 + ((n - 1) % 2) * 0.03, y + 0.8 - ((n - 1) % 3) * 0.02, 0.5 + n * 0.045, '<path d="M2 1 14 10 27 1" fill="none" stroke="#D9B6C6" stroke-width="1.600"/>') : '')
      + `<g transform="translate(${n1(sx)} ${n1(sy)})" class="${n ? 'sello' : ''}"><ellipse cy="1" rx="17" ry="8.300" fill="#2A1722" opacity=".2"/><path d="M-15-6V-1A15 7.300 0 0 0 15-1V-6Z" fill="${rosado[2]}"/><ellipse cy="-6" rx="15" ry="7.300" fill="${rosado[1]}"/><path d="M-4-22h8l1.500 15h-11Z" fill="${p.madera[1]}"/><path d="M1-22h3l1.500 15H2Z" fill="${p.madera[2]}"/><ellipse cy="-24" rx="8.500" ry="6.800" fill="${p.madera[0]}"/></g>`; } },
  { id: 'historias', agente: 'luna', nombre: 'Historias', c: 1, f: 2, vista: 'historias', dibujar: (x, y, p, a, d) => {
    const tel = (px, py, alto, color, viva) => { const h = n1(alto * U - 6); return caja(px, py, 0, 0.44, 0.06, alto, p.oscuro) + enFondo(px, py + 0.065, alto, r(2.5, 3, 27, h, viva ? color : mezcla(color, p.noche ? '#25151F' : '#FFFFFF', 0.6), 2.5) + (viva ? r(5, 6, 22, 1.5, '#fff', 0.7) + r(6, n1(h * 0.45), 19, 3.5, '#fff', 1.5) + r(6, n1(h * 0.45 + 6), 12, 3.5, '#fff', 1.5) : r(5, 6, 22, 1.5, '#fff', 0.7) + `<path d="M16 ${n1(h * 0.42)}v14M9 ${n1(h * 0.42 + 7)}h14" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>`)); };
    return tel(x + 0.24, y + 0.66, 0.78, '#EE8DB4', d.historias > 0) + tel(x + 0.78, y + 0.52, 0.94, '#EC5594', d.historias > 1) + tel(x + 1.34, y + 0.62, 0.76, '#7A5CCB', d.historias > 2)
      + cilindro(x + 1.56, y + 1.2, 0, 0.17, 0.2, claro(a.color, p)) + planta(x + 0.34, y + 1.3, p, 0.8) + muneco(x + 0.98, y + 1.24, a, p); } },
  { id: 'linkedin', agente: 'julia', nombre: 'LinkedIn', c: 2, f: 2, vista: 'linkedin', dibujar: (x, y, p, a, d) => {
    let notas = ''; for (let i = 0; i < 6; i++) { const px = 7 + (i % 3) * 29; const py = 6 + Math.floor(i / 3) * 21; notas += i < d.linkedin ? r(px, py, 24, 17, p.blanco[0], 1.5) + r(px + 3, py + 4.5, 16, 2.2, a.color, 1) + r(px + 3, py + 9.5, 12, 2.2, p.blanco[2], 1) + `<circle cx="${px + 12}" cy="${py + 0.5}" r="1.900" fill="#EC5594"/>` : r(px, py, 24, 17, '#fff', 1.5, ' opacity=".34"'); }
    return caja(x + 0.62, y + 0.34, 0, 0.05, 0.05, 1.0, p.oscuro) + caja(x + 1.82, y + 0.34, 0, 0.05, 0.05, 1.0, p.oscuro) + caja(x + 0.56, y + 0.34, 0.38, 1.32, 0.05, 0.68, p.madera) + enFondo(x + 0.56, y + 0.395, 1.06, r(3, 3, 92, 44, mezcla(p.madera[1], '#24140E', 0.1), 1.5) + notas)
      + muneco(x + 0.8, y + 0.84, a, p) + mesa(x + 0.36, y + 1.06, 1.1, 0.42, p) + portatil(x + 1.0, y + 1.16, 0.37, p, a.color) + caja(x + 0.48, y + 1.16, 0.37, 0.18, 0.14, 0.15, claro(a.color, p)); } },
  { id: 'comunidad', agente: 'pipe', nombre: 'Comentarios', c: 3, f: 2, vista: 'comentarios', dibujar: (x, y, p, a, d) => {
    let b = ''; const [bx, by] = P(x + 0.98, y + 0.86, 0.98); const lugar = [[-74, 2], [34, -6], [-92, -28], [40, 23]];
    const globo = (i, dentro, c) => { const [dx, dy] = lugar[i]; return `<g class="burbuja" style="animation-delay:${-i * 0.7}s"><g transform="translate(${n1(bx + dx)} ${n1(by + dy)}) scale(1.2)"><path d="M3 0H27A3.500 3.500 0 0 1 30.500 3.500V13.500A3.500 3.500 0 0 1 27 17H12L6 22.500V17H3A3.500 3.500 0 0 1-.500 13.500V3.500A3.500 3.500 0 0 1 3 0Z" fill="${c}"/>${dentro}</g></g>`; };
    if (!d.comentarios) b = globo(1, `<circle cx="8.500" cy="8.500" r="2" fill="${p.blanco[2]}"/><circle cx="15" cy="8.500" r="2" fill="${p.blanco[2]}"/><circle cx="21.500" cy="8.500" r="2" fill="${p.blanco[2]}"/>`, p.blanco[0]);
    for (let i = 0; i < Math.min(4, d.comentarios); i++) b += globo(i, `<path d="M5 6H24M5 11H${17 + i * 1.5}" stroke="${i % 2 ? '#fff' : a.color}" stroke-width="2" stroke-linecap="round"/>`, i % 2 ? a.color : p.blanco[0]);
    const s = claro(a.color, p);
    return caja(x + 0.3, y + 0.3, 0, 1.3, 0.18, 0.5, s) + caja(x + 0.3, y + 0.48, 0, 1.3, 0.42, 0.25, s) + caja(x + 0.3, y + 0.3, 0, 0.17, 0.6, 0.38, s) + caja(x + 1.46, y + 0.3, 0, 0.17, 0.6, 0.38, s)
      + cilindro(x + 0.38, y + 1.22, 0, 0.15, 0.26, p.madera) + muneco(x + 1.0, y + 1.14, a, p) + b; } },
];
export const salas = SALAS.map(({ id, agente, nombre, vista }) => ({ id, agente, nombre, vista }));

// ————— Armar la maqueta —————
const ALTO = 1.34; const BAJO = 0.15; const FINO = 0.08; const ANCHO = 3 * PASO + 2; const HONDO = 2 * PASO + 2;
export const VISTA = '58 42 1044 716';
const [VX, VY, VW, VH] = VISTA.split(' ').map(Number);
// La línea del piso: entra por el radar, pasa frente a cada sala y termina en los comentarios.
const paso = (c, f, lx, ly) => [c * PASO + lx, f * PASO + ly];
const LINEA = [paso(0, 0, 0.8, 1.74), paso(3, 0, 1.74, 1.74), paso(3, 1, 1.74, 1.74), paso(0, 1, 0.3, 1.74), paso(0, 2, 0.3, 1.74), paso(3, 2, 0.74, 1.74)];
const punto = ([x, y]) => P(x, y).map(n1).join(' ');
const trazo = (ps, radio = 0.36) => ps.map((q, i) => { if (!i) return `M${punto(q)}`; if (i === ps.length - 1) return `L${punto(q)}`; const acerca = (o) => { const l = Math.hypot(o[0] - q[0], o[1] - q[1]); return [q[0] + ((o[0] - q[0]) / l) * radio, q[1] + ((o[1] - q[1]) / l) * radio]; }; return `L${punto(acerca(ps[i - 1]))}Q${punto(q)} ${punto(acerca(ps[i + 1]))}`; }).join('');
export const CAMINO = trazo(LINEA);
// El punto de la línea que queda al frente de cada sala
export function frenteDeSala(id) { const s = SALAS.find((k) => k.id === id); return P(s.c * PASO + 1.02, s.f * PASO + 1.74); }
const quien = (s, equipo) => (s.agente ? equipo.find((e) => e.id === s.agente) || { id: s.agente, color: AGENTES_COLOR[s.agente] } : null);
const pisoDe = (s, p) => mezcla(p.piso, s.agente ? AGENTES_COLOR[s.agente] : '#EC5594', p.tinte);
const plano = (x, y, w, d, color) => cara(color, [[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]]);

export function dibujar({ equipo, datos, noche = false, letras = true, enlaces = true, uid = 'o' }) {
  const p = PALETA[noche ? 'noche' : 'dia']; let luces = ''; let cuerpo = '';
  let suelo = caja(-0.22, -0.22, -0.3, ANCHO + 0.44, HONDO + 0.44, 0.3, p.base);
  for (const s of SALAS) suelo += plano(s.c * PASO, s.f * PASO, 2, 2, pisoDe(s, p));
  const t = CAMINO; const [ix, iy] = P(...LINEA[0]); const [fx, fy] = P(...LINEA.at(-1));
  suelo += `<g class="linea" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${t}" stroke="${p.muro[0]}" stroke-width="8" opacity="${noche ? 0.1 : 0.8}"/><path d="${t}" stroke="#EC5594" stroke-width="4.200"/><path class="corre" d="${t}" stroke="#fff" stroke-width="2" stroke-dasharray=".1 15.900"/><circle cx="${n1(ix)}" cy="${n1(iy)}" r="6" fill="#EC5594"/><path d="M${n1(fx - 6)} ${n1(fy - 9)} ${n1(fx + 4)} ${n1(fy + 2)} ${n1(fx - 11)} ${n1(fy + 2.5)}" stroke="#EC5594" stroke-width="5"/></g>`;
  for (const s of [...SALAS].sort((a, b) => a.c + a.f - (b.c + b.f) || a.c - b.c)) {
    const x = s.c * PASO; const y = s.f * PASO; const a = quien(s, equipo);
    const activa = a ? a.trabaja || a.encola || a.cantidad > 0 : s.id === 'set' ? datos.grabar > 0 : datos.aprobar > 0;
    let g = '';
    if (activa) { luces += `<radialGradient id="${uid}-luz-${s.id}"><stop offset="0" stop-color="${p.luz}" stop-opacity="${p.luzOp}"/><stop offset=".55" stop-color="${p.luz}" stop-opacity="${p.luzOp * 0.35}"/><stop offset="1" stop-color="${p.luz}" stop-opacity="0"/></radialGradient>`; const [a1, b1] = P(x + 1.02, y + 1.02); g += `<ellipse class="charco" cx="${n1(a1)}" cy="${n1(b1)}" rx="${n1(U * 1.08)}" ry="${n1(U * 0.62)}" fill="url(#${uid}-luz-${s.id})"/>`; }
    // Las paredes de adentro son bajas y dejan abierto por donde pasa la línea
    g += caja(x, y, 0, FINO, s.c ? 1.5 : 2, s.c ? BAJO : ALTO, [p.corte, p.muro[0], p.muro[1]]) + (s.id === 'salida' ? caja(x + 0.58, y, 0, 1.42, FINO, BAJO, [p.corte, p.muro[0], p.muro[1]]) : caja(x, y, 0, s.id === 'estilo' ? 1.5 : 2, FINO, s.f ? BAJO : ALTO, [p.corte, p.muro[0], p.muro[1]]));
    g += s.dibujar(x, y, p, a, datos);
    if (letras) g += enBorde(x + 1.9, y + 1.5, `<text style="font-family:var(--fuente-panel),'Segoe UI',sans-serif" font-size="${s.nombre.length > 9 ? 15 : 18}" font-weight="600" letter-spacing="-.2" fill="${p.letra}" opacity="${p.letraOp + 0.24}">${s.nombre}</text>`);
    const realce = `<polygon class="realce" points="${pts([[x, y, 0], [x + 2, y, 0], [x + 2, y + 2, 0], [x, y + 2, 0]])}"/>`;
    cuerpo += enlaces ? `<g class="sala${activa ? ' activa' : ''}" data-sala="${s.id}">${realce}${g}</g>` : `<g class="sala">${g}</g>`;
  }
  return `<defs>${luces}</defs>${suelo}${cuerpo}`;
}
export function centroDeSala(id, z = 0.75) { const s = SALAS.find((k) => k.id === id); return P(s.c * PASO + 1, s.f * PASO + 1, z); }
// Dónde va el letrero de cada sala: su esquina de adelante, en porcentaje de la maqueta
export function letreroDeSala(id) { const s = SALAS.find((k) => k.id === id); const [x, y] = P(s.c * PASO + 1.66, s.f * PASO + 1.66); return [n1(((x - VX) / VW) * 1000) / 10, n1(((y - VY) / VH) * 1000) / 10]; }

// Una sala sola, con sus dos paredes, como una cajita
export const VISTA_SALA = `${n1(OX - 2 * C * U - 14)} ${n1(OY - ALTO * U - 8)} ${n1(4 * C * U + 28)} ${n1((2 + ALTO + 0.2) * U + 18)}`;
const CON_VENTANA = ['referentes', 'estadisticas', 'direccion', 'estilo', 'historias', 'linkedin', 'comunidad'];
export function dibujarSala(id, { equipo = [], datos, noche = false }) {
  const p = PALETA[noche ? 'noche' : 'dia']; const s = SALAS.find((k) => k.id === id); const a = quien(s, equipo); const piso = pisoDe(s, p);
  const pared = [p.corte, p.muro[0], p.muro[1]];
  return caja(0, 0, -0.16, 2, 2, 0.16, [piso, p.base[1], p.base[2]]) + caja(0, 0, 0, FINO, 2, ALTO, pared) + caja(0, 0, 0, 2, FINO, ALTO, pared) + (CON_VENTANA.includes(id) ? ventana(0, id === 'comunidad' || id === 'historias' ? 0.3 : 0.44, p) : '') + s.dibujar(0, 0, p, a, datos);
}

// Datos del panel → lo que se ve en la oficina
export function datosOficina(d) {
  const semana = Array(7).fill(0); const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  for (const p of [...d.piezas.filter((x) => x.estado !== 'publicada' || x.fecha), ...d.guiones]) { if (!p.fecha) continue; const i = Math.floor((new Date(p.fecha) - lunes) / 864e5); if (i >= 0 && i < 7) semana[i]++; }
  const c = d.estado.cuenta;
  return { radar: c.radar, referencias: d.referencias.length, vistas: d.vistas || [], estilo: d.cerebro.filter((s) => s.estado === 'confirmado').length, guiones: c.porGrabar, semana, linkedin: d.piezas.filter((p) => p.red === 'linkedin' && p.estado !== 'publicada').length, grabar: c.porGrabar, historias: c.historias, comentarios: c.comentarios, aprobar: c.aprobar };
}
// La cara sola, como texto, para ponerla en cualquier parte del panel
export const caraSvg = (id) => (PIEL[id] ? cabezaSvg(id) : '');
