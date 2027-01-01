// Motor de combate. Sin pantalla, sin red y sin reloj: solo reglas.
// Misma semilla + mismas acciones del público en el mismo tick = misma pelea.
// En vivo corre en el servidor. El navegador solo dibuja, así nadie puede adelantar el resultado.
// NO usar Math.random, Date, ni Math.sin/cos/atan2/hypot acá: rompen las repeticiones.
//
// Idea: la vida son las heridas que aguanta. Cada uno tiene AGUANTE (postura), una sola barra que antes eran guardia y aire:
// pegar, esquivar y usar habilidades lo gastan; cubrir un golpe, menos que tirarlo. Un golpe suelto no lastima:
// desgasta el aguante. Lastima el golpe que entra cuando el rival quedó VENDIDO (sin aguante, parry
// perfecto, finta comida, red, derribo, golpe al aire). Cada uno aguanta distinto (clase y resistencia) y cada
// golpe quita 1, 2 o 3 según el arma y la fuerza. La mejor stat define el ESTILO, con una jugada propia.
import { CLASES, ESPECIES, TACTICAS, ESTILOS, habilidadesDe, basicasDe, basicaDe, nivelesDe, ESTADOS, INMUNE, duraEstado, aguanteDe, estiloDe, ventajaDe, especieDe } from './clases.js';
import { EQUIPO, otraMano } from './equipo.js';
import { crearCuatro, avanzarCuatro, fotoCuatro, publicoCuatro, explicarCuatro } from './cuatro.js'; // los cuatro a la vez: dos de estas peleas en la misma arena
import { crearJefe, avanzarJefe, fotoJefe, publicoJefe, explicarJefe } from './jefe.js'; // dos contra un jefe del Coliseo

export const VERSION = 20; // subir si cambia cualquier regla o número: las repeticiones viejas dejan de valer

export const CONFIG = {
  dt: 0.05,
  segundosMax: 70, // segundos reales, con cámara lenta incluida
  impacto: 1.5,     // cuánta guardia saca cada golpe: más alto, menos golpes para definir
  // Aguante (pedido de Aibel, 1 de enero de 2027): guardia y aire son una sola barra. Atacar, esquivar y las habilidades la gastan;
  // cubrir un golpe también, pero menos que tirarlo (bloqueo). Si llega a cero, el próximo golpe que entra lastima.
  aguante: { recupera: 6, bloqueo: 0.5, golpe: 2.4, mod: 1 },
  dano: { leve: 1, grave: 2, brutal: 3 },
  arena: { rx: 6.2, ry: 6.2 }, // un círculo
  paso: { espera: 4, invul: 0.35, contra: 0.6, expone: 0.2 }, // esquivar a mano, hacia un costado: salva, pero no regala al rival como un esquive propio
  contraSaca: 45, // guardia que saca un contraataque a mano que no fue justo
  justo: 0.1, // contraataque tocado con menos de esto de anticipación: la herida es grave seguro
  parryMinimo: 0.4, // recién aprendido, el parry ya se intenta
  dash: { vel: 8.5, dura: 0.22, costo: 8 },
  ayuda: { llega: 4.5, cada: [5, 7], ve: 0.6, guardia: 0.4, devuelve: 0.6 }, // cuatro.js: cuánto tarda en meterse, cada cuánto pega, qué tan seguido lo ven venir, cuánta guardia saca si lo ven y cuántas veces el que está solo le contesta
  cuatroMax: 100, // segundos de la pelea de cuatro, final incluida
  jefe: { cada: [4, 6], gira: 0.5, devuelve: 0.4 }, // jefe.js: cada cuánto pega el que ayuda, chance de que el jefe se dé vuelta si lo lastima, y de que le conteste si lo ve
  jefeMax: 110, // segundos de la pelea contra un jefe: si sigue en pie, gana él
  // La tribuna no gasta nada: cada acción tiene su espera, por bando. Con la tribuna a pleno gana cerca de 56 de cada 100 (test).
  acciones: { // espera: segundos por bando
    alentar:  { nombre: 'Alentar', d: 'Le sube la moral', espera: 12, moral: 5 },
    consejo:  { nombre: 'Gritar consejo', d: 'Lee mejor 5 segundos', espera: 30, dura: 5, leer: 0.05 },
    abuchear: { nombre: 'Abuchear', d: 'Baja la moral rival', espera: 12, moral: -4 },
    silla:    { nombre: 'Tirar una silla', d: 'Distrae. Es trampa: si el juez te ve, no cuenta y te saca tarjeta', espera: 40, acierto: 0.6, postura: 12, trampa: true },
  },
  // El juez es un animal que mira a la tribuna y cada tanto se da vuelta. Una trampa solo pasa mientras está de espaldas:
  // en cualquier otro momento la ve. giro: segundos que tarda en darse vuelta, que es el aviso para darse cuenta.
  // mira y espalda: cuánto se queda de cada lado, entre esos dos valores (segundos reales). pelea: en qué peleas está.
  // Si te ve una vez, amarilla. Si te ve otra, te saca del estadio (eso lo lleva el servidor, que sabe quién la hizo).
  jueces: {
    caracol: { nombre: 'El Caracol', d: 'Se da vuelta despacio: tarda 2 segundos, y se lo ve venir', giro: 2, mira: [4, 8], espalda: [3, 5], pelea: ['liga', 'evento'] },
    lechuza: { nombre: 'La Lechuza', d: 'Gira la cabeza en medio segundo: hay que estar muy atento', giro: 0.5, mira: [3, 7], espalda: [1.5, 3], pelea: ['coliseo', 'jefe'] },
  },
};
export const juezDe = id => Object.hasOwn(CONFIG.jueces, id ?? '') ? CONFIG.jueces[id] : null;

const lim = (n, a, b) => Math.max(a, Math.min(b, n));
const largo = (x, y) => Math.sqrt(x * x + y * y);
const VENDIDO = ['abierto', 'enredado', 'caido'];
export const ZONAS = { pierna: 'la pierna', brazo: 'el brazo', torso: 'el costado', cabeza: 'la cabeza' };

