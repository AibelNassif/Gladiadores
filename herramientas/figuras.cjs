// Imprime las figuras de los afiches a partir de los modelos 3D: `node herramientas/figuras.cjs` (necesita Playwright).
// Por clase salen dos WebP en web/: fig-X.webp (trama negra) y fig-X-m.webp (silueta, se usa de máscara para el color).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const p = q.url === '/three.js' ? '/node_modules/three/build/three.min.js' : q.url; if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end('<canvas></canvas><script src="/three.js"></script>'); } try { r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(R + p)); } catch { r.statusCode = 404; r.end(); } }).listen(4555);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); await p.goto('http://localhost:4555/');
  const out = await p.evaluate(async () => {
    const { Gladiador } = await import('/web/arena3d.js'), T = THREE, W = 480, H = 540, res = {};
    const POSE = { murmillo: ['prepara', 'estocada', 0.05], secutor: ['prepara', 'tajo', 0.3], retiarius: ['prepara', 'gancho', 0.3, 0.45], thraex: ['prepara', 'salto', 0.4], hoplomachus: ['prepara', 'estocada', 0.3], dimachaerus: ['recupera', 'giro', 0.9], provocator: ['prepara', 'tajo', 0.05], scissor: ['prepara', 'garfio', 0.4] };
    const r = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.outputEncoding = T.sRGBEncoding;
    for (const [clase, [est, golpe, te, giro = 0.8]] of Object.entries(POSE)) {
      const g = { nombre: '', clase, x: 0, y: 0, fx: giro, fy: Math.sqrt(1 - giro * giro), est, golpe: est === 'prepara' ? golpe : null, ult: golpe, te, heridas: [], puntos: 0, armadura: 1, aire: 100, red: 0 };
      const e = new T.Scene(), m = new Gladiador(g, 0), l = new T.DirectionalLight('#fff', 1.5); l.position.set(-3, 5, 3); e.add(m.raiz, l, new T.HemisphereLight('#fff', '#333', 0.35));
      for (let i = 0; i < 60; i++) m.mover(g, 0.03, 0.4, null); m.brillo.visible = false;
      m.raiz.updateMatrixWorld(true); const c = new T.Box3().setFromObject(m.raiz), k = c.getCenter(new T.Vector3()), cam = new T.PerspectiveCamera(24, W / H, 0.1, 50);
      // Encuadre: acerca hasta que la silueta casi toca el borde.
      const px = document.createElement('canvas'); px.width = W; px.height = H; const x = px.getContext('2d', { willReadFrequently: true }); let d = 9, cx = k.x, cy = k.y, A;
      const foto = () => { cam.position.set(cx, cy - 0.35, d); cam.lookAt(cx, cy, 0); r.setClearAlpha(0); r.render(e, cam); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, W, H).data; };
      for (let v = 0; v < 6; v++) { A = foto(); let a = W, z = 0, t = H, u = 0; for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) if (A[(j * W + i) * 4 + 3] > 40) { a = Math.min(a, i); z = Math.max(z, i); t = Math.min(t, j); u = Math.max(u, j); } const mpp = 2 * d * Math.tan(Math.PI / 15) / H; cx += ((a + z) / 2 - W / 2) * mpp; cy -= ((t + u) / 2 - H / 2) * mpp; d *= Math.max((z - a) / W, (u - t) / H) / 0.95; }
      A = foto(); const tr = x.createImageData(W, H), si = x.createImageData(W, H), P = 4.7;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, al = A[o + 3]; si.data[o + 3] = al; if (al < 60) continue;
        const L = (A[o] * 0.35 + A[o + 1] * 0.5 + A[o + 2] * 0.15) / 255, U = (i + j) / P, V = (i - j) / P, s = 0.5 + 0.25 * (Math.cos(U * Math.PI) + Math.cos(V * Math.PI)); let bo = false; for (const [q, w] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const h = ((j + w) * W + i + q) * 4; if ((A[h + 3] ?? 0) < 60) bo = true; }
        const v = Math.max(0, Math.min(1, (L - 0.1) * 1.75)); tr.data[o + 3] = bo ? 255 : Math.max(0, Math.min(255, (s * 0.92 + 0.04 - v) * 900)); }
      x.putImageData(tr, 0, 0); const u1 = px.toDataURL('image/webp', 0.75); x.putImageData(si, 0, 0); res[clase] = [u1, px.toDataURL('image/webp', 0.75)];
    }
    return res;
  });
  for (const [k, [a, m]] of Object.entries(out)) { fs.writeFileSync(`${R}/web/fig-${k}.webp`, Buffer.from(a.split(',')[1], 'base64')); fs.writeFileSync(`${R}/web/fig-${k}-m.webp`, Buffer.from(m.split(',')[1], 'base64')); }
  await b.close(); srv.close();
})();
