// El ludus visto de lejos, como pantalla principal. Cada edificio se toca y abre su panel (app.js).
// Es una escena pintada (web/ludus-fondo.webp, con los lotes vacíos) y encima una capa por obra y por nivel,
// sacadas de las imágenes de Gemini con herramientas/ludus-capas.py. Todo va en coordenadas de la pintura: 2576 x 1104.
// encuadre() la acomoda al lugar que haya: lo que sobra va al cielo; si sobra ancho, se corta cielo y un poco de piso.
import { CAPAS } from './ludus-capas.js';

const ANCHO = 2576, ALTO = 1104, CIELO = '#221e33';

// Qué abre cada lugar: la ruta del panel.
export const EDIFICIOS = { coliseo: 'liga', barracas: 'barracas', casa: 'cuentas', armeria: 'armeria', entrenadores: 'entrenadores', enfermeria: 'enfermeria', puerta: 'puerta', patio: 'entrenar', taller: 'taller', arena: 'arena' };

// De qué obra sale cada capa: así la que se acaba de construir aparece con un salto.
const OBRA = { ala: 'cama', torre: 'casa', toldo: 'toldo', taller: 'taller', puestos: 'puestos' };
const obraDe = c => OBRA[c] ?? c.replace(/-\d$/, '').replace('tambor', 'maestria');

// Zonas para tocar cada edificio [x, y, ancho, alto]: las de atrás primero, así las de adelante quedan arriba.
const ZONA = { coliseo: [2030, 300, 400, 150], casa: [850, 150, 560, 300], puerta: [0, 160, 470, 840], armeria: [470, 440, 400, 540], barracas: [860, 440, 370, 400], entrenadores: [1350, 260, 470, 420], patio: [980, 790, 740, 300] };

// Los tramos de un nivel: tantas rayitas como niveles tiene, llenas hasta el actual.
const tramos = (n, de) => Array.from({ length: de }, (_, i) => `<rect class="${i < n ? 'lleno' : ''}" x="${i * 10}" y="0" width="7" height="4"/>`).join('');

// Un cartelito con el nombre, parado en (x, y) de la pintura. encuadre() lo deja siempre del mismo tamaño en pantalla.
const placa = (x, y, t, nivel = 0, de = 0, extra = '') => {
  const w = Math.round(t.length * 6.3 + 14), h = de ? 24 : 17;
  return `<g class="placa${extra}" data-x="${x}" data-y="${y}" transform="translate(${x} ${y}) scale(3)"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="3"/><text x="0" y="${de ? -11.5 : -4.8}" text-anchor="middle">${t}</text>${de ? `<g class="tramos" transform="translate(${-(de * 10 - 3) / 2} -8)">${tramos(nivel, de)}</g>` : ''}</g>`;
};