function azar(s) { // mulberry32: el estado vive en la pelea
  s.semilla = (s.semilla + 0x6D2B79F5) | 0;
  let t = Math.imul(s.semilla ^ (s.semilla >>> 15), 1 | s.semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// g: { nombre, clase, especie?, mods?, tactica, fuerza, agilidad, resistencia, maestria, n?, elige?, maestrias?, dominio?, todas?, moral?, energia? }
// clase: el arma (golpes, defensa, habilidades). especie: el cuerpo (velocidad, aguante, elemento); sin ella, la de su clase.
// Las stats van de 15 a 90. n: las mismas del 1 al 10. elige: qué habilidad tomó en cada nivel (ver habilidadesDe).
// maestria: en su clase. maestrias[clase del rival]: cuánto conoce lo que tiene enfrente.
const tacticaDe = g => Object.hasOwn(TACTICAS, g.tactica ?? '') ? g.tactica : 'frente';
// Lo que pone el equipo en la otra mano (si tiene equipo; los jefes y las fichas viejas pelean como su clase).
// escudo: qué parte del impacto absorbe al bloquear. Con arma de una mano, sin escudo puesto se cubre con el arma (SIN);
// con escudo chico o grande, suma. Las armas a dos manos y el tridente se cubren como su clase. El novato no baja de lo suyo.
const SIN_ESCUDO = 0.16, ESCUDO = { redondo: 0.16, grande: 0.62 }, RED = { espera: 21, enreda: 1.35 };
function otraManoDe(g, c) {
  if (!g.equipo) return { escudo: c.escudo, red: c.red ?? null };
  const lleva = EQUIPO[g.equipo.escudo]?.linea, mano = otraMano(g.equipo.arma), red = lleva === 'red' ? c.red ?? RED : null;
  if (!mano.includes('redondo')) return { escudo: c.escudo, red };
  const e = SIN_ESCUDO + (ESCUDO[lleva] ?? 0); return { escudo: c.novato ? Math.max(c.escudo, e) : e, red, sinEscudo: !ESCUDO[lleva] && !c.novato };
}
function preparar(g, i, r) {
  const c = CLASES[g.clase], e = ESPECIES[especieDe(g)], golpes = { ...c.golpes }, mod = { ...e.mod }, habs = [...basicasDe(g), ...habilidadesDe(g)], n = nivelesDe(g), novato = !!c.novato; // las básicas primero: son las teclas 1 a 3
  for (const k in c.mod) mod[k] = (mod[k] ?? 0) + c.mod[k];
  for (const k in g.mods ?? {}) mod[k] = (mod[k] ?? 0) + g.mods[k]; // lo que trae el equipo (comun/equipo.js: modEquipo)
  const mano = otraManoDe(g, c); if (mano.sinEscudo) for (const k in golpes) if (golpes[k].tipo === 'escudo') delete golpes[k]; // sin escudo no hay empujón
  for (const h of habs) {
    if (h.golpe) golpes[h.id] = { ...h.golpe, activa: true };
    for (const k in h.mod) mod[k] = (mod[k] ?? 0) + h.mod[k];
  }
  // arrastra (opcional): heridas y puntos que trae de un duelo anterior, en la final de los duelos.
  return {
    nombre: g.nombre, clase: g.clase, especie: especieDe(g), vel: e.vel, usos: {}, tactica: tacticaDe(g), ventaja: ventajaDe(tacticaDe(g), tacticaDe(r), r.clase, g.clase, n.maestria, especieDe(g), especieDe(r)), conoce: novato ? 0 : g.clase === r.clase || CLASES[r.clase].novato ? g.maestria : g.maestrias?.[r.clase] ?? 0,
    fuerza: g.fuerza, agilidad: g.agilidad, resistencia: g.resistencia, maestria: g.maestria,
    golpes, mod, habilidades: [...habs.map(h => h.id).filter(id => id !== 'red' || mano.red), ...(mano.red && !habs.some(h => h.id === 'red') ? ['red'] : [])], activas: Object.fromEntries([...habs.filter(h => h.activa && (h.id !== 'red' || mano.red)).map(h => [h.id, { ...h.activa, fuerza: h.fuerza }]), ...(mano.red && !habs.some(h => h.id === 'red') ? [['red', { tipo: 'red' }]] : [])]), escudo: mano.escudo, redes: mano.red, contraId: habs.find(h => h.activa?.tipo === 'contra')?.id, lista: {},
    sinParry: false, sinDash: false, intT: 0, vio: 0, responde: null, noPega: 0, // desviar y esquivar los sabe cualquiera; intT: cuándo arrancó lo que avisa (ver intencion)
    muralla: 0, furia: 0, oculto: 0, clavado: 0, rapido: 0, apura: 0, filosa: false, pasos: 0, quedan: 0, entran: 0, encadena: false, // ver HACE
    n, deja: Object.fromEntries(habs.filter(h => h.deja).map(h => [h.id, { estado: h.deja, k: 0.9 + h.rango * 0.1 + (h.dominio ?? 0) * 0.03 }])), estados: {}, firme: 0, // estados: { sangrando: { t, total } }
    manual: false, pide: null, ventana: 0, justo: 0, moral: g.moral ?? 50,
    postura: g.energia ?? 100, tope: 100, heridas: [...(g.arrastra?.heridas ?? [])], puntos: Math.min(g.arrastra?.puntos ?? 0, aguanteDe(g) - 1), aguante: aguanteDe(g), estilo: estiloDe(g), leido: false, impulso: 0, paso: 0, aMano: false, armadura: mod.armadura ?? 0,
    x: i ? 5 : -5, y: 0, vx: 0, vy: 0, fx: i ? -1 : 1, fy: 0,
    est: 'libre', te: 0, golpe: null, finta: false, ult: null, piensa: 0.3, mx: 0, my: 0, orbita: i ? 1 : -1,
    defiende: null, invul: 0, contra: 0, expuesto: 0, causa: null, red: 4, consejo: 0, entra: 0, sale: 0,
    visto: {}, listo: {},
    datos: { ataques: 0, roces: 0, bloqueos: 0, parries: 0, esquives: 0, fintas: 0, fintasOk: 0, dashes: 0, redes: 0, redesOk: 0, sinAire: 0, habilidades: 0, contras: 0 },
  };
}

// juez: una clave de CONFIG.jueces, o nada (sin juez nadie ve las trampas: práctica y pruebas).
export function crearCombate(a, b, semilla, juez = null) {
  if (Array.isArray(a)) return Array.isArray(b) ? crearCuatro(a, b, semilla, juez) : crearJefe(a, b, semilla, juez); // a y b: los dos de cada ludus, o los dos de un ludus y un jefe
  const s = { semilla: semilla | 0, juez: juezDe(juez) ? juez : null, ojo: null, tick: 0, t: 0, real: 0, lento: 0, g: [preparar(a, 0, b), preparar(b, 1, a)],
    fase: 'estudio', faseT: 2, cruce: null, proy: [], nProy: 0, historia: [], fin: null, ev: [] };
  if (s.juez) { const t = entre(s, CONFIG.jueces[s.juez].mira); s.ojo = { est: 'mira', t, dura: t }; }
  return s;
}
const entre = (s, [a, b]) => a + azar(s) * (b - a);
// mira → se va (gira) → espalda → vuelve (gira) → mira. Corre con el reloj real, así la cámara lenta no cambia el aviso.
const PASA = { mira: 'va', va: 'espalda', espalda: 'vuelve', vuelve: 'mira' };
function girar(s) {
  const o = s.ojo, j = CONFIG.jueces[s.juez]; o.t -= CONFIG.dt / velocidad(s); if (o.t > 0) return;
  o.est = PASA[o.est]; o.t = o.dura = o.est === 'va' || o.est === 'vuelve' ? j.giro : entre(s, j[o.est]);
  s.ev.push({ t: 'juez', est: o.est });
}
// Solo de espaldas no ve. Mientras se da vuelta, todavía ve.
export const veTrampa = s => !!s.ojo && s.ojo.est !== 'espalda';

// Cámara lenta en los momentos clave. La marca el motor para que todos la vean a la vez.
export const velocidad = s => s.lento > 0 ? 0.35 : 1;

// bando: 0 o 1, el gladiador al que apoya quien hace la acción.
export function accionPublico(s, bando, tipo) {
  if (s.modo) return s.modo === 'jefe' ? publicoJefe(s, bando, tipo) : publicoCuatro(s, bando, tipo);
  const c = Object.hasOwn(CONFIG.acciones, tipo) ? CONFIG.acciones[tipo] : null, g = s.g[bando], r = s.g[1 - bando];
  if (!c || !g || s.fin) return { ok: false, motivo: 'fin' };
  if ((g.listo[tipo] ?? 0) > s.t) return { ok: false, motivo: 'espera' };
  g.listo[tipo] = s.t + c.espera;
  const visto = !!c.trampa && veTrampa(s); // el juez la vio: la espera corre igual, pero no hace efecto
  if (tipo === 'alentar') g.moral = lim(g.moral + c.moral, 0, 100);
  if (tipo === 'abuchear') r.moral = lim(r.moral + c.moral, 0, 100);
  if (tipo === 'consejo') g.consejo = c.dura;
  if (tipo === 'silla') s.proy.push({ id: s.nProy++, tipo: 'silla', de: bando, x0: r.x * 0.6, y0: -CONFIG.arena.ry - 3, x: r.x, y: r.y, t: 0, dura: 0.8, acierto: !visto && azar(s) < c.acierto, visto });
  return { ok: true, tipo, bando, visto };
}

// Lo que hace el dueño del gladiador: tomar el mando o usar una habilidad. Con manual en false decide el gladiador.
export function accionJugador(s, bando, { tipo, hab, valor }) {
  if (s.modo) return { ok: false, motivo: s.modo }; // con cuatro en la arena, o contra un jefe, pelean solos
  const g = s.g[bando]; if (!g || s.fin) return { ok: false, motivo: 'fin' };
  if (tipo === 'manual') { g.manual = !!valor; g.pide = null; return { ok: true }; }
  if (tipo === 'esquivar') { // lado 1 o -1: hacia cuál costado
    const r = s.g[1 - bando]; if (g.sinDash) return { ok: false, motivo: 'no-sabe' }; if (falta(s, g, 'paso') > 0) return { ok: false, motivo: 'espera' };
    if (g.postura < CONFIG.dash.costo) return { ok: false, motivo: 'aire' }; if (!['libre', 'bloquea', 'recupera', 'prepara'].includes(g.est) || g.expuesto > 0) return { ok: false, motivo: 'vendido' };
    const dx = g.x - r.x, dy = g.y - r.y, l = valor < 0 ? -1 : 1; g.lista.paso = s.t + CONFIG.paso.espera; g.defiende = null; dash(s, g, dx * 0.2 - dy * l, dy * 0.2 + dx * l, 'esquiva'); g.invul = CONFIG.paso.invul; g.paso = 0.5; return { ok: true };
  }
  return usar(s, g, hab, true);
}
// Una acción guardada, de la tribuna o del dueño.
export const aplicar = (s, a) => ['manual', 'habilidad', 'esquivar'].includes(a.tipo) ? accionJugador(s, a.bando, a) : accionPublico(s, a.bando, a.tipo);

const COSTO = { contra: 6, golpe: 10, red: 0, estado: 6, contragolpe: 6 };
const falta = (s, g, id) => id === 'red' ? g.red : Math.max(0, (g.lista[id] ?? 0) - s.t);
function usar(s, g, id, aMano = false) {
  const h = Object.hasOwn(g.activas, id ?? '') ? g.activas[id] : null;
  if (!h) return { ok: false, motivo: 'no-tiene' }; if (falta(s, g, id) > 0) return { ok: false, motivo: 'espera' };
  if (g.postura < COSTO[h.tipo] + 4) return { ok: false, motivo: 'aire' };
  if (trabado(g)) return { ok: false, motivo: tiene(g, 'atontado') ? 'atontado' : 'desarmado' };
  if (VENDIDO.includes(g.est) || g.est === 'herido') return { ok: false, motivo: 'vendido' };
  if (h.tipo === 'contragolpe') { // agua: se planta un segundo y espera el golpe
    if (!['libre', 'bloquea', 'recupera'].includes(g.est) || g.expuesto > 0) return { ok: false, motivo: 'vendido' };
    g.lista[id] = s.t + h.espera; g.postura -= COSTO.contragolpe; g.est = 'contragolpe'; g.te = h.dura; g.golpe = null; g.finta = false; g.defiende = null; g.pide = null; g.mx = g.my = 0; g.vx *= 0.2; g.vy *= 0.2; g.intT = s.tick + 1;
    g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); return { ok: true };
  }
  if (h.tipo !== 'contra') { g.pide = { id, t: 2, solo: !aMano }; if (g.est === 'libre') g.piensa = 0; return { ok: true }; } // sale apenas pueda
  if (g.est === 'dash' || g.expuesto > 0) return { ok: false, motivo: 'vendido' };
  g.lista[id] = s.t + h.espera; g.postura -= COSTO.contra; g.est = 'parry'; g.te = g.ventana = h.ventana; g.golpe = null; g.finta = false; g.defiende = null; g.pide = null; g.aMano = aMano;
  g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); return { ok: true };
}

// ---------- Estados ----------
// `firme` arranca con cada freno fuerte (desarmado, red, derribo, temblor) y corre hasta INMUNE segundos después de que termina.
const tiene = (g, id) => (g.estados[id]?.t ?? 0) > 0, trabado = g => tiene(g, 'atontado') || tiene(g, 'desarmado');
const afirma = (g, dura) => { g.firme = Math.max(g.firme, dura + INMUNE); };
function poner(s, g, r, id, k = 1) {
  const e = ESTADOS[id]; if (s.fin) return false; if (e.freno && r.firme > 0) { emitir(s, 'firme', r, { estado: id }); return false; }
  const t = duraEstado(id, r.n.resistencia, k), ya = r.estados[id]; r.estados[id] = { ...ya, t: Math.max(ya?.t ?? 0, t), total: t };
  if (e.fuerte) { afirma(r, t); r.ventana = 0; r.pide = null; if (['prepara', 'parry'].includes(r.est)) { r.est = 'libre'; r.te = 0; r.golpe = null; r.finta = false; } if (r.defiende && r.defiende.tipo !== 'esquive') r.defiende = null; }
  emitir(s, 'estado', g, { estado: id }); return true;
}
const dejar = (s, g, r, hab) => { const e = g.deja[hab]; return !!e && poner(s, g, r, e.estado, e.k); };

// Habilidades que duran un rato o hacen algo más que un golpe.
const HACE = {
  muralla(s, g) { g.muralla = g.activas.muralla.dura; }, // de frente no le entra nada: ver impacto
  bramido(s, g) { g.est = 'brama'; g.te = g.activas.bramido.dura; g.mx = g.my = 0; }, // el efecto llega al terminar, si no lo cortan
  furia(s, g) { g.furia = g.activas.furia.dura; },
  camuflaje(s, g) { g.oculto = g.activas.camuflaje.dura; },
  mudanza(s, g, r) { g.pasos = 1; r.clavado = 0.65; pasoLado(s, g, r); }, // dos pasos: el segundo sale al terminar el primero
};
function pasoLado(s, g, r) { const dx = r.x - g.x, dy = r.y - g.y; dash(s, g, dx * 0.55 - dy * g.orbita, dy * 0.55 + dx * g.orbita, 'esquiva'); g.piensa = 0; }
function empezar(s, g, r, id) {
  g.pide = null; g.lista[id] = s.t + g.activas[id].espera; g.postura = Math.max(0, g.postura - COSTO.estado); g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); HACE[id](s, g, r);
}

