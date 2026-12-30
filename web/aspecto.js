// El aspecto de cada gladiador: color, dibujo y piel, sorteados una vez con su número (`aspecto` en la base).
// Solo es para ver: no toca el combate. El mismo número da siempre la misma bestia, en vivo, en repeticiones y para todos.
// Una de cada 50 sale rara: se ve distinta y pelea igual.

// Dibujos que sabe pintar `pinta` (web/bestias.js). El número va al shader.
export const DIBUJO = { liso: 0, rayas: 1, manchas: 2, anillos: 3, moteado: 4, reticulado: 5, atigrado: 6 };
export const RARO = 1 / 50;

// Piel de la mitad persona.
const PIELES = ['#f0b48a', '#d9936a', '#c9673f', '#a8623f', '#7b4a5e', '#6d3b3a'];

// Por especie: colores (a: el animal, b: lo claro, o: lo oscuro, p: el dibujo) y qué dibujos le quedan.
// n es cómo se dice: "pulpo naranja con manchas".
const c = (n, a, b, o, p) => ({ n, a, b, o, p });
const ESPECIES = {
  pulpo: {
    escala: 1,
    colores: [c('naranja', '#ff7a2e', '#ffc08a', '#a8401c', '#fff0cf'), c('coral', '#ff5a6e', '#ffb3b8', '#9e2238', '#ffe0a8'), c('azul', '#2f6fe0', '#8ec5ff', '#163c8a', '#ffd683'), c('violeta', '#8a4fd8', '#d2b3ff', '#4a2390', '#ffc02e'), c('blanco', '#f6ecdb', '#ffffff', '#b8a68c', '#c4123c'), c('arena', '#e3b977', '#f7deb0', '#9a6a33', '#6d3b3a')],
    dibujos: ['liso', 'manchas', 'rayas', 'reticulado', 'moteado'],
    raros: [{ n: 'de anillos azules', a: '#f2cf3a', b: '#fff2a8', o: '#9a7a12', p: '#1e5bff', dibujo: 'anillos' }, { n: 'dorado', a: '#ffc02e', b: '#fff0a0', o: '#a8701a', p: '#fff6d8', dibujo: 'moteado' }],
  },
  cangrejo: {
    escala: 1,
    colores: [c('rojo', '#e8361f', '#ff9a6e', '#8f1524', '#ffd683'), c('naranja', '#ff8a2e', '#ffc69a', '#a8461c', '#fff0cf'), c('verde oliva', '#7f8f3a', '#c9d48a', '#4a5520', '#e3b977'), c('violeta', '#7a4fb8', '#c9a8f0', '#3f2378', '#ffc02e'), c('arena', '#d9b07a', '#f2d9b0', '#8f6a3a', '#7b4a5e')],
    dibujos: ['liso', 'moteado', 'manchas', 'rayas'],
    raros: [{ n: 'azul eléctrico', a: '#1e7bff', b: '#8fd0ff', o: '#0f3a8f', p: '#e6f6ff', dibujo: 'moteado' }, { n: 'albino', a: '#fff6e6', b: '#ffffff', o: '#d9c8b0', p: '#ffb3b8', dibujo: 'liso' }],
  },
  tatu: {
    escala: 1,
    colores: [c('marrón', '#a8623f', '#e0a37a', '#5e321f', '#f0c79a'), c('gris', '#8c8a96', '#cfcbd6', '#4a4856', '#f2ece0'), c('arena', '#d9b07a', '#f2d9b0', '#8a6334', '#6d3b3a'), c('negro', '#4a3a4f', '#8a7a8f', '#241a2a', '#e0a37a')],
    dibujos: ['liso', 'rayas', 'moteado', 'manchas'],
    raros: [{ n: 'rosado, como el pichiciego', a: '#ff9ec4', b: '#ffd6e6', o: '#b0507a', p: '#fff0f6', dibujo: 'liso' }, { n: 'de oro', a: '#ffc02e', b: '#fff0a0', o: '#a8701a', p: '#fff6d8', dibujo: 'rayas' }],
  },
  toro: {
    escala: 1.4,
    colores: [c('negro', '#3a2a40', '#6d5a72', '#1c1222', '#f6ecdb'), c('colorado', '#a8401c', '#e0875a', '#5e1f10', '#f6ecdb'), c('blanco', '#f4ecdf', '#ffffff', '#b8a68c', '#3a2a40'), c('bayo', '#d9a86a', '#f2d2a0', '#8f5f2a', '#5e321f'), c('hosco', '#5e3a2a', '#9a6a4a', '#2a1a14', '#d9a86a')],
    dibujos: ['liso', 'manchas', 'atigrado', 'manchas', 'liso'],
    raros: [{ n: 'overo azul', a: '#c8d2e6', b: '#eef2fa', o: '#5a6a8a', p: '#2a3a5e', dibujo: 'manchas' }, { n: 'blanco de cuernos negros', a: '#ffffff', b: '#ffffff', o: '#d9d2c4', p: '#ffffff', dibujo: 'liso', cuernos: '#2b1a45' }],
  },
  halcon: {
    escala: 1.2,
    colores: [c('marrón', '#8a4f2a', '#e8c49a', '#4a2614', '#fff0cf'), c('gris', '#7c8496', '#d6dbe6', '#3a4050', '#2b1a45'), c('negro', '#3a2e48', '#7a6a8a', '#1c1424', '#ffc02e'), c('canela', '#c9783f', '#f2c79a', '#7a3f1c', '#4a2614')],
    dibujos: ['liso', 'rayas', 'moteado', 'rayas'],
    raros: [{ n: 'blanco, como el gerifalte', a: '#fbf6ec', b: '#ffffff', o: '#c8bfae', p: '#3a2e48', dibujo: 'moteado' }, { n: 'de fuego', a: '#ff5a1e', b: '#ffc02e', o: '#9e1f10', p: '#fff0a0', dibujo: 'rayas' }],
  },
  avispa: {
    escala: 1.5,
    colores: [c('amarilla', '#ffc02e', '#fff0a0', '#a8701a', '#2b1a45'), c('roja', '#e8361f', '#ff9a6e', '#8f1524', '#2b1a45'), c('naranja', '#ff8a2e', '#ffc69a', '#a8461c', '#2b1a45'), c('blanca', '#f6ecdb', '#ffffff', '#b8a68c', '#2b1a45')],
    dibujos: ['rayas'],
    raros: [{ n: 'azul metálico', a: '#2a5ad6', b: '#8ec5ff', o: '#122a70', p: '#0e0a24', dibujo: 'rayas' }, { n: 'verde esmeralda', a: '#1fb36a', b: '#9af0c4', o: '#0e5a34', p: '#0e2a1c', dibujo: 'rayas' }],
  },
  // Los jefes: siempre iguales, para que se los reconozca.
  tiburon: { escala: 1, colores: [c('gris azulado', '#5f7894', '#eef2f6', '#2e3e55', '#fff0cf')], dibujos: ['liso'], raros: [c('gris azulado', '#5f7894', '#eef2f6', '#2e3e55', '#fff0cf')] },
  oso: { escala: 1, colores: [c('pardo', '#7a4a2a', '#d9a86a', '#3e2414', '#f2d2a0')], dibujos: ['liso'], raros: [c('pardo', '#7a4a2a', '#d9a86a', '#3e2414', '#f2d2a0')] },
  aguila: { escala: 1, colores: [c('pardo de cabeza blanca', '#5e3a22', '#fbf6ec', '#2a1a10', '#ffc02e')], dibujos: ['liso'], raros: [c('pardo de cabeza blanca', '#5e3a22', '#fbf6ec', '#2a1a10', '#ffc02e')] },
};

