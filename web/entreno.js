// Los cuatro minijuegos de entrenamiento, a pantalla completa. Las reglas y la nota están en comun/entreno.js;
// acá se dibuja y se juntan los toques, que después puntúa el servidor.
import { JUEGOS, CARRILES, PASO, reto, franjaEn, pasoRoca } from '/comun/entreno.js';
import { retrato } from './retrato.js';
const C = { tinta: '#22123a', noche: '#24123f', lila: '#5a2b94', hueso: '#fff0cf', arena: '#ffd683', surco: '#f0b95a', oro: '#ffc02e', rojo: '#dc2f18', agua: '#38c1d9', verde: '#2f8f46', claro: '#8fd14f', madera: '#a8622c', piedra: '#9a8bb5' };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

// caja: dónde se dibuja. datos: lo que manda el servidor. suena: función que dice si hay sonido. listo(marcas): al terminar.
export function jugar(caja, datos, suena, listo) {
  const R = reto(datos.area, datos.nivel, datos.semilla, datos.tranquilo), J = JUEGOS[R.area];
  caja.innerHTML = `<canvas role="img" aria-label="${J.nombre}. ${J.d}"></canvas>${J.boton ? `<button type="button" class="golpe fuerte">${J.boton}</button>` : ''}`;
  const cv = caja.firstChild, x = cv.getContext('2d'), fig = new Image(); fig.src = `/web/bestia-${datos.clase}-rojo.webp`; if (Number.isFinite(datos.aspecto)) retrato(datos.clase, 'rojo', datos.aspecto, datos.especie).then(u => { if (u) fig.src = u; });
  let W = 0, H = 0, u = 1, t0 = 0, vivo = true, golpe = 0, antes = 0, sono = 0, dicho = '', dichoT = -9, roca = { y: 0.45, v: 0 }, pasos = 0, toco = false, bien = 0; const marcas = [], cortes = new Map(), restos = [];
  const ahora = () => (performance.now() - t0) / 1000, decir = t => { dicho = t; dichoT = ahora(); };
  // Sonido, hecho en el momento.
  let ac = null; const tono = (f, d, v = 0.25, tipo = 'triangle') => { if (!suena()) return; ac ??= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); };
  // ---------- Dibujo ----------
  const forma = (color, f, g = 5) => { x.beginPath(); f(); x.fillStyle = color; x.fill(); if (g) { x.lineWidth = g * u; x.strokeStyle = C.tinta; x.lineJoin = 'round'; x.stroke(); } }, circulo = (px, py, r, color, g) => forma(color, () => x.arc(px, py, Math.max(0, r), 0, 7), g), caja2 = (a, b, c, d, color, g) => forma(color, () => x.rect(a, b, c, d), g);
  const letra = (t, px, py, s, color = C.hueso) => { x.font = `400 ${s}px "Dela Gothic One",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = s * 0.24; x.strokeStyle = C.tinta; x.strokeText(t, px, py); x.fillStyle = color; x.fillText(t, px, py); };
  const muneco = (px, py, alto, giro = 0, sx = 1) => { if (!fig.complete || !fig.naturalWidth) return; const a = alto * fig.naturalWidth / fig.naturalHeight; x.save(); x.translate(px, py); x.fillStyle = '#c98a3a'; x.beginPath(); x.ellipse(0, 0, a * 0.34, alto * 0.05, 0, 0, 7); x.fill(); x.rotate(giro); x.scale(sx, 1); x.drawImage(fig, -a / 2, -alto * 0.97, a, alto); x.restore(); };
  const fondo = () => { x.fillStyle = C.noche; x.fillRect(0, 0, W, H); x.fillStyle = C.lila; x.fillRect(0, H * 0.1, W, H * 0.14); caja2(-20, H * 0.24, W + 40, 16 * u, C.oro, 4); x.fillStyle = C.arena; x.fillRect(0, H * 0.24 + 18 * u, W, H); x.strokeStyle = C.surco; x.lineWidth = 3 * u; for (let i = 1; i < 9; i++) { x.beginPath(); x.ellipse(W / 2, H * 0.72, i * W * 0.11 + 30, i * H * 0.055 + 12, 0, 0, 7); x.stroke(); } };
  const tiempo = t => { const k = Math.max(0, 1 - t / R.dura); const y = W > H && H < 520 ? 14 : 74 * Math.max(1, u); caja2(W * 0.5 - 130 * u, y, 260 * u, 16 * u, C.noche, 5); x.fillStyle = C.oro; x.fillRect(W * 0.5 - 127 * u, y + 3 * u, 254 * u * k, 10 * u); };
  const carrilX = c => W * 0.5 + (c - (CARRILES - 1) / 2) * Math.min(W / CARRILES, 210 * u), pisoS = () => H * 0.93, lugar = (c, t) => { const k = (t - c.t) / R.vuelo; return [carrilX(c.carril) + (k - 0.5) * 40 * u * (c.carril % 2 ? 1 : -1), pisoS() - 4 * k * (1 - k) * c.alto * H * 0.66, k]; }, rad = () => Math.min(54 * u, W / CARRILES * 0.44);
  const sandia = (px, py, r, giro, mitad) => { x.save(); x.translate(px, py); x.rotate(giro); if (mitad) { forma(C.verde, () => { x.arc(0, 0, r, 0, Math.PI); x.closePath(); }); x.beginPath(); x.arc(0, 0, r * 0.8, 0, Math.PI); x.closePath(); x.fillStyle = '#ff4a2e'; x.fill(); x.fillStyle = C.tinta; for (const s of [-0.4, 0, 0.4]) { x.beginPath(); x.ellipse(s * r, r * 0.32, r * 0.06, r * 0.11, 0, 0, 7); x.fill(); } } else { circulo(0, 0, r, C.claro); x.save(); x.beginPath(); x.arc(0, 0, r * 0.93, 0, 7); x.clip(); x.strokeStyle = C.verde; x.lineWidth = r * 0.17; for (const s of [-0.66, -0.22, 0.22, 0.66]) { x.beginPath(); x.ellipse(0, 0, Math.abs(s) * r, r * 1.05, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? Math.PI * 1.5 : Math.PI / 2); x.stroke(); } x.restore(); } x.restore(); };
  const piedra = (px, py, r, giro) => { x.save(); x.translate(px, py); x.rotate(giro); forma(C.piedra, () => { for (const [i, k] of [1, 0.84, 1.02, 0.86, 1, 0.9, 1.04].entries()) x.lineTo(Math.cos(i * 0.898) * r * k, Math.sin(i * 0.898) * r * k); x.closePath(); }); x.restore(); };
  const escenas = {
    fuerza(t) {
      const n = marcas.length, k = Math.min(1, n / R.meta), cx = W * 0.5, py = H * 0.74, h = Math.min(H * 0.36, W * 0.7), g = Math.max(0, 1 - (t - golpe) * 8), px = cx + h * 0.42;
      caja2(px - 26 * u, py - h * 1.02, 52 * u, h * 1.02, C.madera); x.strokeStyle = C.tinta; x.lineWidth = 5 * u; for (let i = 0; i < Math.floor(k * 8); i++) { x.beginPath(); const y0 = py - h * (0.25 + i * 0.09); x.moveTo(px - 26 * u, y0); x.lineTo(px + (i % 2 ? 4 : 18) * u, y0 - 14 * u); x.lineTo(px + (i % 2 ? 20 : -2) * u, y0 - 26 * u); x.stroke(); }
      muneco(cx - h * 0.22 + g * 26 * u, py + 8 * u, h, g * 0.16); if (g > 0.3) { x.save(); x.translate(px - 30 * u, py - h * 0.55); forma(C.oro, () => { for (let i = 0; i < 16; i++) { const r = (i % 2 ? 16 : 40) * u; x.lineTo(Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); } x.closePath(); }); x.restore(); }
      letra(`${n}`, cx, H * 0.185, 46 * u, k >= 1 ? C.oro : C.hueso); caja2(cx - 150 * u, H * 0.285, 300 * u, 26 * u, C.noche); x.fillStyle = k >= 1 ? C.oro : C.rojo; x.fillRect(cx - 146 * u, H * 0.285 + 4 * u, 292 * u * k, 18 * u); if (k >= 1) letra('¡Lo partió!', cx, H * 0.5, 42 * u, C.oro);
    },
    agilidad(t) {
      const h = Math.min(H * 0.24, W * 0.42), g = Math.max(0, 1 - (t - golpe) * 6); muneco(W * 0.5, H * 0.95, h, g * 0.2);
      for (const c of [0, 1, 2, 3]) { x.globalAlpha = 0.55; letra(String(c + 1), carrilX(c), H * 0.975, 18 * u); x.globalAlpha = 1; }
      R.cosas.forEach((c, i) => { if (cortes.has(i) || t < c.t || t > c.t + R.vuelo) return; const [px, py] = lugar(c, t); c.piedra ? piedra(px, py, rad() * 0.9, t * 2) : sandia(px, py, rad(), t * 2.4 + i); });
      for (const r of restos) { const d = t - r.t; if (d > 1) continue; const y = r.y + 620 * u * d * d - 160 * u * d; if (r.piedra) { letra('¡Piedra!', r.x, r.y - 60 * u * d, 32 * u, '#ff9c88'); continue; } sandia(r.x - 90 * u * d - 8 * u, y, rad(), -0.5 - d * 3, true); sandia(r.x + 90 * u * d + 8 * u, y, rad(), 2.6 + d * 3, true); }
      letra(`${restos.filter(r => !r.piedra).length} de ${R.cosas.filter(c => !c.piedra).length}`, W / 2, H * 0.19, 34 * u);
    },
    resistencia(t) {
      const f = franjaEn(R, t), dentro = Math.abs(roca.y - f) <= R.franja / 2, bx = W * 0.5 + Math.min(W * 0.3, 210 * u), by = H * 0.26, bh = H * 0.46, a = 64 * u, Y = v => by + bh * (1 - v), h = Math.min(H * 0.34, W * 0.6), px = W * 0.5 - 70 * u, py = H * 0.76;
      caja2(bx - a / 2, by, a, bh, C.noche); x.fillStyle = dentro ? C.oro : C.lila; x.fillRect(bx - a / 2 + 4 * u, Math.max(by + 4 * u, Y(Math.min(1, f + R.franja / 2))), a - 8 * u, Math.min(bh, R.franja * bh)); forma(dentro ? C.hueso : '#ff7a5c', () => { x.moveTo(bx - a / 2 - 30 * u, Y(roca.y) - 16 * u); x.lineTo(bx - a / 2 + 8 * u, Y(roca.y)); x.lineTo(bx - a / 2 - 30 * u, Y(roca.y) + 16 * u); x.closePath(); }); caja2(bx - a / 2, Y(roca.y) - 4 * u, a, 8 * u, C.hueso, 3);
      const tiembla = dentro || calmo ? 0 : Math.sin(t * 40) * 3 * u; muneco(px + tiembla, py, h, 0, 1 + (0.5 - roca.y) * 0.08); piedra(px + tiembla, py - h * 0.98 - roca.y * h * 0.42, h * 0.27, 0.2 + tiembla * 0.02); letra(dentro ? 'Así' : roca.y < f ? 'Subila' : 'Aflojá', W / 2, H * 0.19, 34 * u, dentro ? C.oro : C.hueso);
    },
    maestria(t) {
      const cy = H * 0.42, cx = Math.max(90 * u, W * 0.2), v = Math.min(W * 0.55, 380 * u), g = Math.max(0, 1 - (t - golpe) * 7), h = Math.min(H * 0.28, W * 0.5); caja2(-20, cy - 46 * u, W + 40, 92 * u, C.noche);
      const pulso = R.golpes.some(b => t >= b && t - b < 0.12); circulo(cx, cy, (40 + (pulso ? 6 : 0)) * u, g > 0 ? C.oro : C.lila); circulo(cx, cy, 26 * u, C.noche, 4);
      R.golpes.forEach((b, i) => { const d = b - t; if (cortes.has(i) || d < -R.margen || d * v > W) return; circulo(cx + d * v, cy, 22 * u, C.rojo); circulo(cx + d * v, cy, 9 * u, C.hueso, 0); });
      muneco(W * 0.5, H * 0.8, h, g * 0.1 * (marcas.length % 2 ? 1 : -1)); if (t - dichoT < 0.6) letra(dicho, cx + 60 * u, cy - 78 * u, 30 * u, dicho === 'Justo' ? C.oro : dicho === 'Casi' ? C.hueso : '#ff9c88');
    },
  };
  // ---------- Toques ----------
  const cortar = i => { const t = ahora(), c = R.cosas[i]; cortes.set(i, t); marcas.push([t, i]); const [px, py] = lugar(c, t); restos.push({ t, x: px, y: py, piedra: c.piedra }); golpe = t; c.piedra ? tono(120, 0.2, 0.4, 'square') : tono(520, 0.12, 0.3); };
  const hay = (i, t = ahora()) => !cortes.has(i) && t >= R.cosas[i].t && t <= R.cosas[i].t + R.vuelo;
  const enPunto = (px, py) => { const t = ahora(); let m = -1, d0 = rad() * 1.35; R.cosas.forEach((c, i) => { if (!hay(i, t)) return; const [a, b] = lugar(c, t), d = Math.hypot(a - px, b - py); if (d < d0) { d0 = d; m = i; } }); if (m >= 0) cortar(m); };
  const toque = () => {
    const t = ahora(); if (t < 0 || t > R.dura) return; if (R.area === 'fuerza' && t - golpe < 0.055 && marcas.length) return; marcas.push(t); golpe = t; toco = true;
    if (R.area === 'fuerza') tono(150 + marcas.length * 4, 0.1, 0.35, 'square'); else if (R.area === 'resistencia') tono(300, 0.07, 0.12);
    else { let m = -1; R.golpes.forEach((b, i) => { if (!cortes.has(i) && Math.abs(b - t) <= R.margen && (m < 0 || Math.abs(b - t) < Math.abs(R.golpes[m] - t))) m = i; }); if (m >= 0) { cortes.set(m, t); decir(Math.abs(R.golpes[m] - t) <= R.margen / 2 ? 'Justo' : 'Casi'); } else decir('No'); }
  };
  let apretado = false; const punto = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  caja.onpointerdown = e => { e.preventDefault(); apretado = true; R.area === 'agilidad' ? enPunto(...punto(e)) : toque(); }; caja.onpointermove = e => { if (R.area === 'agilidad' && apretado) enPunto(...punto(e)); }; const suelta = () => { apretado = false; }; addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  const tecla = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (R.area === 'agilidad') { const c = +e.key - 1; if (!(c >= 0 && c < CARRILES)) return; e.preventDefault(); const t = ahora(); let m = -1; R.cosas.forEach((s, i) => { if (s.carril === c && hay(i, t) && (m < 0 || s.t < R.cosas[m].t)) m = i; }); if (m >= 0) cortar(m); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toque(); } }; addEventListener('keydown', tecla);
  const cerrar = () => { vivo = false; removeEventListener('keydown', tecla); removeEventListener('pointerup', suelta); removeEventListener('pointercancel', suelta); ac?.close(); };
  const cuadro = () => {
    if (!vivo) return; requestAnimationFrame(cuadro); const w = cv.clientWidth, h = cv.clientHeight, p = Math.min(2, devicePixelRatio); if (w !== W || h !== H) { W = w; H = h; cv.width = w * p; cv.height = h * p; x.setTransform(p, 0, 0, p, 0, 0); u = Math.max(0.55, Math.min(1.25, Math.min(w / 420, h / 700))); }
    const t = ahora(); fondo();
    if (R.area === 'resistencia' && t > 0) while (pasos * PASO < Math.min(t, R.dura)) { pasoRoca(R, roca, toco); toco = false; pasos++; }
    if (R.area === 'maestria') R.golpes.forEach((b, i) => { if (i >= sono && t >= b) { sono = i + 1; tono(110, 0.18, 0.5, 'sine'); } });
    escenas[R.area](Math.max(0, t)); tiempo(Math.max(0, t)); if (t < 0) { const n = Math.ceil(-t); letra(String(n), W / 2, H * 0.52, 150 * u, C.oro); if (n !== antes) { antes = n; tono(330, 0.1); } } else if (t < 0.5) letra('¡Ya!', W / 2, H * 0.52, 110 * u, C.oro);
    if (t > R.dura + 0.35) { cerrar(); listo(marcas); }
  };
  t0 = performance.now() + 3000; requestAnimationFrame(cuadro); return cerrar;
}
