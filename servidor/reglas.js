// Números de la economía y el entrenamiento, y generación de personajes. Sin base de datos.
// Las stats y la maestría se guardan en puntos ganados; el nivel del 1 al 10 sale de nivelDe (comun/clases.js).
import { conEquipo, modEquipo, equipoPara, EQUIPO_INICIAL } from '../comun/equipo.js';
import { CLASES, BESTIAS, ESPECIES, STATS, GRADUA, NIVELES_HAB, TOPE, nivelDe, puntosDe, interno, novatoDe, bestiasDe, animalesDe, opcionesDe, cumple, requisitos, habilidadesDe, dominioDe, especieDe } from '../comun/clases.js';

export const REGLAS = {
  dineroInicial: 1200, famaInicial: 10, camas: 2, maxEntrenadores: 2, porDivision: 6,
  // Dos peleas por día (12 y 19): cada una paga la mitad que cuando había una sola. Los duelos con final pagan una vez, al terminar.
  liga: { gana: [130, 1.5], pierde: [55, -0.5] },       // [sestercios, fama]
  coliseo: { gana: [400, 5], pierde: [150, 1], muerte: 1500 },
  falta: { liga: 3, coliseo: 6, evento: 4 },         // fama que cuesta no mandar a nadie
  evento: { gana: [300, 4], pierde: [150, 1] },      // peleas en la arena propia; el dueño cobra además la taquilla
  // Un espacio por stat. Mientras dura la obra se entrena al nivel anterior.
  espacios: { puntos: [6, 7.5, 9, 10.5, 12], costo: [0, 600, 1500, 3500, 8000], dias: [0, 1, 2, 3, 5] },
  // ayuda: lo que suma cada nivel del entrenador. juego: lo que suma, como mucho, el minijuego, y cuántas noches dura.
  // ritmos: cuánto rinde, cuánto cansa y si puede lastimar. Fuerte y con menos energía que seguro, el riesgo sube 1% por punto.
  entrenar: { ayuda: 0.3, juego: 0.3, noches: 3, seguro: 60, ritmos: { suave: { nombre: 'Suave', x: 0.7, cansa: 0 }, normal: { nombre: 'Normal', x: 1, cansa: 8 }, fuerte: { nombre: 'Fuerte', x: 1.5, cansa: 26, lastima: true } } },
  // La maestría se gana sobre todo peleando, y más donde se arriesga la vida. rival: lo que aprende del animal de enfrente.
  oficio: { liga: { gana: 9, pierde: 6.5 }, evento: { gana: 12, pierde: 9 }, coliseo: { gana: 18, pierde: 12 }, jefe: { gana: 18, pierde: 12 }, rival: 0.4 }, noche: 12, descanso: 28, energiaPelea: 15,
  // Duelos con final: cada duelo enseña y cansa menos, porque uno puede pelear dos en la misma tarde.
  duelos: { oficio: 0.5, energia: 10 },
  mercado: { entrenadores: 4 },
  // Voluntarios de cada lunes según la Puerta: cuántos y con cuántos puntos extra. Ninguno nace con más de 5 en una stat.
  puerta: { cuantos: [2, 3, 3, 4, 5], extra: [2, 3, 3, 4, 5] },
  cambio: { costo: { 4: 200, 5: 300, 7: 600, 9: 1000 }, dias: 3 }, // cambiar una habilidad ya elegida
  arma: 0.4, // parte del equipo que ahorra el que trae el arma de su animal
  arena: { lugares: [0, 120, 300, 600], entrada: 1, puestos: 0.5, toldo: 10 }, taller: { victoria: 2, tope: 150 },
  // Jefe del Coliseo (comun/jefe.js): uno por semana, el sábado. Se anota quien quiere, con dos graduados sanos; un intento por
  // ludus y por semana. Nadie muere: el que cae queda herido. gana/pierde: [sestercios, fama] para el ludus.
  jefe: { gana: [1500, 12], pierde: [100, 1] },
  // Afinidad de la especie: su stat de nacimiento entrena más rápido, y con su arma de siempre la maestría sube más rápido.
  afinidad: { stat: 0.2, maestria: 0.2 },
};
// Obras que se hacen una vez o por niveles. costo: el de cada nivel. La Puerta ya viene en nivel 1.
export const MEJORAS = {
  puerta: { nombre: 'Puerta de reclutas', costo: [0, 1200, 3000, 7000, 15000], d: ['Dos voluntarios por semana, con 2 puntos extra.', 'Tres voluntarios por semana, con 3 puntos extra.', 'Algunos llegan orientados a uno de los dos animales, con maestría 2.', 'Cuatro por semana, con 4 puntos extra. Algunos traen el arma de su animal.', 'Cinco por semana, con 5 puntos extra. Algunos llegan con maestría 3.'] },
  cama: { nombre: 'Tercera cama', costo: [1000], d: ['Lugar para un gladiador más.'] },
  arena: { nombre: 'Arena propia', costo: [2500, 5000, 12000], d: ['120 lugares: exhibiciones que pagan todos los días, según tu fama.', '300 lugares.', '600 lugares, y podés invitar a otros ludus a pelear en tu casa.'] },
  puestos: { nombre: 'Puestos de comida y vino', costo: [1500], pide: 'arena', d: ['Medio sestercio más por cada espectador de tu arena.'] },
  toldo: { nombre: 'Toldo', costo: [2500], pide: 'arena', d: ['Diez de cada cien lugares más, ocupados todos los días.'] },
  taller: { nombre: 'Taller de recuerdos', costo: [1800], d: ['2 sestercios por día por cada victoria de tus gladiadores vivos, hasta 150.'] },
  enfermeria: { nombre: 'Enfermería', costo: [2000, 5000, 10000], d: ['Cura uno de cada cuatro días de baja.', 'Cura casi la mitad de los días de baja. Si uno tiene que pelear herido, sale con la herida leve.', 'Cura seis de cada diez días de baja.'] },
  casa: { nombre: 'Casa de entrenadores', costo: [3000], d: ['Lugar para un entrenador más.'] },
};
// Días de baja que ahorra la enfermería según su nivel (0 a 3) y el tipo de pelea.
// Heridas: con un golpe (un punto de aguante) no pasa nada. Desde el segundo, un día de baja y un nivel menos de fuerza,
// agilidad o resistencia (al azar) por cada golpe, hasta que se cure. La enfermería cura cada día de baja con la chance de
// su nivel (ENFERMERIA); si los cura todos, no queda herido ni pierde nada. azar: de 0 a 1.
export const ENFERMERIA = [0, 0.25, 0.45, 0.6];
export const diasDeHerida = (golpes, enfermeria = 0, azar = Math.random) => { let d = 0; for (let i = 1; i < golpes; i++) if (azar() >= ENFERMERIA[enfermeria]) d++; return d; };
export const mejorasNuevas = () => ({ ...Object.fromEntries(Object.keys(MEJORAS).map(k => [k, 0])), puerta: 1 });
export const AREAS = [...Object.keys(STATS), 'maestria'];
export const espaciosNuevos = (n = 1) => Object.fromEntries(AREAS.map(a => [a, { n, hasta: '' }]));
export const nivelEspacio = (e, f) => e.n - (e.hasta > f ? 1 : 0);
export const lim = (n, a, b) => Math.max(a, Math.min(b, n));
const al = a => a[Math.random() * a.length | 0];

