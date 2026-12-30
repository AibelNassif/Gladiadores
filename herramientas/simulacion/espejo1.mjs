// node espejo1.mjs SIM clase nivel ajustes.json M
const [, , SIM, clase, NVs, AJ, Ms] = process.argv; const nv = +NVs, M = +Ms || 2000;
const { simular } = await import(`${SIM}/comun/combate.js`); const { CLASES, HAB_B, VENTAJA, TACTICAS } = await import(`${SIM}/comun/clases.js`);
const fs = await import('node:fs'); const fusion = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') fusion(a[k], b[k]); else a[k] = b[k]; } };
if (AJ && AJ !== '-') { const aj = JSON.parse(fs.readFileSync(AJ, 'utf8')); for (const [c, o] of Object.entries(aj.clases ?? {})) fusion(CLASES[c], o);
  for (const [c, hs] of Object.entries(aj.habA ?? {})) for (const [id, o] of Object.entries(hs)) fusion(CLASES[c].habilidades.find(h => h.id === id), o);
  for (const [c, hs] of Object.entries(aj.habB ?? {})) for (const [id, o] of Object.entries(hs)) fusion(HAB_B[c].find(h => h.id === id), o); }
VENTAJA.ambiente = 0.14; const TA = Object.keys(TACTICAS), interno = n => 15 + (n - 1) * 75 / 9;
let gb = 0; for (let i = 0; i < M; i++) { const mk = op => ({ nombre: clase, clase, tactica: TA[op === 'a' ? i % 3 : (i / 3 | 0) % 3], n: { maestria: 10, fuerza: 9, agilidad: 9, resistencia: 9 }, fuerza: interno(9), agilidad: interno(9), resistencia: interno(9), maestria: interno(10), maestrias: {}, elige: { 4: 'a', 5: 'a', 7: 'a', 9: 'a', [nv]: op } });
  const l = i & 1, s = simular(l ? mk('b') : mk('a'), l ? mk('a') : mk('b'), i * 7919 + 13); if (s.fin.ganador === 1 - l) gb++; }
console.log(clase, nv, 'gana la nueva', (100 * gb / M).toFixed(1));