// Cuándo tirar cada habilidad. Devuelve de 0 a 1 qué tan buen momento es: el gladiador espera a que el rival quede
// vendido, a contrapié o con la guardia por romperse, en vez de tirarla porque sí. Con más maestría duda menos.
function momento(s, g, r, id, d) {
  const h = g.activas[id], cruce = s.fase === 'cruce', vendido = VENDIDO.includes(r.est);
  if (h.tipo === 'contragolpe') return r.est === 'prepara' && !r.finta && !r.golpes[r.golpe]?.basica && r.te > 0.25 && d < 3 ? 0.15 : cruce && s.cruce.quien !== ind(s, g) && d < 2.4 && !vendido ? 0.05 : 0;
  if (g.golpes[id]?.basica) { const a = g.golpes[id]; if (!cruce && !vendido || r.invul > 0.2 || d > a.alcance + a.avance * 0.9 || r.est === 'contragolpe' && !a.atraviesa) return 0;
    if (a.atraviesa) return vendido ? 0 : ['bloquea', 'parry', 'contragolpe'].includes(r.est) ? 0.6 : d > 1.6 ? 0.05 : 0.01;
    return vendido ? (r.te > 1.1 ? 0.5 : 0) : ['recupera', 'aturdido'].includes(r.est) && r.te > 0.5 ? 0.25 : 0.025; }
  if (h.tipo === 'red') return r.firme > 0 || d <= 2 || d >= 5 || r.est === 'dash' ? 0 : vendido ? 0 : ['recupera', 'aturdido', 'brama'].includes(r.est) || r.postura < 20 ? 0.8 : r.est === 'prepara' ? 0.45 : cruce ? 0.25 : 0.12;
  if (h.tipo === 'estado') switch (id) {
    case 'muralla': return cruce && !vendido && d > 1.2 && d < 4 ? (r.est === 'prepara' ? 0.8 : 0.3) : 0;
    case 'bramido': return d > 2.9 && !vendido && !['dash', 'prepara'].includes(r.est) && (g.postura < 75 || r.postura < 50) ? 0.45 : 0;
    case 'furia': return cruce && d < 2.8 && g.postura > 45 && (g.postura < 70 || r.postura < 65 || r.est === 'prepara') ? 0.5 : 0;
    case 'camuflaje': return cruce && d < 3.2 && !vendido && (r.est === 'prepara' || s.cruce.quien !== ind(s, g)) ? 0.45 : 0;
    default: return !vendido && d < 2.3 && (r.est === 'recupera' || r.est === 'prepara' && r.te > 0.1) ? 0.7 : 0; // mudanza
  }
  const a = g.golpes[id], prep = a.prep * (1.16 - g.agilidad * 0.0032); if (r.firme > 0 && (a.tiembla || a.retiene || a.serie > 2) || r.est === 'contragolpe') return 0; // al contragolpe no se le tira nada if (d > a.alcance + a.avance * 0.9 || d <= (a.cerca ?? 0)) return 0;
  if (vendido) return r.te < prep + 0.05 ? 0 : a.tipo === 'escudo' ? (r.est === 'caido' ? 0 : r.puntos ? 0.5 : 0.35) : a.serie ? 0.3 : 0.9;
  if (!cruce) return 0;
  const teme = a.pesado && r.contraId && falta(s, r, r.contraId) <= 0 && ['libre', 'bloquea'].includes(r.est) ? 0.4 : 1; // el rival tiene listo el contraataque
  const rompe = a.postura * CONFIG.impacto * (0.5 + g.fuerza * 0.01) * (1 - r.escudo * (1 - (a.rodea ?? 0)) * 0.6);
  if (r.expuesto > prep * 0.6 || r.expuesto > 0 && r.est === 'recupera') return 0.9;
  if (['terremoto', 'partir'].includes(id) && r.est === 'recupera') return 0.6; // son lentos: alcanza con que esté terminando un golpe
  if (r.est === 'recupera' && r.te > prep * 0.7 || r.est === 'aturdido' && r.te > prep * 0.4) return 0.75;
  if (r.postura <= rompe) return 0.6 * teme; // con esto se le cae la guardia
  if (a.serie || a.retiene || a.engancha || a.tiembla) return (r.est === 'bloquea' ? 0.6 : 0.015) * teme;
  return 0.004 * teme;
}
// Cuánta guardia saca un golpe que entra limpio, para mostrarlo antes de la pelea. Con el rival cubriéndose es menos.
export const sacaGuardia = (a, clase, fuerza) => Math.min(100, a.postura * CONFIG.impacto * (0.5 + fuerza * 0.01) * (1 + (CLASES[clase].mod.rompe ?? 0)));
const golpeLibre = (g, d) => Object.entries(g.golpes).filter(([, a]) => !a.activa && a.tipo !== 'escudo' && d <= a.alcance + a.avance && d > (a.cerca ?? 0)).sort((p, q) => p[1].prep - q[1].prep)[0]?.[0];

const ind = (s, g) => { const i = s.g.indexOf(g); return i < 0 ? g.bando : i; }; // el que entra a ayudar (cuatro.js) no está en s.g: cuenta por su bando
const emitir = (s, t, g, o) => s.ev.push({ t, de: ind(s, g), ...o });

function dash(s, g, x, y, motivo) {
  const l = largo(x, y) || 1; if (g.sinDash) { g.mx = x / l; g.my = y / l; return; } // todavía no aprendió: camina
  g.est = 'dash'; g.te = CONFIG.dash.dura * (motivo === 'esquiva' ? 0.75 : 1); g.golpe = null; g.finta = false; g.mx = x / l; g.my = y / l;
  g.invul = motivo === 'esquiva' ? 0.24 : 0;
  if (!(motivo === 'esquiva' && g.mod.incansable && g.postura > 50)) g.postura = Math.max(0, g.postura - CONFIG.dash.costo * (1 + (g.mod.dash ?? 0)) * (herido(g, 'pierna') ? 1.4 : 1) * (g.estilo === 'veloz' ? 0.65 : 1.5 - g.agilidad * 0.01));
  if (g.estilo === 'veloz' && motivo === 'entra') g.impulso = 0.9;
  if (motivo === 'esquiva' && tiene(g, 'sangrando')) g.estados.sangrando.doble = true;
  g.datos.dashes++; emitir(s, 'dash', g, { motivo });
}
const herido = (g, zona) => g.heridas.some(h => h.zona === zona);

// Deja al gladiador vendido: el próximo golpe que entre, lastima.
function abrir(s, g, causa, dura = 1.35, est = 'abierto') {
  if (g.est === 'caido' && est !== 'caido') return;
  if (est !== 'abierto') afirma(g, dura);
  g.est = est; g.te = dura; g.golpe = null; g.finta = false; g.defiende = null; g.causa = causa; g.mx = g.my = 0;
  if (g.postura <= 0) g.postura = 0;
  emitir(s, 'abre', s.g[1 - ind(s, g)], { causa });
}
function desgastar(s, g, n, causa) {
  g.postura -= n;
  if (g.postura > 0) return false;
  if (g.furia > 0) { g.postura = 1; return false; }
  g.postura = 0; abrir(s, g, causa); return true;
}

function atacar(s, g, id, finta) {
  if (tiene(g, 'desarmado')) return;
  const r = s.g[1 - ind(s, g)], a = g.golpes[id];
  g.filosa = !finta && g.rapido > 0; g.est = 'prepara'; g.golpe = id; g.finta = finta;
  g.te = a.prep * (finta ? 0.7 : 1) * (1.16 - g.agilidad * 0.0032) * (herido(g, 'brazo') ? 1.12 : 1) * (g.impulso > 0 ? 0.7 : 1) * (g.rapido > 0 && !finta ? 1 - g.apura : 1);
  g.leido = false; g.encadena = false; if (!finta) g.rapido = 0; g.posturaVe = g.postura; g.postura = Math.max(0, g.postura - (finta ? 2 : (4 + a.postura * 0.2) * CONFIG.aguante.golpe * (TACTICAS[g.tactica]?.gasta ?? 1) * (1 + (g.mod.gasta ?? 0)))); // ir al frente está hecho para apretar: gasta menos
  g.datos[finta ? 'fintas' : 'ataques']++;
  if (a.basica && !finta) g.intT = s.tick + 1; // arranca algo que se avisa sobre la cabeza
  emitir(s, 'prepara', g, { golpe: id, finta, pesado: !!a.pesado });
  if (a.pesado || a.activa) s.lento = Math.max(s.lento, 0.2); // se ve venir: da tiempo a contestar. Con finta también, para no delatarla
  if (!VENDIDO.includes(r.est) && r.ventana <= 0 && !(r.furia > 0 && r.est === 'prepara') && !a.atraviesa && !cargando(r)) leer(s, r, g, a, id, finta); // a la estocada no se la lee; el que carga no suelta
}

const barre = a => a.tipo === 'giro' || (a.rodea ?? 0) > 0;
// Sin la stat, esa defensa casi no aparece; con la stat alta, es su marca.
const destreza = n => n < 50 ? Math.max(0.05, (n - 15) * (n - 15) / 1225) : 1 + (n - 50) * 0.06;