// L: el ludus de la API (mejoras, espacios con anda). nuevo: la obra recién hecha, que aparece con un salto.
export function escena(L, nuevo = '') {
  const m = L.mejoras, e = L.espacios;
  const nv = (n, bajo, alto) => n <= bajo ? 1 : n >= alto ? 5 : 0; // 1: la capa chica; 5: la mejor; 0: la de la pintura de fondo
  const puerta = Math.min(5, Math.max(1, m.puerta || 1)), arena = Math.min(3, m.arena || 0), enfermeria = Math.min(3, Math.max(1, m.enfermeria || 1)) /* viene con el ludus */;
  // Las capas que van según lo construido. Se dibujan en el orden de CAPAS, que es el de la pintura (de atrás hacia adelante).
  const hay = new Set();
  if (m.cama) hay.add('ala');
  if (m.casa) hay.add('torre');
  if (arena) hay.add(`arena-${arena}`);
  if (arena > 1 && m.toldo) hay.add('toldo'); // el toldo va sobre las gradas: el corral del nivel 1 no tiene dónde colgarlo
  if (enfermeria) hay.add(`enfermeria-${enfermeria}`);
  if (m.taller) hay.add('taller');
  if (arena && m.puestos) hay.add('puestos');
  if (nv(puerta, 2, 5)) hay.add(`puerta-${nv(puerta, 2, 5)}`);
  for (const [k, c] of [['fuerza', 'fuerza'], ['agilidad', 'agilidad'], ['maestria', 'tambor'], ['resistencia', 'resistencia']]) { const n = nv(Math.max(1, e[k]?.anda ?? 1), 2, 5); if (n) hay.add(`${c}-${n}`); }
  const img = c => { const [x, y, w, h] = CAPAS[c]; return `<image class="capa${nuevo && obraDe(c) === nuevo ? ' nuevo' : ''}" href="/web/ludus-${c}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`; };
  let s = `<rect x="-3000" y="-4000" width="${ANCHO + 6000}" height="${4000 + ALTO / 2}" fill="${CIELO}"/>`;
  s += `<image href="/web/ludus-fondo.webp" x="0" y="0" width="${ANCHO}" height="${ALTO}" preserveAspectRatio="none"/>`;
  s += `<defs><linearGradient id="placa-madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4331"/><stop offset="1" stop-color="#2e2019"/></linearGradient><linearGradient id="cielo-borde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CIELO}"/><stop offset="1" stop-color="${CIELO}" stop-opacity="0"/></linearGradient></defs><rect x="0" y="-1" width="${ANCHO}" height="90" fill="url(#cielo-borde)"/>`;
  s += Object.keys(CAPAS).filter(c => hay.has(c)).map(img).join('');

  // Lo que se toca: una zona por edificio con su cartelito. Los lotes vacíos llevan "+ nombre".
  const lugar = (k, nombre, [x, y, w, h], cartel) => `<g class="edif" data-lugar="${k}" role="link" tabindex="0" aria-label="${nombre}"><rect class="zona" x="${x}" y="${y}" width="${w}" height="${h}"/>${cartel}</g>`;
  const lote = (k, nombre, [x, y, w, h], px, py) => `<g class="edif lote" data-lugar="${k}" role="link" tabindex="0" aria-label="Lugar para ${nombre}"><rect class="zona" x="${x}" y="${y}" width="${w}" height="${h}"/>${placa(px, py, '+ ' + nombre, 0, 0, ' vacia')}</g>`;
  const enObra = ['fuerza', 'agilidad', 'resistencia', 'maestria'].some(k => e[k] && e[k].anda < e[k].n);
  let t = '';
  t += lugar('coliseo', 'Coliseo: liga, fechas e invitaciones', ZONA.coliseo, placa(2230, 330, 'Coliseo'));
  t += lugar('casa', 'Tu casa: cuentas y obras', ZONA.casa, placa(1130, 200, 'Tu casa'));
  t += lugar('barracas', `Barracas: ${m.cama ? 3 : 2} camas`, ZONA.barracas, placa(1060, 835, 'Barracas', m.cama ? 2 : 1, 2));
  t += lugar('entrenadores', 'Casa de entrenadores', ZONA.entrenadores, placa(1480, 330, 'Entrenadores', m.casa ? 2 : 1, 2));
  t += lugar('armeria', 'Armería', ZONA.armeria, placa(660, 985, 'Armería'));
  t += lugar('puerta', `Puerta de reclutas, nivel ${puerta}`, ZONA.puerta, placa(235, 1000, 'Puerta', puerta, 5));
  t += lugar('patio', 'Patio de entrenamiento', ZONA.patio, placa(1250, 1088, enObra ? 'Patio · en obra' : 'Patio'));
  t += arena ? lugar('arena', `Arena propia, nivel ${arena}`, CAPAS[`arena-${arena}`], placa(2400, 1000, 'Arena', arena, 3)) : lote('arena', 'Arena', [2220, 600, 356, 420], 2400, 880);
  t += enfermeria ? lugar('enfermeria', `Enfermería, nivel ${enfermeria}`, CAPAS[`enfermeria-${enfermeria}`], placa(1800, 945, 'Enfermería', enfermeria, 3)) : lote('enfermeria', 'Enfermería', CAPAS['enfermeria-1'], 1800, 870);
  t += m.taller ? lugar('taller', 'Taller de recuerdos', CAPAS.taller, placa(2030, 1005, 'Taller')) : lote('taller', 'Taller', CAPAS.taller, 2050, 985);
  return s + t;
}

