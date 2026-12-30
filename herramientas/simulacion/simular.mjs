// Mide el balance por categoría con el motor real: `node herramientas/simulacion/simular.mjs [peleas por categoría] [peleas por espejo]`.
// AJUSTES=archivo.json prueba números sin tocar el juego: { clases: { toro: { mod: {...} } }, habs: { toro: { furia: { mod: {...} } } }, ventaja: {...} }.
// CATS=experto,avanzado limita las categorías. JSON=1 imprime todo como JSON.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { CLASES, BESTIAS, TACTICAS, AMBIENTES, STATS, VENTAJA, NIVELES_HAB, ambienteDe, novatoDe, opcionesDe, rangoDe, interno } from '../../comun/clases.js';
import { simular } from '../../comun/combate.js';

const TA = Object.keys(TACTICAS), ST = Object.keys(STATS), HILOS = 4;
// Novato: maestría 1 a 3 y stats 1 a 4. Intermedio: 4 a 5 y 2 a 5. Avanzado: 6 a 7 y 4 a 7. Experto: 9 a 10 y 8 a 10.
const CATS = {
  novato: { m: [1, 3] }, intermedio: { m: [4, 5], esp: [5, 2, 3], equ: [4, 2], par: [3, 4] },
  avanzado: { m: [6, 7], esp: [7, 4, 5], equ: [6, 4], par: [5, 6] }, experto: { m: [9, 10], esp: [10, 8, 9], equ: [10, 8], par: [9, 10] },
};
const fusion = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) fusion(a[k] ??= {}, b[k]); else a[k] = b[k]; };
if (process.env.AJUSTES) { const j = JSON.parse(readFileSync(process.env.AJUSTES, 'utf8')); fusion(CLASES, j.clases ?? {}); fusion(VENTAJA, j.ventaja ?? {}); for (const c in j.habs ?? {}) for (const id in j.habs[c]) fusion(CLASES[c].habilidades.find(h => h.id === id), j.habs[c][id]); }

