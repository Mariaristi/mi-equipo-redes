// La oficina: una maqueta isométrica dibujada en SVG. Todo lo que cambia sale de los datos reales:
// lámparas encendidas = hay trabajo; burbujas = comentarios; sobres = piezas que esperan tu OK; barras = tus vistas.
const U = 74; const C = Math.sqrt(3) / 2; const OX = 508; const OY = 150; const PASO = 2.24;
const P = (x, y, z = 0) => [OX + (x - y) * C * U, OY + (x + y) * 0.5 * U - z * U];
const n1 = (v) => Math.round(v * 10) / 10;
const pts = (ps) => ps.map((p) => P(...p).map(n1).join(',')).join(' ');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mezcla = (a, b, t) => { const x = rgb(a); const y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };

export const PALETA = {
  dia: { noche: false, base: ['#F6DDE7', '#EBC7D5', '#DDB3C4'], muro: ['#FFFFFF', '#FBEDF3'], corte: '#5B3348', losa: ['#EFD3DF', '#E2BFCE'], piso: '#FFF8FB', tinte: 0.15, madera: ['#EBC3A2', '#D6A683', '#BF8D6A'], blanco: ['#FFFFFF', '#F6E9EF', '#E6D3DC'], oscuro: ['#573A4A', '#412937', '#301D28'], cielo: ['#CDE7F7', '#FDF1F6'], letra: '#2A1722', letraOp: 0.42, planta: ['#58AE79', '#3F9262', '#7BC596'], luz: '#FFDD85', luzOp: 0.46, sombra: '#2A1722', sombraOp: 0.14, pantalla: '#35202D', apagar: 0 },
  noche: { noche: true, base: ['#331F2B', '#281722', '#1E111A'], muro: ['#4A3040', '#3A2432'], corte: '#C98DA9', losa: ['#2A1823', '#21121B'], piso: '#3A2432', tinte: 0.24, madera: ['#8E6A54', '#6F5141', '#563E33'], blanco: ['#E3CFD8', '#B79FAB', '#947C88'], oscuro: ['#25151F', '#1C0F17', '#140A10'], cielo: ['#1B1836', '#4A2F5C'], letra: '#FBEAF1', letraOp: 0.46, planta: ['#3C8459', '#2D6946', '#55A274'], luz: '#FFC978', luzOp: 0.6, sombra: '#000000', sombraOp: 0.34, pantalla: '#140A10', apagar: 0.3 },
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
const disco = (x, y, z, radio, color) => { const [a, b] = P(x, y, z); return `<ellipse cx="${n1(a)}" cy="${n1(b)}" rx="${n1(radio * U * 1.225)}" ry="${n1(radio * U * 0.707)}" fill="${color}"/>`; };
const cilindro = (x, y, z, radio, alto, [arriba, izq, der]) => { const [a, b] = P(x, y, z); const rx = radio * U * 1.225; const ry = radio * U * 0.707; const t = alto * U; return `<path d="M${n1(a - rx)} ${n1(b - t)}V${n1(b)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(a + rx)} ${n1(b)}V${n1(b - t)}Z" fill="${izq}"/><path d="M${n1(a)} ${n1(b - t)}V${n1(b + ry)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(a + rx)} ${n1(b)}V${n1(b - t)}Z" fill="${der}"/><ellipse cx="${n1(a)}" cy="${n1(b - t)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${arriba}"/>`; };

// ————— Personas: muñecos de madera, cada quien con su seña —————
const PIEL = { abril: '#E8B58C', simon: '#8A5A3C', greta: '#F0CBA8', tomas: '#D9A27A', vera: '#C68A5E', luna: '#F3D0B2', pipe: '#6E442C', julia: '#EBC09A', iris: '#B47A52', olmo: '#E0AE86' };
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
  olmo: { detras: '', delante: '<path d="M-9.300 0C-9.500 9.500-4.500 12.500 0 12.500 4.500 12.500 9.500 9.500 9.300 0 8 3.500 5 4 3.200 3.600 1.500 2.800-1.500 2.800-3.200 3.600-5 4-8 3.500-9.300 0Z" fill="#7A4E2A"/><path d="M-2.200 6.300Q0 7.600 2.200 6.300" fill="none" stroke="#24140E" stroke-width="1" stroke-linecap="round"/>' },
};
const rostro = (id) => `<circle r="9.600" fill="${PIEL[id]}"/><path d="M0-9.600A9.600 9.600 0 0 1 3 9.100 13 13 0 0 0 0-9.600Z" fill="#7A3A12" opacity=".13"/><ellipse class="ojo" cx="-3.500" cy=".7" rx="1.100" ry="1.350" fill="${TINTA}"/><ellipse class="ojo" cx="3.500" cy=".7" rx="1.100" ry="1.350" fill="${TINTA}"/>${id === 'olmo' ? '' : `<path d="M-2.300 4.300Q0 6.200 2.300 4.300" fill="none" stroke="${TINTA}" stroke-width="1.050" stroke-linecap="round"/>`}<circle cx="-5.800" cy="3.400" r="1.400" fill="#E4572E" opacity=".25"/><circle cx="5.800" cy="3.400" r="1.400" fill="#E4572E" opacity=".25"/>`;
const cabezaSvg = (id) => `${pelo[id].detras}${rostro(id)}${pelo[id].delante}`;
export function cabeza(id, tam = 26) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-15 -15.500 30 29'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('class', 'cabeza'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = cabezaSvg(id); return s; }