// Lo que entra por día: exhibiciones de la arena propia y recuerdos de los ganadores.
export const publicoArena = (m, fama) => Math.round(REGLAS.arena.lugares[m.arena] * Math.min(100, lim(30 + fama / 2, 30, 95) + (m.toldo ? REGLAS.arena.toldo : 0)) / 100);
export const ingresos = (m, fama, victorias) => ({ arena: Math.round(publicoArena(m, fama) * (REGLAS.arena.entrada + (m.puestos ? REGLAS.arena.puestos : 0))), taller: m.taller ? Math.min(REGLAS.taller.tope, victorias * REGLAS.taller.victoria) : 0 });

const NOMBRES = 'Drusio Sitalces Calamo Licas Vero Vorago Brenno Ursicio Tarquo Mamerco Silvano Prisco Cícico Hilario Rutuba Celado Crescente Flama Tetraites Petraites Pacideyano Astianax Columbo Triunfo Hermes Bato Cómodo Marcio Póstumo Severo Galo Dacio Tracio Númida Ibero Lucano Ferox Áquila Lupo Corvo Pugnax Urso'.split(' ');
const APODOS = ['de Capua', 'de Pompeya', 'de Tarento', 'el Zurdo', 'de Rávena', 'el Joven', 'de Cartago', 'el Callado', 'de Mérida', 'el Tuerto', 'de Éfeso', 'de Lutecia'];
export const LUDUS = ['Ludus Magnus', 'Ludus Dacicus', 'Ludus Gallicus', 'Ludus Matutinus', 'Casa de Batiato', 'Escuela de Capua', 'Ludus Iulianus', 'Ludus Neronianus', 'Casa del Lobo', 'Escuela de Preneste', 'Los de Pérgamo', 'Ludus Hispanus', 'Casa Cornelia', 'Los del Puerto', 'Escuela de Alejandría', 'Ludus Africanus'];


