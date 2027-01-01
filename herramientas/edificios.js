// Los edificios del ludus en 3D, con la misma pintura y tinta que las bestias, sacados como una sola hoja de imágenes.
// Lo corre herramientas/edificios.cjs (Playwright) y deja web/ludus-edificios.webp y web/ludus-mapa.js.
// Cada imagen guarda dónde cae el pie del edificio (ax, ay), para pararla en su lugar del ludus (web/ludus.js).
import { T, pinta, pieza } from '/web/bestias.js';

const C = { hueso: '#fff0cf', lila: '#5a2b94', violeta: '#3a1a63', noche: '#24123f', oro: '#ffc02e', rojo: '#dc2f18', azul: '#1f5fd6', arena: '#ffd683', patio: '#f6c36a', tierra: '#ffa04a', agua: '#38c1d9', aire: '#fffaf0', madera: '#a4622e', sandia: '#3f9d4a', piedra: '#8a78b8' };
const M = {}; const mat = c => M[c] ??= pinta(C[c] ?? c);
const caja = (w, h, d) => new T.BoxGeometry(w, h, d);
// Techo a dos aguas: prisma triangular de ancho w, alto h y fondo d, apoyado en y = 0.
const dosAguas = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
// Techo de cuatro aguas: tronco de pirámide.
const cuatroAguas = (w, h, d, k = 0.35) => { const g = new T.CylinderGeometry(k, 1, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / Math.SQRT2, h, d / Math.SQRT2); g.translate(0, h / 2, 0); return g; };
const cil = (r, h, n = 16) => new T.CylinderGeometry(r, r, h, n);
// Aro de radio de afuera ra, de adentro ri y alto h, achatado en z (gradas, el borde del Coliseo).
const aro = (ra, ri, h, z = 0.55) => { const s = new T.Shape().absarc(0, 0, ra, 0, Math.PI * 2), o = new T.Path().absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(o); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 32 }); g.rotateX(-Math.PI / 2); g.scale(1, 1, z); return g; };