const PRENDA = { julia: '<path d="M-4.300-24 0-16.500 4.300-24Z" fill="#fff"/><path d="M-1-20h2l.7 5.500L0-12.500-1.700-14.500Z" fill="#EC5594"/>', tomas: '<path d="M-6.500-12h13" stroke="#fff" stroke-width="2.600" opacity=".55"/>', abril: '<rect x="-3" y="-17" width="6" height="7" rx="1" fill="#fff" opacity=".9"/><path d="M-1.700-14.500h3.400M-1.700-12.500h2.400" stroke="#2A1722" stroke-width=".9"/>', olmo: '<path d="M-6-24V-3M6-24V-3" stroke="#5E3D20" stroke-width="2.200"/>', iris: '<path d="M-4-9v-4M0-9v-8M4-9v-6" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>', luna: '<path d="M2.500-18.500a4 4 0 1 0 1.500 6.500 5 5 0 0 1-1.500-6.500Z" fill="#fff"/>', pipe: '<path d="M-4.500-18h9v6h-5l-2.500 2.500V-12h-1.500Z" fill="#fff"/>', greta: '<path d="M-2.500-18v7l6-3.500Z" fill="#fff"/>', vera: '<path d="M-5-15h10M-5-11h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', simon: '<circle cy="-14.500" r="4.300" fill="none" stroke="#fff" stroke-width="1.500"/><circle cy="-14.500" r="1.300" fill="#fff"/>' };
function muneco(x, y, a, p, z = 0) {
  const [fx, fy] = P(x, y, z); const c = p.apagar ? mezcla(a.color, '#190D14', 0.12) : a.color;
  return `<g transform="translate(${n1(fx)} ${n1(fy)})"><ellipse rx="13" ry="6.200" fill="${p.sombra}" opacity="${p.sombraOp + 0.06}"/><g class="muneco m-${a.id}${a.trabaja ? ' trabaja' : ''}"><path d="M-10-1.500C-10.500-10-8.500-24-5.500-26.500H5.500C8.500-24 10.500-10 10-1.500 7 2.300-7 2.300-10-1.500Z" fill="${c}"/><path d="M1.500-26.500H5.500C8.500-24 10.500-10 10-1.500 8.500.300 5.500 1.200 2 1.400 5-7 4.500-19 1.500-26.500Z" fill="#2A1722" opacity=".17"/>${PRENDA[a.id]}<g class="cabeza-m" transform="translate(0 -33.500)">${cabezaSvg(a.id)}</g></g></g>`;
}

// El mismo muñeco, suelto, para usarlo en las historias
export const AGENTES_COLOR = { abril: '#E5A91F', simon: '#2E7DBF', greta: '#D94F73', tomas: '#F0682C', vera: '#7A5CCB', luna: '#EE8DB4', pipe: '#35A06B', julia: '#27597F', iris: '#1D9C97', olmo: '#97683C' };
export function munecoSuelto(id, noche) { const p = PALETA[noche ? 'noche' : 'dia']; const [x, y] = P(0, 0); return `<g transform="translate(${-n1(x)} ${-n1(y)})">${muneco(0, 0, { id, color: AGENTES_COLOR[id] }, { ...p, apagar: 0 })}</g>`; }

