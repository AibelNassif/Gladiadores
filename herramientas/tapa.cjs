// Genera web/tapa.jpg, la imagen que aparece al compartir un enlace. Uso: con el servidor prendido, `node herramientas/tapa.cjs [url]`.
const { chromium } = require('playwright'), U = process.argv[2] || 'http://localhost:3000';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(U + '/laboratorio');
  const fig = (c, x) => `<img src="/web/bestia-${c}.webp" style="position:absolute;bottom:-26px;height:${x[1]}px;left:${x[0]}px">`;
  await p.setContent(`<base href="${U}/"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&display=block">
    <body style="background:radial-gradient(circle at 50% 118%,#ffd683 0 62%,#22123a 62% 63.4%,#ffc02e 63.4% 65%,#22123a 65% 65.8%,#4c217f 65.8%);margin:0;width:1200px;height:630px;overflow:hidden;position:relative">${fig('pulpo-rojo', [40, 420])}${fig('tatu-rojo', [262, 400])}${fig('avispa-azul', [560, 430])}${fig('toro-azul', [812, 440])}<h1 style="position:absolute;inset:26px 0 auto;text-align:center;margin:0;font:400 158px/1 'Dela Gothic One';color:#fff0cf;-webkit-text-stroke:18px #22123a;paint-order:stroke fill">Gladiadores</h1></body>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: __dirname + '/../web/tapa.jpg', type: 'jpeg', quality: 82 }); await b.close();
})();
