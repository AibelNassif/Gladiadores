// HTTP: archivos, sesión y API. Sin dependencias.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { gzip, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { AMBIENTES } from '../comun/clases.js';
import { ErrorJuego } from './juego.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)), derivar = promisify(scrypt), DIAS = 30, DIAS_INVITADO = 2, INVITADOS_HORA = 3, INVITADOS_DIA = 300; // un invitado que no vuelve en 2 días libera su lugar
const TIPOS = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' }, sha = t => createHash('sha256').update(t).digest('hex');
const mal = (t, c = 400) => Object.assign(new ErrorJuego(t), { codigo: c });

async function cifrar(clave) { const sal = randomBytes(16); return `${sal.toString('hex')}:${(await derivar(clave, sal, 32)).toString('hex')}`; }
async function coincide(clave, guardada) { const [s, h] = (guardada ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`).split(':'); return timingSafeEqual(await derivar(clave, Buffer.from(s, 'hex'), 32), Buffer.from(h, 'hex')) && !!guardada; }

async function cuerpo(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw mal('Se espera JSON.', 415); // también frena formularios de otros sitios
  let t = ''; for await (const c of req) { t += c; if (t.length > 10000) throw mal('Demasiado largo.', 413); }
  let o; try { o = JSON.parse(t); } catch { throw mal('JSON inválido.'); } if (!o || typeof o !== 'object') throw mal('JSON inválido.'); return o;
}

// google: lo que devuelve crearGoogle. Si está, reemplaza a nombre y clave. Como invitado se puede siempre.
// ipReal: encabezado donde el proxy pone la dirección de cada persona, en minúsculas.
// monitor: clave del monitor. Se entra una vez con /monitor?clave=... y queda una galleta; sin clave, esa página no existe.
export function crearServidor(juego, { https = false, google = null, ipReal = '', monitor = '' } = {}) {
  const altas = new Map(); // quien ya entró con Google y todavía no eligió nombre ni elemento
  const leer = (req, n) => new RegExp(`(?:^|; )${n}=([\\w.-]+)`).exec(req.headers.cookie ?? '')?.[1], poner = (n, t, edad) => `${n}=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${edad}${https ? '; Secure' : ''}`;
  const alta = req => { const a = altas.get(leer(req, 'alta')); return a?.vence > Date.now() ? a.cuenta : null; };
  const reloj = () => juego.ahora?.() ?? Date.now(); // las sesiones van con el reloj del juego, que es el que las borra al cerrar el día
  { const v = reloj() + DIAS_INVITADO * 864e5; juego.hacer("UPDATE sesiones SET vence = ? WHERE vence > ? AND ludus_id IN (SELECT id FROM ludus WHERE clave LIKE 'invitado:%')", v, v); } // las de invitado de antes duraban 30 días
  const intentos = new Map(); setInterval(() => intentos.clear(), 60000).unref();
  const ipDe = req => ipReal && String(req.headers[ipReal] ?? '').split(',').pop().trim() || req.socket.remoteAddress; // la última es la que puso el proxy; las de antes las puede inventar cualquiera
  const mirando = new Map(), POR_IP = 3; // conexiones en vivo por pelea y por IP: si no, uno solo llena la tribuna
  const invitados = new Map(); let invitadosHoy = 0; setInterval(() => invitados.clear(), 36e5).unref(); setInterval(() => { invitadosHoy = 0; }, 864e5).unref(); // cada invitado ocupa un ludus: pocos por hora y un tope por día
  const quien = req => { const t = leer(req, 'sesion'); return t ? juego.uno('SELECT ludus_id FROM sesiones WHERE token = ? AND vence > ?', sha(t), reloj())?.ludus_id : undefined; };
  const galleta = (res, t, edad) => res.setHeader('set-cookie', poner('sesion', t, edad));
  const abrir = (res, id, dias = DIAS) => { const t = randomBytes(32).toString('base64url'); juego.hacer('INSERT INTO sesiones VALUES (?,?,?)', sha(t), id, reloj() + dias * 864e5); galleta(res, t, dias * 86400); };
  const comprime = res => /\bgzip\b/.test(res.req.headers['accept-encoding'] ?? '');
  const json = (res, o, c = 200) => { const t = JSON.stringify(o), z = t.length > 2000 && comprime(res); res.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(z && { 'content-encoding': 'gzip' }) }); res.end(z ? gzipSync(t) : t); };
  // Archivos: comprimidos una sola vez, y si el navegador ya tiene esa versión no se mandan de nuevo (las imágenes también se revalidan: si se repinta un ícono con el mismo nombre, se ve enseguida).
  const listos = new Map();
  async function archivo(req, res, f) {
    const s = await stat(RAIZ + f).catch(() => { throw mal('No existe.', 404); }), ext = f.split('.').pop(), foto = ['webp', 'jpg', 'png'].includes(ext), marca = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`;
    const h = { 'content-type': TIPOS[ext] + (foto ? '' : '; charset=utf-8'), 'cache-control': f.startsWith('node_modules') ? 'max-age=86400' : 'no-cache', etag: marca, vary: 'accept-encoding' };
    if (req.headers['if-none-match'] === marca) { res.writeHead(304, h); return res.end(); }
    if (foto || !comprime(res)) { const d = await readFile(RAIZ + f); res.writeHead(200, h); return res.end(d); }
    if (listos.get(f)?.marca !== marca) listos.set(f, { marca, d: await promisify(gzip)(await readFile(RAIZ + f)) });
    res.writeHead(200, { ...h, 'content-encoding': 'gzip' }); res.end(listos.get(f).d);
  }

  function datosLudus(nombre, elemento) {
    const nom = typeof nombre === 'string' ? nombre.trim() : ''; if (!/^[\p{L}\p{N} '.-]{3,24}$/u.test(nom)) throw mal('El nombre lleva de 3 a 24 letras o números.');
    if (typeof elemento !== 'string' || !Object.hasOwn(AMBIENTES, elemento)) throw mal('Elegí agua, tierra o aire.'); return nom;
  }
  // Ida y vuelta de Google. La primera vez falta elegir nombre y elemento: eso queda pendiente 30 minutos.
  async function conGoogle(req, res, vuelta) {
    const ir = (a, ...g) => { res.writeHead(302, { location: a, 'set-cookie': g, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(); };
    if (!vuelta) { const { url, galleta: g } = google.ida(); return ir(url, poner('ida', g, 600)); }
    const q = new URL(req.url, 'http://x').searchParams, fuera = poner('ida', '', 0); if (q.get('error')) return ir('/#ingreso-cancelado', fuera);
    let cuenta; try { cuenta = await google.cuenta({ galleta: leer(req, 'ida'), estado: q.get('state'), codigo: q.get('code') }); } catch (e) { console.error('No se pudo entrar con Google:', e.message); return ir('/#ingreso-fallo', fuera); }
    const t = randomBytes(32).toString('base64url'), id = juego.uno('SELECT id FROM ludus WHERE clave = ?', cuenta)?.id, yo = quien(req);
    if (yo && juego.invitado(yo)) { if (id) return ir('/#cuenta-ocupada', fuera); juego.hacer('UPDATE ludus SET clave = ? WHERE id = ?', cuenta, yo); return ir('/#progreso-guardado', fuera); } // el invitado conserva su ludus
    if (id) { juego.hacer('INSERT INTO sesiones VALUES (?,?,?)', sha(t), id, reloj() + DIAS * 864e5); return ir('/', fuera, poner('sesion', t, DIAS * 86400)); }
    for (const [k, a] of altas) if (a.vence < Date.now()) altas.delete(k); altas.set(t, { cuenta, vence: Date.now() + 18e5 }); ir('/', fuera, poner('alta', t, 1800));
  }

  async function api(req, res, ruta) {
    const POST = req.method === 'POST';
    if (POST && (ruta === 'registro' || ruta === 'entrar')) {
      const { nombre, clave, elemento, invitado } = await cuerpo(req), nuevo = ruta === 'registro';
      if (google && !nuevo) throw mal('Se entra con Google.');
      if (google && !invitado) {
        const cuenta = alta(req); if (!cuenta) throw mal('Volvé a entrar con Google.', 401);
        const nom = datosLudus(nombre, elemento), id = juego.uno('SELECT id FROM ludus WHERE clave = ?', cuenta)?.id ?? juego.registrar(nom, cuenta, elemento);
        altas.delete(leer(req, 'alta')); abrir(res, id); return json(res, { ok: true });
      }
      const ip = ipDe(req), n = (intentos.get(ip) ?? 0) + 1; intentos.set(ip, n); if (n > 20) throw mal('Demasiados intentos. Probá en un minuto.', 429);
      if (nuevo && invitado) {
        const k = invitados.get(ip) ?? 0; if (k >= INVITADOS_HORA || invitadosHoy >= INVITADOS_DIA) throw mal('Ya se abrieron muchos ludus de invitado. Probá más tarde o entrá con Google.', 429);
        const id = juego.registrar(datosLudus(nombre, elemento), 'invitado:' + randomBytes(32).toString('hex'), elemento); invitados.set(ip, k + 1); invitadosHoy++; abrir(res, id, DIAS_INVITADO); return json(res, { ok: true });
      }
      if (typeof nombre !== 'string' || typeof clave !== 'string') throw mal('Falta el nombre o la clave.');
      if (nuevo) {
        const nom = datosLudus(nombre, elemento); if (clave.length < 8 || clave.length > 200) throw mal('La clave lleva al menos 8 caracteres.');
        abrir(res, juego.registrar(nom, await cifrar(clave), elemento));
      } else { const l = juego.uno('SELECT id, clave FROM ludus WHERE nombre = ?', nombre.trim()); if (clave.length > 200 || !await coincide(clave, l?.clave)) throw mal('Nombre o clave incorrectos.', 401); abrir(res, l.id); }
      return json(res, { ok: true });
    }
    if (!POST) { // mirar es libre: no hace falta cuenta
      if (ruta === 'ingreso') return json(res, { google: !!google, alta: !!(google && alta(req)) });
      if (ruta === 'cartelera') return json(res, juego.cartelera());
      const m = /^(envivo|repeticion|pelea)\/(\d{1,12})$/.exec(ruta), id = +m?.[2];
      if (m?.[1] === 'pelea') return json(res, juego.peleaPublica(id));
      if (m?.[1] === 'repeticion') return json(res, juego.repeticion(id, quien(req)));
      if (m) {
        if (!juego.vivas.has(id)) throw mal('Esa pelea no está en vivo.', 404); if (juego.lleno(id, quien(req))) throw mal('La tribuna está llena.', 503);
        const k = id + '|' + ipDe(req), n = mirando.get(k) ?? 0; if (n >= POR_IP) throw mal('Ya estás mirando esta pelea en otras pestañas.', 429);
        mirando.set(k, n + 1); res.on('close', () => { const x = (mirando.get(k) ?? 1) - 1; x > 0 ? mirando.set(k, x) : mirando.delete(k); });
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); return juego.mirar(id, res, quien(req));
      }
    }
    const yo = quien(req); if (!yo) throw mal('Entrá a tu ludus.', 401);
    if (POST) {
      const o = await cuerpo(req);
      if (ruta === 'salir') { juego.hacer('DELETE FROM sesiones WHERE token = ?', sha(leer(req, 'sesion'))); if (juego.invitado(yo)) juego.liberar(yo); galleta(res, '', 0); return json(res, { ok: true }); }
      if (!Object.hasOwn(juego.acciones, ruta)) throw mal('No existe.', 404); if (!Number.isInteger(o.id) && !['obra', 'mejorar', 'evento', 'suceso', 'jefe'].includes(ruta)) throw mal('Falta el id.');
      const r = juego.tx(() => juego.acciones[ruta](yo, o)); return json(res, ['publico', 'voto', 'habilidad', 'esquivar', 'manual'].includes(ruta) ? { ok: true, ...r } : juego.estado(yo));
    }
    if (ruta === 'estado') { // quien sigue jugando no se queda afuera a los 30 días
      const t = leer(req, 'sesion'), d = juego.invitado(yo) ? DIAS_INVITADO : DIAS, v = reloj() + d * 864e5; if (juego.hacer('UPDATE sesiones SET vence = ? WHERE token = ? AND vence < ?', v, sha(t), v - 864e5).changes) galleta(res, t, d * 86400);
      return json(res, juego.estado(yo));
    }
    const rt = /^reto\/(\d{1,12})(\/tranquilo)?$/.exec(ruta); if (rt) return json(res, juego.pedirReto(yo, +rt[1], !!rt[2]));
    const pr = /^practica\/(\d{1,12})$/.exec(ruta); if (pr) return json(res, juego.practica(yo, +pr[1]));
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

  // Monitor del dueño del servidor: /monitor?clave=... Sin MONITOR_CLAVE no existe. Se recarga solo cada 15 segundos.
  const igual = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
  // La clave se usa una sola vez: se cambia por una galleta y se saca de la dirección, que queda en el historial y en los registros del proxy.
  const marcaMonitor = () => createHash('sha256').update('monitor:' + monitor).digest('hex');
  function paginaMonitor(req, res) {
    if (!monitor) throw mal('No existe.', 404); const q = new URL(req.url, 'http://x').searchParams.get('clave');
    if (q !== null) { if (!igual(q, monitor)) throw mal('No existe.', 404); res.writeHead(303, { location: '/monitor', 'set-cookie': `monitor=${marcaMonitor()}; HttpOnly; SameSite=Strict; Path=/monitor; Max-Age=43200${https ? '; Secure' : ''}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return res.end(); }
    if (!igual(leer(req, 'monitor') ?? '', marcaMonitor())) throw mal('No existe.', 404);
    const m = juego.monitor(), h = ms => new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: m.zona }), pct = (g, n) => n ? Math.round(100 * g / n) + '%' : '-';
    const DUELO = { 1: 'Duelo 1', 2: 'Duelo 2', 3: 'Final' }, estado = p => p.estado === 'terminada' ? (p.ganador ? `ganó ${html(p.ganador)}` : 'no se hizo') : { envivo: 'EN VIVO', serie: 'en curso', pendiente: 'pendiente', cancelada: 'cancelada' }[p.estado] ?? p.estado;
    const peleas = m.peleas.map(p => `<tr><td>${h(p.inicio)}</td><td>${p.tipo}${p.formato === 'duelos' ? ', duelos' : ''}</td><td><a href="/pelea/${p.id}">${html(p.ludus.join(' contra '))}</a></td><td>${estado(p)}</td></tr>${p.duelos.map(d => `<tr class="sub"><td></td><td>${DUELO[d.orden]}</td><td><a href="/pelea/${d.id}">${d.glad.map(g => g ? html(g.nombre) : '?').join(' contra ')}</a></td><td>${d.ausente ? 'sin pelear, ' : ''}${estado(d)}</td></tr>`).join('')}`).join('');
    const divs = m.divisiones.map(d => `<h2>División ${d.division}</h2><table><tr><th>Ludus</th><th>Quién</th><th>Fama</th><th>Semana</th><th>Gladiadores</th></tr>${d.ludus.map(l => `<tr><td>${html(l.nombre)}</td><td>${l.bot ? 'computadora' : '<b>jugador</b>'}</td><td>${Math.round(l.fama)}</td><td>${l.g} de ${l.pj}</td><td>${l.gladiadores.map(g => `${html(g.nombre)} (${g.clase}, maestría ${g.n.maestria}, energía ${g.energia}${g.herido ? ', herido' : ''})`).join('<br>')}</td></tr>`).join('')}</table>`).join('');
    const clases = Object.entries(m.clases).sort((a, b) => b[1].peleas - a[1].peleas).map(([c, x]) => `<tr><td>${c}</td><td>${x.peleas}</td><td>${pct(x.ganadas, x.peleas)}</td></tr>`).join('');
    const t = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="15"><meta name="robots" content="noindex"><title>Monitor de Gladiadores</title>
<style>body{font:15px/1.4 system-ui,sans-serif;margin:16px;background:#f4e9c8;color:#241433}table{border-collapse:collapse;width:100%;margin-bottom:18px}td,th{border-bottom:1px solid #c9b78a;padding:4px 6px;text-align:left;vertical-align:top}.sub td{font-size:13px;color:#5c4470}a{color:#174ab0}</style></head><body>
<h1>Monitor</h1><p>${m.hoy}, ${h(m.ahora)}. Peleas a las ${m.hora} y a las ${m.tarde}. Ludus de la computadora: ${m.bots}. Jugadores: ${m.jugadores}. En vivo ahora: ${m.enVivo.length}. Peleas terminadas esta semana: ${m.terminadasSemana}.</p>
<h2>Hoy</h2><table><tr><th>Hora</th><th>Qué</th><th>Quiénes</th><th>Cómo va</th></tr>${peleas || '<tr><td colspan="4">Hoy no hay peleas.</td></tr>'}</table>${divs}<h2>Clases esta semana</h2><table><tr><th>Clase</th><th>Peleas</th><th>Ganadas</th></tr>${clases}</table></body></html>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); res.end(t);
  }

  return http.createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    try {
      const ruta = new URL(req.url, 'http://x').pathname; if (ruta.startsWith('/api/')) return await api(req, res, ruta.slice(5));
      if (google && req.method === 'GET' && /^\/entrar\/google(\/vuelta)?$/.test(ruta)) return await conGoogle(req, res, ruta.endsWith('vuelta'));
      const pelea = /^\/pelea\/(\d{1,12})$/.exec(ruta); if (pelea) return await paginaPelea(req, res, +pelea[1]);
      if (ruta === '/monitor' && req.method === 'GET') return paginaMonitor(req, res);
      const f = ruta === '/' ? 'web/index.html' : ruta === '/laboratorio' ? 'web/laboratorio.html' : ruta === '/three.js' ? 'node_modules/three/build/three.min.js' : /^\/(web|comun)\/[\w-]+\.(js|css|html|webp|jpg|png|webmanifest)$/.test(ruta) ? ruta.slice(1) : null; if (!f) throw mal('No existe.', 404);
      return await archivo(req, res, f);
    } catch (e) { if (!(e instanceof ErrorJuego)) console.error(e); if (res.headersSent) return res.end(); json(res, { error: e instanceof ErrorJuego ? e.message : 'Algo falló en el servidor.' }, e.codigo ?? (e instanceof ErrorJuego ? 400 : 500)); }
  });
}
