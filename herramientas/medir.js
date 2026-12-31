// Preguntas puntuales de balance: `npm run medir`. Reparte el trabajo entre los núcleos y tarda menos de un minuto.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { CLASES, BESTIAS, TACTICAS, ESTILOS } from '../comun/clases.js';
import { simular, crearCombate, avanzar, accionJugador } from '../comun/combate.js';
const C = BESTIAS, TA = Object.keys(TACTICAS), K = Object.values(ESTILOS).map(e => e.stat), HILOS = 4, N = +process.argv[2] || 8;

if (isMainThread) {
  const d = {}; await Promise.all(Array.from({ length: HILOS }, (_, h) => new Promise((ok, mal) => new Worker(new URL(import.meta.url), { workerData: { h, N } }).on('error', mal).on('message', m => { for (const k in m) { const o = d[k] ??= [0, 0]; o[0] += m[k][0]; o[1] += m[k][1]; } ok(); }))));
  const p = k => (d[k] ? (100 * d[k][1] / d[k][0]).toFixed(0) : '-').padStart(6), fila = (t, ks) => console.log(t.padEnd(14) + ks.map(p).join(''));
  const cab = (t, c) => console.log(`\n${t}\n${' '.repeat(14)}${c.map(x => x.slice(0, 5).padStart(6)).join('')}`);
  cab('Una stat en 100 y el resto en 20 (fila gana contra columna)', [...K, 'media']); for (const a of K) fila(a, [...K.map(b => `s|${a}|${b}`), `sm|${a}`]);
  cab('Táctica contra táctica', TA); for (const a of TA) fila(a, TA.map(b => `t|${a}|${b}`));
  cab('Táctica (fila) contra cada clase rival', C); for (const a of TA) fila(a, C.map(c => `c|${a}|${c}`));
  cab('Clase contra clase, táctica al azar', C); for (const a of C) fila(a, C.map(c => `cc|${a}|${c}`));
  cab('La misma, con la mejor táctica para esa clase', C); for (const a of C) fila(a, C.map(c => `cm|${a}|${c}`));
  cab('Maestría en la clase del rival', ['0', '30', '60', '90']); fila('gana', [0, 30, 60, 90].map(n => `k|${n}`));
  cab('A mano contra automático', ['atento', 'torpe', 'quieto']); fila('gana', ['atento', 'torpe', 'quieto'].map(n => `j|${n}`));
} else {
  const { h, N } = workerData, d = {}; let sem = h * 1e7 + 1, turno = 0; const mio = () => turno++ % HILOS === h;
  const g = (clase, tactica, o = {}) => ({ nombre: clase, clase, tactica, fuerza: 45, agilidad: 45, resistencia: 45, maestria: 45, ...o }), con = k => Object.fromEntries(K.map(x => [x, x === k ? 100 : 20]));
  const pelea = (x, y, ks) => { const l = sem & 1, w = +(simular(l ? y : x, l ? x : y, sem++ * 7919).fin.ganador === l); for (const k of ks) { const o = d[k] ??= [0, 0]; o[0]++; o[1] += w; } };
  for (let r = 0; r < N; r++) for (const c of C) for (const e of C) for (const t of TA) for (const u of TA) {
    if (!mio()) continue;
    pelea(g(c, t), g(e, u), [`t|${t}|${u}`, `cc|${c}|${e}`, ...(c === e ? [] : [`c|${t}|${e}`]), ...(CLASES[e].conviene === t ? [`cm|${c}|${e}`] : [])]);
    for (const a of K) { const b = K[(r + C.indexOf(e) + TA.indexOf(u)) % K.length]; pelea(g(c, t, con(a)), g(e, u, con(b)), [`s|${a}|${b}`, ...(a === b ? [] : [`sm|${a}`])]); }
    const n = [0, 30, 60, 90][(r + TA.indexOf(t)) % 4]; if (c !== e) pelea(g(c, t, { maestrias: { [e]: n } }), g(e, u), [`k|${n}`]);
    // Un jugador atento contraataca ocho de cada diez golpes pesados, contesta ocho de cada diez avisos de básicas y pega cuando el rival queda vendido. Uno torpe toca al azar.
    for (const m of ['atento', 'torpe', 'quieto']) {
      const l = sem & 1, x = g(c, t), y = g(e, u), s = crearCombate(l ? y : x, l ? x : y, sem++ * 7919); accionJugador(s, l, { tipo: 'manual', valor: true }); let q = sem * 31 % 97, visto = 0;
      while (!s.fin) {
        const yo = s.g[l], el = s.g[1 - l], hab = x => accionJugador(s, l, { tipo: 'habilidad', hab: x }); q = (q * 57 + 13) % 1009;
        if (m === 'atento') { const a = el.golpes[el.golpe]; if (el.est === 'prepara' && a?.pesado && el.te < 0.28 && visto !== el.datos.ataques + el.datos.fintas) { visto = el.datos.ataques + el.datos.fintas; if (q % 10 < 8) hab('contra'); } else if (el.est === 'prepara' && el.te < 0.26 && el.te > 0.05 && visto !== el.datos.ataques + el.datos.fintas) { visto = el.datos.ataques + el.datos.fintas; if (q % 10 < 6) accionJugador(s, l, { tipo: 'esquivar', valor: q & 1 ? 1 : -1 }); } if (['abierto', 'enredado'].includes(el.est) || s.fase === 'cruce' && q % 40 === 0) for (const k in yo.activas) if (k !== 'contra' && !yo.golpes[k]?.basica && yo.activas[k].tipo !== 'contragolpe') hab(k); }
        if (m === 'atento') { const av = el.est === 'contragolpe' ? 'agua' : el.est === 'prepara' && !el.finta ? el.golpes[el.golpe]?.basica : null; if (av && av !== yo.vioAv && q % 10 < 8) hab({ tierra: 'contragolpe', agua: 'estocadaAire', aire: 'cargar' }[av]); yo.vioAv = av; } // lee el círculo de las básicas ocho de cada diez
        if (m === 'torpe' && q % 60 === 0) hab(Object.keys(yo.activas)[q % Object.keys(yo.activas).length]);
        avanzar(s);
      }
      const o = d[`j|${m}`] ??= [0, 0]; o[0]++; o[1] += s.fin.ganador === l;
    }
  }
  parentPort.postMessage(d);
}