export const niveles = g => ({ ...Object.fromEntries(Object.keys(STATS).map(k => [k, nivelDe(g[k])])), maestria: nivelDe(g.maestria) });
const total = g => Object.values(niveles(g)).reduce((a, b) => a + b, 0);
export const sueldoDe = g => Math.round(6 + 1.8 * (total(g) - 4));

// Un voluntario: novato, todo en 1 más el perfil. Especialista: lo extra en una stat. Equilibrado: repartido en dos.
export function nuevoNovato(elemento, puerta = 1) {
  const extra = REGLAS.puerta.extra[puerta - 1], n = Object.fromEntries(Object.keys(STATS).map(k => [k, 1])), orden = Object.keys(STATS).sort(() => Math.random() - 0.5);
  const orientado = puerta >= 3 && Math.random() < 0.5 ? al(bestiasDe(elemento)) : null; if (orientado) { const c = CLASES[orientado]; orden.sort((a, b) => (b === c.principal) * 2 + (b === c.secundaria) - (a === c.principal) * 2 - (a === c.secundaria)); }
  const especialista = Math.random() < 0.5; for (let i = 0; i < extra; i++) { const k = orden[especialista ? n[orden[0]] < 5 ? 0 : 1 : i % 2]; n[k]++; }
  const maestria = puerta >= 5 && Math.random() < 0.5 ? 3 : orientado ? 2 : 1, arma = puerta >= 4 && orientado && Math.random() < 0.5 ? orientado : null;
  return { nombre: `${al(NOMBRES)} ${al(APODOS)}`, clase: novatoDe(elemento), ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, puntosDe(v)])), maestria: puntosDe(maestria), maestrias: {}, elige: {}, equipo: { ...EQUIPO_INICIAL }, orientado, arma, prima: 40 * extra + 30 * (maestria - 1) + (arma ? 80 : 0) };
}
// Uno ya graduado, para los ludus de la computadora.
export function nuevoGraduado(elemento, maestria) {
  const g = nuevoNovato(elemento), especie = al(animalesDe(elemento)), clase = Math.random() < 0.8 ? ESPECIES[especie].arma : al(BESTIAS), c = CLASES[clase], n = lim(maestria, 4, 10); // dos de cada diez usan un arma que no es la de su especie
  Object.assign(g, { especie, clase, maestria: puntosDe(n), [c.principal]: puntosDe(lim(n, 1, 10)), [c.secundaria]: puntosDe(lim(n - 1, 1, 10)) }); const otra = Object.keys(STATS).find(k => k !== c.principal && k !== c.secundaria); g[otra] = puntosDe(lim(n - 2, 1, 10)); g.equipo = equipoPara(n, clase); g.elige = eleccionSola(g); return g;
}
// Elige al azar entre lo que le da: para los de la computadora.
export function eleccionSola(g) { const n = niveles(g), e = { ...g.elige }; for (const nv of NIVELES_HAB) { if (e[nv]) continue; const ops = opcionesDe(g.clase, nv).filter(h => cumple(n, requisitos(g.clase, h))); if (ops.length) e[nv] = al(ops).op; } return e; }
export const costoEquipo = (g, clase) => Math.round(CLASES[clase].equipo * (g.arma === clase ? 1 - REGLAS.arma : 1));

export function nuevoEntrenador() {
  const nivel = al([1, 1, 1, 2, 2, 3]); return { nombre: `${al(NOMBRES)} ${al(APODOS)}`, area: al(AREAS), nivel, prima: nivel * nivel * 150, sueldo: nivel * 18 };
}

// Qué se puede entrenar: una stat, 'maestria' (la propia), 'maestria:halcon' (para saber enfrentarla) o 'descanso'.
export const entrenable = e => e === 'descanso' || AREAS.includes(e) || /^maestria:/.test(e) && BESTIAS.includes(e.slice(9));
// Lo que aprende en una pelea: de su oficio, y algo del animal de enfrente.
// Con el arma de siempre de su especie, la maestría sube más rápido.
const conSuArma = g => !CLASES[g.clase].novato && ESPECIES[especieDe(g)]?.arma === g.clase;
export function aprenderPeleando(g, tipo, gana, claseRival, x = 1) {
  const O = REGLAS.oficio, n = O[tipo][gana ? 'gana' : 'pierde'] * x * (conSuArma(g) ? 1 + REGLAS.afinidad.maestria : 1); g.maestria = Math.min(TOPE, g.maestria + n);
  if (claseRival !== g.clase && BESTIAS.includes(claseRival)) g.maestrias[claseRival] = Math.min(TOPE, (g.maestrias[claseRival] ?? 0) + n * O.rival);
}