// ————— Muebles —————
const mesa = (x, y, w, d, p, alto = 0.36) => { const m = p.madera; const pata = (a, b) => caja(a, b, 0, 0.07, 0.07, alto - 0.05, m.map((c) => mezcla(c, '#24140E', 0.25))); return pata(x + 0.05, y + 0.05) + pata(x + w - 0.12, y + 0.05) + pata(x + 0.05, y + d - 0.12) + pata(x + w - 0.12, y + d - 0.12) + caja(x, y, alto - 0.05, w, d, 0.06, m); };
// Pantalla parada, mirando hacia el frente (y crece). "dentro" se dibuja en píxeles de 0..w*U por 0..a*U
const monitor = (x, y, z, w, a, p, dentro = '', encendida = true) => `${caja(x + w / 2 - 0.06, y - 0.02, z, 0.12, 0.09, 0.1, p.oscuro)}${caja(x, y, z + 0.08, w, 0.05, a, p.oscuro)}${enFondo(x, y + 0.055, z + 0.08 + a, r(2.500, 2.500, n1(w * U - 5), n1(a * U - 5), encendida ? p.pantalla : p.oscuro[2], 1.500) + dentro)}`;
const portatil = (x, y, z, p, color) => caja(x, y, z, 0.34, 0.24, 0.02, p.blanco) + caja(x, y - 0.02, z, 0.34, 0.025, 0.23, p.oscuro) + enFondo(x, y + 0.008, z + 0.23, r(2, 2, 21, 13, mezcla(color, '#FFFFFF', p.noche ? 0.15 : 0.35), 1));
const planta = (x, y, p, e = 1) => { const [a, b] = P(x, y); const [c1, c2, c3] = p.planta; return `<g transform="translate(${n1(a)} ${n1(b)}) scale(${e})"><ellipse rx="9" ry="4.300" fill="${p.sombra}" opacity="${p.sombraOp}"/><path d="M-6.500-9H6.500L5-0C3 1.500-3 1.500-5 0Z" fill="${p.madera[1]}"/><path d="M0-9C-3-20-13-22-15-21-14-14-8-9 0-9Z" fill="${c2}"/><path d="M0-9C3-22 13-25 16-23 15-15 9-9 0-9Z" fill="${c1}"/><path d="M0-9C-5-22-2-32 1-34 5-30 5-20 0-9Z" fill="${c3}"/></g>`; };
const lampara = (x, y, p, prendida, alto = 1.02) => { const [a, b] = P(x, y); const t = alto * U; const c = prendida ? p.luz : p.blanco[2]; return `<g transform="translate(${n1(a)} ${n1(b)})"><ellipse rx="6" ry="3" fill="${p.oscuro[1]}"/><path d="M0 0V${n1(-t + 9)}" stroke="${p.oscuro[1]}" stroke-width="2"/><path d="M-5${n1(-t)}h10l4.500 11h-19Z" transform="translate(0 0)" fill="${c}"/>${prendida ? `<ellipse cy="${n1(-t + 11)}" rx="9.500" ry="3" fill="#FFF3D6"/>` : ''}</g>`; };
const charco = (x, y, p, i) => { const [a, b] = P(x, y); return `<ellipse class="charco" cx="${n1(a)}" cy="${n1(b)}" rx="${n1(U * 1.05)}" ry="${n1(U * 0.6)}" fill="url(#luz-${i})"/>`; };
const pila = (x, y, z, cuantas, p, color) => { let t = ''; for (let i = 0; i < Math.min(cuantas, 9); i++) t += caja(x + (i % 3) * 0.012, y - (i % 2) * 0.014, z + i * 0.035, 0.26, 0.2, 0.03, i % 3 === 1 && color ? [mezcla(color, '#FFFFFF', 0.25), color, mezcla(color, '#2A1722', 0.25)] : p.blanco); return t; };
const cubo = (x, y, z, l, color, p) => caja(x, y, z, l, l, l, [mezcla(color, '#FFFFFF', p.noche ? 0.05 : 0.28), color, mezcla(color, '#2A1722', 0.28)]);

