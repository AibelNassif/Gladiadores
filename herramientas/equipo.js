// Cuánto pesa el equipo: `node herramientas/equipo.js [peleas por clase] [nivel]`. Cada clase con su perfil de graduado (stat principal en el
// nivel, secundaria uno menos, la otra dos menos) y un juego de equipo, contra rivales de cada clase con el arma de nivel 1. Tácticas mezcladas.
// La última fila pone a todas con todo al 3 entre sí: muestra si alguna clase sale ganando más que las otras con el equipo.
import { BESTIAS, TACTICAS, CLASES, interno } from '../comun/clases.js';
import { simular } from '../comun/combate.js';
import { conEquipo, modEquipo, armaInicial, piezaDe, lineaArma, EQUIPO } from '../comun/equipo.js';
const N = +process.argv[2] || 600, NV = +(process.argv[3] ?? 6), C = BESTIAS, TA = Object.keys(TACTICAS);
const perfil = clase => { const c = CLASES[clase], n = { maestria: NV }; for (const k of ['fuerza','agilidad','resistencia']) n[k] = k === c.principal ? NV : k === c.secundaria ? NV - 1 : NV - 2; return n; };
const base = (clase, equipo, tactica) => { const n = perfil(clase), c = conEquipo(n, equipo); return { nombre: clase, clase, tactica, n, elige: { 4: 'a', 5: 'a' }, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, interno(v)])), mods: modEquipo(equipo), equipo }; };
let sem = 1;
function gana(c, kit, kitRival) { let g = 0; for (let i = 0; i < N; i++) { const d = C[i % C.length], l = i & 1;
  const x = base(c, kit(c), TA[i % 3]), y = base(d, kitRival(d), TA[(i / 3 | 0) % 3]), s = simular(l ? y : x, l ? x : y, sem++ * 7919); if (s.fin.ganador === l) g++; } return 100 * g / N; }
const KITS = {
  'arma 1': c => ({ arma: armaInicial(c) }),
  'arma 2': c => ({ arma: piezaDe(lineaArma(c), 2) }),
  'arma 3': c => ({ arma: piezaDe(lineaArma(c), 3) }),
  'arma 3 + pesada 3': c => ({ arma: piezaDe(lineaArma(c), 3), armadura: 'corazaTierra' }),
  'arma 3 + liviana 3': c => ({ arma: piezaDe(lineaArma(c), 3), armadura: 'corazaAire' }),
  'arma 3 + mixta 3': c => ({ arma: piezaDe(lineaArma(c), 3), armadura: 'corazaAgua' }),
  'todo 3, chico/red + liviana': c => ({ arma: piezaDe(lineaArma(c), 3), escudo: c === 'pulpo' ? 'redGanchos' : 'parmaNorico', armadura: 'corazaAire' }),
  'todo 3, grande/red + pesada': c => ({ arma: piezaDe(lineaArma(c), 3), escudo: c === 'pulpo' ? 'redGanchos' : 'scutumNorico', armadura: 'corazaTierra' }),
  'todo 2, chico/red + liviana': c => ({ arma: piezaDe(lineaArma(c), 2), escudo: c === 'pulpo' ? 'redPlomos' : 'parmaBronce', armadura: 'hombrerasAire' }),
};
const sinOtra = c => ['halcon', 'toro', 'cangrejo'].includes(c);
console.log(''.padEnd(30) + C.map(c => c.slice(0,5).padStart(6)).join('') + '  prom');
for (const [k, kit] of Object.entries(KITS)) { const f = c => { const e = kit(c); if (sinOtra(c)) delete e.escudo; return e; };
  const v = C.map(c => gana(c, f, KITS['arma 1'])); console.log(k.padEnd(30) + v.map(x => x.toFixed(0).padStart(6)).join('') + (v.reduce((a,b)=>a+b)/v.length).toFixed(1).padStart(6)); }
// todos con todo al 3 (mejor kit de cada uno) entre sí: balance de clases equipadas
const mejor = c => ({ arma: piezaDe(lineaArma(c), 3), ...(sinOtra(c) ? {} : { escudo: c === 'pulpo' ? 'redGanchos' : c === 'tatu' ? 'scutumNorico' : 'parmaNorico' }), armadura: (process.env.PES ?? 'tatu,toro,cangrejo').split(',').includes(c) ? 'corazaTierra' : 'corazaAire' });
const v = C.map(c => gana(c, mejor, mejor)); console.log('todos con todo 3 entre sí'.padEnd(30) + v.map(x => x.toFixed(0).padStart(6)).join('') + (v.reduce((a,b)=>a+b)/v.length).toFixed(1).padStart(6));
const w = C.map(c => gana(c, KITS['arma 1'], KITS['arma 1'])); console.log('todos con arma 1 entre sí'.padEnd(30) + w.map(x => x.toFixed(0).padStart(6)).join('') + (w.reduce((a,b)=>a+b)/w.length).toFixed(1).padStart(6));
