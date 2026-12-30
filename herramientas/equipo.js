// Cuánto pesa el equipo: `node herramientas/equipo.js [peleas]`. Mismo gladiador de los dos lados (nivel 4 en todo),
// uno con lo que suma una pieza. Clases y tácticas mezcladas.
import { BESTIAS, TACTICAS, interno } from '../comun/clases.js';
import { simular } from '../comun/combate.js';
const N = +process.argv[2] || 3000, C = BESTIAS, TA = Object.keys(TACTICAS);
const base = (clase, nv, o = {}) => ({ nombre: clase, clase, tactica: 'mover', ...Object.fromEntries(['fuerza', 'agilidad', 'resistencia', 'maestria'].map(k => [k, interno(nv + (o[k] ?? 0))])), tactica: o.tactica ?? 'mover' });
let sem = 1;
function gana(suma, nv = +(process.env.NV ?? 4)) { let g = 0; for (let i = 0; i < N; i++) { const c = C[i % C.length], d = C[(i / C.length | 0) % C.length], l = i & 1;
  const x = base(c, nv, { ...suma, tactica: TA[i % 3] }), y = base(d, nv, { tactica: TA[(i / 3 | 0) % 3] }), s = simular(l ? y : x, l ? x : y, sem++ * 7919); if (s.fin.ganador === l) g++; } return (100 * g / N).toFixed(1); }
const casos = Object.fromEntries((process.argv[3] ?? '').split(';').filter(Boolean).map(t => [t, Object.fromEntries(t.split(',').map(p => { const [k, v] = p.split(':'); return [k, +v]; }))]));
for (const [k, v] of Object.entries(casos)) console.log(k.padEnd(28), gana(v) + '%');
