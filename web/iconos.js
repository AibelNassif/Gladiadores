// Íconos del juego, pintados como las bestias: color plano, una franja de sombra abajo a la derecha con rayado de tinta,
// y contorno fino. Grilla de 24. Ver DESIGN.md. Las ideas y las pantallas de prueba están en la propuesta "Íconos para Gladiadores".
// ic(id) devuelve el SVG; el nombre y la ayuda de cada uno van en I[id][0] y I[id][1], para el cuadrito (pista.js).
const C = { noche:'#24123f', tinta:'#22123a', violeta:'#3a1a63', lila:'#5a2b94', claro:'#d9c6ff', hueso:'#fff0cf', arena:'#ffd683', oro:'#ffc02e', rojo:'#dc2f18', azul:'#1f5fd6', agua:'#38c1d9', tierra:'#ffa04a', madera:'#d0813f', piedra:'#b9a6dc', verde:'#86cf4c', corazon:'#ff5a3c', teja:'#e8683a', acero:'#dfe8f5', hierro:'#aab0c4', bronce:'#e0a04a', norico:'#8fc0ea', cuero:'#a9643a' };
// Sombra de cada color: el mismo tono, más oscuro y hacia el violeta, como en los modelos 3D.
const S = { noche:'#170a2b', tinta:'#22123a', violeta:'#26104a', lila:'#3d1a6b', claro:'#a88ee0', hueso:'#e6c88f', arena:'#e3a94a', oro:'#d98a16', rojo:'#9e1c10', azul:'#123f99', agua:'#1d86a3', tierra:'#cf6a22', madera:'#9a5226', piedra:'#8a72b8', verde:'#4c962b', corazon:'#bf2c1b', teja:'#ad421d', acero:'#9fb0cc', hierro:'#6f7590', bronce:'#a86a1f', norico:'#4f7fb8', cuero:'#6e3c1f' };