// El que defiende ve venir el golpe y elige cómo responder, o no llega.
function leer(s, r, g, a, id, finta) {
  const puede = r.est === 'libre' || (r.est === 'recupera' && r.expuesto <= 0) || (r.est === 'prepara' && r.te > g.te) || (['aturdido', 'dash', 'bloquea', 'parry'].includes(r.est) && r.te < g.te - 0.12);
  if (!puede) return;
  const visto = r.visto[id] ?? 0;
  if (!finta) r.visto[id] = visto + 1;
  if (!finta && r.conoce >= 25 && visto >= (r.conoce >= 60 ? 3 : 4) && r.est !== 'prepara') { // conoce esa clase y ya vio el golpe: lo espera
    r.visto[id] = 0; g.leido = true; r.defiende = { tipo: 'parry', en: Math.max(0.05, g.te - 0.15) }; return;
  }
  const apoyo = (r.mod.leer ?? 0) + (r.consejo > 0 ? CONFIG.acciones.consejo.leer : 0) + (r.moral - 50) * 0.002 + r.ventaja * 0.5;
  if (finta) { // el oficio, y conocer a esa clase, evitan comerse la finta
    const ve = lim(0.42 + (r.maestria - 50) * 0.004 + r.conoce * 0.002 + apoyo - (g.mod.creible ?? 0) - (g.maestria - 50) * 0.003, 0.05, 0.9);
    if (azar(s) < ve) { r.contra = 0.9; r.piensa = 0.05; emitir(s, 'finta-leida', r); return; }
  } else {
    let p = 0.77 + (r.maestria - 50) * 0.003 + (r.agilidad - 50) * 0.002 + r.conoce * 0.001 + apoyo + (TACTICAS[r.tactica].defensa ?? 0)
      + Math.min(visto, 6) * 0.0003 * r.conoce - (g.maestria - 50) * 0.003 - (g.moral - 50) * 0.001;
    if (r.postura < 15) p *= 0.65;
    if (r.est === 'recupera') p *= 0.8; // volver a la guardia a mitad de un golpe cuesta
    if (azar(s) > lim(p, 0.25, 0.96)) return;
  }
  if (!r.manual && !trabado(r) && r.contraId && falta(s, r, r.contraId) <= 0 && r.est !== 'dash' && !(barre(a) && r.activas[r.contraId].efecto === 'paso') && !(r.activas[r.contraId].efecto === 'testarudo' && r.aguante - r.puntos < 2) && azar(s) < (a.pesado ? 0.15 : 0.02) + r.maestria * (a.pesado ? 0.004 : 0.0012)) {
    r.defiende = { tipo: 'contra', en: Math.max(0.05, g.te - 0.45) }; return; // solo, no llega a clavarlo justo
  }
  const d = CLASES[r.clase].def, pesos = {
    bloqueo: d.bloqueo * (1 - (a.rodea ?? 0) * 0.35),
    parry: a.pesado || r.sinParry || tiene(r, 'desarmado') ? 0 : d.parry * (Math.max(CLASES[r.clase].novato ? CONFIG.parryMinimo : 0, destreza(r.maestria)) + Math.max(0, r.maestria - 50) * 0.03 + (r.mod.parry ?? 0)),
    esquive: r.sinDash || r.postura < CONFIG.dash.costo ? 0 : 1.5 * d.esquive * (destreza(r.agilidad) + (r.mod.esquive ?? 0)) * (r.estilo === 'veloz' ? ESTILOS.veloz.esquiva : 1) * (herido(r, 'pierna') ? 0.6 : 1) * (tiene(r, 'lento') ? 1 - ESTADOS.lento.menos : 1) * (tiene(r, 'sangrando') ? 1 - r.maestria * 0.005 : 1), // con oficio, el que sangra esquiva menos
  };
  let n = azar(s) * (pesos.bloqueo + pesos.parry + pesos.esquive), tipo = 'bloqueo';
  for (const k in pesos) { n -= pesos[k]; if (n <= 0) { tipo = k; break; } }
  if (r.est === 'prepara') { r.est = 'libre'; r.golpe = null; r.finta = false; }
  // Se mueve justo a tiempo: así se ve la reacción contra el golpe.
  r.defiende = { tipo, en: Math.max(0.05, g.te - { bloqueo: 0.24, parry: 0.15, esquive: 0.1 }[tipo]) };
}
function defender(s, g, r) {
  const { tipo } = g.defiende; g.defiende = null;
  if (tipo === 'contra') return void usar(s, g, g.contraId);
  if (!['libre', 'recupera', 'aturdido', 'bloquea', 'parry'].includes(g.est) || g.expuesto > 0) return;
  if (r.finta && r.est === 'libre' || r.est !== 'prepara' && !r.finta) return;
  if (tipo === 'esquive') {
    const dx = g.x - r.x, dy = g.y - r.y, lado = azar(s) < 0.5 ? 1 : -1;
    return dash(s, g, dx * 0.2 - dy * lado, dy * 0.2 + dx * lado, 'esquiva');
  }
  g.est = tipo === 'parry' ? 'parry' : 'bloquea'; g.te = tipo === 'parry' ? 0.3 : 0.45;
}

// Frena lo que venga y lo devuelve. Cada clase, y cada opción, lo hace a su manera.
function contraatacar(s, g, r, a, id, d, nx, ny) {
  const h = r.activas[r.contraId], justo = h.ventana - r.ventana <= CONFIG.justo, l = r.orbita; if (justo) r.justo = 1.3;
  r.ventana = 0; r.est = 'libre'; r.te = 0; r.datos.contras++; s.lento = Math.max(s.lento, 0.3); g.leido = false;
  emitir(s, 'contraataque', r, { golpe: id, tipo: a.tipo, justo });
  dejar(s, r, g, r.contraId); if (r.mod.apuraContra) { r.rapido = 1.1; r.apura = r.mod.apuraContra; }
  const pega = (k = 1) => { const v = golpeLibre(r, d); if (v) { atacar(s, r, v, false); r.te *= k; } };
  if (!justo && r.aMano) { r.contra = 1; r.piensa = 0; desgastar(s, g, CONFIG.contraSaca, 'contraataque'); return pega(); } // tocado a mano solo lo abre si fue justo; si no, le come la guardia
  if (h.efecto === 'retira') { // se corre y el otro pasa de largo, dándole la espalda
    g.vx += nx * 5; g.vy += ny * 5; g.te += 0.45; g.expuesto = 1; g.causa = 'espalda'; r.vx = -ny * l * 6; r.vy = nx * l * 6; r.contra = 1; r.piensa = 0; return pega();
  }
  if (h.efecto === 'testarudo' && r.aguante - r.puntos > 1) {
    r.puntos++; r.heridas.push({ zona: 'torso', grave: false }); s.historia.push({ t: Math.round(s.real), de: ind(s, g), golpe: a.nombre, zona: 'torso', grave: false, causa: 'testarudo' });
    emitir(s, 'herida', g, { golpe: id, tipo: a.tipo, zona: 'torso', grave: false, causa: 'testarudo' }); r.justo = 1.3; abrir(s, g, 'contraataque', 1.4); return pega(0.8);
  }
  abrir(s, g, 'contraataque', 1.3);
  if (h.efecto === 'empuja') { g.vx -= nx * 7; g.vy -= ny * 7; g.postura = Math.max(0, g.postura - 25 * (1 + (r.mod.castigo ?? 0))); r.piensa = 0; return; }
  if (h.efecto === 'espalda') { dash(s, r, -nx - ny * l * 0.9, -ny + nx * l * 0.9, 'entra'); r.piensa = 0; return; }
  if (h.efecto === 'paso') { r.vx = -ny * l * 6; r.vy = nx * l * 6; return pega(0.75); }
  pega(h.efecto === 'pica' ? 0.6 : 1);
}

