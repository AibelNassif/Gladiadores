const [, , SIM, NARG] = process.argv;
const { simular } = await import(`${SIM}/comun/combate.js`);
const { CLASES, TACTICAS, AMBIENTES, VENTAJA, habilidadesDe, puede, HAB_B } = await import(`${SIM}/comun/clases.js`);
const N = +NARG || 200, BASE = ['tatu', 'toro', 'halcon', 'avispa', 'pulpo', 'cangrejo'], TA = Object.keys(TACTICAS), ST = ['fuerza', 'agilidad', 'resistencia'];
const PRI = { tatu: 'resistencia', toro: 'fuerza', halcon: 'agilidad', avispa: 'agilidad', pulpo: 'resistencia', cangrejo: 'fuerza' };
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)), al = x => x[Math.floor(rnd() * x.length)];
const interno = n => 15 + (n - 1) * 75 / 9;
const CAT = {
  novato: { m: [1, 3] }, intermedio: { m: [4, 5], esp: [5, 2, 3], equ: [4, 2], par: [3, 4] },
  avanzado: { m: [6, 7], esp: [7, 4, 5], equ: [6, 4], par: [5, 6] }, experto: { m: [9, 10], esp: [10, 8, 9], equ: [10, 8], par: [9, 10] },
};
function crear(cat) {
  const c = CAT[cat], m = ent(...c.m), n = { maestria: m }, orden = [...ST].sort(() => rnd() - 0.5);
  let arq;
  if (cat === 'novato') { arq = rnd() < 0.5 ? 'especialista' : 'equilibrado'; for (const k of ST) n[k] = 1; if (arq === 'especialista') n[orden[0]] = 3; else { n[orden[0]] = 2; n[orden[1]] = 2; }
    for (let i = ent(0, 2); i > 0; i--) { const k = al(ST); if (n[k] < 4) n[k]++; } }
  else { arq = al(['especialista', 'equilibrado', 'parejo']);
    if (arq === 'especialista') { n[orden[0]] = c.esp[0]; n[orden[1]] = ent(c.esp[1], c.esp[2]); n[orden[2]] = ent(c.esp[1], c.esp[2]); }
    else if (arq === 'equilibrado') { n[orden[0]] = c.equ[0]; n[orden[1]] = c.equ[0]; n[orden[2]] = c.equ[1]; }
    else for (const k of ST) n[k] = ent(...c.par); }
  const elem = al(Object.keys(AMBIENTES));
  const clase = cat === 'novato' ? { agua: 'novatoAgua', tierra: 'novatoTierra', aire: 'novatoAire' }[elem] : al(BASE);
  const g = { nombre: clase, clase, tactica: al(TA), n, fuerza: interno(n.fuerza), agilidad: interno(n.agilidad), resistencia: interno(n.resistencia), maestria: interno(m), maestrias: {}, sinParry: m < 2, sinDash: m < 3 };
  g.elige = {}; if (cat !== 'novato') for (const nv of [4, 5, 7, 9]) { const a = puede(clase, n, nv, 'a'), b = puede(clase, n, nv, 'b'); if (a || b) g.elige[nv] = a && b ? al(['a', 'b']) : a ? 'a' : 'b'; }
  const top = ST.filter(k => n[k] === Math.max(...ST.map(x => n[x])));
  return { ramaB: Object.values(g.elige).filter(x => x === 'b').length, g, arq, cat, elem: CLASES[clase].ambiente, total: n.fuerza + n.agilidad + n.resistencia, cuadra: cat !== 'novato' && arq !== 'parejo' && top.includes(PRI[clase]), habs: habilidadesDe(clase, g.maestria, g).length };
}
const out = {}; if (process.env.AMB) VENTAJA.ambiente = +process.env.AMB;
const AMBNIVEL = { novato: 0.05, intermedio: 0.08, avanzado: 0.08, experto: 0.14 };
const fusion = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') fusion(a[k], b[k]); else a[k] = b[k]; } };
if (process.env.AJUSTES) { const fs = await import('node:fs'); const aj = JSON.parse(fs.readFileSync(process.env.AJUSTES, 'utf8'));
  for (const [c, o] of Object.entries(aj.clases ?? {})) fusion(CLASES[c], o);
  for (const [c, hs] of Object.entries(aj.habA ?? {})) for (const [id, o] of Object.entries(hs)) fusion(CLASES[c].habilidades.find(h => h.id === id), o);
  for (const [c, hs] of Object.entries(aj.habB ?? {})) for (const [id, o] of Object.entries(hs)) fusion(HAB_B[c].find(h => h.id === id), o); }
