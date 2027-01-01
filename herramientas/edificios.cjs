// Saca los edificios del ludus en 3D: `node herramientas/edificios.cjs` (necesita Playwright, como figuras.cjs).
// Deja en web/ una sola hoja, ludus-edificios.webp, y ludus-mapa.js con dónde está cada edificio en la hoja y dónde cae su pie.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end('<canvas></canvas><script src="/node_modules/three/build/three.min.js"></script>'); } try { r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(R + p)); } catch { r.statusCode = 404; r.end(); } }).listen(4556);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.error(e)); await p.goto('http://localhost:4556/');
  const h = await p.evaluate(async () => {
    const { T, res, grosor } = await import('/web/bestias.js'), { hoja } = await import('/herramientas/edificios.js');
    const r = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), alpha: true, antialias: true }); r.outputEncoding = T.sRGBEncoding; res.value.set(1024, 640); grosor.value = 2.2;
    return hoja(r);
  });
  fs.writeFileSync(`${R}/web/ludus-edificios.webp`, Buffer.from(h.imagen.split(',')[1], 'base64'));
  fs.writeFileSync(`${R}/web/ludus-mapa.js`, mapa(h));
  await b.close(); srv.close();
})();
function mapa(h) {
  return `// Lo escribe herramientas/edificios.cjs. Cada edificio: [x, y, ancho, alto, pie x, pie y] en la hoja ludus-edificios.webp, a ${h.px} px por unidad.\nexport const HOJA = { ancho: ${h.ancho}, alto: ${h.alto}, px: ${h.px} };\nexport const MAPA = {\n${Object.entries(h.mapa).sort().map(([k, v]) => `  '${k}': [${v.join(', ')}],`).join('\n')}\n};\n`;
}
