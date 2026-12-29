// Mide el balance: `npm run balance [peleas por cruce]`.
import { CLASES, TACTICAS, ESTILOS } from '../comun/clases.js';
import { simular, crearCombate, avanzar, accionPublico } from '../comun/combate.js';
const N = +process.argv[2] || 200, C = Object.keys(CLASES), TA = Object.keys(TACTICAS);
export const base = (clase, o = {}) => ({ nombre: clase, clase, tactica: 'mover', fuerza: 50, agilidad: 50, resistencia: 50, maestria: 50, ...o });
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
for (const k of ['fuerza', 'agilidad', 'resistencia', 'maestria']) console.log(`+20 ${k}`.padEnd(18), duelo({ [k]: 70 }));
for (const t of TA) console.log(`táctica ${t}`.padEnd(18), TA.map(u => duelo({ tactica: t }, { tactica: u })).join(' '));
let p = 0; const K = N * 5; for (let i = 0; i < K; i++) { const s = crearCombate(base(C[i % C.length]), base(C[(i / 8 | 0) % C.length]), sem++ * 7919); while (!s.fin) { for (const a of ['silla', 'alentar', 'abuchear', 'consejo']) if (s.tick > 60) accionPublico(s, i & 1, a); avanzar(s); } if (s.fin.ganador === (i & 1)) p++; } console.log('público a pleno'.padEnd(18), pct(p / K));

// Cada estilo contra cada estilo, con clases mezcladas y la misma suma de stats.
const E = Object.keys(ESTILOS), con = e => Object.fromEntries(E.map(k => [ESTILOS[k].stat, k === e ? 66 : 46])), t = {}, gana = {};
for (const a of E) for (const b of E) { gana[a + b] = 0; for (let i = 0; i < N * 3; i++) {
  const l = i & 1, x = base(C[(i >> 1) % C.length], { tactica: TA[i % 3], ...con(a) }), y = base(C[(i >> 4) % C.length], { tactica: TA[(i / 3 | 0) % 3], ...con(b) }), s = simular(l ? y : x, l ? x : y, sem++ * 7919), g = s.g[l], suyas = s.historia.filter(h => h.de === l);
  if (s.fin.ganador === l) gana[a + b]++; const q = t[a] ??= { n: 0, segundos: 0, parries: 0, esquives: 0, bloqueos: 0, fintasOk: 0, dashes: 0, aguante: 0, victorias: 0, golpesParaGanar: 0 };
  q.n++; q.segundos += s.real; q.aguante += g.aguante; for (const k of ['parries', 'esquives', 'bloqueos', 'fintasOk', 'dashes']) q[k] += g.datos[k]; if (s.fin.ganador === l) { q.victorias++; q.golpesParaGanar += suyas.length; }
} }
console.log('estilo contra estilo'); for (const a of E) console.log(a.padEnd(12) + E.map(b => pct(gana[a + b] / (N * 3))).join(' ') + '  | prom ' + pct(E.reduce((n, b) => n + gana[a + b], 0) / (N * 3 * E.length)));
console.table(Object.fromEntries(E.map(e => { const q = t[e]; return [e, Object.fromEntries(Object.entries(q).filter(([k]) => k !== 'n').map(([k, v]) => [k, +(v / (k === 'golpesParaGanar' ? q.victorias : q.n)).toFixed(2)]))]; })));
const golpes = {}; for (let i = 0; i < N * 10; i++) { const s = simular(base(C[i % C.length], con(E[i % E.length])), base(C[(i >> 3) % C.length], con(E[(i / E.length | 0) % E.length])), sem++ * 7919), k = s.historia.length; golpes[k] = (golpes[k] ?? 0) + 1; } console.log('heridas en la pelea (%)', Object.fromEntries(Object.entries(golpes).map(([k, v]) => [k, +(v / N * 10).toFixed(0)])));