// ---------- Íconos ----------
// Cada parte: [color, formas]. 'det' = hueco de tinta; 'lin' = línea de tinta.
const hoja = (x, y, a) => `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="1.7" ry="3.2" transform="rotate(${a.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})"/>`;
let laurel = ''; for (let i = 0; i < 5; i++) { const a = 105 + i * 26, t = a * Math.PI / 180, px = 12 + 7.8 * Math.cos(t), py = 13 + 7.8 * Math.sin(t); for (const s of [-1, 1]) { const th = a + s * 42, tt = th * Math.PI / 180, x = px - Math.sin(tt) * 2.6, y = py + Math.cos(tt) * 2.6; laurel += hoja(x, y, th) + hoja(24 - x, y, -th); } }
let arcos = ''; for (const y of [9.5, 15.5]) for (const x of [4.2, 8.1, 12, 15.9, 19.8]) arcos += `<path d="M${x - 1.25} ${y + 3.6}v-2.3a1.25 1.25 0 0 1 2.5 0v2.3Z"/>`;
const rot = (r, s) => s.replace(/\/>/g, ` transform="rotate(${r} 12 12)"/>`);
const hoja1 = 'M10 4.5 12 1l2 3.5V14h-4Z', guarda = 'M7 14h10v2.4H7Z', puno = 'M11 16.4h2v4.2h-2Z';
export const I = {
  pelea: ['Pelea', 'Elegí a quién mandás y con qué táctica.', [['acero', rot(45, `<path d="${hoja1}"/>`)], ['oro', rot(45, `<path d="${guarda}"/>`)], ['madera', rot(45, `<path d="${puno}"/>`)], ['acero', rot(-45, `<path d="${hoja1}"/>`)], ['oro', rot(-45, `<path d="${guarda}"/>`)], ['madera', rot(-45, `<path d="${puno}"/>`)]]],
  entrenar: ['Entrenar', 'Qué practica cada gladiador esta noche.', [['piedra', '<path d="M4.5 20h15v3h-15Z"/>'], ['madera', '<path d="M10 6.5h4V20h-4Z"/>'], ['madera', '<path d="M2.5 9h19v3.2h-19Z"/>'], ['madera', '<circle cx="12" cy="4.6" r="3.2"/>'], ['lin', '<path d="M10.4 15h3.2M10.4 17.6h3.2"/>']]],
  ludus: ['Ludus', 'Tu escuela: obras, puerta, entrenadores y cuentas.', [['hueso', '<path d="M3.5 9.5h17v10h-17Z"/>'], ['teja', '<path d="M1.5 10.2 12 3l10.5 7.2Z"/>'], ['det', '<path d="M9.6 19.5v-4.6a2.4 2.4 0 0 1 4.8 0v4.6Z"/>'], ['lin', '<path d="M5.8 12v6M18.2 12v6"/>'], ['piedra', '<path d="M1.5 19.5h21v3h-21Z"/>']]],
  liga: ['Liga', 'La tabla, las fechas y el Coliseo.', [['madera', '<path d="M11 1.5h2v21h-2Z"/>'], ['rojo', '<path d="M5.5 5.5h13v12l-6.5-3.2-6.5 3.2Z"/>'], ['oro', '<path d="M4 3.4h16V6H4Z"/>'], ['oro', '<circle cx="12" cy="10.2" r="2.4"/>']]],
  bestias: ['Bestias', 'Las seis clases y cómo pelea cada una.', [['rojo', '<path d="M3 2.5c3.6 4.5 4.8 10.4 3.4 19C4 16 2.5 10 3 2.5Z"/>'], ['rojo', '<path d="M9.2 1.5c3.8 5 5 11.5 3.4 20.5C10 16.5 8.6 9.5 9.2 1.5Z"/>'], ['rojo', '<path d="M15.6 2.5c3.6 4.5 4.8 10.4 3.4 19-2.4-5.5-3.9-11.5-3.4-19Z"/>']]],
  obras: ['Obras', 'Lo que construís en el ludus.', [['teja', '<path d="M2 16.5h9.5v6H2ZM11.5 16.5H21v6h-9.5ZM6.5 11h9.5v5.5H6.5Z"/>'], ['madera', rot(30, '<path d="M16.2 7h2v9.5h-2Z"/>').replace(/rotate\(30 12 12\)/, 'rotate(30 17 8)')], ['piedra', '<path d="M12.5 2h9.5v5.2h-9.5Z" transform="rotate(30 17 8)"/>']]],
  puerta: ['Puerta', 'Los voluntarios que vienen a pedir lugar.', [['piedra', '<path d="M3.5 22.5V11a8.5 8.5 0 0 1 17 0v11.5Z"/>'], ['madera', '<path d="M7 22.5V11.5a5 5 0 0 1 10 0v11Z"/>'], ['lin', '<path d="M10 8.2v14.3M12 6.6v15.9M14 8.2v14.3"/>']]],
  entrenadores: ['Entrenadores', 'Aceleran a todos los que practican su especialidad.', [['rojo', '<path d="M5.5 9.5C6 5 8.8 2 12.5 2S19 5 19.5 9.5h-3.2c-.5-2.4-2-3.8-3.8-3.8S9.2 7.1 8.7 9.5Z"/>'], ['oro', '<path d="M5 14.5a7 6.5 0 0 1 14 0v7h-4.5v-4h-5v4H5Z"/>'], ['det', '<path d="M8.5 13h7v2.2h-7Z"/>']]],
  cuentas: ['Cuentas', 'Lo que entra y lo que sale cada día.', [['madera', '<path d="M2.5 3.5h14v17h-14Z"/>'], ['det', '<path d="M5 6h9v12H5Z"/>'], ['lin', '<path d="M6.5 9h6M6.5 12h6M6.5 15h4"/>'], ['oro', '<circle cx="17.5" cy="16.5" r="5"/>'], ['lin', '<circle cx="17.5" cy="16.5" r="2.6"/>']]],
  tabla: ['Tabla', 'Las posiciones de la liga.', [['hueso', '<path d="M1.5 10h7v12h-7Z"/>'], ['madera', '<path d="M15.5 13h7v9h-7Z"/>'], ['oro', '<path d="M8.5 5h7v17h-7Z"/>']]],
  fechas: ['Fechas', 'Contra quién peleás y cuándo.', [['piedra', '<path d="M2.5 3.5h19v18h-19Z"/>'], ['lin', '<path d="M6 7.5v6M8.5 7.5v6M11 7.5v6M13.5 7.5v6M5 12.5l10-4M6 16.5v3M8.5 16.5v3"/>'], ['rojo', '<circle cx="17" cy="17.5" r="2.6"/>']]],
  coliseo: ['Coliseo', 'Las peleas grandes del fin de semana.', [['arena', '<path d="M1.5 8.5C1.5 6 6 4 12 4s10.5 2 10.5 4.5v11c0 1.8-4.7 3-10.5 3s-10.5-1.2-10.5-3Z"/>'], ['det', arcos]]],
  entrenamiento: ['Entrenamiento', 'Qué stat practica y con cuánta fuerza.', [['madera', '<path d="M5.5 10.5h13v3h-13Z"/>'], ['piedra', '<path d="M1 9h2.6v6H1ZM20.4 9H23v6h-2.6Z"/>'], ['piedra', '<path d="M3.6 5.5H7v13H3.6ZM17 5.5h3.4v13H17Z"/>']]],
  habilidades: ['Oficio', 'Lo que sabe hacer y lo que puede aprender.', [['hueso', '<path d="M4.5 4h13v16h-13Z"/>'], ['madera', '<path d="M3 2.4h16a1.6 1.6 0 0 1 0 3.2H3a1.6 1.6 0 0 1 0-3.2ZM3 18.4h16a1.6 1.6 0 0 1 0 3.2H3a1.6 1.6 0 0 1 0-3.2Z"/>'], ['oro', '<path d="M11 7.2l1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3Z"/>']]],
  ficha: ['Ficha', 'Todo sobre este gladiador.', [['hueso', '<path d="M4 2.5h16v19H4Z"/>'], ['lila', '<circle cx="12" cy="9" r="3.3"/>'], ['lila', '<path d="M6.5 18.5a5.5 5 0 0 1 11 0Z"/>']]],
  fuerza: ['Fuerza', 'Pega más fuerte y rompe guardias.', [['tierra', '<rect x="4.5" y="4" width="3.75" height="8" rx="1.85"/><rect x="8.25" y="3.4" width="3.75" height="8.6" rx="1.85"/><rect x="12" y="3.6" width="3.75" height="8.4" rx="1.85"/><rect x="15.75" y="4.6" width="3.75" height="7.4" rx="1.85"/>'], ['tierra', '<path d="M4.5 10h15v5.5a6.5 6.5 0 0 1-6.5 6.5h-2a6.5 6.5 0 0 1-6.5-6.5Z"/>'], ['tierra', '<path d="M3.5 12.4h8.6a2.2 2.2 0 0 1 0 4.4H3.5Z"/>']]],
  agilidad: ['Agilidad', 'Se mueve más rápido y esquiva mejor.', [['tierra', '<path d="M8 2h5l.6 11 6.4 2.6c1.6.7 2.5 1.8 2.5 3.4v1.5H8Z"/>'], ['madera', '<path d="M7 20h16v2.5H7Z"/>'], ['hueso', '<path d="M8.5 11.5C5 11.5 1.6 9 1 5.2c1.3.9 2.6 1.2 4 1C4.2 5 4 3.6 4.4 2.3c1.1 2 2.4 3.4 4.1 4.2Z"/>'], ['lin', '<path d="M8.4 9.5h5M8.4 14h5.4"/>']]],
  resistencia: ['Resistencia', 'Aguanta más y los estados le duran menos.', [['corazon', '<path d="M12 21.5C6 17.5 2 14 2 9.2 2 6 4.4 3.5 7.4 3.5c2 0 3.6 1 4.6 2.6 1-1.6 2.6-2.6 4.6-2.6 3 0 5.4 2.5 5.4 5.7 0 4.8-4 8.3-10 12.3Z"/>']]],
  maestria: ['Maestría', 'La stat definitiva. Se gana sobre todo peleando.', [['verde', laurel], ['rojo', '<path d="M9.5 20.5l2.5-1.5 2.5 1.5-1 2.5h-3Z"/>']]],
  moneda: ['Sestercios', 'La plata del ludus.', [['oro', '<circle cx="12" cy="12" r="9.5"/>'], ['lin', '<circle cx="12" cy="12" r="6.2"/>']]],
  fama: ['Fama', 'Con más fama te invitan a más eventos.', [['madera', '<path d="M1.2 8.8h2.6v6.4H1.2Z"/>'], ['oro', '<path d="M3 10.3h11v3.4H3Z"/>'], ['oro', '<path d="M13.5 6.5 21.5 2.5v19l-8-4Z"/>']]],
  energia: ['Energía', 'Entrenar cansa; con poca, entrenar fuerte puede lastimar.', [['oro', '<path d="M14 1 4 13.5h6.5L8.5 23 20 9.5h-6.5L16 1Z"/>']]],
  salir: ['Salir', 'Cerrar sesión.', [['madera', '<path d="M3 2.5h11v19H3Z"/>'], ['det', '<circle cx="11" cy="12" r="1.1"/>'], ['hueso', '<path d="M12.5 10.3h5.5V7l5 5-5 5v-3.3h-5.5Z"/>']]],
  descansar: ['Descansar', 'Recupera 40 de energía.', [['claro', '<path d="M14.5 2.2a9.8 9.8 0 1 0 7.6 15.6A8.2 8.2 0 0 1 14.5 2.2Z"/>'], ['oro', '<path d="M19 3l.8 1.8 1.8.8-1.8.8L19 8.2l-.8-1.8-1.8-.8 1.8-.8Z"/>']]],
  mirar: ['Invitar a mirar', 'Mandale el link a alguien para que vea la pelea.', [['hueso', '<path d="M12 5C6.5 5 2.5 9 1 12c1.5 3 5.5 7 11 7s9.5-4 11-7c-1.5-3-5.5-7-11-7Z"/>'], ['agua', '<circle cx="12" cy="12" r="4.2"/>'], ['det', '<circle cx="12" cy="12" r="1.8"/>']]],
  avisar: ['Recordármelo', 'Te avisa un rato antes de la pelea.', [['madera', '<circle cx="12" cy="20.2" r="2.3"/>'], ['oro', '<path d="M12 2.5c-4 0-6.5 3-6.5 7v5L3 18h18l-2.5-3.5v-5c0-4-2.5-7-6.5-7Z"/>']]],
  gota: ['Cuánto cansa', 'Cada gota es más esfuerzo esta noche.', [['agua', '<path d="M12 2C9 7 6 10.5 6 14.5a6 6 0 0 0 12 0C18 10.5 15 7 12 2Z"/>']]],
  tambor: ['Minijuego', 'Uno por gladiador y por día.', [['rojo', '<path d="M3 7.5h18v10c0 2-4 3.5-9 3.5s-9-1.5-9-3.5Z"/>'], ['hueso', '<ellipse cx="12" cy="7.5" rx="9" ry="3.5"/>'], ['lin', '<path d="M3 11l4.5 9M21 11l-4.5 9M9 11.5l3 9.5 3-9.5"/>'], ['madera', '<path d="M14 1.5l1.6.8-3.4 5.4-1-.6Z"/>']]],
  herido: ['Herido', 'No puede pelear hasta que se cure.', [['hueso', '<path d="M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5Z"/>'], ['rojo', '<path d="M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5Z"/>']]],
  frente: ['Ir al frente', 'Presiona y no deja respirar.', [['tierra', '<path d="M1.5 5.5h6.5l6.5 6.5L8 18.5H1.5L8 12Z"/>'], ['tierra', '<path d="M9.5 5.5H16l6.5 6.5-6.5 6.5H9.5L16 12Z"/>']]],
  esperar: ['Esperar el error', 'Deja venir y castiga.', [['hueso', '<path d="M6 4.5h12c0 4-3 6-4.5 7.5 1.5 1.5 4.5 3.5 4.5 7.5H6c0-4 3-6 4.5-7.5C9 10.5 6 8.5 6 4.5Z"/>'], ['oro', '<path d="M8.4 19.5c.6-2 2-3.4 3.6-3.4s3 1.4 3.6 3.4Z"/>'], ['madera', '<path d="M3.5 2h17v2.5h-17ZM3.5 19.5h17V22h-17Z"/>']]],
  enganar: ['Moverse y engañar', 'Gira y amaga.', [['agua', '<path d="M12 2.5a9.5 9.5 0 1 1-9.2 7.1l3.5.9A5.9 5.9 0 1 0 12 6.1v3.1L6.6 4.4 12-.4Z"/>']]],
  montana: ['Tierra', 'Ludus de tierra: lento y pesado.', [['tierra', '<path d="M1 21 9 6l4 6 3-4 7 13Z"/>'], ['hueso', '<path d="M9 6l2.6 4.9-1.6-.9-1.5 1.5-1.1-1.7Z"/>']]],
};

