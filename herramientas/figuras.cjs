// Saca los retratos de las bestias y los novatos a partir de los modelos 3D: `node herramientas/figuras.cjs` (necesita Playwright).
// Por clase salen dos WebP con fondo transparente en web/: bestia-X-rojo.webp y bestia-X-azul.webp.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const p = q.url === '/three.js' ? '/node_modules/three/build/three.min.js' : q.url; if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end('<canvas></canvas><script src="/three.js"></script>'); } try { r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(R + p)); } catch { r.statusCode = 404; r.end(); } }).listen(4555);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.error(e)); await p.goto('http://localhost:4555/');
  const out = await p.evaluate(async () => {
    const { Bestia, T, res, grosor } = await import('/web/bestias.js'), { CLASES } = await import('/comun/clases.js'), W = 560, H = 660, sal = {};
    const r = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; res.value.set(W, H); grosor.value = 2.5;
    const px = document.createElement('canvas'); px.width = W; px.height = H; const x = px.getContext('2d', { willReadFrequently: true });
    for (const k in CLASES) for (const i of [0, 1]) {
      const e = new T.Scene(), l = new T.DirectionalLight('#fff', 1), giro = !i ? 0.5 : ['pulpo', 'avispa'].includes(k) ? 0.1 : -0.5, /* el asta cruzada achica la figura */ g = { clase: k, x: 0, y: 0, fx: Math.sin(giro), fy: Math.cos(giro), est: 'libre', te: 0, heridas: [], aire: 100, puntos: 0, armadura: 1, red: 0 }, m = new Bestia(g, i);
      l.position.set(-5, 8, 5); l.castShadow = true; Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = 0.03; e.add(l, m.raiz); m.ang = giro; for (let q = 0; q < 24; q++) { m.mover(g, 0.05, 1, null); m.tras(g, 0.05); }
      // Encuadre: acerca hasta que la figura casi toca el borde.
      const cam = new T.PerspectiveCamera(20, W / H, 1, 60), c = new T.Vector3(0, 1.2, 0), der = new T.Vector3(), arr = new T.Vector3(); let d = 14;
      const foto = () => { cam.position.set(c.x + d * 0.12, c.y + d * 0.45, c.z + d * 0.88); cam.lookAt(c); cam.updateMatrixWorld(); r.setClearAlpha(0); r.render(e, cam); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, W, H).data; };
      for (let v = 0; v < 6; v++) { const A = foto(); let a = W, z = 0, t = H, u = 0; for (let j = 0; j < H; j += 2) for (let q = 0; q < W; q += 2) if (A[(j * W + q) * 4 + 3] > 40) { a = Math.min(a, q); z = Math.max(z, q); t = Math.min(t, j); u = Math.max(u, j); } const mpp = 2 * d * Math.tan(Math.PI / 18) / H; cam.matrixWorld.extractBasis(der, arr, new T.Vector3()); c.addScaledVector(der, ((a + z) / 2 - W / 2) * mpp).addScaledVector(arr, -((t + u) / 2 - H / 2) * mpp); d *= Math.max((z - a) / W, (u - t) / H) / 0.95; }
      foto(); sal[`${k}-${i ? 'azul' : 'rojo'}`] = px.toDataURL('image/webp', 0.86);
    }
    return sal;
  });
  for (const [k, d] of Object.entries(out)) fs.writeFileSync(`${R}/web/bestia-${k}.webp`, Buffer.from(d.split(',')[1], 'base64'));
  await b.close(); srv.close();
})();
