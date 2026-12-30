// Los cuatro a la vez, el domingo a la tarde. Sin pantalla, sin red y sin reloj, como combate.js.
// Lugares: 0 y 2 son del primer ludus; 1 y 3, del segundo. Arrancan dos duelos, cada uno en su mitad de la arena:
// 0 contra 1 y 2 contra 3. El que gana el suyo se mete en el otro: el que quedó solo pelea contra dos.
// Si cada duelo lo gana un ludus distinto, los dos que quedan en pie se cruzan con las heridas y el aire que les quedan.
// Cada duelo es una pelea de combate.js. La misma semilla y las mismas acciones dan la misma pelea.
// NO usar Math.random, Date, ni Math.sin/cos/atan2/hypot acá.
import { CONFIG, crearCombate, avanzar, accionPublico, apoyo, foto, explicar } from './combate.js';

const SX = 0.85, SY = 0.45, LADO = 2.9, VEL = 4.5, ESPALDA = 1.3; // cómo entra cada duelo en su mitad, y cómo camina el que va a ayudar
const largo = (x, y) => Math.sqrt(x * x + y * y), r2 = n => Math.round(n * 100) / 100;
function azar(c) { // mulberry32, como en combate.js
  c.semilla = (c.semilla + 0x6D2B79F5) | 0;
  let t = Math.imul(c.semilla ^ (c.semilla >>> 15), 1 | c.semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entre = (c, [a, b]) => a + azar(c) * (b - a);
// k: 0 y 1 son los dos duelos, 2 la final. La final usa la arena entera.
const aMundo = (k, x, y) => k === 2 ? [x, y] : [x * SX, y * SY + (k ? LADO : -LADO)];
const aDuelo = (k, x, y) => k === 2 ? [x, y] : [x / SX, (y - (k ? LADO : -LADO)) / SY];
const lugar = (c, k, i) => k === 2 ? c.finalistas[i] : 2 * k + i;
const activas = c => [0, 1, 2].filter(k => c.peleas[k] && !c.peleas[k].fin);
const principal = c => activas(c)[0] ?? (c.peleas[2] ? 2 : 0); // donde actúa la tribuna y mira el juez

// a y b: las fichas de cada ludus, el titular primero.
export function crearCuatro(a, b, semilla, juez = null) {
  const c = { modo: 'cuatro', semilla: semilla | 0, juez, tick: 0, t: 0, real: 0, lento: 0, ev: [], fin: null, fichas: [a[0], b[0], a[1], b[1]],
    publico: [CONFIG.presupuestoPublico, CONFIG.presupuestoPublico], listo: [{}, {}], ayudas: [], ayudo: {}, cae: {}, mundo: {}, finalistas: [], peleas: [] };
  c.peleas[0] = crearCombate(a[0], b[0], (semilla ^ 0x5bd1e995) | 0, juez); c.peleas[1] = crearCombate(a[1], b[1], (semilla + 0x2545f491) | 0, juez);
  c.g = [c.peleas[0].g[0], c.peleas[0].g[1], c.peleas[1].g[0], c.peleas[1].g[1]];
  c.ojo = c.peleas[0].ojo; return c;
}

// Dónde está cada uno en la arena entera: [x, y, fx, fy].
function pos(c, l) {
  if (c.peleas[2] && c.finalistas.includes(l)) { const g = c.g[l]; return [g.x, g.y, g.fx, g.fy]; }
  if (c.mundo[l]) return c.mundo[l];
  const k = l >> 1, g = c.g[l], [x, y] = aMundo(k, g.x, g.y), fx = g.fx * SX, fy = g.fy * SY, n = largo(fx, fy) || 1; return [x, y, fx / n, fy / n];
}
function contra(c, l) {
  if (c.cae[l] || c.fin) return null;
  const h = c.ayudas.find(x => x.l === l); if (h) return lugar(c, h.k, 1 - h.bando);
  if (c.peleas[2] && c.finalistas.includes(l)) return c.finalistas[1 - c.finalistas.indexOf(l)];
  return c.peleas[l >> 1].fin ? null : l ^ 1;
}

export function avanzarCuatro(c) {
  if (c.fin) return [];
  c.ev = []; c.tick++; c.t = c.tick * CONFIG.dt;
  const ks = activas(c), lento = Math.max(c.lento, ...ks.map(k => c.peleas[k].lento)), p = principal(c);
  for (const k of ks) c.peleas[k].lento = lento; // la cámara lenta es una sola para toda la arena
  c.real += CONFIG.dt / (lento > 0 ? 0.35 : 1); c.lento = Math.max(0, lento - CONFIG.dt);
  for (const k of ks) {
    const s = c.peleas[k]; avanzar(s);
    const h = c.ayudas.find(x => x.k === k); if (h && !s.fin) ayudar(c, h, s);
    for (const e of s.ev) if (e.t !== 'fin' && (e.t !== 'juez' || k === p)) c.ev.push(mapear(c, k, e, h));
    if (s.fin) termino(c, k);
    if (c.fin) break;
  }
  if (!c.fin && c.real >= CONFIG.cuatroMax) porTiempo(c);
  if (c.fin) c.ev.push({ t: 'fin', de: c.fin.ganador, ...c.fin });
  c.ojo = c.peleas[principal(c)]?.ojo ?? null;
  return c.ev;
}
function mapear(c, k, e, h) {
  const o = { ...e };
  if (e.ayuda && h) { o.de = h.l; o.a = lugar(c, k, 1 - h.bando); return o; }
  if (typeof e.de === 'number') { o.de = lugar(c, k, e.de); o.a = lugar(c, k, 1 - e.de); }
  return o;
}
// El que ya ganó camina hasta la espalda del que quedó solo y, cuando llega, le pega cada tanto (combate.js: apoyo).
function ayudar(c, h, s) {
  const r = s.g[1 - h.bando], [X, Y] = aMundo(h.k, r.x, r.y), fx = r.fx * SX, fy = r.fy * SY, n = largo(fx, fy) || 1, tx = X - fx / n * ESPALDA, ty = Y - fy / n * ESPALDA;
  const m = c.mundo[h.l], dx = tx - m[0], dy = ty - m[1], d = largo(dx, dy), paso = VEL * CONFIG.dt;
  if (d > paso) { m[0] += dx / d * paso; m[1] += dy / d * paso; } else { m[0] = tx; m[1] = ty; }
  const R = largo(m[0], m[1]), tope = CONFIG.arena.rx - 0.3; if (R > tope) { m[0] *= tope / R; m[1] *= tope / R; } // contra el muro no se pasa
  const vx = X - m[0], vy = Y - m[1], v = largo(vx, vy) || 1; m[2] = vx / v; m[3] = vy / v;
  if ((h.t -= CONFIG.dt) > 0 || v > 2.2) return;
  h.t = entre(c, CONFIG.ayuda.cada); [h.g.x, h.g.y] = aDuelo(h.k, m[0], m[1]);
  if (apoyo(s, h.bando, h.g) !== 'visto' || azar(c) >= CONFIG.ayuda.devuelve) return;
  // Lo vio venir y le contesta: el que ayuda también se puede lastimar, y si no aguanta más, queda afuera.
  const g = h.g, grave = azar(c) < 0.15 + r.fuerza * 0.003, z = azar(c), zona = z < 0.34 ? 'pierna' : z < 0.62 ? 'brazo' : 'torso', ev = { t: 'herida', de: lugar(c, h.k, 1 - h.bando), a: h.l, golpe: Object.keys(r.golpes).find(k => !r.golpes[k].activa), zona, grave, contesta: true };
  g.heridas.push({ zona, grave }); g.puntos = Math.min(g.aguante, g.puntos + CONFIG.dano[grave ? 'grave' : 'leve']); c.ev.push(ev); s.lento = Math.max(s.lento, 0.35);
  if (g.puntos >= g.aguante) { c.cae[h.l] = { k: h.k, motivo: 'heridas' }; c.ayudas.splice(c.ayudas.indexOf(h), 1); c.ev.push({ t: 'cae', de: h.l, a: ev.de, motivo: 'heridas' }); }
}
function termino(c, k) {
  const s = c.peleas[k], w = s.fin.ganador, lw = lugar(c, k, w), ll = lugar(c, k, 1 - w);
  c.cae[ll] = { k, motivo: s.fin.motivo }; c.ev.push({ t: 'cae', de: ll, a: lw, motivo: s.fin.motivo });
  for (const h of c.ayudas.filter(x => x.k === k)) c.ayudas.splice(c.ayudas.indexOf(h), 1);
  if (k === 2) { c.fin = { ganador: lw % 2, motivo: s.fin.motivo }; return; }
  const otra = 1 - k;
  if (!c.peleas[otra].fin) { // se mete en el otro duelo
    c.mundo[lw] = pos(c, lw); s.g[w].est = 'libre'; c.ayudas.push({ l: lw, k: otra, bando: lw % 2, g: s.g[w], t: CONFIG.ayuda.llega }); c.ayudo[otra] = lw;
    c.ev.push({ t: 'entra', de: lw, a: lugar(c, otra, 1 - lw % 2) }); return;
  }
  const pie = [0, 1, 2, 3].filter(l => !c.cae[l]), bandos = new Set(pie.map(l => l % 2));
  if (bandos.size === 1) { c.fin = { ganador: pie[0] % 2, motivo: s.fin.motivo }; return; }
  final(c, pie.find(l => l % 2 === 0), pie.find(l => l % 2 === 1));
}
// Los dos que quedaron, uno de cada ludus, en el medio de la arena con lo que les quedó.
function final(c, la, lb) {
  const de = l => { const g = c.g[l], [x, y, fx, fy] = pos(c, l); return { f: { ...c.fichas[l], energia: g.aire, moral: g.moral, arrastra: { puntos: g.puntos, heridas: g.heridas } }, x, y, fx, fy }; };
  const A = de(la), B = de(lb), s = crearCombate(A.f, B.f, (azar(c) * 2 ** 31) | 0, c.juez);
  for (const [g, o, l] of [[s.g[0], A, la], [s.g[1], B, lb]]) Object.assign(g, { x: o.x, y: o.y, fx: o.fx, fy: o.fy, usos: { ...c.g[l].usos } }); // lo usado en su duelo cuenta para el dominio
  s.real = Math.max(0, c.real - (CONFIG.cuatroMax - CONFIG.segundosMax)); s.fase = 'estudio'; s.faseT = 1;
  c.peleas[2] = s; c.finalistas = [la, lb]; c.g[la] = s.g[0]; c.g[lb] = s.g[1]; delete c.mundo[la]; delete c.mundo[lb];
  c.ev.push({ t: 'final', de: la, a: lb });
}
// Si se acaba el tiempo: gana el que tiene más gladiadores en pie; si empatan, el menos lastimado.
function porTiempo(c) {
  const pie = b => [0, 1, 2, 3].filter(l => l % 2 === b && !c.cae[l]), dano = b => pie(b).reduce((n, l) => n + c.g[l].puntos / c.g[l].aguante, 0);
  const [x, y] = [pie(0).length, pie(1).length]; c.fin = { ganador: x !== y ? (x > y ? 0 : 1) : dano(0) <= dano(1) ? 0 : 1, motivo: 'tiempo' };
}

// La tribuna apoya a un ludus. Actúa en el duelo que se está mirando, con la influencia de todo el ludus.
export function publicoCuatro(c, bando, tipo) {
  const a = Object.hasOwn(CONFIG.acciones, tipo) ? CONFIG.acciones[tipo] : null; if (!a || c.fin || (bando !== 0 && bando !== 1)) return { ok: false, motivo: 'fin' };
  if (c.publico[bando] < a.costo) return { ok: false, motivo: 'sin-influencia' };
  if ((c.listo[bando][tipo] ?? 0) > c.t) return { ok: false, motivo: 'espera' };
  const k = principal(c), s = c.peleas[k], i = [0, 1].find(j => lugar(c, k, j) % 2 === bando), g = s.g[i];
  g.publico = Math.max(g.publico, a.costo); g.listo[tipo] = 0; const r = accionPublico(s, i, tipo); if (!r.ok) return r;
  c.publico[bando] -= a.costo; c.listo[bando][tipo] = c.t + a.espera; return { ...r, bando };
}

// Lo que dibuja la pantalla: los cuatro en la arena entera.
export function fotoCuatro(c) {
  const fs = c.peleas.map(s => s && foto(s)), base = fs[principal(c)];
  const g = [0, 1, 2, 3].map(l => {
    const fin = c.peleas[2] && c.finalistas.includes(l), k = fin ? 2 : l >> 1, i = fin ? c.finalistas.indexOf(l) : l & 1, [x, y, fx, fy] = pos(c, l), h = c.ayudas.find(q => q.l === l);
    return { ...fs[k].g[i], x: r2(x), y: r2(y), fx: r2(fx), fy: r2(fy), bando: l % 2, contra: contra(c, l), fuera: !!c.cae[l], ayuda: !!h, publico: c.publico[l % 2], listo: Object.fromEntries(Object.entries(c.listo[l % 2]).map(([q, v]) => [q, r2(v)])) };
  });
  const proy = activas(c).flatMap(k => fs[k].proy.map(p => { const [x, y] = aMundo(k, p.x, p.y), [x0, y0] = aMundo(k, p.x0, p.y0); return { ...p, id: k * 1000 + p.id, de: lugar(c, k, p.de), a: lugar(c, k, 1 - p.de), x: r2(x), y: r2(y), x0: r2(x0), y0: r2(y0) }; }));
  return { ...base, modo: 'cuatro', t: r2(c.t), real: r2(c.real), vel: c.lento > 0 ? 0.35 : 1, fin: c.fin, ev: c.ev.map(e => e.t === 'prepara' ? { t: e.t, de: e.de, a: e.a, golpe: e.golpe, pesado: e.pesado } : e), proy, g };
}

// Cómo se definió, en orden, y un consejo para cada ludus.
export function explicarCuatro(c) {
  const w = c.fin.ganador, N = l => c.g[l].nombre, lineas = [];
  for (const k of [0, 1, 2]) { const s = c.peleas[k]; if (!s?.fin) continue; const a = lugar(c, k, s.fin.ganador), b = lugar(c, k, 1 - s.fin.ganador); lineas.push(`${N(a)} ${k === 2 ? 'ganó el cruce final contra' : 'le ganó a'} ${N(b)}${c.ayudo[k] !== undefined && c.ayudo[k] % 2 === a % 2 ? `, con la ayuda de ${N(c.ayudo[k])}` : ''}.`); }
  if (c.fin.motivo === 'tiempo') lineas.push('Se acabó el tiempo: ganó el ludus con más gladiadores en pie.');
  const consejos = [0, 1].map(b => { for (const k of [2, 1, 0]) { const s = c.peleas[k]; if (!s?.fin) continue; const i = [0, 1].find(j => lugar(c, k, j) % 2 === b); if (i !== undefined) return explicar(s).consejos[i]; } return null; });
  return { lineas, consejo: consejos[1 - w], consejos };
}
// Para cerrar la pelea en el servidor: cómo quedó cada uno.
export const comoQuedo = c => [0, 1, 2, 3].map(l => ({ id: c.fichas[l].id, bando: l % 2, puntos: c.g[l].puntos - (c.fichas[l].arrastra?.puntos ?? 0), // solo lo de esta pelea
  aguante: c.g[l].aguante, cayo: c.cae[l]?.motivo ?? null, rival: c.fichas[l ^ 1].clase, usos: c.g[l].usos ?? {} }));