// ---------- Equipo ----------
const espada = m => [[m, '<path d="M10.3 3 12 .3 13.7 3v12.4h-3.4Z"/>'], ['madera', '<path d="M11 17.6h2v4h-2Z"/>'], [m === 'hierro' ? 'madera' : 'oro', '<path d="M6.5 15.4h11v2.4h-11Z"/>'], ['oro', '<circle cx="12" cy="22.3" r="1.6"/>']];
const casco = (m, cresta) => [...(cresta ? [['rojo', '<path d="M5.5 9.5C6 5 8.8 2 12.5 2S19 5 19.5 9.5h-3.2c-.5-2.4-2-3.8-3.8-3.8S9.2 7.1 8.7 9.5Z"/>']] : []), [m, '<path d="M5 14.5a7 6.5 0 0 1 14 0v7h-4.5v-4h-5v4H5Z"/>'], ['det', '<path d="M8.5 13h7v2.2h-7Z"/>']];
const PETO = '<path d="M7 3h2.6L12 5l2.4-2H17l4 4-3 2.5V21H6V9.5L3 7Z"/>';
const peto = (m, linea) => [[m, PETO], ['lin', linea]];
const E = {
  espadaHierro: ['Espada de hierro', 'La que trae todo gladiador.', espada('hierro')],
  espadaBronce: ['Espada de bronce', 'Mejor filo.', espada('bronce')],
  espadaNorico: ['Espada de Nórico', 'El mejor acero del imperio.', espada('norico')],
  espadaLiviana: ['Espada liviana', 'Pega menos, se mueve más.', [['acero', '<path d="M11 1.8 12 0l1 1.8V16h-2Z"/>'], ['cuero', '<path d="M11 17.8h2v4h-2Z"/>'], ['agua', '<path d="M7.5 16h9v1.8h-9Z"/>'], ['agua', '<circle cx="12" cy="22.3" r="1.4"/>']]],
  cascoCuero: ['Gorro de cuero', 'Lo mínimo.', casco('cuero')],
  cascoBronce: ['Casco de bronce', 'Aguanta golpes en la cabeza.', casco('bronce')],
  galea: ['Galea de Nórico', 'Casco con cresta: aguanta y no tapa la vista.', casco('norico', true)],
  cascoLiviano: ['Casco liviano', 'Deja ver todo.', [['hierro', '<path d="M5 15a7 7.5 0 0 1 14 0v2.5H5Z"/>'], ['lin', '<path d="M12 8v7.5"/>']]],
  acolchada: ['Túnica acolchada', 'Barata y liviana.', peto('hueso', '<path d="M9.5 9v11M12 9v11M14.5 9v11"/>')],
  malla: ['Cota de malla', 'Anillos de hierro.', [['hierro', PETO], ['lin', '<path d="M7.5 11h9M7.5 14h9M7.5 17h9"/>'], ['lin', '<path d="M9 9.5v10M12 9.5v10M15 9.5v10" stroke-dasharray="1 2"/>']]],
  segmentada: ['Lorica segmentada', 'Placas de Nórico. La mejor.', [['norico', PETO], ['lin', '<path d="M6.5 11.5h11M6.5 14.5h11M6.5 17.5h11"/>']]],
  cueroGlad: ['Cuero de gladiador', 'Correas y cuero duro: aguanta sin pesar.', [['cuero', PETO], ['lin', '<path d="M7 9l9 10M17 9 8 19"/>']]],
};
E.armeria = ['Armería', 'Comprar armas y armaduras.', [['hierro', '<path d="M2.5 6h13.5c0 3 2 4.2 5.5 4.2v2.3c-3.2 0-5.2 1-6.3 2.8l1 3.7H8l1.2-3.8C7 13.6 4 11.6 2.5 9Z"/>'], ['madera', '<path d="M6 19h12v3H6Z"/>']]];
Object.assign(I, E);

