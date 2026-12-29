// Genera web/tapa.jpg, la imagen que aparece al compartir un enlace. Uso: con el servidor prendido, `node herramientas/tapa.cjs [url]`.
const { chromium } = require('playwright'), U = process.argv[2] || 'http://localhost:3000';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(U + '/laboratorio');
  const fig = (c, color, x) => `<i class="fig ${color}" style="width:430px;flex:none;${x};--m:url(/web/fig-${c}-m.webp);--t:url(/web/fig-${c}.webp)"></i>`;
  await p.setContent(`<base href="${U}/"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Truculenta:opsz,wdth,wght@12..72,75..125,900&display=block"><link rel="stylesheet" href="/web/estilo.css"><link rel="stylesheet" href="/web/app.css">
    <body style="background:var(--amarillo);margin:0;width:1200px;height:630px;overflow:hidden;text-align:center"><h1 style="font:900 236px/.86 var(--tit);font-stretch:77%;margin:26px 0 0">Gladiadores</h1><div style="display:flex;justify-content:center;gap:90px;margin-top:10px">${fig('retiarius', 'rojo', '')}${fig('murmillo', 'azul', 'transform:scaleX(-1)')}</div></body>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: __dirname + '/../web/tapa.jpg', type: 'jpeg', quality: 82 }); await b.close();
})();
