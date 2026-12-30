// Busca, por habilidad nueva, el factor que deja la prueba espejo cerca de 50. node afinar.mjs SIM base.json
const [, , SIM, BASE] = process.argv;
const { simular } = await import(`${SIM}/comun/combate.js`); const { CLASES, HAB_B, VENTAJA, TACTICAS } = await import(`${SIM}/comun/clases.js`);
const fs = await import('node:fs'); const fusion = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') fusion(a[k], b[k]); else a[k] = b[k]; } };
const aj = JSON.parse(fs.readFileSync(BASE, 'utf8')); for (const [c, o] of Object.entries(aj.clases ?? {})) fusion(CLASES[c], o);
for (const [c, hs] of Object.entries(aj.habA ?? {})) for (const [id, o] of Object.entries(hs)) fusion(CLASES[c].habilidades.find(h => h.id === id), o);
for (const [c, hs] of Object.entries(aj.habB ?? {})) for (const [id, o] of Object.entries(hs)) fusion(HAB_B[c].find(h => h.id === id), o);
VENTAJA.ambiente = 0.14; const TA = Object.keys(TACTICAS), interno = n => 15 + (n - 1) * 75 / 9;
const espejo = (clase, nv, M = 2500) => { let gb = 0; for (let i = 0; i < M; i++) { const mk = op => ({ nombre: clase, clase, tactica: TA[op === 'a' ? i % 3 : (i / 3 | 0) % 3], n: { maestria: 10, fuerza: 9, agilidad: 9, resistencia: 9 }, fuerza: interno(9), agilidad: interno(9), resistencia: interno(9), maestria: interno(10), maestrias: {}, elige: { 4: 'a', 5: 'a', 7: 'a', 9: 'a', [nv]: op } });
  const l = i & 1, s = simular(l ? mk('b') : mk('a'), l ? mk('a') : mk('b'), i * 7919 + 13); if (s.fin.ganador === 1 - l) gb++; } return 100 * gb / M; };
const out = {};
for (const clase of Object.keys(HAB_B)) for (const h of HAB_B[clase]) {
  const orig = structuredClone({ mod: h.mod, golpe: h.golpe, activa: h.activa });
  const aplicar = f => { if (h.mod) h.mod = Object.fromEntries(Object.entries(orig.mod).map(([k, v]) => [k, k === 'armadura' ? v : +(v * f).toFixed(3)]));
    if (h.golpe) h.golpe = { ...orig.golpe, filo: +(orig.golpe.filo * f).toFixed(3), postura: Math.round(orig.golpe.postura * Math.sqrt(f)) };
    if (h.activa && h.activa.tipo !== 'red') h.activa = { ...orig.activa, espera: Math.max(6, Math.round(orig.activa.espera / Math.sqrt(f))), ...(orig.activa.ventana ? { ventana: +(orig.activa.ventana * Math.sqrt(f)).toFixed(2) } : {}) }; };
  let v = espejo(clase, h.nv); let f = 1;
  if (v < 46 || v > 54) { let lo = v < 50 ? 1 : 0.2, hi = v < 50 ? 3 : 1;
    for (let it = 0; it < 6; it++) { f = (lo + hi) / 2; aplicar(f); v = espejo(clase, h.nv); if (Math.abs(v - 50) < 2.5) break; if ((v < 50) === true) lo = f; else hi = f; } }
  out[`${clase}.${h.id}`] = { nombre: h.nombre, factor: +f.toFixed(2), espejo: +v.toFixed(1), mod: h.mod, golpe: h.golpe && { filo: h.golpe.filo, postura: h.golpe.postura }, activa: h.activa };
  console.error(clase, h.nombre, f.toFixed(2), v.toFixed(1));
}
fs.writeFileSync('afinado.json', JSON.stringify(out, null, 1));
