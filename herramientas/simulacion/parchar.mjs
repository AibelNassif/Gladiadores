import fs from 'node:fs';
const dir = process.argv[2];
const rep = (f, a, b) => { const p = `${dir}/comun/${f}`, t = fs.readFileSync(p, 'utf8'); if (!t.includes(a)) throw new Error('no está: ' + a); fs.writeFileSync(p, t.replace(a, b)); };
rep('clases.js', 'export const habilidadesDe = (clase, maestria) => CLASES[clase].habilidades.filter(h => maestria >= h.nivel);',
`export const PRI = { tatu: ['resistencia', 'fuerza'], toro: ['fuerza', 'resistencia'], halcon: ['agilidad', 'fuerza'], avispa: ['agilidad', 'resistencia'], pulpo: ['resistencia', 'agilidad'], cangrejo: ['fuerza', 'agilidad'] };
const NV = { 0: 4, 10: 4, 25: 5, 50: 7, 75: 9 }, REQ = { 4: [0, 0], 5: [3, 0], 7: [5, 3], 9: [7, 5] };
export const habilidadesDe = (clase, maestria, g) => { const c = CLASES[clase]; if (!g?.n) return c.habilidades.filter(h => maestria >= h.nivel); const P = PRI[clase];
  return c.habilidades.filter(h => { const nv = NV[h.nivel], r = REQ[nv]; return g.n.maestria >= nv && g.n[P[0]] >= r[0] && g.n[P[1]] >= r[1]; }); };
for (const [k, amb] of [['novatoAgua', 'agua'], ['novatoTierra', 'tierra'], ['novatoAire', 'aire']]) CLASES[k] = { nombre: 'Novato', ambiente: amb, arma: 'Espada corta', conviene: null, evitar: null,
  vel: 3.0, aguante: 3, dist: 1.6, escudo: 0.3, def: { bloqueo: 4, parry: 1.2, esquive: 1.2 }, mod: {},
  golpes: { tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.4, avance: 0.5, prep: 0.5, rec: 0.5, postura: 22, filo: 0.18, peso: 4 },
    estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 0.6, prep: 0.46, rec: 0.5, postura: 20, filo: 0.2, peso: 3 } }, habilidades: [] };`);
rep('combate.js', 'habs = habilidadesDe(g.clase, g.maestria);', 'habs = habilidadesDe(g.clase, g.maestria, g);');
rep('combate.js', '    nombre: g.nombre, clase: g.clase,', '    nombre: g.nombre, sinParry: !!g.sinParry, sinDash: !!g.sinDash, clase: g.clase,');
rep('combate.js', 'parry: a.pesado ? 0 :', 'parry: (a.pesado || r.sinParry) ? 0 :');
rep('combate.js', 'esquive: r.aire < CONFIG.dash.costo ? 0 :', 'esquive: (r.sinDash || r.aire < CONFIG.dash.costo) ? 0 :');
rep('combate.js', 'function dash(s, g, x, y, motivo) {', 'function dash(s, g, x, y, motivo) { if (g.sinDash) return;');
console.log('ok');
