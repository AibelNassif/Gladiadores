// Mide el balance: `npm run balance [peleas por cruce]`.
import { CLASES, TACTICAS } from '../comun/clases.js';
import { simular, crearCombate, avanzar, accionPublico } from '../comun/combate.js';
const N = +process.argv[2] || 200, C = Object.keys(CLASES), TA = Object.keys(TACTICAS);
export const base = (clase, o = {}) => ({ nombre: clase, clase, tactica: 'mover', fuerza: 50, agilidad: 50, inteligencia: 50, resistencia: 50, maestria: 50, ...o });
let sem = 1; const pct = x => (100 * x).toFixed(0).padStart(4);
const m = {}, ac = {}; let n = 0, dur = [], fin = {}, causas = {};
for (const a of C) for (const b of C) { let g = 0; for (let i = 0; i < N; i++) {
  const s = simular(base(a, { tactica: TA[i % 3] }), base(b, { tactica: TA[(i / 3 | 0) % 3] }), sem++ * 7919); if (!s.fin.ganador) g++;
  n++; dur.push(s.real); fin[s.fin.motivo] = (fin[s.fin.motivo] ?? 0) + 1; for (const h of s.historia) causas[h.causa] = (causas[h.causa] ?? 0) + 1;
  for (const x of s.g) for (const k in x.datos) ac[k] = (ac[k] ?? 0) + x.datos[k]; ac.heridas = (ac.heridas ?? 0) + s.historia.length;
} m[a + b] = g / N; }
console.log('% de victorias de la fila contra la columna\n' + ' '.repeat(12) + C.map(c => c.slice(0, 4)).join(' '));
for (const a of C) { const v = C.map(b => (m[a + b] + 1 - m[b + a]) / 2); console.log(a.padEnd(12) + v.map(pct).join(' ') + '  | prom ' + pct(v.reduce((x, y) => x + y) / C.length)); }
dur.sort((x, y) => x - y); console.log('duración real p10/p50/p90/máx', [0.1, 0.5, 0.9, 0.9999].map(q => dur[dur.length * q | 0].toFixed(0)).join(' / '), fin);
console.log('por pelea', Object.fromEntries(Object.entries(ac).map(([k, v]) => [k, +(v / n).toFixed(1)]))); console.log('causas', causas);
const duelo = (o, q = {}) => { let g = 0; const k = N * 5; for (let i = 0; i < k; i++) { const c = C[i % C.length], d = C[(i / C.length | 0) % C.length], l = i & 1; const x = base(c, { tactica: TA[i % 3], ...o }), y = base(d, { tactica: TA[(i / 3 | 0) % 3], ...q }); if (simular(l ? y : x, l ? x : y, sem++ * 7919).fin.ganador === l) g++; } return pct(g / k); };
for (const k of ['fuerza', 'agilidad', 'inteligencia', 'resistencia', 'maestria']) console.log(`+20 ${k}`.padEnd(18), duelo({ [k]: 70 }));
for (const t of TA) console.log(`táctica ${t}`.padEnd(18), TA.map(u => duelo({ tactica: t }, { tactica: u })).join(' '));
let p = 0; const K = N * 5; for (let i = 0; i < K; i++) { const s = crearCombate(base(C[i % 8]), base(C[(i / 8 | 0) % 8]), sem++ * 7919); while (!s.fin) { for (const a of ['silla', 'alentar', 'abuchear', 'consejo']) if (s.tick > 60) accionPublico(s, i & 1, a); avanzar(s); } if (s.fin.ganador === (i & 1)) p++; } console.log('público a pleno'.padEnd(18), pct(p / K));