// ————— Las doce salas —————
// Cada una recibe su esquina (x, y), la paleta, a su agente y los datos.
const SALAS = [
  { id: 'radar', agente: 'simon', nombre: 'Radar', c: 0, f: 0, vista: 'radar', dibujar: (x, y, p, a, d) => {
    let puntos = ''; for (let i = 0; i < Math.min(9, d.radar); i++) { const ang = i * 2.4 + 0.6; const rad = 8 + ((i * 7) % 20); puntos += `<circle cx="${n1(Math.cos(ang) * rad)}" cy="${n1(Math.sin(ang) * rad)}" r="2" fill="${i < 3 ? '#EC5594' : '#F9C6DA'}"/>`; }
    return enFondo(x + 0.62, y + 0.085, 1.16, `<circle cx="45" cy="34" r="34" fill="${p.pantalla}"/><g transform="translate(45 34)"><circle r="31" fill="none" stroke="#A8557C" stroke-width="1"/><circle r="20" fill="none" stroke="#A8557C" stroke-width=".8"/><circle r="9.500" fill="none" stroke="#A8557C" stroke-width=".8"/><path d="M-31 0H31M0-31V31" stroke="#A8557C" stroke-width=".7"/><g class="barrido"><path d="M0 0 31 0A31 31 0 0 0 21.900-21.900Z" fill="#F7A8C8" opacity=".34"/><path d="M0 0H31" stroke="#FDE0EC" stroke-width="1.400"/></g>${puntos}</g>`)
      + enIzquierda(x + 0.085, y + 1.5, 1.02, r(0, 0, 26, 34, p.blanco[0], 1.500) + r(4, 5, 18, 2.500, '#2E7DBF', 1) + r(4, 11, 14, 2, p.blanco[2], 1) + r(4, 16, 17, 2, p.blanco[2], 1) + r(4, 21, 11, 2, p.blanco[2], 1))
      + muneco(x + 1.02, y + 0.92, a, p) + mesa(x + 0.62, y + 1.12, 0.95, 0.42, p) + portatil(x + 1.05, y + 1.22, 0.37, p, a.color) + pila(x + 0.68, y + 1.24, 0.37, 2, p) + planta(x + 0.3, y + 1.5, p, 0.8); } },
  { id: 'referentes', agente: 'greta', nombre: 'Referentes', c: 1, f: 0, vista: 'referentes', dibujar: (x, y, p, a, d) => {
    let tiras = ''; for (let i = 0; i < Math.min(5, d.referencias); i++) tiras += r(6 + i * 17, 47, 14, 10, ['#D94F73', '#F2B632', '#2E7DBF', '#35A06B', '#7A5CCB'][i], 1.500);
    return enFondo(x + 0.34, y + 0.085, 1.18, r(0, 0, 99, 62, p.pantalla, 2) + r(4, 4, 91, 40, mezcla(a.color, p.pantalla, 0.45), 1.500) + '<path d="M43 14v20l17-10Z" fill="#fff"/>' + tiras)
      + caja(x + 1.35, y + 1.18, 0, 0.36, 0.36, 0.42, p.madera) + caja(x + 1.4, y + 1.24, 0.42, 0.24, 0.2, 0.14, p.oscuro) + disco(x + 1.45, y + 1.24, 0.5, 0.035, p.luz)
      + cilindro(x + 0.42, y + 1.3, 0, 0.21, 0.2, [mezcla(a.color, '#FFFFFF', p.noche ? 0 : 0.2), a.color, mezcla(a.color, '#2A1722', 0.25)]) + muneco(x + 0.92, y + 1.06, a, p); } },
  { id: 'estadisticas', agente: 'iris', nombre: 'Estadísticas', c: 2, f: 0, vista: 'estadisticas', dibujar: (x, y, p, a, d) => {
    const v = d.vistas.slice(-7); const max = Math.max(1, ...v); let barras = '';
    for (let i = 0; i < 7; i++) { const alto = v[i] === undefined ? 0 : 6 + (v[i] / max) * 36; barras += alto ? r(9 + i * 12.500, n1(52 - alto), 8.500, n1(alto), v[i] === max ? '#EC5594' : a.color, 1.500) : `<rect x="${9.500 + i * 12.500}" y="${[34, 28, 31, 22, 26, 17, 12][i]}" width="7.500" height="${52 - [34, 28, 31, 22, 26, 17, 12][i]}" rx="1.500" fill="none" stroke="${p.noche ? '#94697D' : '#D9B6C6'}" stroke-dasharray="2.500 2.500"/>`; }
    return enFondo(x + 0.34, y + 0.085, 1.18, r(0, 0, 101, 62, p.blanco[0], 2) + `<path d="M7 53H95" stroke="${p.oscuro[0]}" stroke-width="1.400"/>${barras}`)
      + muneco(x + 1.2, y + 0.86, a, p) + mesa(x + 0.72, y + 1.12, 0.9, 0.42, p) + portatil(x + 1.12, y + 1.22, 0.37, p, a.color) + cubo(x + 0.8, y + 1.24, 0.37, 0.14, '#1D9C97', p) + cubo(x + 0.82, y + 1.26, 0.51, 0.1, '#EC5594', p) + planta(x + 0.32, y + 1.4, p, 0.72); } },
  { id: 'estilo', agente: 'olmo', nombre: 'Mi estilo', c: 3, f: 0, vista: 'estilo', dibujar: (x, y, p, a, d) => {
    const COLORES = ['#F0682C', '#F2B632', '#35A06B', '#1D9C97', '#2E7DBF', '#7A5CCB', '#D94F73', '#EE8DB4', '#97683C', '#27597F']; let m = '';
    for (let i = 0; i < 10; i++) { const px = 7 + (i % 5) * 16.500; const py = 8 + Math.floor(i / 5) * 22; m += i < d.estilo ? r(px, py, 13, 18, COLORES[i], 2) : `<rect x="${px + 0.5}" y="${py + 0.5}" width="12" height="17" rx="2" fill="none" stroke="${p.noche ? '#94697D' : '#D9B6C6'}" stroke-dasharray="2.500 2.500"/>`; }
    return enFondo(x + 0.3, y + 0.085, 1.14, r(0, 0, 94, 56, p.blanco[0], 2) + m)
      + caja(x + 1.5, y + 0.5, 0, 0.06, 0.5, 0.9, p.madera) + enIzquierda(x + 1.57, y + 0.97, 0.84, r(0, 0, 33, 55, p.noche ? '#3C6A74' : '#CDE6EE', 2) + `<path d="M6 42 22 8M14 48 28 20" stroke="#fff" stroke-width="2" opacity=".55"/>`)
      + muneco(x + 0.92, y + 1.02, a, p) + planta(x + 0.34, y + 1.36, p, 1.12) + planta(x + 1.24, y + 1.6, p, 0.72); } },

  { id: 'guiones', agente: 'tomas', nombre: 'Guiones', c: 0, f: 1, vista: 'guiones', dibujar: (x, y, p, a, d) => {
    let libros = ''; const L = ['#F0682C', '#27597F', '#F2B632', '#35A06B', '#D94F73', '#7A5CCB', '#1D9C97', '#97683C']; for (let e = 0; e < 2; e++) { let px = 5; for (let i = 0; i < 8; i++) { const w = 5 + ((i * 3 + e) % 4); const t = 14 + ((i * 5 + e * 3) % 6); libros += r(px, 24 + e * 28 - t, w, t, mezcla(L[(i + e * 3) % 8], p.noche ? '#190D14' : '#FFFFFF', p.noche ? 0.25 : 0.1), 1); px += w + 1.500; } libros += r(0, 24 + e * 28, 84, 3, p.madera[1], 1); }
    return enIzquierda(x + 0.085, y + 1.62, 1.16, libros)
      + muneco(x + 0.98, y + 0.84, a, p) + mesa(x + 0.56, y + 1.06, 1.05, 0.46, p) + pila(x + 1.24, y + 1.18, 0.37, 1 + d.guiones * 2, p, a.color) + caja(x + 0.72, y + 1.14, 0.37, 0.32, 0.24, 0.08, p.oscuro) + caja(x + 0.76, y + 1.12, 0.45, 0.24, 0.04, 0.15, p.blanco) + planta(x + 0.3, y + 1.62, p, 0.7); } },
  { id: 'direccion', agente: 'abril', nombre: 'Dirección', c: 1, f: 1, vista: 'calendario', dibujar: (x, y, p, a, d) => {
    let dias = ''; for (let i = 0; i < 7; i++) { const lleno = d.semana[i] > 0; dias += lleno ? r(5 + i * 12.200, 19, 10, 21, d.semana[i] > 1 ? '#EC5594' : a.color, 1.500) : `<rect x="${5.500 + i * 12.200}" y="19.500" width="9" height="20" rx="1.500" fill="none" stroke="${p.noche ? '#94697D' : '#D9B6C6'}" stroke-dasharray="2.500 2.500"/>`; }
    return caja(x + 0.42, y + 0.36, 0, 0.05, 0.05, 1.02, p.oscuro) + caja(x + 1.5, y + 0.36, 0, 0.05, 0.05, 1.02, p.oscuro) + caja(x + 0.36, y + 0.36, 0.42, 1.22, 0.05, 0.64, p.blanco) + enFondo(x + 0.36, y + 0.415, 1.06, r(4, 5, 34, 5, p.oscuro[0], 1.500) + dias)
      + cilindro(x + 1.06, y + 1.28, 0, 0.09, 0.32, p.oscuro) + cilindro(x + 1.06, y + 1.28, 0.32, 0.36, 0.05, p.madera) + pila(x + 1.02, y + 1.2, 0.38, 2, p, a.color) + muneco(x + 0.5, y + 1.16, a, p) + planta(x + 1.5, y + 0.8, p, 0.66); } },
  { id: 'edicion', agente: 'vera', nombre: 'Edición', c: 2, f: 1, vista: 'edicion', dibujar: (x, y, p, a) => {
    const linea = ['#7A5CCB', '#F2B632', '#35A06B', '#D94F73']; let t = ''; for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) t += r(5 + i * 14 + (f % 2) * 3, 8 + f * 6.500, 12 - (i * f) % 5, 4.500, linea[(f + i) % 4], 1);
    return mesa(x + 0.32, y + 0.62, 1.4, 0.5, p) + monitor(x + 0.4, y + 0.76, 0.37, 0.6, 0.46, p, `${r(5, 5, 14, 24, mezcla(a.color, '#FFFFFF', 0.25), 1.500)}<path d="M10 13v8l6-4Z" fill="#fff"/>${r(22, 6, 16, 3, '#9A6F84', 1)}${r(22, 12, 11, 3, '#9A6F84', 1)}${r(22, 18, 14, 3, '#9A6F84', 1)}`) + monitor(x + 1.06, y + 0.76, 0.37, 0.62, 0.46, p, t)
      + muneco(x + 1.02, y + 1.4, a, p) + planta(x + 0.28, y + 1.5, p, 0.72); } },
  { id: 'linkedin', agente: 'julia', nombre: 'LinkedIn', c: 3, f: 1, vista: 'linkedin', dibujar: (x, y, p, a, d) => {
    let notas = ''; for (let i = 0; i < 6; i++) { const px = 7 + (i % 3) * 27; const py = 7 + Math.floor(i / 3) * 20; notas += i < d.linkedin ? r(px, py, 23, 16, p.blanco[0], 1.500) + r(px + 3, py + 4, 15, 2, a.color, 1) + r(px + 3, py + 8.500, 11, 2, p.blanco[2], 1) + `<circle cx="${px + 11.500}" cy="${py + 0.5}" r="1.700" fill="#EC5594"/>` : ''; }
    return caja(x + 0.42, y + 0.36, 0, 0.05, 0.05, 1.0, p.oscuro) + caja(x + 1.5, y + 0.36, 0, 0.05, 0.05, 1.0, p.oscuro) + caja(x + 0.36, y + 0.36, 0.42, 1.2, 0.05, 0.62, p.madera) + enFondo(x + 0.36, y + 0.415, 1.04, r(3, 3, 83, 40, mezcla(p.madera[1], '#24140E', 0.12), 1.500) + notas)
      + muneco(x + 0.98, y + 0.96, a, p) + mesa(x + 0.6, y + 1.14, 0.98, 0.4, p) + portatil(x + 0.98, y + 1.24, 0.37, p, a.color) + caja(x + 0.7, y + 1.24, 0.37, 0.16, 0.12, 0.13, [mezcla(a.color, '#FFFFFF', 0.25), a.color, mezcla(a.color, '#2A1722', 0.3)]); } },

  { id: 'set', agente: null, nombre: 'Tu set', c: 0, f: 2, vista: 'set', dibujar: (x, y, p, a, d) => {
    const [ax, ay] = P(x + 0.52, y + 0.98, 0); const [cx, cy] = P(x + 1.46, y + 1.24, 0); const vivo = d.grabar > 0;
    return cara(p.noche ? '#A83F6D' : '#F48BB4', [[x + 0.12, y + 0.3, 1.2], [x + 0.12, y + 1.62, 1.2], [x + 0.12, y + 1.62, 0.12], [x + 0.12, y + 0.3, 0.12]]) + cara(p.noche ? '#BB4C7D' : '#F79FC1', [[x + 0.12, y + 0.3, 0.12], [x + 0.12, y + 1.62, 0.12], [x + 0.3, y + 1.62, 0.012], [x + 0.3, y + 0.3, 0.012]]) + cara(p.noche ? '#C65A89' : '#F9B3CE', [[x + 0.3, y + 0.3, 0.012], [x + 0.3, y + 1.62, 0.012], [x + 1.02, y + 1.62, 0.012], [x + 1.02, y + 0.3, 0.012]])
      + `<g transform="translate(${n1(ax)} ${n1(ay)})"><ellipse rx="12" ry="5.800" fill="#2A1722" opacity=".2"/><path d="M-6-20-8.500 0M6-20 8.500 0M0-19V2.500" stroke="${p.oscuro[1]}" stroke-width="2.200" stroke-linecap="round"/><ellipse cy="-20.500" rx="10" ry="4.800" fill="${p.blanco[2]}"/><ellipse cy="-22.500" rx="10" ry="4.800" fill="${p.blanco[0]}"/></g>`
      + `<g transform="translate(${n1(cx)} ${n1(cy)})"><ellipse rx="13" ry="6" fill="${p.sombra}" opacity="${p.sombraOp}"/><path d="M0-38-10 1M0-38 10 1M0-38 1 5" stroke="${p.oscuro[0]}" stroke-width="2" stroke-linecap="round"/><circle cy="-49" r="16" fill="none" stroke="${vivo ? '#FFF3D6' : p.blanco[1]}" stroke-width="4.500" class="${vivo ? 'aro' : ''}"/><rect x="-5.500" y="-59" width="11" height="20" rx="2.200" fill="${p.oscuro[1]}"/><rect x="-4" y="-57" width="8" height="15" rx="1" fill="${vivo ? '#EC5594' : '#6B4D5C'}"/></g>`; } },
  { id: 'historias', agente: 'luna', nombre: 'Historias', c: 1, f: 2, vista: 'historias', dibujar: (x, y, p, a, d) => {
    const tel = (px, py, alto, color, viva) => caja(px, py, 0, 0.42, 0.06, alto, p.oscuro) + enFondo(px, py + 0.065, alto, r(2.500, 3, 25.500, n1(alto * U - 6), viva ? color : p.oscuro[0], 2.500) + (viva ? r(5, 6, 20, 1.500, '#fff', 0.7) + r(6, n1(alto * U * 0.42), 18, 3.500, '#fff', 1.500) + r(6, n1(alto * U * 0.42 + 6), 12, 3.500, '#fff', 1.500) : ''));
    return tel(x + 0.3, y + 0.52, 0.78, '#EE8DB4', d.historias > 0) + tel(x + 0.8, y + 0.4, 0.94, '#EC5594', d.historias > 1) + tel(x + 1.32, y + 0.56, 0.7, '#7A5CCB', d.historias > 2)
      + muneco(x + 0.92, y + 1.2, a, p) + cilindro(x + 1.52, y + 1.34, 0, 0.15, 0.2, [mezcla(a.color, '#FFFFFF', p.noche ? 0 : 0.25), a.color, mezcla(a.color, '#2A1722', 0.2)]) + planta(x + 0.34, y + 1.42, p, 0.68); } },
  { id: 'comunidad', agente: 'pipe', nombre: 'Comentarios', c: 2, f: 2, vista: 'comentarios', dibujar: (x, y, p, a, d) => {
    let b = ''; const [bx, by] = P(x + 0.98, y + 0.92, 0.95); const lugar = [[-40, -4], [26, -20], [-14, -30], [54, 2], [-62, -26]];
    for (let i = 0; i < Math.min(5, d.comentarios); i++) { const [dx, dy] = lugar[i]; const c = i % 2 ? a.color : p.blanco[0]; b += `<g class="burbuja" style="animation-delay:${-i * 0.7}s"><g transform="translate(${n1(bx + dx)} ${n1(by + dy)})"><path d="M3 0H27A3.500 3.500 0 0 1 30.500 3.500V13.500A3.500 3.500 0 0 1 27 17H12L6 22.500V17H3A3.500 3.500 0 0 1-.500 13.500V3.500A3.500 3.500 0 0 1 3 0Z" fill="${c}"/><path d="M5 6H24M5 11H${17 + i * 1.5}" stroke="${i % 2 ? '#fff' : a.color}" stroke-width="2" stroke-linecap="round"/></g></g>`; }
    const sofa = [mezcla(a.color, '#FFFFFF', p.noche ? 0.02 : 0.22), mezcla(a.color, '#2A1722', p.noche ? 0.25 : 0.05), mezcla(a.color, '#2A1722', p.noche ? 0.42 : 0.24)];
    return caja(x + 0.36, y + 0.4, 0, 1.24, 0.18, 0.48, sofa) + caja(x + 0.36, y + 0.58, 0, 1.24, 0.4, 0.24, sofa) + caja(x + 0.36, y + 0.4, 0, 0.16, 0.58, 0.36, sofa) + caja(x + 1.46, y + 0.4, 0, 0.16, 0.58, 0.36, sofa)
      + muneco(x + 1.0, y + 1.22, a, p) + cilindro(x + 0.42, y + 1.36, 0, 0.14, 0.26, p.madera) + b; } },
  { id: 'salida', agente: null, nombre: 'Tu OK', c: 3, f: 2, vista: 'salida', dibujar: (x, y, p, a, d) => {
    const n = Math.min(d.aprobar, 8); let sobres = ''; for (let i = 0; i < n; i++) sobres += caja(x + 0.42 + (i % 2) * 0.03, y + 0.76 - (i % 3) * 0.02, 0.5 + i * 0.045, 0.42, 0.3, 0.038, i === n - 1 ? ['#FFFFFF', '#E9EFEB', '#D5DFDA'] : p.blanco);
    const [sx, sy] = P(x + 1.32, y + 0.94, 0.5); const rosado = ['#F58AB5', '#EC5594', '#BD2D6B'];
    return caja(x + 0.26, y + 0.6, 0, 1.44, 0.62, 0.5, p.blanco) + enFondo(x + 0.26, y + 1.225, 0.42, `<text x="8" y="19" style="font-family:var(--fuente-panel),'Segoe UI',sans-serif" font-size="19" font-weight="600" fill="${p.oscuro[1]}">${d.aprobar ? `${Math.min(d.aprobar, 99)} por ver` : 'Al día'}</text>`) + sobres + (n ? enPiso(x + 0.44 + ((n - 1) % 2) * 0.03, y + 0.78 - ((n - 1) % 3) * 0.02, 0.5 + n * 0.045, '<path d="M2 2 15 11 28 2" fill="none" stroke="#D9B6C6" stroke-width="1.600"/>') : '')
      + `<g transform="translate(${n1(sx)} ${n1(sy)})" class="${n ? 'sello' : ''}"><ellipse cy="1" rx="17" ry="8.300" fill="#2A1722" opacity=".2"/><path d="M-15-6V-1A15 7.300 0 0 0 15-1V-6Z" fill="${rosado[2]}"/><ellipse cy="-6" rx="15" ry="7.300" fill="${rosado[1]}"/><path d="M-4-22h8l1.500 15h-11Z" fill="${p.madera[1]}"/><path d="M1-22h3l1.500 15H2Z" fill="${p.madera[2]}"/><ellipse cy="-24" rx="8.500" ry="6.800" fill="${p.madera[0]}"/></g>`; } },
];
export const salas = SALAS.map(({ id, agente, nombre, vista }) => ({ id, agente, nombre, vista }));

