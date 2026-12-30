// Retrato de cada gladiador, con su aspecto propio, sacado del mismo modelo 3D que pelea.
// Mientras se arma se ve el dibujo de la clase (web/bestia-*.webp). Se hace uno por vez y queda guardado en la memoria.
import { Bestia, T, res, grosor, sombraU } from './bestias.js';

const W = 280, H = 330, hechos = new Map(), encuadres = new Map(), cola = [];
let r = null, px = null, x = null, andando = false;

function armar(clase, color, asp, especie = clase) {
  if (!r) {
    r = new T.WebGLRenderer({ canvas: document.createElement('canvas'), alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true;
    px = document.createElement('canvas'); px.width = W; px.height = H; x = px.getContext('2d', { willReadFrequently: true });
  }
  const i = color === 'azul' ? 1 : 0, antes = [res.value.clone(), grosor.value, sombraU.value.clone()]; res.value.set(W, H); grosor.value = 1.5; sombraU.value.set('#5a3f9e');
  const e = new T.Scene(), l = new T.DirectionalLight('#fff', 1), giro = !i ? 0.5 : ['pulpo', 'avispa'].includes(clase) ? 0.1 : -0.5, g = { clase, especie, x: 0, y: 0, fx: Math.sin(giro), fy: Math.cos(giro), est: 'libre', te: 0, heridas: [], aire: 100, puntos: 0, armadura: 1, red: 0 }, m = new Bestia(g, i, asp);
  l.position.set(-5, 8, 5); l.castShadow = true; Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); l.shadow.mapSize.set(512, 512); l.shadow.normalBias = 0.03; e.add(l, m.raiz); m.ang = giro; for (let q = 0; q < 24; q++) { m.mover(g, 0.05, 1, null); m.tras(g, 0.05); }
  const cam = new T.PerspectiveCamera(20, W / H, 1, 60), foto = (c, d) => { cam.position.set(c.x + d * 0.12, c.y + d * 0.45, c.z + d * 0.88); cam.lookAt(c); cam.updateMatrixWorld(); r.setClearAlpha(0); r.render(e, cam); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, W, H).data; };
  // El encuadre depende de la clase y el bando, no del aspecto: se calcula una vez (como en herramientas/figuras.cjs).
  const k = `${especie}-${clase}-${i}`; let en = encuadres.get(k);
  if (!en) {
    const c = new T.Vector3(0, 1.2, 0), der = new T.Vector3(), arr = new T.Vector3(); let d = 14;
    for (let v = 0; v < 6; v++) { const A = foto(c, d); let a = W, z = 0, t = H, u = 0; for (let j = 0; j < H; j += 2) for (let q = 0; q < W; q += 2) if (A[(j * W + q) * 4 + 3] > 40) { a = Math.min(a, q); z = Math.max(z, q); t = Math.min(t, j); u = Math.max(u, j); } if (z <= a) break; const mpp = 2 * d * Math.tan(Math.PI / 18) / H; cam.matrixWorld.extractBasis(der, arr, new T.Vector3()); c.addScaledVector(der, ((a + z) / 2 - W / 2) * mpp).addScaledVector(arr, -((t + u) / 2 - H / 2) * mpp); d *= Math.max((z - a) / W, (u - t) / H) / 0.95; }
    encuadres.set(k, en = [c, d]);
  }
  foto(...en); const url = px.toDataURL('image/webp', 0.86);
  m.raiz.traverse(o => { o.geometry?.dispose(); if (o.material && !o.material.isShaderMaterial) o.material.dispose(); }); l.shadow.map?.dispose();
  res.value.copy(antes[0]); grosor.value = antes[1]; sombraU.value.copy(antes[2]); return url;
}

// Promesa con la dirección de la imagen. asp: el número de aspecto del gladiador.
export function retrato(clase, color, asp, especie = clase) {
  const k = `${especie}-${clase}-${color}-${asp}`; if (hechos.has(k)) return hechos.get(k);
  const p = new Promise(ok => cola.push(() => { try { ok(armar(clase, color, asp, especie)); } catch (e) { console.error(e); ok(null); } })); hechos.set(k, p); seguir(); return p;
}
const espera = window.requestIdleCallback ?? (f => setTimeout(f, 30));
function seguir() { if (andando || !cola.length) return; andando = true; espera(() => { cola.shift()(); andando = false; seguir(); }); }

// Cambia los dibujos de clase por retratos propios: toda <img class="fig" data-asp> que aparezca en la página.
export function retratarSolo(raiz = document.body) {
  const mira = n => { for (const img of n.querySelectorAll?.('img.fig[data-asp]:not([data-listo])') ?? []) { img.dataset.listo = 1; retrato(img.dataset.clase, img.dataset.color, +img.dataset.asp, img.dataset.especie || img.dataset.clase).then(u => { if (u) img.src = u; }); } };
  mira(raiz); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('img.fig[data-asp]')) mira(n.parentNode); else mira(n); } }).observe(raiz, { childList: true, subtree: true });
}
