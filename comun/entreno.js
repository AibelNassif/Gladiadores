// Minijuegos de entrenamiento: qué hay que hacer y qué nota sacó. Lo usan el navegador (para jugar) y el servidor (para
// poner la nota), así que tiene que dar siempre lo mismo: sin Math.random ni Date. Los tiempos van en segundos.
export const JUEGOS = {
  fuerza: { nombre: 'Partir el poste', d: 'Tocá lo más rápido que puedas.', boton: 'Pegar' },
  agilidad: { nombre: 'Sandías al aire', d: 'Tocá cada sandía antes de que caiga. Las piedras, no.', boton: '' },
  resistencia: { nombre: 'Sostener la roca', d: 'Cada toque la sube y sola se cae. Mantenela en la franja.', boton: 'Subir' },
  maestria: { nombre: 'El ritmo del tambor', d: 'Tocá justo cuando el golpe llega al círculo.', boton: 'Tocar' },
};
export const areaDe = entrena => entrena.split(':')[0];
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lim = (n, a, b) => Math.max(a, Math.min(b, n)), entre = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k);
export const CARRILES = 4, PASO = 1 / 60, TOPE_TRANQUILO = 70;

// Arma el minijuego. nivel: el de la stat, del 1 al 10. tranquilo: más fácil, para quien no puede tocar rápido; la nota llega a 70.
export function reto(area, nivel, semilla, tranquilo = false) {
  const r = azar(semilla), k = tranquilo ? 0 : (lim(nivel, 1, 10) - 1) / 9, R = { area, nivel, semilla, tranquilo };
  if (area === 'fuerza') return { ...R, dura: 6, meta: tranquilo ? 8 : Math.round(entre(22, 40, k)) };
  if (area === 'agilidad') {
    const n = Math.round(entre(4, 9, k)), piedras = tranquilo ? 0 : nivel >= 8 ? 3 : nivel >= 6 ? 2 : nivel >= 4 ? 1 : 0, vuelo = tranquilo ? 2.6 : entre(1.9, 1.15, k), cada = tranquilo ? 1.7 : entre(1, 0.5, k), cosas = Array.from({ length: n + piedras }, () => ({}));
    while (cosas.filter(c => c.piedra).length < piedras) cosas[1 + Math.floor(r() * (cosas.length - 1))].piedra = true;
    let antes = -1; cosas.forEach((c, i) => { let x; do x = Math.floor(r() * CARRILES); while (x === antes); antes = x; Object.assign(c, { t: 0.4 + i * cada + r() * cada * 0.35, carril: x, alto: 0.75 + r() * 0.25 }); });
    return { ...R, vuelo, cosas, dura: cosas.at(-1).t + vuelo + 0.2 };
  }
  if (area === 'resistencia') { const pts = Array.from({ length: 8 }, () => 0.3 + r() * 0.45); pts[0] = pts[1] = 0.45; return { ...R, dura: 10, pts, franja: tranquilo ? 0.5 : entre(0.36, 0.17, k), sube: tranquilo ? 0.34 : 0.42, cae: tranquilo ? 0.5 : 1.15 }; }
  const n = tranquilo ? 7 : Math.round(entre(8, 18, k)), cada = tranquilo ? 1.1 : entre(0.85, 0.5, k), medio = tranquilo ? 0 : entre(0, 0.35, k), golpes = []; let t = 1.4;
  while (golpes.length < n) { golpes.push(t); t += r() < medio ? cada / 2 : r() < medio * 0.4 ? cada * 1.5 : cada; }
  return { ...R, golpes, cada, margen: tranquilo ? 0.32 : entre(0.2, 0.1, k), dura: golpes.at(-1) + 0.6 };
}
// Dónde está la franja de la resistencia en un momento.
export const franjaEn = (R, t) => { const x = lim(t / R.dura, 0, 0.9999) * (R.pts.length - 1), i = Math.floor(x); return entre(R.pts[i], R.pts[i + 1], suave(x - i)); };
// Un paso de la roca: e = { y, v }.
export function pasoRoca(R, e, toco) { if (toco) e.v = R.sube; e.v -= R.cae * PASO; e.y += e.v * PASO; if (e.y < 0) { e.y = 0; e.v = 0; } if (e.y > 1) { e.y = 1; e.v = Math.min(0, e.v); } return e; }

// Nota de 0 a 100. marcas: los toques, en segundos desde que empezó; en agilidad, [segundos, número de sandía].
export function nota(R, marcas) {
  let k = 0; const ts = m => m.filter(t => Number.isFinite(t) && t >= 0 && t <= R.dura + 0.05).sort((a, b) => a - b);
  if (R.area === 'agilidad') { const vistas = new Set(), malas = R.cosas.filter(c => c.piedra).length; for (const m of marcas) { const c = Array.isArray(m) && R.cosas[m[1]]; if (c && m[0] >= c.t - 0.05 && m[0] <= c.t + R.vuelo + 0.05) vistas.add(m[1]); } for (const i of vistas) k += R.cosas[i].piedra ? -1 : 1; k /= R.cosas.length - malas; }
  else if (R.area === 'fuerza') { let u = -1, n = 0; for (const t of ts(marcas)) if (t - u >= 0.055) { n++; u = t; } k = n / R.meta; }
  else if (R.area === 'resistencia') { const m = ts(marcas), e = { y: 0.45, v: 0 }, N = Math.round(R.dura / PASO); let i = 0, bien = 0; for (let n = 0; n < N; n++) { let toco = false; while (i < m.length && m[i] <= n * PASO) { toco = true; i++; } pasoRoca(R, e, toco); if (Math.abs(e.y - franjaEn(R, n * PASO)) <= R.franja / 2) bien++; } k = bien / N * 1.08; }
  else { const m = ts(marcas); let sobran = m.length; for (const g of R.golpes) { let mejor = -1; m.forEach((t, i) => { if (t !== null && Math.abs(t - g) <= R.margen && (mejor < 0 || Math.abs(t - g) < Math.abs(m[mejor] - g))) mejor = i; }); if (mejor < 0) continue; const e = Math.abs(m[mejor] - g); k += e <= R.margen * 0.5 ? 1 : 0.6; m[mejor] = null; sobran--; } k = (k - sobran * 0.3) / R.golpes.length; }
  return Math.round(lim(k, 0, 1) * (R.tranquilo ? TOPE_TRANQUILO : 100));
}
export const elogio = n => n >= 90 ? 'Perfecto' : n >= 70 ? 'Muy bien' : n >= 40 ? 'Bien' : 'Le faltó';
