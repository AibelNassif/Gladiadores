// El ludus visto de lejos, como pantalla principal. Cada edificio se toca y abre su panel (app.js).
// Los edificios aparecen y crecen con las obras: mejoras del ludus y puestos del patio.
// Los edificios son modelos 3D sacados a una hoja (herramientas/edificios.js); el cielo, el piso y los carteles son planos.
// El cuadro mide 1000 x 498; encuadre() lo estira al lugar que haya.
import { HOJA, MAPA } from './ludus-mapa.js';

const T = '#22123a', C = { noche: '#24123f', violeta: '#3a1a63', lila: '#5a2b94', hueso: '#fff0cf', arena: '#ffd683', oro: '#ffc02e', rojo: '#dc2f18', azul: '#1f5fd6', patio: '#f6c36a', lote: '#e9c27c', agua: '#38c1d9', tierra: '#ffa04a', aire: '#fffaf0', sandia: '#3f9d4a' };
const sw = `stroke="${T}" stroke-width="4" stroke-linejoin="miter"`;
const r = (x, y, w, h, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${sw} ${extra}/>`;
const pol = (pts, f) => `<polygon points="${pts}" fill="${f}" ${sw}/>`;
const placa = (x, y, t) => { const w = t.length * 17 + 26; return `<g class="placa"><rect x="${x - w / 2}" y="${y}" width="${w}" height="34"/><text x="${x}" y="${y + 25}" text-anchor="middle">${t}</text></g>`; };

// Qué abre cada lugar: la ruta del panel.
export const EDIFICIOS = { coliseo: 'liga', barracas: 'barracas', casa: 'cuentas', armeria: 'armeria', entrenadores: 'entrenadores', enfermeria: 'enfermeria', puerta: 'puerta', patio: 'entrenar', taller: 'taller', arena: 'arena' };

// Un edificio de la hoja 3D, parado con su pie en (x, y). U: unidades del cuadro por unidad del modelo.
const U = 40, HREF = '/web/ludus-edificios.webp';
const spr = (k, x, y, s = 1) => { const [sx, sy, w, h, ax, ay] = MAPA[k], q = U / HOJA.px * s; return `<svg x="${(x - ax * q).toFixed(1)}" y="${(y - ay * q).toFixed(1)}" width="${(w * q).toFixed(1)}" height="${(h * q).toFixed(1)}" viewBox="${sx} ${sy} ${w} ${h}"><image href="${HREF}" width="${HOJA.ancho}" height="${HOJA.alto}"/></svg>`; };

// L: el ludus de la API (mejoras, espacios con anda, elemento). nuevo: la obra recién hecha, que aparece con un salto.
export function escena(L, nuevo = '') {
  const m = L.mejoras, e = L.espacios, el = ['agua', 'tierra', 'aire'].includes(L.elemento) ? L.elemento : 'tierra';
  const lugar = (k, nombre, dentro) => `<g class="edif${nuevo === k ? ' nuevo' : ''}" data-lugar="${k}" role="link" tabindex="0" aria-label="${nombre}">${dentro}</g>`;
  const salta = (k, d) => nuevo === k ? `<g class="nuevo">${d}</g>` : d;
  const lote = (k, nombre, x, y, w, h, px, py) => `<g class="edif lote" data-lugar="${k}" role="link" tabindex="0" aria-label="Lugar para ${nombre}">${r(x, y, w, h, C.lote, 'stroke-dasharray="12 8"')}${spr('escombros', x + w / 2, y + h * 0.72)}${placa(px, py, '+ ' + nombre)}</g>`;
  let s = '';
  // Cielo, cerro y el Coliseo a lo lejos. Cielo y piso sobran hacia los costados para cualquier pantalla.
  s += `<rect x="-3000" y="-3000" width="7000" height="3260" fill="${C.noche}"/>`;
  s += [[60, 40], [210, 80], [330, 30], [860, 50], [930, 120], [560, 40], [-120, 90], [1120, 70]].map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="6" fill="${C.hueso}"/>`).join('');
  s += `<circle cx="120" cy="70" r="34" fill="${C.hueso}" ${sw}/>`;
  s += pol('-3000,260 -3000,235 0,235 160,200 380,222 560,150 705,112 860,150 1000,196 4000,196 4000,260', C.violeta);
  s += lugar('coliseo', 'Coliseo: liga, fechas e invitaciones', `${spr('coliseo', 705, 112, 0.8)}${placa(705, 124, 'Coliseo')}`);
  s += `<rect x="-3000" y="250" width="7000" height="3000" fill="${C.arena}"/>`;
  s += r(-3000, 236, 7000, 22, C.lila);
  // Fondo: barracas (con su ala si hay tercera cama), tu casa, entrenadores y enfermería.
  s += lugar('barracas', 'Barracas', `${salta('cama', spr(`barracas-${el}-${m.cama ? 1 : 0}`, 275, 282))}${placa(275, 290, 'Barracas')}`);
  s += lugar('casa', 'Tu casa: cuentas y obras', `${spr(`casa-${el}`, 500, 282)}${placa(500, 290, 'Tu casa')}`);
  s += lugar('entrenadores', 'Casa de entrenadores', `${salta('casa', spr(`entrenadores-${m.casa ? 1 : 0}`, 700, 282))}${placa(700, 292, 'Entrenadores')}`);
  s += m.enfermeria ? lugar('enfermeria', 'Enfermería', `${spr('enfermeria', 880, 326)}${placa(880, 334, 'Enfermería')}`) : lote('enfermeria', 'Enfermería', 812, 244, 136, 80, 880, 334);
  // Frente: la puerta de reclutas (un banderín por nivel), la armería, el patio, el taller y la arena propia.
  s += lugar('puerta', 'Puerta de reclutas', `${spr(`puerta-${Math.min(5, Math.max(1, m.puerta))}`, 105, 430)}${placa(105, 444, 'Puerta')}`);
  s += lugar('armeria', 'Armería', `${spr('armeria', 238, 446)}${placa(238, 456, 'Armería')}`);
  // Un puesto por stat, del tamaño de su nivel. Si está en obra, lleva andamio.
  // Los puestos van sobre el eje del patio, que la cámara ve de costado: cada unidad hacia la derecha sube un poco.
  const obra = (k, x, y) => e[k].anda < e[k].n ? `<g class="andamio">${r(x - 36, y - 76, 72, 84, 'none', 'stroke-dasharray="8 6"')}${r(x - 2, y - 90, 4, 14, T)}</g>` : '';
  const nv = k => Math.min(5, Math.max(1, e[k].anda)), eje = wx => [485 + wx * U * 0.949, 412 - wx * U * 0.151];
  const puesto = (k, dib, wx) => { const [x, y] = eje(wx); return spr(`${dib}-${nv(k)}`, x, y) + obra(k, x, y); };
  s += lugar('patio', 'Patio de entrenamiento', `${spr('patio', 485, 412)}${puesto('fuerza', 'poste', -3.5)}${puesto('agilidad', 'sandias', -1.2)}${puesto('resistencia', 'roca', 1.2)}${puesto('maestria', 'tambor', 3.5)}${placa(470, 462, 'Patio')}`);
  s += m.taller ? lugar('taller', 'Taller de recuerdos', `${spr('taller', 742, 444)}${placa(742, 454, 'Taller')}`) : lote('taller', 'Taller', 702, 376, 96, 72, 750, 454);
  s += m.arena ? lugar('arena', 'Arena propia', `${m.toldo ? salta("toldo", spr("toldo", 900, 404, 0.9)) : ''}${spr(`arena-${Math.min(3, m.arena)}`, 900, 432, 0.9)}${m.puestos ? salta('puestos', spr('puestos', 836, 452)) : ''}${placa(905, 454, 'Arena')}`) : lote('arena', 'Arena', 818, 376, 172, 76, 904, 454);
  return s;
}

// Estira el cuadro al lugar que hay: lo que sobra va al cielo y a los costados, nunca se corta un edificio.
export function encuadre(svg) {
  const b = svg.getBoundingClientRect(); if (!b.width || !b.height) return;
  const k = Math.min(b.width / 1000, b.height / 498), W = b.width / k, H = b.height / k;
  svg.setAttribute('viewBox', `${(1000 - W) / 2} ${496 - H} ${W} ${H}`);
}
