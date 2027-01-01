// Jefes del Coliseo: dos gladiadores de un ludus contra un jefe. Sin pantalla, sin red y sin reloj, como combate.js.
// NO usar Math.random, Date, ni Math.sin/cos/atan2/hypot acá.
//
// Lugares: 0 y 2 son los del ludus, 1 es el jefe. Arranca un duelo entre el primero y el jefe, en toda la arena.
// El segundo camina hasta la espalda del jefe y le pega cada tanto (combate.js: apoyo). Si lo lastima, el jefe puede
// darse vuelta en la pausa que sigue: el que ayudaba pasa a pelear de frente y el otro va a la espalda.
// Si cae uno de los dos, el otro sigue solo, con lo que trae. El jefe no se recupera entre uno y otro.
// Si se acaba el tiempo y el jefe sigue en pie, gana el jefe.
import { CONFIG, crearCombate, avanzar, accionPublico, apoyo, foto, explicar } from './combate.js';
import { ESPECIES, CLASES, BESTIAS, TACTICAS, NIVELES_HAB, MAX_DOMINIO, interno } from './clases.js';

// Los tres jefes. Cada semana uno, en orden (jefeDeSemana), y cada vez que vuelve usa la otra escuela de su elemento.
export const JEFES = {
  tiburon: { nombre: 'El Tiburón', titulo: 'jefe del agua', extra: {} },
  oso: { nombre: 'El Oso', titulo: 'jefe de la tierra', extra: { tatu: 1 } }, // extra: heridas de más con esa arma, para emparejar
  aguila: { nombre: 'El Águila', titulo: 'jefa del aire', extra: { halcon: 1 } },
};
export const ORDEN_JEFES = ['tiburon', 'oso', 'aguila'];
// n: número de semana desde que arrancó el juego (cualquiera que suba de a uno).
export const jefeDeSemana = n => { const k = ORDEN_JEFES[((n % 3) + 3) % 3], e = ESPECIES[k]; return { especie: k, clase: e.armas[Math.floor(n / 3) % 2] }; };

// La ficha del jefe: todo al 10, las ocho habilidades de su arma en el rango más alto y con dominio 5, y sabe enfrentar a todos.
export function fichaJefe(especie, clase, tactica) {
  const n = { fuerza: 10, agilidad: 10, resistencia: 10, maestria: 10 }, v = interno(10);
  return { id: `jefe:${especie}`, jefe: especie, nombre: JEFES[especie].nombre, especie, clase, extra: JEFES[especie].extra[clase] ?? 0, tactica: Object.hasOwn(TACTICAS, tactica ?? '') ? tactica : CLASES[clase].conviene, n, todas: true,
    fuerza: v, agilidad: v, resistencia: v, maestria: v, maestrias: Object.fromEntries(BESTIAS.map(b => [b, v])),
    dominio: Object.fromEntries(CLASES[clase].habilidades.map(h => [h.id, MAX_DOMINIO])), elige: Object.fromEntries(NIVELES_HAB.map(x => [x, 'a'])) };
}