function impacto(s, g, r) {
  const a = g.golpes[g.golpe], id = g.golpe, dx = r.x - g.x, dy = r.y - g.y, d = largo(dx, dy) || 1, nx = dx / d, ny = dy / d;
  const frente = -(nx * r.fx + ny * r.fy), D = g.datos;
  const fuerza = a.postura * (1 + g.ventaja) * CONFIG.impacto * (0.5 + g.fuerza * 0.01) * (1 + (g.mod.rompe ?? 0)) * (herido(g, 'brazo') ? 0.85 : 1) * (g.postura < 15 ? 0.75 : 1) * (tiene(g, 'debilitado') ? 1 - ESTADOS.debilitado.menos : 1) * (0.9 + g.moral * 0.002)
    * (g.encadena ? 1 + (g.mod.filoCadena ?? 0) : 1) * (a.serie && g.quedan < a.serie - 1 ? a.floja ?? 1 : 1)
    * (0.95 + s.t * 0.007 + Math.max(0, s.t - 30) * 0.05); // si se estira, el cansancio la define // con los minutos la guardia pesa: el final siempre es más peligroso
  g.est = 'recupera'; g.te = a.rec; g.golpe = null; g.ult = id;
  if (s.cruce) s.cruce.golpes++;
  const ev = { golpe: id, tipo: a.tipo };
  if (a.marea) g.expuesto = Math.max(g.expuesto, a.marea), g.causa = 'mareado';
  const seguir = (entra = false) => {
    if (a.serie) { // golpes seguidos: salen todos, salvo que lo frenen
      g.entran += entra; if (g.quedan > 0 && g.est === 'recupera' && !s.fin) { const q = g.quedan - 1; atacar(s, g, id, false); g.quedan = q; g.te *= 0.7; }
      else if (g.entran >= a.serie) dejar(s, g, r, id);
      return;
    }
    const n = a.sigue; if (!n || g.postura < 14 || g.est !== 'recupera' || s.fin) return;
    if (azar(s) < 0.3 + g.maestria * 0.004 + (g.mod.cadena ?? 0)) { atacar(s, g, n, false); g.encadena = true; }
  };
  // Básicas (BASICAS en clases.js). Tierra le gana a aire: la estocada que llega mientras carga se come el golpe cargado.
  if (a.basica === 'aire' && cargando(r) && d <= a.alcance + 1) {
    const c = r.golpes[r.golpe], cid = r.golpe; r.est = 'recupera'; r.te = c.rec; r.golpe = null; r.ult = cid; g.te += 0.3; s.lento = Math.max(s.lento, 0.4);
    emitir(s, 'carga-primero', r, { golpe: cid }); return herir(s, r, g, c, { golpe: cid, tipo: c.tipo }, 'carga', -nx, -ny);
  }
  // Agua le gana a tierra: el contragolpe para lo neutral y lo cargado y lo devuelve entero, sin bloqueo ni esquive que valga.
  if (r.est === 'contragolpe' && a.basica !== 'aire' && d <= a.alcance + 0.8) {
    r.est = 'libre'; r.te = 0; r.contra = 1.2; r.piensa = 0; r.datos.contras++; s.lento = Math.max(s.lento, 0.3); g.vx -= nx * 2; g.vy -= ny * 2; g.leido = false;
    emitir(s, 'contragolpe', r, { golpe: id, tipo: a.tipo, carga: a.basica === 'tierra' }); desgastar(s, g, fuerza, 'contragolpe'); return;
  }
  // Aire le gana a agua: la estocada pasa el contragolpe y cualquier bloqueo, parry o esquive.
  if (a.atraviesa && d <= a.alcance + 0.6) {
    if (r.est === 'contragolpe') { r.est = 'libre'; r.te = 0; emitir(s, 'rompe-contragolpe', g); }
    r.ventana = 0; r.defiende = null; r.invul = 0;
    if (VENDIDO.includes(r.est) || r.expuesto > 0) { r.golpe = null; r.finta = false; s.lento = Math.max(s.lento, 0.35); return herir(s, g, r, a, ev, VENDIDO.includes(r.est) ? r.causa : r.expuesto > 0 ? r.causa : 'estocada', nx, ny); }
    D.roces++; r.vx += nx * 3; r.vy += ny * 3; emitir(s, 'estocada', g, ev); if (!desgastar(s, r, fuerza, 'estocada') && !cargando(r) && r.furia <= 0) { r.est = 'aturdido'; r.te = 0.3; r.golpe = null; r.finta = false; } return;
  }
  if (r.ventana > 0 && r.activas[r.contraId].efecto === 'paso' && barre(a)) { r.ventana = 0; r.est = 'libre'; r.te = 0; r.expuesto = 0.3; r.causa = 'apurado'; }
  if (r.ventana > 0 && d <= a.alcance + 0.6 && frente > -0.2) return contraatacar(s, g, r, a, id, d, nx, ny);
  if (g.leido && r.est !== 'dash' && !VENDIDO.includes(r.est) && d < a.alcance + 1) { // calculador: lo estaba esperando
    g.leido = false; r.est = 'libre'; r.te = 0; r.contra = 1.2; r.piensa = 0; s.lento = Math.max(s.lento, 0.25);
    emitir(s, 'anticipa', r, { golpe: id, tipo: a.tipo }); return abrir(s, g, 'leido', 1.4);
  }
  if (r.invul > 0 && d < a.alcance + 1.4) { // esquive: el que atacó queda regalado un instante
    if (r.paso > 0) { r.datos.esquives++; g.te += 0.1; g.expuesto = CONFIG.paso.expone; g.causa = 'esquive'; r.contra = Math.max(r.contra, CONFIG.paso.contra); r.piensa = 0; return emitir(s, 'esquive', g, ev); }
    r.datos.esquives++; g.te += 0.3; g.expuesto = 0.5; g.causa = 'esquive'; r.contra = 0.9; r.piensa = 0;
    return emitir(s, 'esquive', g, ev);
  }
  if (r.oculto > 0 && !VENDIDO.includes(r.est) && azar(s) < r.activas.camuflaje.fuerza * (g.tactica === 'contra' ? 0.45 : 1)) { // le pegó a donde estaba. Al que espera no lo engaña tanto
    g.te += 0.2; g.expuesto = 0.45; g.causa = 'camuflaje'; r.contra = 0.9; r.piensa = 0; dejar(s, r, g, 'camuflaje'); return emitir(s, 'aire', g, ev);
  }
  if (a.tiembla && d <= a.alcance + 0.35 && r.invul <= 0 && !VENDIDO.includes(r.est)) { // el suelo tiembla: no hay escudo que valga
    emitir(s, 'tiembla', g, ev); D.roces++; dejar(s, g, r, id); if (!desgastar(s, r, fuerza * 0.7, 'postura') && r.furia <= 0 && r.firme <= 0) { afirma(r, a.tiembla); r.est = 'aturdido'; r.te = a.tiembla; r.golpe = null; r.finta = false; r.defiende = null; } return;
  }
  if (d > a.alcance + 0.35 || nx * g.fx + ny * g.fy < (a.tipo === 'giro' ? -1 : a.tipo === 'estocada' ? 0.8 : 0.6)) {
    g.te += 0.1; g.expuesto = 0.3; g.causa = 'aire'; r.contra = Math.max(r.contra, 0.5); return emitir(s, 'aire', g, ev);
  }
  if (r.invul > 0) return emitir(s, 'aire', g, ev);
  const vendido = VENDIDO.includes(r.est) || r.expuesto > 0 || frente < -0.1;
  const prende = () => { if (!a.retiene || VENDIDO.includes(r.est) || azar(s) >= a.retiene * (1 - (r.mod.zafa ?? 0) * 0.5)) return false; g.te *= 0.5; g.piensa = 0; g.contra = 1.2; return dejar(s, g, r, id); }; // lo tiene agarrado: pega de nuevo enseguida
  if (!vendido && r.muralla > 0 && frente > 0.25 && !(g.impulso > 0) && (a.rodea ?? 0) < 0.3) { r.datos.bloqueos++; r.contra = 0.8; r.piensa = 0; g.vx -= nx * 2; g.vy -= ny * 2; return emitir(s, 'bloqueo', g, { ...ev, pesado: true }); }
  if (!vendido && r.est === 'parry') {
    const p = lim(0.62 + (r.maestria - 50) * 0.005 + (r.mod.parry ?? 0) - (g.fuerza - 50) * 0.002 - Math.max(0, g.agilidad - 50) * 0.004, 0.25, 0.92);
    if (azar(s) < p) {
      if (r.mod.apuraContra) { r.rapido = 1; r.apura = r.mod.apuraContra; }
      r.datos.parries++; r.contra = 1.1; r.piensa = 0; r.est = 'libre'; r.te = 0; g.te += 0.25; s.lento = Math.max(s.lento, 0.12);
      g.vx -= nx * 2.2; g.vy -= ny * 2.2;
      emitir(s, 'parry', g, ev);
      if (r.estilo === 'tecnico' && azar(s) < ESTILOS.tecnico.desarma * Math.min(1, r.maestria / 60)) poner(s, r, g, 'desarmado');
      desgastar(s, g, 40 * (1 + (r.mod.castigo ?? 0)) * (0.6 + r.maestria * 0.008), 'parry'); return;
    }
  }
  if (!vendido && (r.est === 'bloquea' || r.est === 'parry')) { // parry a destiempo = bloqueo malo
    const absorbe = r.escudo * (1 - Math.max(a.rodea ?? 0, g.impulso > 0 ? ESTILOS.veloz.rodea : 0)) * (g.estilo === 'demoledor' ? ESTILOS.demoledor.atraviesa : 1) * (r.est === 'parry' ? 0.5 : 1);
    if (r.mod.apuraBloqueo) { r.rapido = 1; r.apura = r.mod.apuraBloqueo; }
    r.datos.bloqueos++; r.contra = 0.7 + (r.mod.contra ?? 0); r.vx += nx * 1.8; r.vy += ny * 1.8;
    emitir(s, 'bloqueo', g, { ...ev, pesado: !!a.pesado });
    if (prende()) return;
    if (a.engancha && azar(s) < a.engancha * (1 - (r.mod.zafa ?? 0)) * (0.7 + g.maestria * 0.006)) {
      r.x -= nx * 0.4; r.y -= ny * 0.4; abrir(s, r, 'gancho', 1.1);
    } else desgastar(s, r, fuerza * CONFIG.aguante.bloqueo * (1 - absorbe) * (1 - (r.mod.bloqueo ?? 0)), 'postura'); // cubrirse gasta menos que pegar
    if (g.estilo === 'demoledor' && r.est !== 'abierto' && azar(s) < ESTILOS.demoledor.sacude) { r.est = 'aturdido'; r.te = 0.45; r.contra = 0; emitir(s, 'sacude', g, ev); }
    return seguir();
  }
  if (!vendido) { // entra, pero con el rival armado: roza y desgasta
    D.roces++; r.vx += nx * 3; r.vy += ny * 3; r.defiende = null;
    emitir(s, 'roce', g, ev); marcar(s, g, r, a, id); if (prende()) return;
    const roca = r.estilo === 'roca', cede = desgastar(s, r, fuerza * (roca ? ESTILOS.roca.recibe : 1), 'postura');
    if (roca && !cede) { // no retrocede: contesta en el mismo cruce
      if (r.est !== 'prepara' && r.est !== 'dash' && r.est !== 'contragolpe') {
        r.est = 'libre'; g.expuesto = 0.4; g.causa = 'cambio'; g.te += 0.1; r.vx = r.vy = 0;
        const op = golpeLibre(r, d); if (op && azar(s) < ESTILOS.roca.contesta) { emitir(s, 'cambio', r, { golpe: op }); atacar(s, r, op, false); }
      }
    } else if (!cede && (r.furia > 0 || cargando(r) || r.firme > INMUNE - 0.3)) { /* nada lo interrumpe; recién salido de un freno, tampoco lo deja duro */ } else if (!cede) { r.est = 'aturdido'; r.te = 0.26; r.golpe = null; r.finta = false; }
    return seguir(true);
  }
  // Rival vendido: este es el golpe que define.
  const causa = VENDIDO.includes(r.est) ? r.causa : r.expuesto > 0 ? r.causa : 'espalda';
  r.golpe = null; r.finta = false; r.defiende = null; s.lento = Math.max(s.lento, 0.35);
  if (a.tipo === 'escudo') {
    if (r.puntos > 0 && azar(s) < 0.12 + g.fuerza * 0.004) {
      emitir(s, 'nocaut', g, { ...ev, causa }); return terminar(s, ind(s, g), 'nocaut', causa, 'cabeza');
    }
    r.vx += nx * 6; r.vy += ny * 6;
    if (azar(s) < a.tira && r.est !== 'caido' && r.firme <= 0) { emitir(s, 'derriba', g, ev); r.est = 'libre'; return abrir(s, r, 'derribo', 1.5, 'caido'); }
    if (!VENDIDO.includes(r.est)) { r.est = 'aturdido'; r.te = 0.4; }
    return emitir(s, 'roce', g, ev);
  }
  herir(s, g, r, a, ev, causa, nx, ny);
}

// Los estados que deja un golpe que entró: el veneno, el del golpe especial y el del golpe que salió apurado.
function marcar(s, g, r, a, id) {
  if (a.tipo === 'estocada') dejar(s, g, r, 'veneno'); if (id === 'aguijon') dejar(s, g, r, id);
  if (g.filosa) { g.filosa = false; dejar(s, g, r, 'espadaCorta'); dejar(s, g, r, 'pinzaRapida'); }
}

