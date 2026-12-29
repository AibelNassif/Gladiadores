// HTTP: archivos, sesión y API. Sin dependencias.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { AMBIENTES } from '../comun/clases.js';
import { ErrorJuego } from './juego.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)), derivar = promisify(scrypt), DIAS = 30;
const TIPOS = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp', jpg: 'image/jpeg' }, sha = t => createHash('sha256').update(t).digest('hex');
const mal = (t, c = 400) => Object.assign(new ErrorJuego(t), { codigo: c });

async function cifrar(clave) { const sal = randomBytes(16); return `${sal.toString('hex')}:${(await derivar(clave, sal, 32)).toString('hex')}`; }
async function coincide(clave, guardada) { const [s, h] = (guardada ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`).split(':'); return timingSafeEqual(await derivar(clave, Buffer.from(s, 'hex'), 32), Buffer.from(h, 'hex')) && !!guardada; }

async function cuerpo(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw mal('Se espera JSON.', 415); // también frena formularios de otros sitios
  let t = ''; for await (const c of req) { t += c; if (t.length > 10000) throw mal('Demasiado largo.', 413); }
  let o; try { o = JSON.parse(t); } catch { throw mal('JSON inválido.'); } if (!o || typeof o !== 'object') throw mal('JSON inválido.'); return o;
}

export function crearServidor(juego, { https = false } = {}) {
  const intentos = new Map(); setInterval(() => intentos.clear(), 60000).unref();
  const quien = req => { const t = /(?:^|; )sesion=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1]; return t ? juego.uno('SELECT ludus_id FROM sesiones WHERE token = ? AND vence > ?', sha(t), Date.now())?.ludus_id : undefined; };
  const galleta = (res, t, edad) => res.setHeader('set-cookie', `sesion=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${edad}${https ? '; Secure' : ''}`);
  const abrir = (res, id) => { const t = randomBytes(32).toString('base64url'); juego.hacer('INSERT INTO sesiones VALUES (?,?,?)', sha(t), id, Date.now() + DIAS * 864e5); galleta(res, t, DIAS * 86400); };
  const json = (res, o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };

  async function api(req, res, ruta) {
    const POST = req.method === 'POST';
    if (POST && (ruta === 'registro' || ruta === 'entrar')) {
      const ip = req.socket.remoteAddress, n = (intentos.get(ip) ?? 0) + 1; intentos.set(ip, n); if (n > 20) throw mal('Demasiados intentos. Probá en un minuto.', 429);
      const { nombre, clave, elemento } = await cuerpo(req); if (typeof nombre !== 'string' || typeof clave !== 'string') throw mal('Falta el nombre o la clave.'); const nom = nombre.trim();
      if (ruta === 'registro') {
        if (!/^[\p{L}\p{N} '.-]{3,24}$/u.test(nom)) throw mal('El nombre lleva de 3 a 24 letras o números.'); if (clave.length < 8 || clave.length > 200) throw mal('La clave lleva al menos 8 caracteres.'); if (typeof elemento !== 'string' || !Object.hasOwn(AMBIENTES, elemento)) throw mal('Elegí agua, tierra o aire.');
        abrir(res, juego.registrar(nom, await cifrar(clave), elemento));
      } else { const l = juego.uno('SELECT id, clave FROM ludus WHERE nombre = ?', nom); if (clave.length > 200 || !await coincide(clave, l?.clave)) throw mal('Nombre o clave incorrectos.', 401); abrir(res, l.id); }
      return json(res, { ok: true });
    }
    if (!POST) { // mirar es libre: no hace falta cuenta
      if (ruta === 'cartelera') return json(res, juego.cartelera());
      const m = /^(envivo|repeticion|pelea)\/(\d{1,12})$/.exec(ruta), id = +m?.[2];
      if (m?.[1] === 'pelea') return json(res, juego.peleaPublica(id));
      if (m?.[1] === 'repeticion') return json(res, juego.repeticion(id));
      if (m) {
        if (!juego.vivas.has(id)) throw mal('Esa pelea no está en vivo.', 404); if (juego.lleno(id)) throw mal('La tribuna está llena.', 503);
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); return juego.mirar(id, res, quien(req));
      }
    }
    const yo = quien(req); if (!yo) throw mal('Entrá a tu ludus.', 401);
    if (POST) {
      const o = await cuerpo(req);
      if (ruta === 'salir') { juego.hacer('DELETE FROM sesiones WHERE token = ?', sha(/sesion=([\w-]+)/.exec(req.headers.cookie)[1])); galleta(res, '', 0); return json(res, { ok: true }); }
      if (!Object.hasOwn(juego.acciones, ruta)) throw mal('No existe.', 404); if (!Number.isInteger(o.id) && !['obra', 'mejorar', 'evento'].includes(ruta)) throw mal('Falta el id.');
      juego.tx(() => juego.acciones[ruta](yo, o)); return json(res, ['publico', 'voto', 'habilidad', 'esquivar', 'manual'].includes(ruta) ? { ok: true } : juego.estado(yo));
    }
    if (ruta === 'estado') return json(res, juego.estado(yo));
    throw mal('No existe.', 404);
  }
  // Vista previa del enlace en WhatsApp y redes. Nunca dice quién ganó.
  const html = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  async function paginaPelea(req, res, id) {
    let titulo = 'Pelea de gladiadores'; try { titulo = juego.peleaPublica(id).pelea.ludus.join(' contra '); } catch (e) { if (!(e instanceof ErrorJuego)) throw e; }
    const host = /^[\w.-]+(:\d+)?$/.test(req.headers.host ?? '') ? `http${https ? 's' : ''}://${req.headers.host}` : '';
    const meta = Object.entries({ title: titulo, description: 'Mirá la pelea sin cuenta. Dura menos de dos minutos.', type: 'website', image: host + '/web/tapa.jpg', url: `${host}/pelea/${id}` }).map(([k, v]) => `<meta property="og:${k}" content="${html(v)}">`).join('') + '<meta name="twitter:card" content="summary_large_image">';
    const d = (await readFile(RAIZ + 'web/index.html', 'utf8')).replace(/<title>.*?<\/title>/, () => `<title>${html(titulo)}</title>${meta}`);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); res.end(d);
  }

  return http.createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    try {
      const ruta = new URL(req.url, 'http://x').pathname; if (ruta.startsWith('/api/')) return await api(req, res, ruta.slice(5));
      const pelea = /^\/pelea\/(\d{1,12})$/.exec(ruta); if (pelea) return await paginaPelea(req, res, +pelea[1]);
      const f = ruta === '/' ? 'web/index.html' : ruta === '/laboratorio' ? 'web/laboratorio.html' : ruta === '/three.js' ? 'node_modules/three/build/three.min.js' : /^\/(web|comun)\/[\w-]+\.(js|css|html|webp|jpg)$/.test(ruta) ? ruta.slice(1) : null; if (!f) throw mal('No existe.', 404);
      const d = await readFile(RAIZ + f).catch(() => { throw mal('No existe.', 404); }); const ext = f.split('.').pop(); res.writeHead(200, { 'content-type': TIPOS[ext] + (['webp', 'jpg'].includes(ext) ? '' : '; charset=utf-8'), 'cache-control': f.startsWith('node_modules') || ['webp', 'jpg'].includes(ext) ? 'max-age=86400' : 'no-cache' }); res.end(d);
    } catch (e) { if (!(e instanceof ErrorJuego)) console.error(e); if (res.headersSent) return res.end(); json(res, { error: e instanceof ErrorJuego ? e.message : 'Algo falló en el servidor.' }, e.codigo ?? (e instanceof ErrorJuego ? 400 : 500)); }
  });
}