for (const cat of Object.keys(CAT).filter(c => !process.env.CATS || process.env.CATS.split(',').includes(c))) { if (!process.env.AMB) VENTAJA.ambiente = AMBNIVEL[cat];
  const r = { opcion: {}, peleas: 0, porClase: {}, porArq: {}, elem: [0, 0], cuadra: [0, 0], masStats: [0, 0], masMaestria: [0, 0], seg: [], heridas: 0, tiempo: 0, parries: 0, esquives: 0, dashes: 0, bloqueos: 0, habsUsadas: 0, habs: 0, nov: {} };
  const suma = (o, k, w) => { const x = o[k] ??= [0, 0]; x[0] += w; x[1]++; };
  for (let i = 0; i < N; i++) {
    const A = crear(cat), B = crear(cat), s = simular(A.g, B.g, ent(1, 1e9)), w = s.fin.ganador, P = [A, B];
    r.peleas++; r.seg.push(s.real); r.heridas += s.historia.length; if (s.fin.motivo === 'tiempo') r.tiempo++; r.habs += A.habs + B.habs;
    for (const x of s.g) { r.parries += x.datos.parries; r.esquives += x.datos.esquives; r.dashes += x.datos.dashes; r.bloqueos += x.datos.bloqueos; r.habsUsadas += x.datos.habilidades; }
    P.forEach((p, j) => { for (const [nv, op] of Object.entries(p.g.elige)) suma(r.opcion, `${p.g.clase} ${nv}${op}`, w === j ? 1 : 0); suma(r.porClase, cat === 'novato' ? p.elem : p.g.clase, w === j ? 1 : 0); suma(r.porArq, p.arq, w === j ? 1 : 0); });
    const amb = j => CLASES[P[j].g.clase].ambiente;
    if (AMBIENTES[amb(0)].vence === amb(1)) { r.elem[0] += w === 0; r.elem[1]++; } else if (AMBIENTES[amb(1)].vence === amb(0)) { r.elem[0] += w === 1; r.elem[1]++; }
    if (A.cuadra !== B.cuadra) { r.cuadra[0] += w === (A.cuadra ? 0 : 1); r.cuadra[1]++; }
    if (A.total !== B.total) { r.masStats[0] += w === (A.total > B.total ? 0 : 1); r.masStats[1]++; }
    const ma = A.g.n.maestria, mb = B.g.n.maestria;
    if (ma !== mb) { r.masMaestria[0] += w === (ma > mb ? 0 : 1); r.masMaestria[1]++; if (cat === 'novato') suma(r.nov, `${Math.max(ma, mb)} contra ${Math.min(ma, mb)}`, w === (ma > mb ? 0 : 1)); }
  }
  r.seg.sort((a, b) => a - b);
  const pc = ([a, b]) => b ? +(100 * a / b).toFixed(1) : null, pf = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pc(v) + '% (' + v[1] + ')']));
  out[cat] = { peleas: r.peleas, segundosMediana: +r.seg[r.seg.length >> 1].toFixed(1), segundosP90: +r.seg[r.seg.length * 0.9 | 0].toFixed(1), heridasPorPelea: +(r.heridas / N).toFixed(2), porTiempo: pc([r.tiempo, N]),
    porPelea: { parries: +(r.parries / N).toFixed(2), esquives: +(r.esquives / N).toFixed(2), dashes: +(r.dashes / N).toFixed(2), bloqueos: +(r.bloqueos / N).toFixed(2), habilidadesUsadas: +(r.habsUsadas / N).toFixed(2) },
    habilidadesDestrabadasPorGladiador: +(r.habs / N / 2).toFixed(2),
    ganaElementoFavorable: pc(r.elem), ganaElQueCuadra: pc(r.cuadra) + '% (' + r.cuadra[1] + ')', ganaMasStats: pc(r.masStats), ganaMasMaestria: pc(r.masMaestria),
    porClase: pf(r.porClase), opcion: pf(r.opcion), porPerfil: pf(r.porArq), novatoMaestria: pf(r.nov) };
}

// Espejo: misma clase y mismas stats; en un nivel uno elige a y el otro b, el resto igual (a). Stats 8 parejas, maestría 10.
const espejo = {}, M = process.env.NOESPEJO ? 0 : process.env.ESPEJO_M ? +process.env.ESPEJO_M : Math.max(400, N / 10 | 0);
for (const clase of BASE) for (const nv of [4, 5, 7, 9]) { let gb = 0;
  VENTAJA.ambiente = AMBNIVEL.experto; for (let i = 0; i < M; i++) { const mk = op => { const n = { maestria: 10, fuerza: 9, agilidad: 9, resistencia: 9 }; const g = { nombre: clase, clase, tactica: TA[i % 3], n, fuerza: interno(9), agilidad: interno(9), resistencia: interno(9), maestria: interno(10), maestrias: {}, elige: { 4: 'a', 5: 'a', 7: 'a', 9: 'a', [nv]: op } }; return g; };
    const l = i & 1, A = mk('a'), B = mk('b'); B.tactica = TA[(i / 3 | 0) % 3]; const s = simular(l ? B : A, l ? A : B, ent(1, 1e9)); if (s.fin.ganador === 1 - l) gb++; }
  espejo[`${clase} ${nv}: ${HAB_B[clase].find(h => h.nv === nv).nombre}`] = +(100 * gb / M).toFixed(1); }
out.espejo = espejo;
console.log(JSON.stringify(out, null, 1));