// mulberry32: chico y siempre igual en todos los navegadores.
export function azar(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const de = (r, xs) => xs[Math.floor(r() * xs.length)];
// Peleas viejas o fichas sin número: sale del nombre, así igual cambia de gladiador a gladiador.
export const numeroDe = (asp, nombre = '') => Number.isFinite(asp) ? asp : [...String(nombre)].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

// Para una clase y un número, cómo se ve. El sorteo de la piel va primero, así el novato que se gradúa conserva su cara.
export function aspectoDe(clase, numero) {
  const r = azar(numero), piel = de(r, PIELES), E = ESPECIES[clase];
  // Las tiradas se hacen siempre, haya especie o no, para que cada parte dependa solo del número.
  const raro = r() < RARO, k = r(), q = r(), escala = 0.75 + r() * 0.7, giro = r() * Math.PI, ancho = r();
  if (!E) return { clase, piel, raro: false, nombre: '' };
  const col = raro ? E.raros[Math.floor(k * E.raros.length)] : E.colores[Math.floor(k * E.colores.length)];
  const dibujo = raro ? col.dibujo : E.dibujos[Math.floor(q * E.dibujos.length)];
  // La avispa siempre es a rayas; lo que cambia es el ancho.
  const nombre = `${col.n}${dibujo === 'liso' || clase === 'avispa' ? '' : ` ${dibujo === 'rayas' ? 'con rayas' : dibujo === 'manchas' ? 'con manchas' : dibujo === 'moteado' ? 'moteado' : dibujo === 'reticulado' ? 'con red' : dibujo === 'atigrado' ? 'barcino' : 'con anillos'}`}`;
  return { clase, piel, raro, a: col.a, b: col.b, o: col.o, p: col.p, cuernos: col.cuernos, dibujo: DIBUJO[dibujo], escala: escala * E.escala, giro, ancho: clase === 'avispa' ? 0.3 + ancho * 0.4 : 0.5, nombre };
}