function herir(s, g, r, a, ev, causa, nx, ny) {
  const peor = tiene(r, 'expuesto'); if (peor) r.estados.expuesto.t = 0; marcar(s, g, r, a, ev.golpe);
  const n = azar(s), zona = a.zona ?? (n < 0.34 ? 'pierna' : n < 0.62 ? 'brazo' : 'torso');
  // La fuerza decide cuánto duele: un flojo casi siempre corta leve, un bruto puede terminarla de uno o dos golpes.
  const potencia = Math.max(0.15, g.fuerza < 50 ? g.fuerza * 0.024 - 0.2 : 0.6 + g.fuerza * 0.008), aguanta = r.resistencia < 65 ? 1.15 - r.resistencia * 0.003 : 2.157 - r.resistencia * 0.0185, filo = azar(s) < Math.min(0.9, a.filo * 1.5 * potencia * aguanta) || g.justo > 0, grave = filo || peor; // expuesto: un escalón más
  const brutal = grave && (peor && filo || azar(s) < (Math.max(0, (g.fuerza - 35) * 0.006) + (g.estilo === 'demoledor' ? ESTILOS.demoledor.brutal : 0)) * aguanta), dano = CONFIG.dano[brutal ? 'brutal' : grave ? 'grave' : 'leve'];
  r.vx += nx * 4.5; r.vy += ny * 4.5; r.expuesto = 0; r.est = 'herido'; r.te = 0.7; r.invul = 1.1; r.postura = Math.max(r.postura, 60);
  g.postura = Math.min(100, g.postura + 15); g.sale = 1;
  s.fase = 'pausa'; s.faseT = 1.3; s.cruce = null;
  if (r.armadura > 0 && !grave) { r.armadura--; return emitir(s, 'armadura', g, { ...ev, causa }); }
  r.heridas.push({ zona, grave }); r.puntos = Math.min(r.aguante, r.puntos + dano);
  if (zona === 'torso') r.tope -= grave ? 35 : 20;
  g.moral = lim(g.moral + 6, 0, 100); r.moral = lim(r.moral - 6, 0, 100);
  s.historia.push({ t: Math.round(s.real), de: ind(s, g), golpe: a.nombre, zona, grave, brutal, causa });
  emitir(s, 'herida', g, { ...ev, zona, grave, brutal, causa });
  if (r.puntos >= r.aguante) terminar(s, ind(s, g), 'heridas');
}
// Dos contra uno (cuatro.js): el que ya ganó su duelo se mete por el costado o por la espalda. h: su estado, que viene de la otra pelea.
// Si el que está solo lo ve venir, se cubre y pierde guardia; si no, le entra como a uno vendido.
export function apoyo(s, bando, h) {
  const r = s.g[1 - bando]; if (s.fin || r.invul > 0 || r.est === 'herido') return false;
  const [id, a] = Object.entries(h.golpes).filter(([, x]) => !x.activa && x.tipo !== 'escudo').sort((p, q) => q[1].filo - p[1].filo)[0] ?? Object.entries(h.golpes)[0];
  const dx = r.x - h.x, dy = r.y - h.y, d = largo(dx, dy) || 1, nx = dx / d, ny = dy / d, ev = { golpe: id, tipo: a.tipo, ayuda: true }; h.bando = bando;
  const ve = !VENDIDO.includes(r.est) && r.expuesto <= 0 && azar(s) < lim(CONFIG.ayuda.ve + (r.maestria - 50) * 0.004 + (r.agilidad - 50) * 0.003, 0.1, 0.75);
  if (ve) { r.datos.bloqueos++; emitir(s, 'bloqueo', h, ev); desgastar(s, r, a.postura * CONFIG.impacto * (0.5 + h.fuerza * 0.01) * CONFIG.ayuda.guardia, 'postura'); return 'visto'; }
  r.golpe = null; r.finta = false; r.defiende = null; s.lento = Math.max(s.lento, 0.35); herir(s, h, r, a, ev, VENDIDO.includes(r.est) ? r.causa : 'espalda', nx, ny); return true;
}
function terminar(s, ganador, motivo, causa, zona) {
  if (motivo === 'nocaut') s.historia.push({ t: Math.round(s.real), de: ganador, golpe: 'un golpe que lo durmió', zona, grave: true, causa });
  s.fin = { ganador, motivo };
}

function tirarRed(s, g, r, d) {
  g.red = g.redes.espera * (1 - (g.mod.red ?? 0)); g.datos.redes++; g.est = 'recupera'; g.te = 0.5; g.ult = 'red';
  const err = (1.15 - g.maestria / 100) * 1.2, v = d / 10;
  s.proy.push({ id: s.nProy++, tipo: 'red', de: ind(s, g), x0: g.x, y0: g.y, x: r.x + r.vx * v + (azar(s) - 0.5) * err, y: r.y + r.vy * v + (azar(s) - 0.5) * err, t: 0, dura: 0.2 + d * 0.07 });
  emitir(s, 'red', g);
}
function decidir(s, g, r) {
  const c = CLASES[g.clase], T = TACTICAS[g.tactica], A = CONFIG.arena;
  const dx = r.x - g.x, dy = r.y - g.y, d = largo(dx, dy) || 1, nx = dx / d, ny = dy / d;
  const borde = (g.x / A.rx) ** 2 + (g.y / A.ry) ** 2;
  g.piensa = 0.12 + azar(s) * 0.16 - g.agilidad * 0.0006;
  if (azar(s) < 0.06) g.orbita *= -1;
  const ir = (rad, tan, v = 1) => {
    let x = nx * rad - ny * tan * g.orbita, y = ny * rad + nx * tan * g.orbita;
    if (borde > 0.65) { x -= g.x / A.rx * (borde - 0.65) * 3; y -= g.y / A.ry * (borde - 0.65) * 3; }
    const l = largo(x, y); g.mx = l > 1 ? x / l * v : x * v; g.my = l > 1 ? y / l * v : y * v;
  };
  const lista = Object.entries(g.golpes).filter(([, a]) => !a.activa && d <= a.alcance + a.avance * 0.9 && d > (a.cerca ?? 0));
  const elegir = peso => {
    const w = lista.map(([, a]) => peso(a)); let n = azar(s) * w.reduce((x, y) => x + y, 0);
    for (let i = 0; i < w.length; i++) { n -= w[i]; if (n <= 0) return lista[i][0]; }
    return lista[0][0];
  };

  // 0. Habilidad pedida: se acomoda y la usa.
  if (g.pide) {
    if (trabado(g)) { g.pide = null; return ir(-0.8, 0.6); }
    const { id } = g.pide, a = g.golpes[id]; if (g.activas[id].tipo === 'estado') return empezar(s, g, r, id);
    if (id === 'red' ? d > 1.2 && d < 5.5 : d <= a.alcance + a.avance * 0.9 && d > (a.cerca ?? 0)) {
      if (g.pide.solo && id !== 'red' && momento(s, g, r, id, d) <= 0) { g.pide = null; return ir(0, 0.6); } // el momento ya pasó: la guarda
      g.pide = null; g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); if (id === 'red') return tirarRed(s, g, r, d);
      g.postura = Math.max(0, g.postura - COSTO.golpe * 0.5); g.lista[id] = s.t + g.activas[id].espera; atacar(s, g, id, false); g.quedan = (a.serie ?? 1) - 1; g.entran = 0; return;
    }
    return id === 'red' && d <= 1.2 || a && d <= (a.cerca ?? 0) ? ir(-1, 0.3) : d > 3.4 && g.postura > 25 ? dash(s, g, nx, ny, 'entra') : ir(1, 0);
  }
  if (tiene(g, 'desarmado')) return ir(-1, 0.6); // sin arma: toma distancia y se cubre
  if (g.noPega > 0 && !VENDIDO.includes(r.est)) return ir(-0.4, 0.7, 0.7); // leyó el contragolpe: no le pega hasta que se le pase
  if (g.pasos > 0) { g.pasos--; return pasoLado(s, g, r); }
  if (!g.manual && !trabado(g) && s.fase !== 'pausa' && !g.defiende) for (const id of g.ordenSolo ??= Object.keys(g.activas).sort((x, y) => !!basicaDe(x) - !!basicaDe(y))) { // las de su clase primero: las básicas son para cuando no hay nada mejor
    const h = g.activas[id]; if (h.tipo === 'contra' || falta(s, g, id) > 0 || h.tipo !== 'red' && g.postura < 18) continue;
    const m = momento(s, g, r, id, d); if (m <= 0 || azar(s) >= m * (0.5 + g.maestria * 0.006)) continue;
    if (h.tipo === 'red') { g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); return tirarRed(s, g, r, d); }
    if (usar(s, g, id).ok) return g.est === 'contragolpe' ? undefined : decidir(s, g, r);
  }
  if (g.muralla > 0 && !VENDIDO.includes(r.est)) { // avanza detrás del escudo y, si llega, empuja
    const e = lista.find(([, a]) => a.tipo === 'escudo'); if (e && azar(s) < 0.35) return atacar(s, g, e[0], false); return ir(1, 0);
  }
  if (g.mod.chorro && d < 1.5 && g.postura > 20 && falta(s, g, 'chorro') <= 0 && !VENDIDO.includes(r.est) && azar(s) < g.mod.chorro) { g.lista.chorro = s.t + 4; dash(s, g, -nx - g.x * 0.15, -ny - g.y * 0.15, 'sale'); g.invul = 0.15; return; }
  // 1. Rival vendido: a definir.
  if (VENDIDO.includes(r.est) && r.te > 0.2) {
    if (lista.length) return atacar(s, g, elegir(a => (a.prep < r.te ? 1 : 0.05) * (a.tipo === 'escudo' ? (r.puntos ? 0.5 : 0.15) : 0.4 + a.filo * 3)), false);
    if (d > 2.6 && g.postura > 12) return dash(s, g, nx, ny, 'entra');
    return ir(1, 0);
  }
  if (g.defiende) return ir(-0.3, 0.4, 0.6);

  // 2. Pausa después de una herida: se separan y se miden.
  if (s.fase === 'pausa') return ir(d < 3.6 ? -0.8 : 0, 0.4, g.puntos ? 0.7 : 0.55);

  // 3. Respuesta tras parry, bloqueo o esquive.
  if (g.contra > 0 && lista.length && (r.est === 'recupera' || r.expuesto > 0) && azar(s) < T.contra + (g.mod.contra ?? 0) + g.maestria * 0.002) {
    g.contra = 0; return atacar(s, g, elegir(a => a.peso / (a.prep * a.prep)), false);
  }
  if (g.sale > 0) {
    g.sale = 0;
    if (d < 2.6 && g.postura > 35) return dash(s, g, -nx * 0.8 - ny * g.orbita * 0.8, -ny * 0.8 + nx * g.orbita * 0.8, 'sale');
  }
  const lejos = d - (c.dist + T.dist);
  // 4. Estudio: giran, amagan y miden. Casi nadie pega.
  if (s.fase === 'estudio') {
    if (lista.length && azar(s) < 0.03 + T.finta * 0.5) return atacar(s, g, elegir(a => a.peso), azar(s) < 0.6);
    return ir(lim((d - c.dist - 1.3) * 1.2, -1, 1), Math.abs(d - c.dist - 1.3) > 2 ? 0.2 : 0.7 + T.orbita * 0.45, 0.85);
  }
  // 5. Cruce
  const mio = s.cruce.quien === ind(s, g);
  if (g.postura < 14 && s.t < 45) return ir(-0.8, 0.5, 0.8); // sin aguante: sobrevivir
  if (lista.length && azar(s) < lim(T.ataca * (mio ? 1.25 : 0.7) + (g.moral - 50) * 0.002 + (g.impulso > 0 ? 0.3 : 0) - (g.postura < 30 ? 0.15 : 0) - (r.est === 'prepara' ? 0.3 : 0), 0.05, 0.95)) {
    const finta = r.est === 'libre' && !r.defiende && azar(s) < 0.04 + T.finta + (g.mod.finta ?? 0) + (g.maestria - 40) * 0.003;
    return atacar(s, g, elegir(a => a.peso), finta);
  }
  if (mio && d > c.dist + 0.8 && g.postura > 30 && azar(s) < g.agilidad * 0.008 + (g.mod.entra ?? 0)) return dash(s, g, nx - ny * g.orbita * 0.4, ny + nx * g.orbita * 0.4, 'entra');
  if (g.estilo === 'veloz' && d < 2.6 && g.postura > 35 && r.est === 'libre' && azar(s) < 0.2) return dash(s, g, nx * 0.3 - ny * g.orbita, ny * 0.3 + nx * g.orbita, 'entra'); // le gana el costado
  ir(lim((mio ? d - c.dist * 0.85 : lejos) * 1.3, -1, 1), T.orbita * 0.8 + 0.2, mio ? 1 : 0.85);
}

