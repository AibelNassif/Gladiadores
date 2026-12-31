import { CLASES } from './clases.js';
// Equipo de cada gladiador: su arma, la otra mano (escudo o red) y una armadura. No hay cascos: la cabeza es lo que distingue a cada especie.
// El arma es la de su clase y se mejora en tres niveles (hierro, bronce, acero de Nórico). La otra mano depende del arma: las dos
// espadas, el mandoble y la pinza con espada ocupan las dos manos; el tridente va con red; el resto elige escudo chico o grande. La armadura la elige cualquiera: todas dan resistencia y, al mejorarlas, fuerza, agilidad o las dos.
// Cada pieza suma (o resta) niveles a las stats; solo las armas de agua (tridente y pinza) suman maestría. Lo entrenado sigue siendo lo que manda para
// las habilidades; el equipo solo pesa en la pelea. mod: palancas del motor (comun/combate.js) que se suman a las de la clase y la
// especie: rompe (rompe la guardia), frena (para al que entra corriendo), parry, bloqueo, dash (+ = esquivar cansa más), red y castigo.
// nivel: 1 hierro o madera, 2 bronce, 3 Nórico. precio en sestercios; el arma de nivel 1 viene con el gladiador (o con la graduación).
// Medido con herramientas/equipo.js (ver CAMBIOS.md).
export const LUGARES = { arma: 'Arma', escudo: 'Otra mano', armadura: 'Armadura' };
// Familias, en el orden de la Armería. clases: las que la usan (las armas); sin clases, la puede usar cualquiera que tenga el lugar libre.
export const LINEAS = {
  espada: { lugar: 'arma', nombre: 'Espada', d: 'Una mano: deja la otra para el escudo.' },
  livianas: { lugar: 'arma', nombre: 'Dos espadas livianas', d: 'Una en cada mano: rápidas.', clases: ['halcon'], manos: 2 },
  mandoble: { lugar: 'arma', nombre: 'Mandoble', d: 'A dos manos, cada vez más ancho y más largo.', clases: ['toro'], manos: 2 },
  lanza: { lugar: 'arma', nombre: 'Lanza', d: 'Una mano. Frena al que entra corriendo.', clases: ['avispa'] },
  tridente: { lugar: 'arma', nombre: 'Tridente', d: 'Una mano. La otra lleva la red.', clases: ['pulpo'], red: true },
  pinza: { lugar: 'arma', nombre: 'Pinza y espada', d: 'La pinza atrapa el arma rival y la espada contesta: no queda mano para escudo.', clases: ['cangrejo'], manos: 2 },
  redondo: { lugar: 'escudo', nombre: 'Escudo chico redondo', d: 'Liviano: desvía mejor.' },
  grande: { lugar: 'escudo', nombre: 'Escudo grande', d: 'Pesado: bloquea casi todo, pero cansa.' },
  red: { lugar: 'escudo', nombre: 'Red', d: 'Como el reciario: la tira antes y enreda el arma que frena.' },
  // Una sola armadura en tres niveles (túnica, túnica con hombreras, media coraza). El color dice la rama: el de tierra (fuerza),
  // el de agua (mezcla) o el de aire (agilidad), como las túnicas de Link en Zelda.
  pesada: { lugar: 'armadura', nombre: 'Armadura de tierra', d: 'Resistencia y, al mejorarla, fuerza.', color: 'tierra' },
  mixta: { lugar: 'armadura', nombre: 'Armadura de agua', d: 'Resistencia y, al mejorarla, fuerza y agilidad.', color: 'agua' },
  liviana: { lugar: 'armadura', nombre: 'Armadura de aire', d: 'Resistencia y, al mejorarla, agilidad.', color: 'aire' },
};
const p = (linea, nombre, nivel, suma, precio, d, mod) => ({ lugar: LINEAS[linea].lugar, linea, nombre, nivel, suma, precio, d, ...(mod && { mod }) });
export const EQUIPO = {
  espadaHierro: p('espada', 'Espada de hierro', 1, { fuerza: 1 }, 0, 'La que trae todo gladiador.'),
  espadaBronce: p('espada', 'Espada de bronce', 2, { fuerza: 2 }, 600, 'Mejor filo.'),
  espadaNorico: p('espada', 'Espada de Nórico', 3, { fuerza: 2, agilidad: 1 }, 1800, 'El mejor acero del imperio.'),
  livianasHierro: p('livianas', 'Espadas livianas de hierro', 1, { agilidad: 1 }, 0, 'Vienen con la clase.'),
  livianasBronce: p('livianas', 'Espadas livianas de bronce', 2, { agilidad: 1, fuerza: 1 }, 700, 'Más filo sin más peso.'),
  livianasNorico: p('livianas', 'Espadas livianas de Nórico', 3, { agilidad: 2, fuerza: 2 }, 2200, 'Dos plumas que cortan.'),
  mandobleHierro: p('mandoble', 'Espadón de hierro', 1, { fuerza: 1, resistencia: 1 }, 0, 'Viene con la clase. Se agarra con las dos manos.', { rompe: 0.07 }),
  mandobleBronce: p('mandoble', 'Mandoble de bronce', 2, { fuerza: 2, resistencia: 1 }, 800, 'Más ancho y más largo: ataja con la hoja.', { rompe: 0.14 }),
  mandobleNorico: p('mandoble', 'Mandoble de Nórico', 3, { fuerza: 3, resistencia: 1 }, 2200, 'El arma más grande del Coliseo: rompe cualquier guardia.', { rompe: 0.22 }),
  lanzaHierro: p('lanza', 'Lanza de hierro', 1, { fuerza: 1 }, 0, 'Viene con la clase.', { frena: 0.1 }),
  lanzaBronce: p('lanza', 'Lanza de bronce', 2, { fuerza: 1, agilidad: 1 }, 700, 'Punta de bronce.', { frena: 0.15 }),
  lanzaNorico: p('lanza', 'Lanza de Nórico', 3, { fuerza: 2, agilidad: 2 }, 2200, 'Nadie le entra de frente.', { frena: 0.2 }),
  tridenteHierro: p('tridente', 'Tridente de hierro', 1, { fuerza: 1 }, 0, 'Viene con la clase.'),
  tridenteBronce: p('tridente', 'Tridente de bronce', 2, { fuerza: 1, maestria: 1 }, 700, 'Tres puntas que traban.'),
  tridenteNorico: p('tridente', 'Tridente de Nórico', 3, { fuerza: 2, maestria: 2 }, 2200, 'No suelta lo que traba.'),
  pinzaHierro: p('pinza', 'Pinza de hierro', 1, { fuerza: 1 }, 0, 'Viene con la clase.'),
  pinzaBronce: p('pinza', 'Pinza de bronce', 2, { fuerza: 1, maestria: 1 }, 700, 'Agarra mejor.'),
  pinzaNorico: p('pinza', 'Pinza de Nórico', 3, { fuerza: 1, agilidad: 1, maestria: 2 }, 2200, 'No hay arma que se le escape.'),
  parmaMadera: p('redondo', 'Parma de madera', 1, { agilidad: 1 }, 250, 'Chico y redondo.', { parry: 0.05 }),
  parmaBronce: p('redondo', 'Parma de bronce', 2, { agilidad: 1, resistencia: 1 }, 800, 'Con borde de bronce.', { parry: 0.1 }),
  parmaNorico: p('redondo', 'Parma de Nórico', 3, { agilidad: 2, resistencia: 1 }, 1900, 'Liviano y casi irrompible.', { parry: 0.15 }),
  scutumMadera: p('grande', 'Scutum de madera', 1, { resistencia: 1 }, 300, 'Grande y curvo.', { bloqueo: 0.12, dash: 0.1 }),
  scutumBronce: p('grande', 'Scutum de bronce', 2, { resistencia: 2 }, 900, 'Forrado en bronce.', { bloqueo: 0.2, dash: 0.1 }),
  scutumNorico: p('grande', 'Scutum de Nórico', 3, { resistencia: 3, agilidad: -1 }, 2100, 'Una pared que camina.', { bloqueo: 0.22, dash: 0.15 }),
  redCanamo: p('red', 'Red de cáñamo', 1, { agilidad: 1 }, 300, 'Se tira y se recoge.', { red: 0.08, castigo: 0.05 }),
  redPlomos: p('red', 'Red con plomos', 2, { agilidad: 1, resistencia: 1 }, 900, 'Pesa en los bordes: cae abierta.', { red: 0.12, castigo: 0.08 }),
  redGanchos: p('red', 'Red con ganchos', 3, { agilidad: 2, resistencia: 1 }, 2000, 'Lo que agarra no se suelta.', { red: 0.16, castigo: 0.1 }),
  tunicaTierra: p('pesada', 'Túnica de tierra', 1, { resistencia: 1 }, 250, 'Una túnica simple, color tierra.'),
  hombrerasTierra: p('pesada', 'Túnica de tierra con hombreras', 2, { resistencia: 2, fuerza: 1 }, 900, 'La misma túnica, con detalles y hombreras.'),
  corazaTierra: p('pesada', 'Coraza de tierra', 3, { resistencia: 3, fuerza: 2 }, 2400, 'Media armadura de metal sobre la túnica.'),
  tunicaAgua: p('mixta', 'Túnica de agua', 1, { resistencia: 1 }, 250, 'Una túnica simple, color agua.'),
  hombrerasAgua: p('mixta', 'Túnica de agua con hombreras', 2, { resistencia: 1, fuerza: 1, agilidad: 1 }, 900, 'La misma túnica, con detalles y hombreras.'),
  corazaAgua: p('mixta', 'Coraza de agua', 3, { resistencia: 3, fuerza: 1, agilidad: 1 }, 2400, 'Media armadura de metal sobre la túnica.'),
  tunicaAire: p('liviana', 'Túnica de aire', 1, { resistencia: 1 }, 250, 'Una túnica simple, blanca como el aire.'),
  hombrerasAire: p('liviana', 'Túnica de aire con hombreras', 2, { resistencia: 2, agilidad: 1 }, 900, 'La misma túnica, con detalles y hombreras.'),
  corazaAire: p('liviana', 'Coraza de aire', 3, { resistencia: 3, agilidad: 2 }, 2400, 'Media armadura de metal sobre la túnica.'),
};
export const TOPE_EQUIPO = 3, PISO_EQUIPO = -2, VUELVE = 0.5; // lo que suma (o resta) el equipo en una stat, como mucho; parte del precio que se recupera al vender
// Lo que dejó de existir (los cascos, la espada liviana suelta, las armaduras de antes): al arrancar el servidor se devuelve entero.
export const VIEJO = { cascoCuero: 200, cascoBronce: 700, galea: 1700, cascoLiviano: 300, espadaLiviana: 900, acolchada: 250, malla: 800, segmentada: 2000, cueroGlad: 900, correas: 300, tachonado: 2000 };