// Pinta un ícono: color plano, una franja de sombra abajo a la derecha con rayado de tinta, y contorno fino.
let n = 0; // las máscaras necesitan un id propio en toda la página
// Los que tienen dibujo pintado (web/icono-*.webp, del paquete "Ancient Rome Icons", que se puede usar y modificar en juegos
// sin atribución) van como imagen; el resto, en SVG hasta tener el suyo.
const PINTADOS = new Set(['pelea', 'coliseo', 'moneda', 'resistencia', 'maestria', 'energia', 'obras', 'ludus', 'liga', 'fechas', 'cuentas', 'ficha', 'entrenadores', 'armeria', 'fama', 'bestias', 'entrenamiento', 'herido',
  'espadaHierro', 'espadaBronce', 'espadaNorico', 'espadaLiviana', 'galea', 'cascoBronce', 'cascoCuero', 'cascoLiviano', 'segmentada', 'malla', 'cueroGlad', 'acolchada']);
export function ic(id, { t = 24, clase = 'ic2' } = {}) {
  if (PINTADOS.has(id)) return `<img class="${clase}" src="/web/icono-${id}.webp" width="${t}" height="${t}" alt="" aria-hidden="true" draggable="false">`;
  const partes = I[id][2]; let s = '';
  for (const [c, f] of partes) {
    if (c === 'det') { s += `<g fill="${C.tinta}">${f}</g>`; continue; }
    if (c === 'lin') { s += `<g fill="none" stroke="${C.tinta}" stroke-width="1.3" stroke-linecap="round">${f}</g>`; continue; }
    const m = `m${++n}`;
    s += `<mask id="${m}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><g fill="#fff">${f}</g><g fill="#000" transform="translate(-2.4 -2.4)">${f}</g></mask>`
      + `<g fill="${C[c]}">${f}</g><g mask="url(#${m})"><rect x="-2" y="-2" width="28" height="28" fill="${S[c]}"/><rect x="-2" y="-2" width="28" height="28" fill="url(#trama)"/></g>`
      + `<g fill="none" stroke="${C.tinta}" stroke-width="1.25" stroke-linejoin="round">${f}</g>`;
  }
  return `<svg class="${clase}" width="${t}" height="${t}" viewBox="-1 -1 26 26" overflow="visible" aria-hidden="true">${s}</svg>`;
}
const TRAMA = `<pattern id="trama" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width=".55" height="2.2" fill="${C.tinta}" opacity=".5"/></pattern>`;

// El rayado se define una vez para toda la página.
if (typeof document !== 'undefined' && !document.getElementById('trama')) { const d = document.createElement('div'); d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${TRAMA}</defs></svg>`; document.body.prepend(d.firstChild); }
export const pistaIc = id => `${I[id][0]}|${I[id][1]}`;
