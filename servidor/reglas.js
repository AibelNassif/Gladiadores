// Números de la economía y el entrenamiento, y generación de personajes. Sin base de datos.
import { CLASES, STATS } from '../comun/clases.js';

export const REGLAS = {
  dineroInicial: 1200, famaInicial: 10, maxGladiadores: 8, maxEntrenadores: 2, porDivision: 6,
  liga: { gana: [260, 3], pierde: [110, -1] },       // [sestercios, fama]
  coliseo: { gana: [800, 10], pierde: [300, 2], muerte: 1500 },
  entrenar: { base: 1.1, maestria: 0.4, cansa: 8 },
  // La maestría se gana peleando, y más donde se arriesga la vida. rival: lo que aprende de la clase de enfrente.
  oficio: { liga: { gana: 2.6, pierde: 1.8 }, coliseo: { gana: 6, pierde: 4 }, rival: 0.5 }, noche: 12, descanso: 28, energiaPelea: 30,
  mercado: { gladiadores: 8, entrenadores: 4 },
};
export const AREAS = [...Object.keys(STATS), 'maestria'];
export const lim = (n, a, b) => Math.max(a, Math.min(b, n));
const al = a => a[Math.random() * a.length | 0], entre = (a, b) => a + Math.random() * (b - a);

const NOMBRES = 'Drusio Sitalces Calamo Licas Vero Vorago Brenno Ursicio Tarquo Mamerco Silvano Prisco Cícico Hilario Rutuba Celado Crescente Flama Tetraites Petraites Pacideyano Astianax Columbo Triunfo Hermes Bato Cómodo Marcio Póstumo Severo Galo Dacio Tracio Númida Ibero Lucano Ferox Áquila Lupo Corvo Pugnax Urso'.split(' ');
const APODOS = ['de Capua', 'de Pompeya', 'de Tarento', 'el Zurdo', 'de Rávena', 'el Joven', 'de Cartago', 'el Callado', 'de Mérida', 'el Tuerto', 'de Éfeso', 'de Lutecia'];
export const LUDUS = ['Ludus Magnus', 'Ludus Dacicus', 'Ludus Gallicus', 'Ludus Matutinus', 'Casa de Batiato', 'Escuela de Capua', 'Ludus Iulianus', 'Ludus Neronianus', 'Casa del Lobo', 'Escuela de Preneste', 'Los de Pérgamo', 'Ludus Hispanus', 'Casa Cornelia', 'Los del Puerto', 'Escuela de Alejandría', 'Ludus Africanus'];

export function nuevoGladiador(nivel = 40, clase = al(Object.keys(CLASES))) {
  // Cada uno nace con una vocación y un punto flojo: así nadie pelea igual.
  const fuerte = al(AREAS), flojo = al(Object.keys(STATS).filter(k => k !== fuerte)), s = k => Math.round(lim(nivel - 2 + entre(-4, 4) + (fuerte === 'maestria' ? 2 : k === fuerte ? 16 : k === flojo ? -10 : 0), 15, 90)), g = { nombre: `${al(NOMBRES)} ${al(APODOS)}`, clase, fuerza: s('fuerza'), agilidad: s('agilidad'), resistencia: s('resistencia'), maestrias: { [clase]: Math.round(fuerte === 'maestria' ? entre(42, 49) : entre(10, 34)) } };
  const otra = al(Object.keys(CLASES).filter(c => c !== clase)); g.maestrias[otra] = Math.round(entre(5, 22)); // algo aprendió de otra clase
  const prom = (g.fuerza + g.agilidad + g.resistencia + g.maestrias[clase]) / 4;
  return { ...g, prima: Math.round((80 + Math.max(0, prom - 25) ** 1.6 * 4) / 10) * 10, sueldo: Math.round(8 + Math.max(0, prom - 25) * 0.9) };
}
export function nuevoEntrenador() {
  const nivel = al([1, 1, 1, 2, 2, 3]); return { nombre: `${al(NOMBRES)} ${al(APODOS)}`, area: al(AREAS), nivel, prima: nivel * nivel * 150, sueldo: nivel * 18 };
}

// Qué se puede entrenar: una stat, 'maestria' (en su clase), 'maestria:thraex' (para saber enfrentarla) o 'descanso'.
export const entrenable = e => e === 'descanso' || AREAS.includes(e) || /^maestria:/.test(e) && Object.hasOwn(CLASES, e.slice(9));
// Lo que aprende en una pelea: de su clase, y algo de la del rival.
export function aprenderPeleando(g, tipo, gana, claseRival) {
  const O = REGLAS.oficio, n = O[tipo][gana ? 'gana' : 'pierde'], sube = (c, k) => { const v = g.maestrias[c] ?? 5, x = Math.min(100, v + k * (1 - v / 105)); g.maestrias[c] = x; return x - v; };
  const propia = sube(g.clase, n); if (claseRival !== g.clase) sube(claseRival, n * O.rival); return propia;
}

// Un día de entrenamiento sobre un gladiador (lo modifica). entrenadores: [{ area, nivel }]
export function entrenarUnDia(g, entrenadores, sano) {
  if (sano && entrenable(g.entrena) && g.entrena !== 'descanso') {
    const [area, c = g.clase] = g.entrena.split(':'), oficio = area === 'maestria', v = oficio ? g.maestrias[c] ?? 5 : g[area], E = REGLAS.entrenar;
    const ayuda = entrenadores.filter(e => e.area === area).reduce((n, e) => Math.max(n, e.nivel), 0);
    const suma = (oficio ? E.maestria : E.base) * (1 - v / 105) * (1 + ayuda * 0.3) * (g.energia < 20 ? 0.3 : 1);
    if (oficio) g.maestrias[c] = Math.min(100, v + suma); else g[area] = Math.min(100, v + suma);
    g.energia -= E.cansa;
  } else g.energia += REGLAS.descanso;
  g.energia = lim(g.energia + REGLAS.noche, 0, 100); g.moral += (50 - g.moral) * 0.15;
}
// Lo que entra al motor de combate.
export const ficha = g => ({ id: g.id, nombre: g.nombre, clase: g.clase, tactica: g.tactica, fuerza: g.fuerza, agilidad: g.agilidad, resistencia: g.resistencia, maestria: g.maestrias[g.clase] ?? 5, maestrias: g.maestrias, moral: g.moral, energia: 55 + g.energia * 0.45 });
