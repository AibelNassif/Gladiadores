// Ver LEEME.md. Mide con el motor real de comun/.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const R = new URL('../../comun/', import.meta.url).href;
const { CLASES, ESPECIES, ANIMALES, BESTIAS, TACTICAS, NIVELES_HAB, opcionesDe, rangoDe, interno } = await import(R + 'clases.js');
const { simular } = await import(R + 'combate.js');
const TA = Object.keys(TACTICAS), ST = ['fuerza', 'agilidad', 'resistencia'];
if (isMainThread) {
  const N = +process.argv[2] || 400, H = 4, d = {};
  await Promise.all(Array.from({ length: H }, (_, h) => new Promise((ok, mal) => new Worker(new URL(import.meta.url), { workerData: { h, N: N / H | 0 } }).on('error', mal).on('message', m => { for (const k in m) { const o = d[k] ??= [0, 0]; o[0] += m[k][0]; o[1] += m[k][1]; } ok(); }))));
  for (const modo of ['arma', 'especie']) for (const nv of [7, 10]) {
    console.log(`\nStats armadas para ${modo === 'arma' ? 'el arma' : 'la stat de la especie'}, nivel ${nv}: gana la especie (fila) con el arma (columna) contra bestias de siempre`);
    console.log(''.padEnd(10) + BESTIAS.map(b => b.slice(0, 7).padStart(8)).join(''));
    for (const e of ANIMALES) console.log(e.padEnd(10) + BESTIAS.map(c => { const o = d[`${modo}|${nv}|${e}|${c}`]; return (100 * o[0] / o[1]).toFixed(0).padStart(8); }).join(''));
  }
} else {
  const { h, N } = workerData, d = {}; let sem = 4242 + h * 7777; const rnd = () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const al = x => x[Math.floor(rnd() * x.length)], suma = (k, w) => { const o = d[k] ??= [0, 0]; o[0] += +w; o[1]++; };
  const ficha = (especie, clase, nv, top) => { const c = CLASES[clase], n = { maestria: nv }; const ord = top ? [top, ...ST.filter(k => k !== top)] : [c.principal, c.secundaria, ST.find(k => k !== c.principal && k !== c.secundaria)];
    n[ord[0]] = nv; n[ord[1]] = Math.max(1, nv - 1); n[ord[2]] = Math.max(1, nv - 2);
    const elige = {}; for (const x of NIVELES_HAB) { const ops = opcionesDe(clase, x).filter(o => rangoDe(clase, o, n)); if (ops.length) elige[x] = al(ops).op; }
    return { nombre: especie, especie, clase, tactica: al(TA), n, elige, maestrias: {}, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])) }; };
  for (const modo of ['arma', 'especie']) for (const nv of [7, 10]) for (const e of ANIMALES) for (const c of BESTIAS) for (let i = 0; i < N; i++) {
    const r = al(BESTIAS), A = ficha(e, c, nv, modo === 'especie' ? ESPECIES[e].stat : null), B = ficha(r, r, nv), l = i & 1, s = simular(l ? B : A, l ? A : B, Math.floor(rnd() * 2 ** 31));
    suma(`${modo}|${nv}|${e}|${c}`, s.fin.ganador === l);
  }
  parentPort.postMessage(d);
}
