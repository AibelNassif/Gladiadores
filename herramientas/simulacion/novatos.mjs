import { simular } from '../../comun/combate.js';
import { TACTICAS, CLASES, BASICAS, novatoDe, interno } from '../../comun/clases.js';
import { NACE } from '../../servidor/reglas.js';
// Novatos recién llegados entre sí, por elemento: quién le gana a quién. BASE=2 node ... para todos con 2 (más lo de su elemento).
// Se puede probar otro mod del novato de aire: node herramientas/simulacion/novatos.mjs '{"esquive":1}'
const mod = JSON.parse(process.argv[2] ?? '{}'); for (const [k, v] of Object.entries(JSON.parse(process.env.BASICAS ?? '{}'))) Object.assign(BASICAS[k].activa, v); Object.assign(CLASES.novatoAire.mod, mod); // BASICAS='{"contragolpe":{"espera":8}}'
 if (process.argv[3]) Object.assign(CLASES.novatoAire.def, JSON.parse(process.argv[3]));
const TA = Object.keys(TACTICAS), EL = ['tierra', 'aire', 'agua'];
const g = (el, t) => { const B = +(process.env.BASE ?? 1), n = Object.fromEntries(Object.entries({ fuerza: B, agilidad: B, resistencia: B, maestria: B }).map(([k, v]) => [k, v + ((NACE[el][k] ?? 1) - 1)])); return { nombre: el, clase: novatoDe(el), tactica: t, n, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])) }; };
const w = (a, b) => { let w = 0, N = 1800; for (let i = 0; i < N; i++) { const l = i & 1, A = g(a, TA[i % 3]), B = g(b, TA[(i / 3 | 0) % 3]); w += simular(l ? B : A, l ? A : B, i * 7919 + 11).fin.ganador === l; } return Math.round(100 * w / N); };
console.log(JSON.stringify(mod), process.argv[3] ?? '', 'T>A', w('tierra', 'aire'), 'A>W', w('aire', 'agua'), 'W>T', w('agua', 'tierra'));