// Un día de entrenamiento sobre un gladiador (lo modifica). entrenadores: [{ area, nivel }]. espacios: { fuerza: 1, ... }, el nivel que anda hoy.
// Lo que va a sumar esta noche. marca: la nota del minijuego, si es de lo que está entrenando y no venció.
export const marcaDe = (g, f) => g.marca && g.marca_hasta >= f && g.marca_area === g.entrena.split(':')[0] ? g.marca : 0;
export const riesgoDe = g => REGLAS.entrenar.ritmos.fuerte.lastima ? lim((REGLAS.entrenar.seguro - g.energia) / 100, 0, 0.5) : 0;
export function rinde(g, entrenadores, espacios, f) {
  const [area] = g.entrena.split(':'), E = REGLAS.entrenar, ayuda = entrenadores.filter(e => e.area === area).reduce((n, e) => Math.max(n, e.nivel), 0);
  const [, contra] = g.entrena.split(':'), af = !CLASES[g.clase].novato && (ESPECIES[especieDe(g)]?.stat === area || area === 'maestria' && !contra && conSuArma(g)) ? 1 + REGLAS.afinidad[area === 'maestria' ? 'maestria' : 'stat'] : 1;
  return af * REGLAS.espacios.puntos[espacios[area] - 1] * (1 + ayuda * E.ayuda) * (1 + E.juego * marcaDe(g, f) / 100) * (E.ritmos[g.ritmo] ?? E.ritmos.normal).x * (g.energia < 20 ? 0.3 : 1);
}
// Devuelve true si se lastimó: esa noche no suma nada. dado: de 0 a 1.
export function entrenarUnDia(g, entrenadores, sano, espacios, estudia = false, f = '', dado = 1) {
  let mal = false; if (sano && (estudia || entrenable(g.entrena) && g.entrena !== 'descanso')) {
    const [area, c] = g.entrena.split(':'), E = REGLAS.entrenar, R = E.ritmos[g.ritmo] ?? E.ritmos.normal; mal = !estudia && !!R.lastima && dado < riesgoDe(g);
    if (!estudia && !mal) { // si está aprendiendo otra habilidad, ese día no le suma a nada más
      const suma = rinde(g, entrenadores, espacios, f), o = c && c !== g.clase ? g.maestrias : g, k = o === g ? area : c;
      o[k] = Math.min(TOPE, (o[k] ?? 0) + suma);
    }
    g.energia -= (estudia ? E.ritmos.normal : R).cansa;
  } else g.energia += REGLAS.descanso;
  g.energia = lim(g.energia + REGLAS.noche, 0, 100); g.moral += (50 - g.moral) * 0.15; return mal;
}
export const puedeGraduarse = g => CLASES[g.clase].novato && nivelDe(g.maestria) >= GRADUA;
// Después de una pelea de verdad: cada habilidad que tiene suma 1, más 1 por cada vez que la usó (hasta 3). Devuelve las que subieron de dominio.
export function usarHabilidades(g, usos = {}) {
  if (CLASES[g.clase].novato) return []; g.dominio ??= {}; const sube = [];
  for (const h of habilidadesDe({ clase: g.clase, n: niveles(g), elige: g.elige })) { const p = g.dominio[h.id] ?? 0, q = p + 1 + Math.min(3, usos[h.id] ?? 0); g.dominio[h.id] = q; if (dominioDe(q) > dominioDe(p)) sube.push({ nombre: h.nombre, nivel: dominioDe(q) }); }
  return sube;
}
// Lo que entra al motor de combate. fecha: mientras aprende otra habilidad, ese nivel no cuenta.
export function ficha(g, fecha = '') {
  const n = niveles(g), elige = { ...g.elige }; if (g.estudia_hasta > fecha) delete elige[g.estudia];
  if (fecha && g.baja_hasta >= fecha) for (const [k, v] of Object.entries(g.secuela ?? {})) n[k] = Math.max(1, n[k] - v); // herido: pelea sin lo que perdió
  const dominio = Object.fromEntries(Object.entries(g.dominio ?? {}).map(([k, v]) => [k, dominioDe(v)]).filter(([, d]) => d > 0));
  // n queda con lo entrenado (las habilidades salen de ahí); en la pelea cuenta además el equipo.
  const mods = modEquipo(g.equipo);
  return { id: g.id, nombre: g.nombre, clase: g.clase, ...(g.especie && { especie: g.especie }), ...(Object.keys(mods).length && { mods }), ...(Object.keys(dominio).length && { dominio }), aspecto: g.aspecto, ...(g.equipo && { equipo: g.equipo }), tactica: g.tactica, n, elige, ...Object.fromEntries(Object.entries(conEquipo(n, g.equipo)).map(([k, v]) => [k, interno(v)])), maestrias: Object.fromEntries(Object.entries(g.maestrias).map(([k, v]) => [k, interno(nivelDe(v))])), moral: g.moral, energia: 55 + g.energia * 0.45 };
}