// ---------- Intenciones (las básicas se avisan con un círculo de su elemento sobre la cabeza) ----------
const cargando = g => g.est === 'prepara' && !g.finta && g.golpes[g.golpe]?.basica === 'tierra';
export const intencionDe = g => g.est === 'contragolpe' ? 'agua' : g.est === 'prepara' && !g.finta ? g.golpes[g.golpe]?.basica ?? null : null;
// El que pelea solo mira el círculo del rival: con más maestría lo lee más seguido y contesta con lo que le gana, si lo tiene listo.
// Si no tiene la respuesta: ante el contragolpe no le pega hasta que se le pase; ante lo demás se defiende como siempre.
export const lecturaDe = g => lim(0.2 + (g.maestria - 15) * 0.009 + (g.mod.leer ?? 0), 0.15, 0.9);
const listaYa = (s, g, id) => !!g.activas[id] && falta(s, g, id) <= 0 && g.postura >= COSTO[g.activas[id].tipo] + 4;
function intencion(s, g, r) {
  const el = intencionDe(r); if (!el || g.vio === r.intT) return; g.vio = r.intT;
  const lee = lecturaDe(g); if (azar(s) >= lee) return;
  if (g.manual) { if (el === 'agua') g.noPega = r.te + 0.15; return; } // a mano, las habilidades las toca el dueño; solo, no le pega al contragolpe
  if (el === 'tierra' && listaYa(s, g, 'contragolpe')) g.responde = { id: 'contragolpe', en: Math.max(0, r.te - 0.55 + (azar(s) - 0.5) * (1 - lee) * 1.2) };
  else if (el === 'agua') { if (listaYa(s, g, 'estocadaAire')) g.responde = { id: 'estocadaAire', en: 0.05 + (1 - lee) * 0.25 }; else g.noPega = r.te + 0.15; }
  else if (el === 'aire' && listaYa(s, g, 'cargar')) g.responde = { id: 'cargar', en: (1 - lee) * 0.15 };
}
function responder(s, g, r, id) {
  if (s.fin || trabado(g) || VENDIDO.includes(g.est) || ['herido', 'dash', 'prepara', 'contragolpe'].includes(g.est) || g.expuesto > 0 || !listaYa(s, g, id) || r.est === 'herido' || s.fase === 'pausa') return;
  if (g.activas[id].tipo === 'contragolpe') return void usar(s, g, id);
  const a = g.golpes[id], d = largo(r.x - g.x, r.y - g.y); if (d > a.alcance + a.avance * 0.95) return;
  g.datos.habilidades++; g.usos[id] = (g.usos[id] ?? 0) + 1; emitir(s, 'habilidad', g, { hab: id }); g.postura = Math.max(0, g.postura - COSTO.golpe * 0.5); g.lista[id] = s.t + g.activas[id].espera; g.defiende = null; atacar(s, g, id, false);
}

function actualizar(s, g, r) {
  const dt = CONFIG.dt, c = CLASES[g.clase], A = CONFIG.arena;
  g.te -= dt; g.piensa -= dt;
  for (const k of ['invul', 'contra', 'red', 'consejo', 'expuesto', 'impulso', 'justo', 'paso', 'muralla', 'oculto', 'clavado', 'rapido', 'firme', 'noPega']) g[k] = Math.max(0, g[k] - dt);
  if (tiene(g, 'sangrando') && g.postura > 1 && !VENDIDO.includes(g.est)) g.postura = Math.max(1, g.postura - ESTADOS.sangrando.guardia * (g.estados.sangrando.doble ? 2 : 1) * dt); // desgasta, pero no abre solo
  if (tiene(g, 'envenenado')) g.postura = Math.max(0, g.postura - ESTADOS.envenenado.aire * dt);
  for (const k in g.estados) if ((g.estados[k].t -= dt) <= 0) delete g.estados[k];
  if (g.furia > 0 && (g.furia -= dt) <= 0) { g.furia = 0; g.postura = Math.min(g.postura, 12); } // se vació
  if (g.pide && (g.pide.t -= dt) <= 0) g.pide = null;
  if (g.ventana > 0 && (g.ventana -= dt) <= 0) { g.ventana = 0; if (g.est === 'parry') { g.est = 'recupera'; g.te = 0.35; g.expuesto = 0.35; g.causa = 'apurado'; emitir(s, 'contra-falla', g); } }
  if (g.defiende && (g.defiende.en -= dt) <= 0) defender(s, g, r);
  if (!s.fin) intencion(s, g, r);
  if (g.responde && (g.responde.en -= dt) <= 0) { const id = g.responde.id; g.responde = null; responder(s, g, r, id); }
  if (g.te <= 0 && g.est !== 'libre') {
    if (g.est === 'brama') { const f = g.activas.bramido.fuerza; g.est = 'libre'; r.postura = Math.max(0, r.postura - f); g.postura = Math.min(g.tope, g.postura + f); r.moral = lim(r.moral - 4, 0, 100); emitir(s, 'brama', g); dejar(s, g, r, 'bramido'); }
    else if (g.est === 'prepara' && !g.finta) impacto(s, g, r);
    else if (g.est === 'prepara') { // fin de la finta
      g.est = 'libre'; g.golpe = null; g.finta = false; g.piensa = 0.1;
      if (r.defiende || ['bloquea', 'parry', 'dash'].includes(r.est)) { // se la comió: ataca con el rival a contrapié
        const id = Object.entries(g.golpes).filter(([, a]) => !a.activa && a.tipo !== 'escudo').sort((p, q) => p[1].prep - q[1].prep)[0][0];
        g.datos.fintasOk++; r.defiende = null; r.ventana = 0; r.expuesto = r.est === 'dash' ? 0 : 0.5; r.causa = 'finta'; const enDash = r.est === 'dash', firme = r.firme > 0 && !enDash; r.est = enDash ? 'dash' : firme ? 'libre' : 'aturdido'; r.te = enDash ? Math.max(r.te, 0.42) : firme ? 0 : 0.42; // recién salido de un freno no se queda duro: solo queda expuesto // la finta lo deja a contrapié un instante, no lo que le quedaba de otra cosa
        emitir(s, 'finta', g); if (r.est !== 'dash') atacar(s, g, id, false);
      }
    } else {
      if (VENDIDO.includes(g.est)) g.postura = Math.max(g.postura, 45);
      if (g.est === 'dash') { g.vx *= 0.3; g.vy *= 0.3; }
      g.est = 'libre'; g.piensa = Math.min(g.piensa, 0.06);
    }
  }
  if (s.fin) return;
  if (g.est === 'libre' && g.piensa <= 0) decidir(s, g, r);

  let tx = 0, ty = 0, ac = 9;
  const v = g.vel * (0.82 + g.agilidad * 0.0036) * (g.postura < 20 ? 0.8 : 1) * (herido(g, 'pierna') ? 0.82 : 1) * (tiene(g, 'lento') ? 1 - ESTADOS.lento.menos : 1);
  if (g.est === 'libre') { tx = g.mx * v; ty = g.my * v; }
  if (g.est === 'bloquea') { tx = g.mx * v * 0.3; ty = g.my * v * 0.3; }
  if (g.est === 'dash') { tx = g.mx * CONFIG.dash.vel; ty = g.my * CONFIG.dash.vel; ac = 60; }
  if (g.est === 'prepara' && g.te < 0.2 && !g.finta) { // se tira hacia el rival, sin pasarlo de largo
    const a = g.golpes[g.golpe], d = largo(r.x - g.x, r.y - g.y), q = Math.min(a.avance, Math.max(0, d - a.alcance * 0.75)) / 0.2;
    tx = g.fx * q; ty = g.fy * q; ac = 60;
  }
  const m = Math.min(1, ac * dt); g.vx += (tx - g.vx) * m; g.vy += (ty - g.vy) * m;
  g.x += g.vx * dt; g.y += g.vy * dt;
  const b = Math.sqrt((g.x / A.rx) ** 2 + (g.y / A.ry) ** 2); if (b > 1) { g.x /= b; g.y /= b; g.orbita *= -1; }
  if (g.clavado <= 0 && !['dash', 'herido', 'aturdido', ...VENDIDO].includes(g.est)) {
    const dx = r.x - g.x, dy = r.y - g.y, d = largo(dx, dy) || 1, q = Math.min(1, (g.est === 'prepara' ? (g.te < 0.2 ? 0.8 : 5) : g.est === 'recupera' ? 3 : 9) * dt);
    g.fx += (dx / d - g.fx) * q; g.fy += (dy / d - g.fy) * q; const l = largo(g.fx, g.fy) || 1; g.fx /= l; g.fy /= l;
  }
  // Muro de puntas: entrarle de frente con dash a una lanza sale caro.
  if (g.est === 'dash' && r.mod.frena && !g.frenado && r.est === 'libre' && g.invul <= 0) {
    const dx = r.x - g.x, dy = r.y - g.y, d = largo(dx, dy) || 1;
    if (d < 2.6 && (g.mx * dx + g.my * dy) / d > 0.6) {
      g.frenado = true;
      if (azar(s) < r.mod.frena) { g.est = 'aturdido'; g.te = 0.4; g.vx = g.vy = 0; emitir(s, 'frena', r); desgastar(s, g, 24, 'lanza'); }
    }
  }
  if (g.est !== 'dash') g.frenado = false;
  const calma = s.fase !== 'cruce';
  if (g.postura < 15) g.datos.sinAire += dt;
  if (g.est === 'libre' || g.est === 'recupera') {
    // Aguante: una sola barra (antes guardia y aire). Se recupera quieto o entre golpes, más lejos del cruce.
    g.postura = Math.min(g.tope, g.postura + CONFIG.aguante.recupera * (1 + g.resistencia * 0.006) * (1 + ((g.mod.aire ?? 0) + (g.mod.temple ?? 0)) * CONFIG.aguante.mod) * (calma ? 1.7 : 0.9) * dt);
  }
}