// ————— Armar la maqueta —————
export const VISTA = '56 38 1050 734';
export function dibujar({ equipo, datos, noche = false, letras = true, enlaces = true }) {
  const p = PALETA[noche ? 'noche' : 'dia']; const alto = 1.34; const fino = 0.08;
  const ancho = 4 * PASO + 0.02; const hondo = 3 * PASO + 0.02;
  let luces = ''; let cuerpo = caja(-0.18, -0.18, -0.34, ancho + 0.16, hondo + 0.16, 0.2, p.base);
  const orden = [...SALAS].sort((a, b) => a.c + a.f - (b.c + b.f) || a.c - b.c);
  for (const s of orden) {
    const x = s.c * PASO; const y = s.f * PASO; const a = s.agente ? equipo.find((e) => e.id === s.agente) : null;
    const color = a?.color || (s.id === 'set' ? '#F0682C' : '#EC5594'); const activa = a ? a.trabaja || a.encola || a.cantidad > 0 : s.id === 'set' ? datos.grabar > 0 : datos.aprobar > 0;
    const piso = mezcla(p.piso, color, activa ? p.tinte : p.tinte * 0.35);
    luces += `<radialGradient id="luz-${s.id}"><stop offset="0" stop-color="${p.luz}" stop-opacity="${p.luzOp}"/><stop offset=".55" stop-color="${p.luz}" stop-opacity="${p.luzOp * 0.35}"/><stop offset="1" stop-color="${p.luz}" stop-opacity="0"/></radialGradient>`;
    let g = caja(x, y, -0.14, 2, 2, 0.14, [piso, p.losa[0], p.losa[1]]);
    const altoFondo = s.f === 0 ? alto : 0.17; const altoIzq = s.c === 0 ? alto : 0.17;
    // pared izquierda (x fija) y pared del fondo (y fija), con el corte pintado como en una maqueta
    g += caja(x, y, 0, fino, 2, altoIzq, [p.corte, p.muro[0], p.muro[1]]) + caja(x, y, 0, 2, fino, altoFondo, [p.corte, p.muro[0], p.muro[1]]);
    if (s.c === 0 && s.f !== 2) g += enIzquierda(x + 0.085, y + (s.f === 0 ? 0.72 : 0.42), 1.1, `<rect width="${s.f === 0 ? 44 : 24}" height="38" rx="1.500" fill="url(#cielo)"/><path d="M${s.f === 0 ? 22 : 12} 0V38M0 19H${s.f === 0 ? 44 : 24}" stroke="${p.muro[0]}" stroke-width="2"/>`);
    if (activa) g += charco(x + 1.05, y + 1.1, p, s.id);
    g += lampara(x + 0.34, y + 0.36, p, activa, s.c === 0 || s.f === 0 ? 0.98 : 0.9);
    g += s.dibujar(x, y, p, a, datos);
    if (letras) g += enBorde(x + 1.88, y + (s.f === 2 ? 1.84 : 1.48), `<text style="font-family:var(--fuente-panel),'Segoe UI',sans-serif" font-size="${s.nombre.length > 9 ? 15 : 18}" font-weight="600" letter-spacing="-.2" fill="${p.letra}" opacity="${activa ? Math.min(1, p.letraOp + 0.3) : p.letraOp}">${s.nombre}</text>`);
    const dicho = a ? `${s.nombre}. ${a.nombre}: ${a.frase}` : s.id === 'set' ? `Tu set. ${datos.grabar ? `${datos.grabar} ${datos.grabar === 1 ? 'guion listo' : 'guiones listos'} para grabar` : 'Nada por grabar'}` : `Tu OK. ${datos.aprobar ? `${datos.aprobar} por ver` : 'Todo al día'}`;
    cuerpo += enlaces ? `<a class="sala${activa ? ' activa' : ''}" data-sala="${s.id}" href="#/${s.vista === 'set' ? 'guiones' : s.vista === 'salida' ? 'calendario' : s.vista}" aria-label="${dicho.replace(/["<>&]/g, '')}">${g}<polygon class="realce" points="${pts([[x, y, 0], [x + 2, y, 0], [x + 2, y + 2, 0], [x, y + 2, 0]])}"/></a>` : `<g class="sala">${g}</g>`;
  }
  return `<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.cielo[0]}"/><stop offset="1" stop-color="${p.cielo[1]}"/></linearGradient>${luces}</defs>${cuerpo}<g id="ruta"></g>`;
}
export function centroDeSala(id, z = 0.75) { const s = SALAS.find((k) => k.id === id); return P(s.c * PASO + 1, s.f * PASO + 1, z); }

// Datos del panel → lo que se ve en la oficina
export function datosOficina(d) {
  const semana = Array(7).fill(0); const lunes = new Date(); lunes.setHours(0, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  for (const p of [...d.piezas.filter((x) => x.estado !== 'publicada' || x.fecha), ...d.guiones]) { if (!p.fecha) continue; const i = Math.floor((new Date(p.fecha) - lunes) / 864e5); if (i >= 0 && i < 7) semana[i]++; }
  const c = d.estado.cuenta;
  return { radar: c.radar, referencias: d.referencias.length, vistas: d.vistas || [], estilo: d.cerebro.filter((s) => s.estado === 'confirmado').length, guiones: c.porGrabar, semana, linkedin: d.piezas.filter((p) => p.red === 'linkedin' && p.estado !== 'publicada').length, grabar: c.porGrabar, historias: c.historias, comentarios: c.comentarios, aprobar: c.aprobar };
}
// La cara sola, como texto, para ponerla en cualquier parte del panel
export const caraSvg = (id) => (PIEL[id] ? cabezaSvg(id) : '');