// La línea de arma de una clase: la suya, o la espada (novatos y tatú).
export const lineaArma = clase => Object.keys(LINEAS).find(l => LINEAS[l].clases?.includes(clase)) ?? 'espada';
export const piezaDe = (linea, nivel) => Object.keys(EQUIPO).find(k => EQUIPO[k].linea === linea && EQUIPO[k].nivel === nivel);
export const armaInicial = clase => piezaDe(lineaArma(clase), 1);
export const EQUIPO_INICIAL = { arma: 'espadaHierro' };
// Qué puede llevar en la otra mano según el arma que tiene: nada (dos espadas, mandoble, pinza), la red (tridente) o un escudo.
export const otraMano = arma => { const l = LINEAS[EQUIPO[arma]?.linea ?? 'espada']; return l.manos === 2 ? [] : l.red ? ['red'] : ['redondo', 'grande']; };
// Si esa pieza le sirve a un gladiador de esa clase con ese equipo. El graduado puede comprar cualquier arma (las habilidades de su
// clase piden lo que da la suya, así que le conviene esa); el novato pelea con espada. La otra mano depende del arma.
export function leSirve(clase, id, equipo = {}) {
  const e = Object.hasOwn(EQUIPO, id ?? '') ? EQUIPO[id] : null; if (!e) return false;
  return e.lugar === 'arma' ? !CLASES[clase]?.novato || e.linea === 'espada' : e.lugar === 'escudo' ? otraMano(equipo.arma).includes(e.linea) : true;
}
// Lo que suma todo lo puesto, por stat, con su tope.
export function sumaEquipo(equipo = {}) {
  const t = {}; for (const id of Object.values(equipo)) for (const [k, v] of Object.entries(EQUIPO[id]?.suma ?? {})) t[k] = (t[k] ?? 0) + v;
  for (const k in t) { t[k] = Math.max(PISO_EQUIPO, Math.min(TOPE_EQUIPO, t[k])); if (!t[k]) delete t[k]; } return t;
}
// Las palancas del motor que trae lo puesto.
export function modEquipo(equipo = {}) {
  const m = {}; for (const id of Object.values(equipo)) for (const [k, v] of Object.entries(EQUIPO[id]?.mod ?? {})) m[k] = Math.round(((m[k] ?? 0) + v) * 100) / 100; return m;
}
// Niveles con el equipo puesto. Ninguna pasa de 10 ni baja de 1.
export const conEquipo = (n, equipo) => { const s = sumaEquipo(equipo), r = { ...n }; for (const k in s) if (k in r) r[k] = Math.max(1, Math.min(10, r[k] + s[k])); return r; };
// Para los ludus de la computadora: mejor equipo cuanto más maestría, con el arma de su clase.
export function equipoPara(maestria, clase = '') {
  const t = maestria >= 8 ? 3 : maestria >= 6 ? 2 : 1, e = { arma: piezaDe(lineaArma(clase), t) }, otra = otraMano(e.arma);
  if (maestria >= 5) e.armadura = piezaDe(['halcon', 'avispa'].includes(clase) ? 'liviana' : 'pesada', t);
  if (maestria >= 6 && otra.length) e.escudo = piezaDe(clase === 'tatu' ? 'grande' : otra[0], t - 1);
  return e;
}
