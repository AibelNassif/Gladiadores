// Ver LEEME.md. Mide con el motor real de comun/.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const R = new URL('../../comun/', import.meta.url).href;
const { CLASES, ESPECIES, BESTIAS, TACTICAS, NIVELES_HAB, opcionesDe, rangoDe, interno } = await import(R + 'clases.js');
const { crearCombate, avanzar } = await import(R + 'combate.js');
const { fichaJefe } = await import(R + 'jefe.js');
if (process.env.AJ) for (const [k, v] of Object.entries(JSON.parse(process.env.AJ))) Object.assign(ESPECIES[k], v);
const { CONFIG } = await import(R + 'combate.js'); if (process.env.CJ) Object.assign(CONFIG.jefe, JSON.parse(process.env.CJ));
const TA = Object.keys(TACTICAS), JEF = [['tiburon','pulpo'],['tiburon','cangrejo'],['oso','toro'],['oso','tatu'],['aguila','halcon'],['aguila','avispa']];
if (isMainThread) {
  const N = +process.argv[2] || 400, NIV = (process.argv[3] ?? '6,8,10').split(',').map(Number), H = 4, d = {};
  await Promise.all(Array.from({ length: H }, (_, h) => new Promise((ok, mal) => new Worker(new URL(import.meta.url), { workerData: { h, N: N / H | 0, NIV } }).on('error', mal).on('message', m => { for (const k in m) { const o = d[k] ??= [0, 0, 0]; o[0] += m[k][0]; o[1] += m[k][1]; o[2] += m[k][2]; } ok(); }))));
  console.log('jefe'.padEnd(20) + NIV.map(n => ('niv ' + n).padStart(16)).join(''));
  for (const [e, c] of JEF) console.log(`${e}+${c}`.padEnd(20) + NIV.map(n => { const o = d[`${e}|${c}|${n}`]; return `${(100 * o[0] / o[1]).toFixed(0)}% ${(o[2] / o[1]).toFixed(0)}s`.padStart(16); }).join(''));
  for (const k of ['seg', 'tiempo', 'gira', 'heridasJefe', 'ayudaCae']) console.log(k.padEnd(20) + NIV.map(n => { const o = d[`${k}|${n}`]; return (o[0] / o[1]).toFixed(2).padStart(16); }).join(''));
} else {
  const { h, N, NIV } = workerData, d = {}; let sem = 999 + h * 7777; const rnd = () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const al = x => x[Math.floor(rnd() * x.length)], suma = (k, a, b = 1, c = 0) => { const o = d[k] ??= [0, 0, 0]; o[0] += a; o[1] += b; o[2] += c; };
  const glad = (nv, i) => { const clase = al(BESTIAS), c = CLASES[clase], n = { maestria: nv, [c.principal]: nv, [c.secundaria]: Math.max(1, nv - 1) }; for (const k of ['fuerza', 'agilidad', 'resistencia']) n[k] ??= Math.max(1, nv - 2);
    const elige = {}; for (const x of NIVELES_HAB) { const ops = opcionesDe(clase, x).filter(o => rangoDe(clase, o, n)); if (ops.length) elige[x] = al(ops).op; }
    return { id: i, nombre: 'g' + i, clase, tactica: al(TA), n, elige, maestrias: {}, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])) }; };
  for (const nv of NIV) for (const [e, c] of JEF) for (let i = 0; i < N; i++) {
    const s = crearCombate([glad(nv, 1), glad(nv, 2)], fichaJefe(e, c, al(TA)), Math.floor(rnd() * 2 ** 31));
    while (!s.fin) avanzar(s);
    suma(`${e}|${c}|${nv}`, s.fin.ganador === 0, 1, s.real); suma(`seg|${nv}`, s.real); suma(`tiempo|${nv}`, s.fin.motivo === 'tiempo'); suma(`gira|${nv}`, s.cambios); suma(`heridasJefe|${nv}`, s.g[1].puntos); suma(`ayudaCae|${nv}`, Object.keys(s.cae).length);
  }
  parentPort.postMessage(d);
}