if (isMainThread) {
  const N = +process.argv[2] || 6000, M = +(process.argv[3] ?? 1200), d = {};
  await Promise.all(Array.from({ length: HILOS }, (_, h) => new Promise((ok, mal) => new Worker(new URL(import.meta.url), { workerData: { h, N: N / HILOS | 0, M: M / HILOS | 0 } }).on('error', mal).on('message', m => { for (const k in m) { const o = d[k] ??= [0, 0]; o[0] += m[k][0]; o[1] += m[k][1]; } ok(); }))));
  const p = k => d[k] ? 100 * d[k][0] / d[k][1] : NaN, f = k => (d[k] ? p(k).toFixed(1) : '-').padStart(8), cats = Object.keys(CATS).filter(c => d[`${c}|elem`]);
  if (process.env.JSON) console.log(JSON.stringify(Object.fromEntries(Object.keys(d).map(k => [k, +p(k).toFixed(2)]))));
  else {
    const fila = (t, k) => console.log(t.padEnd(26) + cats.map(c => f(`${c}|${k}`)).join('')); console.log(' '.repeat(26) + cats.map(c => c.slice(0, 7).padStart(8)).join(''));
    for (const c of BESTIAS) fila(CLASES[c].nombre, c); for (const a in AMBIENTES) fila(`novato de ${a}`, novatoDe(a)); fila('elemento favorable', 'elem'); fila('más stats', 'stats'); fila('más maestría', 'maes');
    for (const x of ['2 contra 1', '3 contra 1', '3 contra 2']) fila(`maestría ${x}`, x);
    for (const [t, k] of [['segundos', 'seg'], ['heridas', 'her'], ['por tiempo (%)', 'tiempo'], ['habilidades usadas', 'habs'], ['parries', 'parries'], ['esquives', 'esquives']]) console.log(t.padEnd(26) + cats.map(c => { const o = d[`${c}|${k}`]; return ((k === 'tiempo' ? 100 : 1) * o[0] / o[1]).toFixed(1).padStart(8); }).join(''));
    console.log('\nOpción nueva (b) contra la de siempre (a): cuántas de cada 100 gana la nueva\n' + ' '.repeat(16) + NIVELES_HAB.map(n => `maes ${n}`.padStart(8)).join('')); for (const c of BESTIAS) console.log(CLASES[c].nombre.padEnd(16) + NIVELES_HAB.map(n => f(`espejo|${c}|${n}`)).join(''));
  }
} else {
  const { h, N, M } = workerData, d = {}; let sem = 12345 + h * 7777; const rnd = () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)), al = x => x[Math.floor(rnd() * x.length)], suma = (k, w, n = 1) => { const o = d[k] ??= [0, 0]; o[0] += +w; o[1] += n; };
  const ficha = (clase, n, elige, tactica) => ({ nombre: clase, clase, tactica, n, elige, maestrias: {}, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])) });
  const crear = cat => {
    const c = CATS[cat], n = { maestria: ent(...c.m) }, o = [...ST].sort(() => rnd() - 0.5), perfil = al(['especialista', 'equilibrado', 'parejo']);
    if (cat === 'novato') { for (const k of ST) n[k] = 1; if (perfil !== 'equilibrado') n[o[0]] = 3; else n[o[0]] = n[o[1]] = 2; for (let i = ent(0, 2); i > 0; i--) { const k = al(ST); if (n[k] < 4) n[k]++; } }
    else if (perfil === 'especialista') { n[o[0]] = c.esp[0]; n[o[1]] = ent(c.esp[1], c.esp[2]); n[o[2]] = ent(c.esp[1], c.esp[2]); } else if (perfil === 'equilibrado') { n[o[0]] = n[o[1]] = c.equ[0]; n[o[2]] = c.equ[1]; } else for (const k of ST) n[k] = ent(...c.par);
    const clase = cat === 'novato' ? novatoDe(al(Object.keys(AMBIENTES))) : al(BESTIAS), elige = {};
    if (cat !== 'novato') for (const nv of NIVELES_HAB) { const ops = opcionesDe(clase, nv).filter(x => rangoDe(clase, x, n)); if (ops.length) elige[nv] = al(ops).op; }
    return { g: ficha(clase, n, elige, al(TA)), total: n.fuerza + n.agilidad + n.resistencia, m: n.maestria };
  };
  for (const cat of Object.keys(CATS).filter(c => !process.env.CATS || process.env.CATS.split(',').includes(c))) for (let i = 0; i < N; i++) {
    const P = [crear(cat), crear(cat)], [a, b] = P, s = simular(a.g, b.g, ent(1, 1e9)), w = s.fin.ganador, q = ambienteDe(a.g.clase, b.g.clase);
    P.forEach((p, j) => { suma(`${cat}|${p.g.clase}`, w === j); for (const [nv, op] of Object.entries(p.g.elige)) suma(`${cat}|${p.g.clase}|${nv}${op}`, w === j); });
    if (q) suma(`${cat}|elem`, w === (q > 0 ? 0 : 1)); if (a.total !== b.total) suma(`${cat}|stats`, w === (a.total > b.total ? 0 : 1));
    if (a.m !== b.m) { const g = w === (a.m > b.m ? 0 : 1); suma(`${cat}|maes`, g); if (cat === 'novato') suma(`${cat}|${Math.max(a.m, b.m)} contra ${Math.min(a.m, b.m)}`, g); }
    suma(`${cat}|seg`, s.real); suma(`${cat}|her`, s.historia.length); suma(`${cat}|tiempo`, s.fin.motivo === 'tiempo'); for (const k of [['habs', 'habilidades'], ['parries', 'parries'], ['esquives', 'esquives']]) suma(`${cat}|${k[0]}`, s.g[0].datos[k[1]] + s.g[1].datos[k[1]]);
  }
  // Espejo: misma clase y mismas stats (9 parejas, maestría 10). Uno elige a y el otro b en un nivel; el resto, igual y al azar.
  for (const clase of BESTIAS) for (const nv of NIVELES_HAB) for (let i = 0; i < M; i++) {
    const n = { fuerza: 9, agilidad: 9, resistencia: 9, maestria: 10 }, base = Object.fromEntries(NIVELES_HAB.map(x => [x, al(['a', 'b'])])), l = i & 1, F = op => ficha(clase, n, { ...base, [nv]: op }, al(TA)), s = simular(F(l ? 'b' : 'a'), F(l ? 'a' : 'b'), ent(1, 1e9)); suma(`espejo|${clase}|${nv}`, s.fin.ganador === 1 - l);
  }
  parentPort.postMessage(d);
}