// La pelea respira: estudio (se miden), cruce (chocan), pausa (después de una herida).
function ritmo(s) {
  s.faseT -= CONFIG.dt;
  if (s.fase === 'cruce') {
    const quieto = s.g.every(g => !VENDIDO.includes(g.est) && g.est !== 'prepara');
    if (quieto && (s.cruce.golpes >= s.cruce.max || s.faseT <= 0)) { s.fase = 'estudio'; s.faseT = 0.8 + azar(s) * 1.2; s.cruce = null; for (const g of s.g) g.sale = azar(s) < 0.6 ? 1 : 0; }
  } else if (s.faseT <= 0) {
    if (s.fase === 'pausa') { s.fase = 'estudio'; s.faseT = 0.5; return; }
    const w = s.g.map(g => TACTICAS[g.tactica].inicia * (0.5 + g.moral * 0.01) * (0.3 + g.postura * 0.007) * (g.postura < 35 ? 0.5 : 1));
    const quien = azar(s) * (w[0] + w[1]) < w[0] ? 0 : 1;
    s.fase = 'cruce'; s.faseT = 6; s.cruce = { quien, golpes: 0, max: 2 + Math.floor(azar(s) * 4) };
    s.ev.push({ t: 'cruce', de: quien });
  }
}

export function avanzar(s) {
  if (s.modo) return s.modo === 'jefe' ? avanzarJefe(s) : avanzarCuatro(s);
  if (s.fin) return [];
  s.ev = []; if (s.ojo) girar(s); s.tick++; s.real += CONFIG.dt / velocidad(s); s.lento = Math.max(0, s.lento - CONFIG.dt); s.t = s.tick * CONFIG.dt;
  ritmo(s);
  const p = azar(s) < 0.5 ? 0 : 1; actualizar(s, s.g[p], s.g[1 - p]); if (!s.fin) actualizar(s, s.g[1 - p], s.g[p]);
  const [a, b] = s.g, dx = b.x - a.x, dy = b.y - a.y, d = largo(dx, dy) || 0.01;
  if (d < 0.95) { const q = (0.95 - d) / 2 / d; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; }
  for (const q of s.proy) {
    q.t += CONFIG.dt; if (q.t < q.dura || s.fin) continue;
    const r = s.g[1 - q.de]; q.listo = true;
    if (q.tipo === 'silla') {
      s.ev.push({ t: 'silla', de: q.de, acierto: q.acierto, visto: q.visto });
      if (q.acierto && !VENDIDO.includes(r.est)) { // distrae y desgasta, pero nunca deja vendido
        r.est = 'aturdido'; r.te = 0.4; r.ventana = 0; r.golpe = null; r.finta = false; r.defiende = null; r.postura = Math.max(5, r.postura - CONFIG.acciones.silla.postura);
      }
    } else {
      const toca = largo(r.x - q.x, r.y - q.y) < 0.9 && r.invul <= 0;
      const zafa = toca && (r.firme > 0 || azar(s) < (r.mod.zafa ?? 0) + (r.agilidad - 50) * 0.004 + 0.15);
      if (toca && !zafa) { s.g[q.de].datos.redesOk++; s.lento = Math.max(s.lento, 0.15); r.est = 'libre'; r.ventana = 0; const de = s.g[q.de]; abrir(s, r, 'red', de.mod.abrazo ? 1.5 : de.redes.enreda, 'enredado'); if (de.mod.abrazo && azar(s) < de.mod.abrazo) de.justo = 1.6; }
      s.ev.push({ t: toca && !zafa ? 'enreda' : 'red-falla', de: q.de, zafa });
    }
  }
  s.proy = s.proy.filter(q => !q.listo);
  if (!s.fin && s.real >= (s.max ?? CONFIG.segundosMax)) {
    const [x, y] = s.g; // por tiempo: menos heridas; si empatan, más trabajo; si empatan, mejor guardia
    const obra = g => g.datos.roces + g.datos.parries * 1.5 + g.datos.fintasOk + g.postura * 0.01;
    s.fin = { ganador: x.puntos * y.aguante !== y.puntos * x.aguante ? (x.puntos * y.aguante < y.puntos * x.aguante ? 0 : 1) : obra(x) >= obra(y) ? 0 : 1, motivo: 'tiempo' };
  }
  if (s.fin) s.ev.push({ t: 'fin', de: s.fin.ganador, ...s.fin });
  return s.ev;
}

// acciones: [{ tick, bando, tipo }] en orden. Sirve para resolver sin público y para repetir.
export function simular(a, b, semilla, acciones = [], juez = null) {
  const s = crearCombate(a, b, semilla, juez); let i = 0;
  while (!s.fin) { while (i < acciones.length && acciones[i].tick <= s.tick) aplicar(s, acciones[i++]); avanzar(s); }
  return s;
}

// Lo mínimo que necesita la pantalla para dibujar un instante.
const r2 = n => Math.round(n * 100) / 100;
export const foto = s => s.modo === 'jefe' ? fotoJefe(s) : s.modo ? fotoCuatro(s) : fotoUno(s);
const fotoUno = s => ({
  t: r2(s.t), real: r2(s.real), vel: velocidad(s), fase: s.fase, juez: s.juez, ojo: s.ojo && (s.ojo.est === 'va' || s.ojo.est === 'vuelve' ? { est: s.ojo.est, t: r2(s.ojo.t), dura: s.ojo.dura } : { est: s.ojo.est }), /* cuánto le queda de cada lado no se dice: hay que mirarlo */ fin: s.fin, ev: s.ev.map(e => e.t === 'prepara' ? { t: e.t, de: e.de, golpe: e.golpe, pesado: e.pesado } : e), // sin decir si es finta: quien juega a mano haría trampa
  proy: s.proy.map(p => ({ ...p, x: r2(p.x), y: r2(p.y), x0: r2(p.x0), y0: r2(p.y0), t: r2(p.t) })),
  g: s.g.map(g => ({ nombre: g.nombre, clase: g.clase, especie: g.especie, x: r2(g.x), y: r2(g.y), fx: r2(g.fx), fy: r2(g.fy), est: g.est, te: g.est === 'prepara' ? +(g.te > 0.1) : r2(g.te), /* el tiempo justo y el aire gastado delatarían la finta */ manual: g.manual, intencion: intencionDe(g), ventana: r2(g.ventana), ventaja: g.ventaja, paso: r2(falta(s, g, 'paso')), habs: Object.fromEntries(Object.keys(g.activas).map(k => [k, r2(falta(s, g, k))])), golpe: g.golpe, ult: g.ult,
    postura: Math.round(g.est === 'prepara' ? g.posturaVe : g.postura), aire: Math.round(g.est === 'prepara' ? g.posturaVe : g.postura), moral: Math.round(g.moral), heridas: g.heridas, puntos: g.puntos, aguante: g.aguante, estilo: g.estilo, armadura: g.armadura, sabe: !g.sinDash, efectos: ['muralla', 'furia', 'oculto'].filter(k => g[k] > 0), n: g.n, firme: r2(g.firme),
    estados: Object.fromEntries([...Object.entries(g.estados).map(([k, e]) => [k, [r2(e.t), r2(e.total)]]), ...[['muralla', 'muralla'], ['furia', 'furia'], ['oculto', 'camuflaje']].filter(([k]) => g[k] > 0).map(([k, h]) => [k, [r2(g[k]), g.activas[h].dura]])]), // cuánto falta y cuánto dura
    red: r2(g.red),
    listo: Object.fromEntries(Object.entries(g.listo).map(([k, v]) => [k, r2(v)])) })),
});

const CAUSAS = {
  postura: ['se quedó sin aguante', 'Entrenar resistencia: da más aguante y lo recupera antes.'],
  parry: ['le desviaron el ataque', 'Subir la maestría, o probar una táctica con más fintas.'],
  finta: ['se comió una finta', 'Subir la maestría, en su clase o en la del rival, para no caer en engaños.'],
  esquive: ['atacó y el rival ya no estaba', 'Entrenar agilidad para recuperarse antes.'],
  aire: ['tiró un golpe al aire', 'Probar una táctica más paciente.'],
  red: ['cayó en la red', 'Entrenar agilidad, o llevar a uno de aire: la red les cuesta más.'],
  gancho: ['le engancharon la defensa', 'Contra ganchos conviene esquivar: entrenar agilidad.'],
  derribo: ['lo tiraron al piso', 'Entrenar resistencia, o mandar a alguien más rápido.'],
  leido: ['repitió un golpe que el rival ya conocía', 'El rival conoce esa clase. Conviene variar: más maestría destraba más golpes.'],
  contraataque: ['le contraatacaron', 'Amagar antes de pegar: una finta hace gastar el contraataque.'],
  apurado: ['se apuró con el contraataque', 'Esperar a ver venir el golpe antes de contraatacar.'],
  cambio: ['pegó y no se cubrió de la vuelta', 'Contra una roca no alcanza con rozar: hace falta fuerza o hacerle errar.'],
  camuflaje: ['le pegó a una sombra', 'Contra el camuflaje conviene la táctica de esperar.'],
  mareado: ['quedó mareado del envión', 'Elegir mejor el momento: más maestría ayuda.'],
  testarudo: ['se la bancó para contestar', 'Entrenar resistencia: esa habilidad cuesta una herida cada vez.'],
  lanza: ['se clavó entrando contra la lanza', 'Contra lanza conviene la táctica de esperar.'],
  espalda: ['le ganaron la espalda', 'Entrenar agilidad para no perder al rival.'],
};
export const causaTexto = c => (CAUSAS[c] ?? CAUSAS.postura)[0];

// Por qué perdió el que perdió: las heridas en orden y un consejo sobre la causa más repetida.
export function explicar(s) {
  if (s.modo) return s.modo === 'jefe' ? explicarJefe(s) : explicarCuatro(s);
  const w = s.fin.ganador, L = s.g[1 - w], suyas = s.historia.filter(h => h.de === w), rel = n => `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`;
  const lineas = suyas.map(h => `${rel(h.t)}. ${causaTexto(h.causa)[0].toUpperCase() + causaTexto(h.causa).slice(1)} y recibió ${h.golpe}${h.zona === 'cabeza' ? '' : ` en ${ZONAS[h.zona]}`}${h.brutal ? ' (brutal)' : h.grave ? ' (grave)' : ''}.`);
  if (s.fin.motivo === 'tiempo') lineas.push('Se acabó el tiempo: ganó quien terminó mejor.');
  // Un consejo para cada uno, sobre lo que más veces lo lastimó.
  const consejos = [0, 1].map(i => {
    const n = {}; for (const h of s.historia) if (h.de !== i) n[h.causa] = (n[h.causa] ?? 0) + 1;
    const peor = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    return peor ? CAUSAS[peor]?.[1] ?? CAUSAS.postura[1] : i === w ? 'Salió sin una herida. Así se gana.' : 'Llegar descansado y con la moral alta ayuda en peleas así.';
  });
  if (L.ventaja <= -0.1) lineas.push(`${L.nombre} peleó con una táctica que le hacía el juego al rival.`);
  if (L.datos.sinAire > 6) lineas.push(`${L.nombre} estuvo ${Math.round(L.datos.sinAire)} segundos sin aguante.`);
  return { lineas, consejo: consejos[1 - w], consejos };
}
