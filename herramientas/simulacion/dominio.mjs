// Ver LEEME.md. Mide con el motor real de comun/.
const R = new URL('../../comun/', import.meta.url).href;
const { CLASES, BESTIAS, TACTICAS, NIVELES_HAB, MAX_DOMINIO, interno } = await import(R + 'clases.js');
const { simular } = await import(R + 'combate.js');
const TA = Object.keys(TACTICAS), N = +process.argv[2] || 2000, D = +(process.argv[3] ?? MAX_DOMINIO);
let sem = 77; const rnd = () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const al = x => x[Math.floor(rnd() * x.length)];
const usos = {}; let peleas = 0;
for (const nv of [7, 10]) { const fila = [];
  for (const clase of BESTIAS) { let gana = 0;
    for (let i = 0; i < N; i++) {
      const n = { fuerza: nv - 1, agilidad: nv - 1, resistencia: nv - 1, maestria: nv }, elige = Object.fromEntries(NIVELES_HAB.map(x => [x, al(['a', 'b'])]));
      const F = d => ({ nombre: clase, clase, tactica: al(TA), n, elige, maestrias: {}, dominio: d ? Object.fromEntries(CLASES[clase].habilidades.map(h => [h.id, d])) : undefined, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])) });
      const l = i & 1, s = simular(l ? F(0) : F(D), l ? F(D) : F(0), Math.floor(rnd() * 2 ** 31)); gana += s.fin.ganador === l;
      if (nv === 10) { peleas += 2; for (const g of s.g) for (const [k, v] of Object.entries(g.usos)) usos[`${clase} ${k}`] = (usos[`${clase} ${k}`] ?? 0) + v; }
    }
    fila.push(`${clase} ${(100 * gana / N).toFixed(1)}`);
  }
  console.log(`nivel ${nv}, dominio ${D} contra 0:`, fila.join(' | '));
}
const tot = Object.values(usos).reduce((a, b) => a + b, 0); console.log('usos de activas por gladiador y pelea (nivel 10):', (tot / peleas).toFixed(2));
console.log(Object.entries(usos).map(([k, v]) => `${k} ${(v / (peleas / BESTIAS.length) * 2).toFixed(2)}`).join(', '));