function casa(e) { // tu casa: cuerpo, techo rojo, puerta y ventanas, y el estandarte del elemento
  const g = new T.Group();
  g.add(pieza(caja(4, 2.6, 2.4), mat('hueso'), 0, 1.3, 0));
  g.add(pieza(dosAguas(4.5, 1.5, 2.8), mat('rojo'), 0, 2.6, 0));
  g.add(pieza(caja(0.9, 1.35, 0.15), mat('violeta'), 0, 0.68, 1.22));
  for (const x of [-1.3, 1.3]) g.add(pieza(caja(0.65, 0.65, 0.12), mat('oro'), x, 1.6, 1.22));
  for (const x of [-0.75, 0.75]) g.add(pieza(cil(0.12, 1.6, 8), mat('hueso'), x, 0.8, 1.45));
  g.add(pieza(caja(0.45, 0.8, 0.08), mat(e), 0, 3.05, 1.45));
  return g;
}
function barracas(e, cama) { // largas y bajas, con el techo del elemento; la tercera cama agrega un ala
  const g = new T.Group();
  g.add(pieza(caja(4.5, 2, 2.2), mat('hueso'), 0, 1, 0));
  g.add(pieza(cuatroAguas(4.9, 1.1, 2.6, 0.55), mat(e), 0, 2, 0));
  for (const x of [-1.4, 0, 1.4]) g.add(pieza(caja(0.8, 0.7, 0.12), mat(x ? 'oro' : 'violeta'), x, x ? 1.2 : 0.55, 1.12, 0, 0, 0, x ? undefined : [1, 1.5, 1]));
  if (cama) { g.add(pieza(caja(1.6, 1.6, 1.8), mat('hueso'), -3.05, 0.8, 0.2)); g.add(pieza(dosAguas(1.9, 0.9, 2.1), mat('rojo'), -3.05, 1.6, 0.2)); g.add(pieza(caja(0.55, 0.55, 0.12), mat('oro'), -3.05, 0.95, 1.12)); }
  return g;
}
function entrenadores(casaMas) {
  const g = new T.Group();
  g.add(pieza(caja(3.3, 1.8, 2.2), mat('hueso'), 0, 0.9, 0));
  g.add(pieza(dosAguas(3.8, 1.1, 2.6), mat('lila'), 0, 1.8, 0));
  g.add(pieza(caja(0.7, 1.05, 0.12), mat('violeta'), 0, 0.53, 1.12));
  for (const x of [-1.05, 1.05]) g.add(pieza(caja(0.55, 0.5, 0.12), mat('oro'), x, 1.15, 1.12));
  if (casaMas) { g.add(pieza(caja(0.95, 2.8, 0.95), mat('hueso'), 2.1, 1.4, -0.3)); g.add(pieza(cuatroAguas(1.3, 0.9, 1.3, 0.05), mat('lila'), 2.1, 2.8, -0.3)); }
  return g;
}
function enfermeria() {
  const g = new T.Group();
  g.add(pieza(caja(3.2, 1.9, 2.2), mat('hueso'), 0, 0.95, 0));
  g.add(pieza(caja(3.6, 0.35, 2.6), mat('azul'), 0, 2.07, 0));
  g.add(pieza(caja(0.32, 1, 0.1), mat('rojo'), 0.55, 1.2, 1.12)); g.add(pieza(caja(1, 0.32, 0.1), mat('rojo'), 0.55, 1.2, 1.12));
  g.add(pieza(caja(0.6, 0.95, 0.12), mat('violeta'), -0.9, 0.48, 1.12));
  return g;
}
function puerta(n) { // dos torres con almenas y un arco; un banderín por nivel
  const g = new T.Group();
  for (const x of [-1.6, 1.6]) { g.add(pieza(caja(1.3, 3.2, 1.3), mat('lila'), x, 1.6, 0)); for (const dx of [-0.4, 0.4]) g.add(pieza(caja(0.4, 0.35, 1.3), mat('lila'), x + dx, 3.37, 0)); }
  g.add(pieza(caja(1.9, 2.5, 0.9), mat('lila'), 0, 1.25, 0));
  g.add(pieza(caja(1, 1.85, 0.2), mat('noche'), 0, 0.93, 0.42));
  const B = [[-1.9, 'rojo'], [-1.3, 'oro'], [1.3, 'rojo'], [1.9, 'oro'], [0, 'oro']];
  B.slice(0, n).forEach(([x, c]) => g.add(pieza(caja(0.35, 0.8, 0.06), mat(c), x, x ? 2.2 : 2.05, x ? 0.68 : 0.48)));
  return g;
}
function armeria() { // fragua: chimenea, fuego y yunque
  const g = new T.Group();
  g.add(pieza(caja(2.1, 1.8, 1.8), mat('hueso'), 0, 0.9, 0));
  g.add(pieza(dosAguas(2.5, 0.85, 2.1), mat('violeta'), 0, 1.8, 0));
  g.add(pieza(caja(0.42, 1.2, 0.42), mat('lila'), 0.6, 2.35, -0.3));
  g.add(pieza(caja(0.8, 1.1, 0.12), mat('noche'), -0.45, 0.55, 0.92)); g.add(pieza(caja(0.5, 0.35, 0.08), mat('rojo'), -0.45, 0.4, 0.97));
  g.add(pieza(caja(0.75, 0.25, 0.4), mat('lila'), 0.55, 0.6, 1.3)); g.add(pieza(caja(0.32, 0.48, 0.3), mat('lila'), 0.55, 0.24, 1.3));
  return g;
}
function taller() { // puesto con toldo a rayas
  const g = new T.Group();
  g.add(pieza(caja(2.2, 1.5, 1.6), mat('hueso'), 0, 0.75, 0));
  for (let i = 0; i < 4; i++) g.add(pieza(caja(0.55, 0.08, 0.9), mat(i % 2 ? 'hueso' : 'rojo'), -0.825 + i * 0.55, 1.75, 0.95, -0.45, 0, 0));
  g.add(pieza(caja(0.6, 0.9, 0.1), mat('violeta'), 0, 0.45, 0.82));
  g.add(pieza(caja(1.8, 0.5, 0.5), mat('madera'), 0, 0.25, 1.2));
  return g;
}
function arena(n) { // gradas que crecen con el nivel, alrededor de la arena de juego
  const g = new T.Group(), piso = pieza(cil(1.55, 0.12, 28), mat('patio'), 0, 0.06, 0); piso.scale.z = 0.55; g.add(piso);
  g.add(pieza(aro(2, 1.55, 0.5), mat('hueso')));
  if (n >= 2) g.add(pieza(aro(2.45, 2, n > 2 ? 1.2 : 0.85), mat('lila')));
  if (n > 2) for (const x of [-2.4, 2.4]) { g.add(pieza(cil(0.07, 1.9, 6), mat('madera'), x, 0.95, 0)); g.add(pieza(caja(0.6, 0.38, 0.05), mat('oro'), x + 0.32, 1.7, 0)); }
  return g;
}
const puestos = () => { const g = new T.Group(); g.add(pieza(caja(1, 0.75, 0.8), mat('hueso'), 0, 0.38, 0)); g.add(pieza(dosAguas(1.3, 0.45, 1), mat('oro'), 0, 0.75, 0)); return g; };
const toldo = () => { const g = new T.Group(); for (let i = 0; i < 6; i++) g.add(pieza(caja(0.62, 0.08, 1.3), mat(i % 2 ? 'hueso' : 'rojo'), -1.55 + i * 0.62, 1.55, 0, 0.35, 0, 0)); for (const x of [-1.9, 1.9]) g.add(pieza(cil(0.06, 1.6, 6), mat('madera'), x, 0.8, 0.5)); return g; };
function coliseo() { // a lo lejos: muro con arcos y el borde de oro
  const g = new T.Group();
  g.add(pieza(aro(2, 1.6, 1.6, 0.5), mat('lila'))); g.add(pieza(aro(2.08, 1.6, 0.2, 0.52), mat('oro'), 0, 1.6, 0));
  const piso = pieza(cil(1.6, 0.6, 28), mat('arena'), 0, 0.3, 0); piso.scale.z = 0.5; g.add(piso);
  for (let i = 0; i < 7; i++) { const t = -0.9 + i * 0.3, x = Math.sin(t) * 2.01, z = Math.cos(t) * 1.005; for (const y of [0.45, 1.15]) g.add(pieza(caja(0.26, 0.42, 0.05), mat('noche'), x, y, z, 0, t, 0)); }
  return g;
}
const patio = () => { const g = new T.Group(); g.add(pieza(caja(9.6, 0.2, 2.6), mat('patio'), 0, 0.1, 0)); return g; };
const poste = n => { const g = new T.Group(), h = 0.9 + n * 0.3, r = 0.2 + n * 0.04; g.add(pieza(cil(r, h, 10), mat('madera'), 0, h / 2, 0)); g.add(pieza(cil(r + 0.1, 0.22, 10), mat('rojo'), 0, h + 0.1, 0)); return g; };
const sandias = n => { const g = new T.Group(); for (let i = 0; i <= n; i++) g.add(pieza(new T.SphereGeometry(0.3, 12, 9), mat('sandia'), (i % 3) * 0.62 - 0.62, 0.3 + (i / 3 | 0) * 0.52, (i / 3 | 0) * -0.2, 0, 0, 0, [1, 0.88, 1])); return g; };
const roca = n => { const k = 0.45 + n * 0.12; return pieza(new T.DodecahedronGeometry(1, 0), mat('piedra'), 0, k * 0.7, 0, 0.3, 0.5, 0, [k * 1.2, k * 0.8, k]); };
const tambor = n => { const g = new T.Group(), r = 0.38 + n * 0.06, h = 0.6 + n * 0.12; g.add(pieza(cil(r, h, 14), mat('rojo'), 0, h / 2, 0)); for (const y of [0.1, h - 0.1]) g.add(pieza(cil(r + 0.03, 0.1, 14), mat('oro'), 0, y, 0)); return g; };
const escombros = () => { const g = new T.Group(); g.add(pieza(new T.DodecahedronGeometry(0.35, 0), mat('lila'), -0.5, 0.2, 0, 0.4, 0.2, 0, [1.3, 0.6, 1])); g.add(pieza(caja(0.6, 0.3, 0.4), mat('piedra'), 0.3, 0.15, 0.1, 0, 0.5, 0)); g.add(pieza(new T.DodecahedronGeometry(0.25, 0), mat('violeta'), 0.65, 0.14, -0.25, 0, 0, 0, [1, 0.6, 1])); return g; };

