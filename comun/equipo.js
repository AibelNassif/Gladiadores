// Equipo de cada gladiador: un arma, un casco y una armadura. Cada pieza suma niveles a las stats del cuerpo, nunca a la
// maestría, que se gana peleando. Lo entrenado sigue siendo lo que manda para las habilidades; el equipo solo pesa en la pelea.
// nivel: 1 hierro, 2 bronce, 3 acero de Nórico; 0 es una mezcla de dos stats. precio en sestercios; 0 es la que trae todo gladiador.
// Medido con herramientas/equipo.js: +1 en una stat gana alrededor del 60% contra el mismo gladiador sin ella, +3 entre 60 y 75%.
export const LUGARES = { arma: 'Arma', casco: 'Casco', armadura: 'Armadura' };
export const EQUIPO = {
  espadaHierro: { lugar: 'arma', nombre: 'Espada de hierro', nivel: 1, suma: { fuerza: 1 }, precio: 0, d: 'La que trae todo gladiador.' },
  espadaBronce: { lugar: 'arma', nombre: 'Espada de bronce', nivel: 2, suma: { fuerza: 2 }, precio: 600, d: 'Mejor filo.' },
  espadaNorico: { lugar: 'arma', nombre: 'Espada de Nórico', nivel: 3, suma: { fuerza: 3 }, precio: 1800, d: 'El mejor acero del imperio.' },
  espadaLiviana: { lugar: 'arma', nombre: 'Espada liviana', nivel: 0, suma: { fuerza: 1, agilidad: 1 }, precio: 900, d: 'Pega menos y se mueve más.' },
  cascoCuero: { lugar: 'casco', nombre: 'Gorro de cuero', nivel: 1, suma: { resistencia: 1 }, precio: 200, d: 'Lo mínimo.' },
  cascoBronce: { lugar: 'casco', nombre: 'Casco de bronce', nivel: 2, suma: { resistencia: 2 }, precio: 700, d: 'Aguanta golpes en la cabeza.' },
  galea: { lugar: 'casco', nombre: 'Galea de Nórico', nivel: 3, suma: { resistencia: 2, agilidad: 1 }, precio: 1700, d: 'Aguanta y no tapa la vista.' },
  cascoLiviano: { lugar: 'casco', nombre: 'Casco liviano', nivel: 0, suma: { agilidad: 1 }, precio: 300, d: 'Deja ver todo.' },
  acolchada: { lugar: 'armadura', nombre: 'Túnica acolchada', nivel: 1, suma: { resistencia: 1 }, precio: 250, d: 'Barata y liviana.' },
  malla: { lugar: 'armadura', nombre: 'Cota de malla', nivel: 2, suma: { resistencia: 2 }, precio: 800, d: 'Anillos de hierro.' },
  segmentada: { lugar: 'armadura', nombre: 'Lorica segmentada', nivel: 3, suma: { resistencia: 3 }, precio: 2000, d: 'Placas de Nórico. La mejor.' },
  cueroGlad: { lugar: 'armadura', nombre: 'Cuero de gladiador', nivel: 0, suma: { resistencia: 1, agilidad: 1 }, precio: 900, d: 'Correas y cuero duro: aguanta sin pesar.' },
};
export const TOPE_EQUIPO = 3, VUELVE = 0.5; // lo que suma el equipo en una stat, como mucho; parte del precio que se recupera al vender
export const EQUIPO_INICIAL = { arma: 'espadaHierro' };
// Lo que suma todo lo puesto, por stat, con su tope.
export function sumaEquipo(equipo = {}) {
  const t = {}; for (const id of Object.values(equipo)) for (const [k, v] of Object.entries(EQUIPO[id]?.suma ?? {})) t[k] = (t[k] ?? 0) + v;
  for (const k in t) t[k] = Math.min(TOPE_EQUIPO, t[k]); return t;
}
// Niveles con el equipo puesto. Ninguna pasa de 10.
export const conEquipo = (n, equipo) => { const s = sumaEquipo(equipo), r = { ...n }; for (const k in s) if (k in r) r[k] = Math.min(10, r[k] + s[k]); return r; };
// Para los ludus de la computadora: mejor equipo cuanto más maestría.
export function equipoPara(maestria) {
  const e = { arma: maestria >= 8 ? 'espadaNorico' : maestria >= 6 ? 'espadaBronce' : 'espadaHierro' };
  if (maestria >= 5) e.armadura = maestria >= 7 ? 'malla' : 'acolchada'; if (maestria >= 6) e.casco = maestria >= 8 ? 'cascoBronce' : 'cascoCuero';
  return e;
}