// Acomoda la pintura al lugar que hay, sin deformarla, y deja los cartelitos siempre del mismo tamaño en pantalla.
// Si el lugar es más alto que la pintura, se acerca hasta cortar como mucho un 8% de los costados (se ven arrastrando)
// y lo que sigue sobrando va al cielo. Si es más ancho, se corta cielo y después un poco de piso.
let corrido = 0.5; // cuánto está corrida la pintura de costado: 0 muestra el borde izquierdo, 1 el derecho
export function encuadre(svg) {
  const b = svg.getBoundingClientRect(); if (!b.width || !b.height) return;
  const r = b.width / b.height, R = ANCHO / ALTO;
  let x = 0, y = 0, w = ANCHO, h = ALTO;
  if (r <= R) { w = Math.max(ALTO * r, ANCHO * 0.92); h = w / r; x = (ANCHO - w) * corrido; y = ALTO - h; }
  else { h = Math.max(ANCHO / r, 910); y = Math.min(ALTO - h, 150); w = h * r; x = (ANCHO - w) / 2; }
  svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  medir(svg); document.fonts?.ready.then(() => medir(svg));
  if (!svg.dataset.arrastra) arrastrable(svg);
}

// Arrastrar de costado corre la pintura cuando no entra entera. Si se arrastró, ese toque no abre ningún edificio.
function arrastrable(svg) {
  svg.dataset.arrastra = '1';
  let desde = null, movio = false;
  svg.addEventListener('pointerdown', e => { desde = { x: e.clientX, c: corrido }; movio = false; });
  svg.addEventListener('pointermove', e => {
    if (!desde) return;
    const v = svg.viewBox.baseVal, sobra = ANCHO - v.width, dx = e.clientX - desde.x;
    if (sobra <= 1 || (!movio && Math.abs(dx) < 8)) return;
    movio = true; corrido = Math.min(1, Math.max(0, desde.c - dx * (v.width / svg.getBoundingClientRect().width) / sobra));
    svg.setAttribute('viewBox', `${(sobra * corrido).toFixed(1)} ${v.y} ${v.width} ${v.height}`); colocar(svg);
  });
  const fin = () => { desde = null; };
  svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin); svg.addEventListener('pointerleave', fin);
  svg.addEventListener('click', e => { if (movio) { e.stopPropagation(); e.preventDefault(); movio = false; } }, true);
}

// El ancho de cada cartelito sale del texto ya dibujado, con la letra que haya.
function medir(svg) {
  svg.querySelectorAll('.placa').forEach(p => { const t = p.querySelector('text'), r = p.querySelector('rect'), w = Math.max(t.getComputedTextLength() + 14, 44); r.setAttribute('width', w.toFixed(1)); r.setAttribute('x', (-w / 2).toFixed(1)); });
  colocar(svg);
}

// Cada cartelito del mismo tamaño en pantalla (en pantallas grandes, un poco más grande) y sin salirse por los costados.
function colocar(svg) {
  const v = svg.viewBox.baseVal, ancho = svg.getBoundingClientRect().width; if (!ancho) return;
  const u = v.width / ancho * Math.min(1.3, Math.max(1, ancho / 760));
  svg.querySelectorAll('.placa').forEach(p => {
    const m = (+p.querySelector('rect').getAttribute('width') / 2 + 6) * u;
    const x = Math.min(v.x + v.width - m, Math.max(v.x + m, +p.dataset.x));
    p.setAttribute('transform', `translate(${x.toFixed(1)} ${p.dataset.y}) scale(${u.toFixed(3)})`);
  });
}