// Qué se saca: nombre → modelo. El nombre lo usa web/ludus.js.
export function modelos() {
  const m = { armeria: armeria(), enfermeria: enfermeria(), taller: taller(), puestos: puestos(), toldo: toldo(), coliseo: coliseo(), patio: patio(), escombros: escombros() };
  for (const e of ['agua', 'tierra', 'aire']) { m[`casa-${e}`] = casa(e); for (const c of [0, 1]) m[`barracas-${e}-${c}`] = barracas(e, c); }
  for (const c of [0, 1]) m[`entrenadores-${c}`] = entrenadores(c);
  for (let n = 1; n <= 5; n++) Object.assign(m, { [`puerta-${n}`]: puerta(n), [`poste-${n}`]: poste(n), [`sandias-${n}`]: sandias(n), [`roca-${n}`]: roca(n), [`tambor-${n}`]: tambor(n) });
  for (let n = 1; n <= 3; n++) m[`arena-${n}`] = arena(n);
  return m;
}

// Saca cada modelo con la misma cámara y la misma escala (PX píxeles por unidad), recorta lo vacío y lo acomoda en una hoja.
export const PX = 64;
export async function hoja(render) {
  const W = 1024, H = 640, cam = new T.OrthographicCamera(-W / 2 / PX, W / 2 / PX, H / 2 / PX, -H / 2 / PX, 0.1, 100), giro = -0.32, alto = 0.5;
  cam.position.set(Math.sin(giro) * 30 * Math.cos(alto), 30 * Math.sin(alto), Math.cos(giro) * 30 * Math.cos(alto)); cam.lookAt(0, 0, 0); cam.position.y += 1.6; cam.updateMatrixWorld();
  render.setSize(W, H, false); const destino = new T.WebGLRenderTarget(W, H, { samples: 4 }); destino.texture.encoding = T.sRGBEncoding; const px = document.createElement('canvas'); px.width = W; px.height = H; const x = px.getContext('2d', { willReadFrequently: true });
  const piezas = [];
  for (const [nombre, modelo] of Object.entries(modelos())) {
    const e = new T.Scene(), l = new T.DirectionalLight('#fff', 1); l.position.set(-5, 9, 7); e.add(l, new T.AmbientLight('#fff', 0.05), modelo);
    // Se dibuja en un lienzo aparte y se lee de ahí: leer el lienzo de la página puede traer un cuadro viejo.
    render.setRenderTarget(destino); render.setClearColor(0x000000, 0); render.clear(); render.render(e, cam); render.setRenderTarget(null);
    const buf = new Uint8Array(W * H * 4), img = x.createImageData(W, H); render.readRenderTargetPixels(destino, 0, 0, W, H, buf);
    for (let j = 0; j < H; j++) img.data.set(buf.subarray((H - 1 - j) * W * 4, (H - j) * W * 4), j * W * 4); x.putImageData(img, 0, 0); const A = img.data;
    let a = W, z = 0, t = H, u = 0; for (let j = 0; j < H; j++) for (let q = 0; q < W; q++) if (A[(j * W + q) * 4 + 3] > 8) { if (q < a) a = q; if (q > z) z = q; if (j < t) t = j; if (j > u) u = j; }
    const o = new T.Vector3(0, 0, 0).project(cam), ox = (o.x + 1) / 2 * W, oy = (1 - o.y) / 2 * H; // dónde cae el pie
    a -= 2; t -= 2; z += 2; u += 2; const c = document.createElement('canvas'); c.width = z - a; c.height = u - t; c.getContext('2d').putImageData(x.getImageData(a, t, c.width, c.height), 0, 0); // copia: drawImage entre lienzos puede quedar para después
    piezas.push({ nombre, c, ax: Math.round(ox - a), ay: Math.round(oy - t) });
  }
  // Estantes: de la más alta a la más baja.
  piezas.sort((p, q) => q.c.height - p.c.height); const ANCHO = 2048; let xx = 0, yy = 0, fila = 0; const mapa = {};
  for (const p of piezas) { if (xx + p.c.width > ANCHO) { xx = 0; yy += fila + 2; fila = 0; } p.x = xx; p.y = yy; xx += p.c.width + 2; fila = Math.max(fila, p.c.height); }
  const hojaC = document.createElement('canvas'); hojaC.width = ANCHO; hojaC.height = yy + fila; const h = hojaC.getContext('2d');
  for (const p of piezas) { h.drawImage(p.c, p.x, p.y); mapa[p.nombre] = [p.x, p.y, p.c.width, p.c.height, p.ax, p.ay]; }
  return { imagen: hojaC.toDataURL('image/webp', 0.9), mapa, ancho: ANCHO, alto: hojaC.height, px: PX };
}