const VEL = 4.5, ESPALDA = 1.3;
const largo = (x, y) => Math.sqrt(x * x + y * y), r2 = n => Math.round(n * 100) / 100;
function azar(c) { // mulberry32, como en combate.js
  c.semilla = (c.semilla + 0x6D2B79F5) | 0;
  let t = Math.imul(c.semilla ^ (c.semilla >>> 15), 1 | c.semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entre = (c, [a, b]) => a + azar(c) * (b - a);

// par: las dos fichas del ludus, el titular primero. jefe: fichaJefe(...).
export function crearJefe(par, jefe, semilla, juez = null) {
  const c = { modo: 'jefe', semilla: semilla | 0, juez, tick: 0, t: 0, real: 0, lento: 0, ev: [], fin: null, fichas: [par[0], jefe, par[1]], cae: {}, gira: false, cambios: 0, jefeHerido: 0 };
  c.s = crearCombate(par[0], jefe, (semilla ^ 0x5bd1e995) | 0, juez); c.s.max = Infinity; // el tiempo lo corta jefeMax: si sigue en pie, gana el jefe
  const otro = crearCombate(par[1], jefe, (semilla + 0x2545f491) | 0).g[0]; // el estado del que ayuda: sale de su propia ficha
  c.g = [c.s.g[0], c.s.g[1], otro]; c.frente = 0; // frente: qué lugar pelea de frente (0 o 2)
  c.ayuda = { l: 2, t: CONFIG.ayuda.llega, x: 0, y: CONFIG.arena.ry - 0.6 }; Object.assign(otro, { x: 0, y: CONFIG.arena.ry - 0.6, fx: 0, fy: -1 });
  c.ojo = c.s.ojo; return c;
}

export function avanzarJefe(c) {
  if (c.fin) return [];
  c.ev = []; c.tick++; c.t = c.tick * CONFIG.dt;
  const s = c.s; s.lento = Math.max(s.lento, c.lento); c.real += CONFIG.dt / (s.lento > 0 ? 0.35 : 1); c.lento = 0;
  const antes = s.g[1].puntos; avanzar(s);
  if (c.ayuda && !s.fin) ayudar(c, s);
  if (s.g[1].puntos > antes) c.jefeHerido++;
  for (const e of s.ev) if (e.t !== 'fin') c.ev.push(mapear(c, e));
  if (s.fin) termino(c);
  else if (c.gira && s.fase === 'pausa' && c.ayuda) girar(c);
  if (!c.fin && c.real >= CONFIG.jefeMax) c.fin = { ganador: 1, motivo: 'tiempo' };
  if (c.fin) c.ev.push({ t: 'fin', de: c.fin.ganador, ...c.fin });
  c.ojo = s.ojo; return c.ev;
}
const lugarDe = (c, i) => i === 1 ? 1 : c.frente; // índice dentro del duelo → lugar
function mapear(c, e) {
  const o = { ...e };
  if (e.ayuda) { o.de = c.ayuda?.l ?? 2 - c.frente; o.a = 1; return o; }
  if (typeof e.de === 'number') { o.de = lugarDe(c, e.de); o.a = lugarDe(c, 1 - e.de); }
  return o;
}
// El que ayuda camina hasta la espalda del jefe y le pega cada tanto. Si el jefe lo ve, se cubre y a veces contesta.
function ayudar(c, s) {
  const h = c.ayuda, g = c.g[h.l], J = s.g[1], n = largo(J.fx, J.fy) || 1, tx = J.x - J.fx / n * ESPALDA, ty = J.y - J.fy / n * ESPALDA;
  const dx = tx - g.x, dy = ty - g.y, d = largo(dx, dy), paso = VEL * CONFIG.dt;
  if (d > paso) { g.x += dx / d * paso; g.y += dy / d * paso; } else { g.x = tx; g.y = ty; }
  const R = largo(g.x, g.y), tope = CONFIG.arena.rx - 0.3; if (R > tope) { g.x *= tope / R; g.y *= tope / R; }
  const vx = J.x - g.x, vy = J.y - g.y, v = largo(vx, vy) || 1; g.fx = vx / v; g.fy = vy / v;
  if ((h.t -= CONFIG.dt) > 0 || v > 2.2) return;
  h.t = entre(c, CONFIG.jefe.cada);
  const r = apoyo(s, 0, g); if (r === true) { if (azar(c) < CONFIG.jefe.gira) c.gira = true; return; }
  if (r !== 'visto' || azar(c) >= CONFIG.jefe.devuelve) return;
  // El jefe lo vio y le contesta de revés: el que ayuda también se lastima, y si no aguanta más, queda afuera.
  const grave = azar(c) < 0.15 + J.fuerza * 0.003, z = azar(c), zona = z < 0.34 ? 'pierna' : z < 0.62 ? 'brazo' : 'torso';
  g.heridas.push({ zona, grave }); g.puntos = Math.min(g.aguante, g.puntos + CONFIG.dano[grave ? 'grave' : 'leve']); s.lento = Math.max(s.lento, 0.35);
  c.ev.push({ t: 'herida', de: 1, a: h.l, golpe: Object.keys(J.golpes).find(k => !J.golpes[k].activa), zona, grave, contesta: true });
  if (g.puntos >= g.aguante) { c.cae[h.l] = 'heridas'; c.ayuda = null; c.gira = false; c.ev.push({ t: 'cae', de: h.l, a: 1, motivo: 'heridas' }); }
}
// El jefe se da vuelta hacia el que lo lastimó por la espalda: cambian de lugar el de frente y el que ayuda.
function girar(c) {
  const s = c.s, h = c.ayuda, nuevo = c.g[h.l], viejo = s.g[0];
  for (const g of [nuevo, viejo, s.g[1]]) Object.assign(g, { est: g.est === 'herido' || g.est === 'caido' ? g.est : 'libre', te: 0, golpe: null, finta: false, defiende: null, pide: null });
  nuevo.listo = viejo.listo; // la tribuna del ludus es una sola
  s.g[0] = nuevo; h.l = c.frente; c.frente = 2 - c.frente; h.t = CONFIG.ayuda.llega * 0.6; c.gira = false; c.cambios++;
  s.proy = s.proy.filter(p => p.tipo !== 'red'); // una red en el aire queda en nada: el que la tiró ya no está de frente
  s.fase = 'estudio'; s.faseT = 0.6; s.cruce = null; c.ev.push({ t: 'gira', de: 1, a: c.frente });
}
function termino(c) {
  const s = c.s, w = s.fin.ganador;
  if (w === 0) { c.fin = { ganador: 0, motivo: s.fin.motivo }; return; }
  const cayo = c.frente; c.cae[cayo] = s.fin.motivo; c.ev.push({ t: 'cae', de: cayo, a: 1, motivo: s.fin.motivo });
  if (!c.ayuda) { c.fin = { ganador: 1, motivo: s.fin.motivo }; return; }
  // Queda uno: pelea de frente contra el jefe, los dos con lo que traen.
  const l = c.ayuda.l, G = c.g[l], J = s.g[1], de = (f, g) => ({ ...f, energia: g.postura, moral: g.moral, arrastra: { puntos: g.puntos, heridas: g.heridas } });
  const n = crearCombate(de(c.fichas[l], G), de(c.fichas[1], J), (azar(c) * 2 ** 31) | 0, c.juez);
  for (const [a, b] of [[n.g[0], G], [n.g[1], J]]) Object.assign(a, { x: b.x, y: b.y, fx: b.fx, fy: b.fy, armadura: Math.min(a.armadura, b.armadura) });
  for (const [a, b] of [[n.g[0], s.g[0]], [n.g[1], J]]) { a.listo = Object.fromEntries(Object.entries(b.listo).map(([k, v]) => [k, v - s.t])); } // misma tribuna, reloj nuevo
  n.g[0].usos = { ...G.usos }; n.g[1].usos = { ...J.usos }; n.g[0].datos = { ...G.datos }; n.max = Infinity; // lo que hizo sigue contando (para su mote)
  n.real = s.real; n.fase = 'estudio'; n.faseT = 1; n.ojo = s.ojo;
  c.s = n; c.g[l] = n.g[0]; c.g[1] = n.g[1]; c.frente = l; c.ayuda = null; c.gira = false; c.ev.push({ t: 'solo', de: l, a: 1 });
}

// La tribuna apoya al ludus (bando 0) o al jefe (bando 1), en el duelo de frente.
export const publicoJefe = (c, bando, tipo) => c.fin ? { ok: false, motivo: 'fin' } : accionPublico(c.s, bando, tipo);

// Lo que dibuja la pantalla: los tres en la arena. bando 0 es el ludus, 1 el jefe.
export function fotoJefe(c) {
  const f = foto(c.s), duelo = { [c.frente]: f.g[0], 1: f.g[1] };
  const g = [0, 1, 2].map(l => {
    const x = c.g[l], base = duelo[l] ?? { ...f.g[0], nombre: x.nombre, clase: x.clase, especie: x.especie, est: x.est === 'herido' ? 'herido' : 'libre', golpe: null, postura: Math.round(x.postura), aire: Math.round(x.postura), heridas: x.heridas, puntos: x.puntos, aguante: x.aguante, estilo: x.estilo, n: x.n, habs: {}, efectos: [], estados: {} };
    return { ...base, x: r2(x.x), y: r2(x.y), fx: r2(x.fx), fy: r2(x.fy), especie: x.especie, bando: l === 1 ? 1 : 0, contra: c.cae[l] || c.fin ? null : l === 1 ? c.frente : 1, fuera: !!c.cae[l], ayuda: !!c.ayuda && c.ayuda.l === l, jefe: l === 1 };
  });
  return { ...f, modo: 'jefe', t: r2(c.t), real: r2(c.real), fin: c.fin, ev: c.ev.map(e => e.t === 'prepara' ? { t: e.t, de: e.de, a: e.a, golpe: e.golpe, pesado: e.pesado } : e), proy: f.proy.map(p => ({ ...p, de: lugarDe(c, p.de) })), g };
}

export function explicarJefe(c) {
  const J = c.fichas[1].nombre, N = l => c.fichas[l].nombre, lineas = [];
  if (c.fin.ganador === 0) lineas.push(`${N(0)} y ${N(2)} le ganaron a ${J}.`, `Lo lastimaron ${c.jefeHerido} veces${c.cambios ? ` y lo hicieron darse vuelta ${c.cambios === 1 ? 'una vez' : `${c.cambios} veces`}` : ''}.`);
  else lineas.push(c.fin.motivo === 'tiempo' ? `Se acabó el tiempo y ${J} seguía en pie.` : `${J} les ganó a ${N(0)} y a ${N(2)}.`, `Le quedaron ${c.g[1].aguante - c.g[1].puntos} de ${c.g[1].aguante} heridas por recibir.`);
  const e = explicar(c.s); return { lineas, consejo: e.consejos?.[0] ?? null, consejos: [e.consejos?.[0] ?? null, null] };
}
// Para cerrar la pelea en el servidor: cómo quedó cada uno del ludus, y cuánto usó cada habilidad.
export const comoQuedoJefe = c => [0, 2].map(l => ({ id: c.fichas[l].id, lugar: l, puntos: c.g[l].puntos, aguante: c.g[l].aguante, cayo: c.cae[l] ?? null, usos: c.g[l].usos ?? {}, datos: c.g[l].datos ?? {} }));
