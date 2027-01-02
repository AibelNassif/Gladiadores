// Pantallas del ludus. Habla con la API; las reglas están en el servidor.
import { CLASES, ESPECIES, BESTIAS, AMBIENTES, DOMINIO, MAX_DOMINIO, dominioDe, nombreDe, especieDe, TACTICAS, STATS, ESTILOS, NIVELES_HAB, GRADUA, SUBE, ambienteDe, estiloDe, aguanteDe, nivelDe, puntosDe, interno, novatoDe, bestiasDe, opcionesDe, requisitos, cumple, rangoDe, basicasDe, basicasPorVenir } from '/comun/clases.js';
import { CONFIG, crearCombate, avanzar, aplicar, explicar, foto, juezDe } from '/comun/combate.js';
import { Vista, icono, botonesTribuna, botonesHabilidad } from './vista.js';
import { Coliseo } from './coliseo.js';
import { JUEGOS, areaDe, elogio } from '/comun/entreno.js';
import { paginar } from './hojas.js';
import { jugar } from './entreno.js';
import { alVer, ficha, iconoEstado, pideTexto, pistaHab } from './pista.js';
import { retratarSolo } from './retrato.js';
import { escena, encuadre, EDIFICIOS } from './ludus.js';
import { hayCompleta, completaSi, cambiarCompleta } from './pantalla.js';
import { ic, I as IC, pistaIc } from './iconos.js';
import { EQUIPO, LUGARES, LINEAS, VUELVE, sumaEquipo, conEquipo, leSirve, otraMano, lineaArma, armaInicial } from '/comun/equipo.js';
retratarSolo();

const app = document.getElementById('app'), $ = (q, r = app) => r.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $$ = n => Math.round(n).toLocaleString('es-AR');
const AREAS = { ...STATS, maestria: { nombre: 'Maestría', d: 'El oficio: con 4 se gradúa y después destraba habilidades.' }, };
const op = (o, x) => Object.entries(o).map(([k, c]) => `<option value="${k}" ${k === x ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
const dia = f => new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const horaDe = ms => new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: Z.zona });
// Herido: la enfermería ya le dio turno (cura.desde y cura.hasta, en ms del servidor).
const enCama = g => g.cura && g.cura.desde <= Date.now() + desfase, seCura = g => g.cura ? `Se cura a las ${horaDe(g.cura.hasta)}` : `Herido hasta el ${dia(g.baja_hasta)}`;
let E = null, Z = null, I = {}, /* cómo se entra: { google, alta } */ desfase = 0, cerrarPelea = null, cerrarMuestra = null;

const guardado = { get(k) { try { return localStorage[k]; } catch { } }, set(k, v) { try { localStorage[k] = v; } catch { } } };
function avisar(t) { const a = document.getElementById('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('si'), 3500); }
async function api(ruta, datos) {
  const r = await fetch('/api/' + ruta, datos ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) } : undefined), o = await r.json();
  if (!r.ok) throw Object.assign(new Error(o.error), { codigo: r.status }); return o;
}
const enHora = e => { Z = { hoy: e.hoy, zona: e.zona }; desfase = e.ahora - Date.now(); return e; }; // Z: día y zona del servidor, con o sin cuenta
const recibir = e => { E = enHora(e); };
async function hacer(ruta, datos, ok) { const v = E.anoche && guardado.get('visto') === verla(E.anoche) && E.anoche.id; try { recibir(await api(ruta, datos)); if (v && E.anoche?.id === v) guardado.set('visto', verla(E.anoche)); /* lo que hace uno mismo no es novedad */ if (ok) avisar(ok); dibujar(); } catch (e) { avisar(e.message); dibujar(); } }

const COLOR = ['rojo', 'azul'], K = BESTIAS, min = t => t.toLowerCase();
// asp: el número de aspecto del gladiador; con él, web/retrato.js cambia el dibujo de la clase por su retrato propio.
// e: la especie, si no es la de su clase (un pulpo con espadón): el dibujo de base es el de su especie y el retrato lleva el arma que usa.
const fig = (c, color, asp, e = c) => `<img class="fig" src="/web/bestia-${ESPECIES[e]?.jefe ? c : e}-${color}.webp" width="560" height="660" alt="" draggable="false"${Number.isFinite(asp) ? ` data-clase="${c}" data-especie="${e}" data-color="${color}" data-asp="${asp}"` : ''}>`;
const clase = c => `${icono(CLASES[c].ambiente, true)}${CLASES[c].nombre}`, quien = g => `${icono(ESPECIES[especieDe(g)].ambiente, true)}${nombreDe(g)}`;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const cuando = f => { const n = Math.round((Date.parse(f) - Date.parse(Z.hoy)) / 864e5); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : (d => d[0].toUpperCase() + d.slice(1))(DIAS[new Date(f + 'T12:00:00Z').getUTCDay()]); };

// ---------- Entrada ----------
const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
function entrada(modo = I.google && I.alta ? 'alta' : 'inicio') {
  const alta = modo === 'alta', invitado = modo === 'invitado', nuevo = alta || invitado || modo === 'registro', sinClave = alta || invitado, ayuda = modo === 'ayuda', inicio = modo === 'inicio', volver = '<button type="button" class="suelto" data-m="inicio">Volver</button>';
  const elegir = () => `<fieldset class="eleg"><legend>Tu elemento, para siempre</legend><div>${Object.entries(AMBIENTES).map(([k, a], i) => `<label>${fig(novatoDe(k), 'rojo')}<input type="radio" name="elemento" value="${k}" ${i === 0 ? 'checked' : ''}><span>${icono(k)}${a.nombre}</span></label>`).join('')}</div></fieldset><p class="info" aria-live="polite"></p>`;
  const panel = inicio ? `<div class="panel"><p class="lema">Mitad persona, mitad bestia. Vos los entrenás, ellos pelean.</p><button class="fuerte" data-m="invitado">Jugar como invitado</button><p class="chico">Sin cuenta. <strong>Si cerrás sesión, se pierde todo tu progreso.</strong></p>${I.google ? `<form action="/entrar/google"><button class="google">${G}Continuar con Google</button></form><p class="chico">Google solo nos confirma que sos vos, con un código. No le pedimos tu nombre, tu correo ni tus contactos.</p>` : '<div class="dosBotones"><button data-m="registro">Abrir un ludus</button><button data-m="entrar">Ya tengo uno</button></div>'}<div class="mirar" hidden></div><button class="suelto" data-m="ayuda">Cómo se juega</button></div>`
    : ayuda ? `<div class="panel"><h2>Cómo se juega</h2><ol><li>Abrís un ludus, una escuela de gladiadores, de agua, de tierra o de aire. Empezás con dos novatos.</li><li>Cada día elegís qué entrena cada uno, quién sale a pelear y con qué táctica.</li><li>Cuando un novato aprende el oficio, se gradúa y elegís en qué bestia se convierte.</li><li>A la noche pelean, siempre a la misma hora. Dura menos de dos minutos y se mira en vivo.</li></ol><button data-m="inicio">Volver</button></div>`
    : `<form class="panel ${nuevo ? 'alta' : ''}"><h2>${invitado ? 'Jugá como invitado' : nuevo ? 'Abrí tu ludus' : 'Entrá a tu ludus'}</h2>${invitado ? '<p class="ojo"><strong>Si cerrás sesión, se pierde todo tu progreso.</strong> También si borrás los datos del navegador o pasás 2 días sin entrar.</p>' : ''}
      <label>Nombre del ludus<input id="nombre" name="nombre" required minlength="3" maxlength="24" autocomplete="${sinClave ? 'off' : 'username'}"></label>${sinClave ? '' : `<label>Clave${nuevo ? ', de 8 caracteres o más' : ''}<input id="clave" name="clave" type="password" required minlength="8" autocomplete="${nuevo ? 'new' : 'current'}-password"></label>`}
      ${nuevo ? elegir() : ''}<div class="fila"><button class="fuerte">${nuevo ? 'Abrir el ludus' : 'Entrar'}</button>${alta ? '<a href="/entrar/google">Usar otra cuenta de Google</a>' : volver}</div></form>`;
  const ya = $('.entrada'); if (ya) $('.lugar', ya).innerHTML = panel; else { app.innerHTML = `<div class="entrada"><canvas aria-hidden="true"></canvas><h1>Gladiadores</h1><div class="lugar">${panel}</div></div>`; muestra($('.entrada canvas')); }
  if (inicio) invitarAMirar(); const q = { '#ingreso-cancelado': 'No entraste: se canceló en Google.', '#ingreso-fallo': 'No se pudo entrar con Google. Probá de nuevo.' }[location.hash]; if (q) { avisar(q); history.replaceState(null, '', '/'); }
  $('.lugar').onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; entrada(m); ($('#nombre') ?? $('.panel button'))?.focus({ preventScroll: true }); };
  if (inicio || ayuda) return; const f = $('form'), info = () => { if (!nuevo) return; const a = AMBIENTES[f.elemento.value]; $('.info').innerHTML = `${a.d} Se gradúan de <strong>${bestiasDe(f.elemento.value).map(c => min(CLASES[c].nombre)).join(' o ')}</strong>. Le gana a ${min(AMBIENTES[a.vence].nombre)}.`; }; f.onchange = info; info();
  f.onsubmit = async e => { e.preventDefault(); try { await api(modo === 'entrar' ? 'entrar' : 'registro', { invitado: invitado || undefined, nombre: f.nombre.value, clave: f.clave?.value, elemento: f.elemento?.value }); await cargar(); } catch (x) { avisar(x.message); if (alta && x.codigo === 401) { I.alta = false; entrada(); } } };
}
// Detrás del título pelean dos al azar, una pelea tras otra. No cuenta para nada.
function muestra(cv) {
  cerrarMuestra?.(); const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; let v, s, f, fin = 0, acum = 0, antes = 0, vivo = true; try { v = new Coliseo(cv, { calmo }); } catch { return; } // sin WebGL queda el título
  const uno = c => ({ nombre: '', clase: c, tactica: Object.keys(TACTICAS)[Math.random() * 3 | 0], fuerza: 50, agilidad: 50, resistencia: 50, maestria: 60 });
  const nueva = () => { const a = Math.random() * 6 | 0, b = (a + 1 + Math.random() * 5 | 0) % 6; s = crearCombate(uno(K[a]), uno(K[b]), Math.random() * 2 ** 31); f = foto(s); v.preparar(f, [Math.random() * 2 ** 31 | 0, Math.random() * 2 ** 31 | 0]); fin = 0; if (calmo) while (s.tick < 90 && !s.fin) { avanzar(s); f = foto(s); } }; nueva();
  const cuadro = t => { if (!vivo) return; requestAnimationFrame(cuadro); const dt = Math.min(0.1, (t - antes) / 1000 || 0.016); antes = t; if (document.hidden || !cv.clientHeight) return; if (calmo) return v.animar(f, v.listo ? 0.0001 : 0.5), void (v.listo = true);
    acum += dt; let p; while (!s.fin && acum >= (p = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= p; avanzar(s); f = foto(s); v.eventos(f, f.ev); } if (s.fin) { acum = 0; if ((fin += dt) > 4) nueva(); } v.animar(f, dt * f.vel); }; requestAnimationFrame(cuadro);
  cerrarMuestra = () => { vivo = false; v.cerrar(); cerrarMuestra = null; };
}

async function invitarAMirar() { // en la entrada: hay algo para ver antes de abrir una cuenta
  const c = $('.mirar'); try { const o = enHora(await api('cartelera')), v = o.vivo[0], p = v ?? o.ultimas[0] ?? o.sigue; if (!p) return;
    c.innerHTML = `<p>${v ? '<strong>En vivo ahora:</strong>' : o.ultimas[0] ? '<strong>La última pelea:</strong>' : `<strong>${cuando(p.fecha)} a las ${horaDe(p.inicio)}:</strong>`} ${esc(p.ludus.join(' contra '))}</p><a class="boton" href="/pelea/${p.id}">${p.estado === 'pendiente' ? 'Ver el anuncio' : 'Mirar sin cuenta'}</a>`; c.hidden = false;
  } catch { /* la entrada funciona igual */ }
}
async function compartir(id, titulo) {
  const url = `${location.origin}/pelea/${id}`;
  try { if (navigator.share) return await navigator.share({ title: titulo, text: titulo, url }); await navigator.clipboard.writeText(url); avisar('Enlace copiado.'); }
  catch (e) { if (e.name !== 'AbortError') prompt('Copiá el enlace:', url); }
}

// Recordatorio de lunes a viernes, por dos semanas, para el calendario del celular. No pide permisos ni datos.
function agendar() {
  const p = todas().find(x => mia(x) && x.estado === 'pendiente'); if (!p) return; const t0 = Math.min(...E.liga.filter(x => x.fecha === p.fecha).map(x => x.inicio), p.inicio), d = new Date(t0), z = x => x.toISOString().replace(/[-:]|\.\d+/g, '');
  const corre = d.getUTCDay() - new Date(p.fecha + 'T12:00:00Z').getUTCDay(), dias = [1, 2, 3, 4, 5].map(n => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][(n + corre + 7) % 7]).join(), liga = p.tipo === 'liga';
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gladiadores//ES', 'BEGIN:VEVENT', `UID:gladiadores-${E.ludus.id}-${p.id}@${location.hostname}`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(d)}`, `DTEND:${z(new Date(t0 + 9e5))}`, ...(liga ? [`RRULE:FREQ=WEEKLY;BYDAY=${dias};COUNT=10`] : []), 'SUMMARY:Pelea en Gladiadores', `DESCRIPTION:Elegí a quién mandás antes de que empiece: ${location.origin}/`, `URL:${location.origin}/`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Tu pelea empieza en 10 minutos', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.href = u; a.download = 'gladiadores.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); avisar('Abrí el archivo para agregarlo a tu calendario.');
}

// ---------- Marco: todo entra en la pantalla. Lo que no, pasa de página (hojas.js) ----------
// Cada solapa de abajo (o de arriba, en computadora) agrupa pantallas; las de adentro van en una segunda fila.
const VER = { ludus: () => '', pelea: vPelea, entrenar: vEntrenar, suceso: vSuceso, obras: vObras, puerta: vPuerta, barracas: vBarracas, entrenadores: vEntrenadores, armeria: vArmeria, cuentas: vCasa, enfermeria: vEnfermeria, taller: vTaller, arena: vArena, liga: vLiga, fechas: vFechas, coliseo: vColiseo, clases: vClases };
// La pantalla principal es el ludus visto de lejos (web/ludus.js). Cada edificio abre un panel: título, dibujo y las pantallas que van en pestañas.
const PANELES = [['Preparar la pelea', 'pelea', { pelea: 0 }], ['Patio', 'entrenar', { entrenar: 0, suceso: 0 }], ['Puerta de reclutas', 'puerta', { puerta: 0 }], ['Barracas', 'ludus', { barracas: 0 }],
  ['Tu casa', 'cuentas', { cuentas: 'Cuentas', obras: 'Obras' }], ['Casa de entrenadores', 'entrenadores', { entrenadores: 0 }], ['Armería', 'armeria', { armeria: 0 }], ['Enfermería', 'herido', { enfermeria: 0 }], ['Taller de recuerdos', 'moneda', { taller: 0 }],
  ['Arena propia', 'coliseo', { arena: 0 }], ['Liga y Coliseo', 'liga', { liga: 'Tabla', fechas: 'Fechas', coliseo: 'Coliseo' }], ['Bestias', 'bestias', { clases: 0 }]];
// Qué dibujo lleva cada pestaña. Una solapa muestra solo el dibujo; la elegida, también su nombre. El nombre sale siempre en el cuadrito.
const ICONO = { Pelea: 'pelea', Entrenar: 'entrenar', Ludus: 'ludus', Liga: 'liga', Bestias: 'bestias', obras: 'obras', puerta: 'puerta', entrenadores: 'entrenadores', armeria: 'armeria', cuentas: 'cuentas', liga: 'tabla', fechas: 'fechas', coliseo: 'coliseo', plan: 'entrenamiento', saber: 'habilidades', ficha: 'ficha', puestos: 'obras' };
const solapa = (href, id, n, actual) => `<a href="${href}" ${actual ? 'aria-current="true"' : ''} aria-label="${n}" data-pista="${n}|${IC[id][1]}">${ic(id, { t: 30 })}<span>${n}</span></a>`;
const todas = () => [...E.liga, ...E.coliseo, ...E.eventos].sort((a, b) => a.inicio - b.inicio), mia = p => p.a === E.ludus.id || p.b === E.ludus.id;
const donde = () => { const [t, ...r] = location.hash.slice(1).split('/'); return [Object.hasOwn(VER, t) && (t !== 'suceso' || E.suceso) ? t : 'ludus', ...r]; };
// Hasta la primera pelea de verdad se muestra solo lo que hace falta para jugarla.
const primerDia = () => !E.anoche && !E.gladiadores.some(g => g.victorias + g.derrotas) && !E.entrenadores.length;
let antes = 'ludus', nuevaObra = '', toque = null; // para animar: qué panel estaba abierto, qué obra se acaba de hacer y dónde se tocó
addEventListener('pointerdown', e => { toque = [e.clientX, e.clientY]; }, true);
function dibujar() {
  const [tab] = location.hash.slice(1).split('/'); if (!E) return entrada();
  if (['vivo', 'ver', 'practica', 'ejercicio'].includes(tab)) return; // la pantalla de pelea se maneja sola
  cerrarMuestra?.(); const [t] = donde(), L = E.ludus, foco = document.activeElement?.dataset?.f, rival = $('#rival')?.value;
  // Al entrar, primero qué pasó: se abre solo, encima del ludus.
  const an = t === 'ludus' ? vAnoche() : '', abierto = an ? 'anoche' : t;
  let panel = '';
  if (an) panel = `<main class="panel arena sola" aria-label="Lo que pasó"><button class="cerrar" data-a="visto" data-q="cerrar" aria-label="Cerrar">X</button><div class="cuerpo">${an}</div></main>`;
  else if (t !== 'ludus') {
    const [titulo, dibujo, subs] = PANELES.find(([, , s]) => t in s), pestañas = Object.values(subs)[0] ? `<div class="subs">${Object.entries(subs).map(([k, n]) => solapa(`#${k}`, ICONO[k], n, k === t)).join('')}</div>` : '';
    panel = `<main class="panel ${t === 'pelea' || t === 'suceso' ? 'arena' : 'hoja'}" aria-labelledby="ptit"><header>${dibujo ? ic(dibujo, { t: 34 }) : ''}<h2 id="ptit">${titulo}</h2><a class="cerrar boton" href="#ludus" aria-label="Cerrar" data-pista="Cerrar|Volver al ludus. También con Esc.">X</a></header><div class="cuerpo">${pestañas}${VER[t]()}</div></main>`;
  }
  app.innerHTML = `<div class="pueblo"><div class="esc"><svg class="vista" viewBox="0 0 2576 1104" role="group" aria-label="Tu ludus">${escena(L, nuevaObra)}</svg>
      <h1 class="nombre">${icono(L.elemento, true)}${esc(L.nombre)}</h1>${hayCompleta() ? `<button class="completa" data-a="completa" aria-label="Pantalla completa" title="Pantalla completa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg></button>` : ''}${panel}</div>
    <aside class="plantel" aria-label="Tus gladiadores">${plantel(t)}</aside>
    <footer class="abajo"><p class="num"><span class="plata" data-pista="${pistaIc('moneda')}" aria-label="${$$(L.dinero)} sestercios">${ic('moneda')}${$$(L.dinero)}</span> <span data-pista="${pistaIc('fama')}" aria-label="Fama ${$$(L.fama)}">${ic('fama')}${$$(L.fama)}</span></p>${L.invitado ? '<a class="invitado" href="#cuentas">Jugás como invitado</a>' : ''}<a class="boton fuerte pelear" href="#pelea"><b>Preparar la pelea</b><small class="proxima"></small></a><span class="ir"><a class="boton" href="#liga" aria-label="Liga" data-pista="${pistaIc('liga')}">${ic('liga', { t: 30 })}<span>Liga</span></a><a class="boton" href="#clases" aria-label="Bestias" data-pista="${pistaIc('bestias')}">${ic('bestias', { t: 30 })}<span>Bestias</span></a></span></footer>
    <div class="girar" role="alert"><svg viewBox="0 0 60 100" aria-hidden="true"><rect x="6" y="4" width="48" height="92" rx="6" fill="#5a3e30" stroke="#ead5a6" stroke-width="5"/><rect x="14" y="14" width="32" height="66" rx="2" fill="#d8b077"/></svg><h2>Girá el celular</h2><p>El ludus se juega acostado, para que entren los edificios y tus gladiadores.</p></div></div>`;
  encuadre($('.vista'));
  const p = $('.panel');
  if (p && abierto !== antes && !matchMedia('(prefers-reduced-motion:reduce)').matches) { // el panel sale de lo que se tocó
    const e = $('.esc').getBoundingClientRect(), [x, y] = toque ?? [e.left + e.width / 2, e.top + e.height / 2];
    p.style.transformOrigin = `${x - e.left}px ${y - e.top}px`; p.classList.add('abre'); p.addEventListener('animationend', () => p.classList.remove('abre'), { once: true });
  }
  antes = abierto; nuevaObra = ''; toque = null;
  if (rival && $(`#rival option[value="${rival}"]`)) $('#rival').value = rival;
  proxima(); repartir(); if (foco) $(`[data-f="${foco}"]`)?.focus();
  if (p) alVer('ayuda', $('.elige [data-pista]') ?? $('.hab'), 6000, 'Qué hace cada una|Pasá el mouse por encima. En el celular, dejá el dedo apoyado.');
}
// Los gladiadores, siempre a la derecha. En el patio, la armería y al preparar la pelea, tocarlos elige a quién.
function plantel(t) {
  const [, id, sub] = donde(), L = E.ludus, n = E.gladiadores.length, sale = t === 'pelea', elige = t === 'entrenar' || t === 'armeria';
  const sel = sale ? E.elegido : elige ? +id || E.elegido || E.gladiadores[0]?.id : -1, destino = x => t === 'armeria' ? `#armeria/${x.id}` : `#entrenar/${x.id}/${t === 'entrenar' ? sub ?? 'plan' : 'ficha'}`;
  const dentro = x => `${fig(x.clase, 'rojo', x.aspecto)}<div><b>${esc(x.nombre)}</b><span>${quien(x)}</span><small>${x.sano ? `Ganó ${x.victorias}, perdió ${x.derrotas}` : seCura(x)}</small></div>`;
  const uno = x => sale ? `<button class="gl ${x.sano ? '' : 'herido'}" data-a="titular" data-id="${x.id}" data-f="p${x.id}" aria-pressed="${x.id === sel}" ${x.sano ? '' : 'disabled'}>${dentro(x)}</button>`
    : `<a class="gl ${x.sano ? '' : 'herido'}" href="${destino(x)}" ${x.id === sel ? 'aria-current="true"' : ''}>${dentro(x)}</a>`;
  const libre = L.camas > n ? '<a class="gl vacia" href="#puerta"><div><b>Cama libre</b><small>Ver quién espera en la puerta</small></div></a>' : L.camas < 3 ? '<a class="gl vacia" href="#barracas"><div><b>Tercera cama</b><small>Se construye en las barracas</small></div></a>' : '';
  return `<h2>${sale || elige ? `<span class="elige">${sale ? '¿Quién sale a pelear?' : t === 'armeria' ? '¿A quién equipás?' : '¿Quién entrena?'}</span><small>${n} de ${L.camas}</small>` : `<span>Gladiadores</span><small>${n} de ${L.camas} camas</small>`}</h2>${E.gladiadores.map(uno).join('')}${libre}`;
}
const repartir = () => { for (const c of app.querySelectorAll('.pag')) paginar(c, c.dataset.p ?? 'final'); };
{ let espera = 0; addEventListener('resize', () => { const v = $('.vista'); if (v) encuadre(v); clearTimeout(espera); espera = setTimeout(repartir, 120); }); document.fonts?.ready.then(() => E && repartir()); }
function proxima() {
  if (!E) return; const c = $('.cita'), chip = $('.proxima'); const t = Date.now() + desfase, viva = todas().filter(p => p.estado === 'envivo'), v = viva.find(mia) ?? viva[0], p = v ?? todas().find(x => mia(x) && x.estado === 'pendiente') ?? todas().find(x => x.estado === 'pendiente');
  const quienes = p && `<p class="quienes"><span class="rojo">${esc(p.ludus[0])}</span> contra <span class="azul">${esc(p.ludus[1])}</span></p>`; let h, falta = '';
  if (v) h = `<h2>En vivo</h2>${quienes}<p class="pie"><a class="boton fuerte" href="#vivo/${v.id}">Ir a la tribuna</a></p>`;
  else if (p) { const s = Math.max(0, (p.inicio - t) / 1000 | 0), f = n => String(n).padStart(2, '0'); falta = `${s >= 86400 ? (s / 86400 | 0) + ' d ' : ''}${f((s / 3600 | 0) % 24)}:${f((s / 60 | 0) % 60)}:${f(s % 60)}`; h = `<h2>${cuando(p.fecha)} ${horaDe(p.inicio)}</h2>${quienes}<p class="pie"><span>${mia(p) && !p.acepta[p.a === E.ludus.id ? 0 : 1] ? '<a href="#coliseo"><strong>Falta aceptar la invitación.</strong></a> ' : ''}${p.juez && CONFIG.jueces[p.juez] ? `Juez: <strong>${CONFIG.jueces[p.juez].nombre}</strong>. ` : ''}Faltan <strong class="num" id="falta"></strong></span> <button class="suelto" data-a="compartir" data-id="${p.id}" data-n="${esc(p.ludus.join(' contra '))}">Invitar a mirar</button>${mia(p) ? '<button class="suelto" data-a="agendar">Recordármelo</button>' : ''}</p>`; }
  else h = '<h2>Hasta el lunes</h2><p class="pie">No quedan peleas esta semana. El lunes empieza otra fecha de liga.</p>';
  if (c && c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
  const x = $('#falta'); if (x) x.textContent = falta;
  if (chip) { const k = v ? 'En vivo: ir a la tribuna' : p ? `${cuando(p.fecha)} ${horaDe(p.inicio)} · faltan <span class="num">${falta}</span>` : 'Hasta el lunes'; chip.parentElement.href = v ? `#vivo/${v.id}` : '#pelea'; if (chip.innerHTML !== k) chip.innerHTML = k; }
}
// Lo que dejó una pelea propia, en renglones. Sirve al final de la pelea y al volver.
const dejo = (p, nombre) => { const m = p.mio, L = []; if (m.plata) L.push(`<strong class="mas">+${$$(m.plata)} sestercios</strong>${m.murio ? ', con la compensación del organizador' : ''}`);
  if (m.murio) return [...L, `<strong class="menos">${esc(nombre)} murió en la arena.</strong>`];
  if (m.puntos) L.push(`${m.sube ? `<strong>Subió a maestría ${m.sube}</strong>` : 'Maestría'}: sumó ${m.puntos} ${m.puntos === 1 ? 'punto' : 'puntos'}${m.gradua ? '. <strong>Ya puede graduarse</strong>' : ''}`);
  if (m.herido) L.push(`<strong class="menos">Quedó herido${m.pierde ? `: pierde ${Object.entries(m.pierde).map(([k, v]) => `${v} de ${k}`).join(' y ')} hasta curarse` : ''}. Lo cura la enfermería.</strong>`); return L; };
const verla = p => `${p.id}:${p.cambios.length}`;
// Al volver, primero qué pasó. El primer día, en cambio, invita a practicar.
function vAnoche() {
  const p = E.anoche, g = E.gladiadores.find(x => x.id === E.elegido) ?? E.gladiadores[0];
  if (!p) return !g || guardado.get('practico') === String(E.ludus.id) ? '' : `<section class="anoche">${fig(g.clase, 'rojo', g.aspecto)}<div><h2>Tu primera pelea puede ser ahora</h2><p>Probá a ${esc(g.nombre)} contra un rival parejo. No hay premio ni heridas, y podés repetir las veces que quieras.</p><p class="fila"><a class="boton fuerte" href="#practica/${g.id}">Pelea de práctica</a><button data-a="visto">Ir a la pelea de hoy</button></p></div></section>`;
  if (guardado.get('visto') === verla(p)) return '';
  if (p.mio.falta !== undefined) return vFalta(p); if (p.formato === 'duelos' && p.ganador !== null) return vAnocheSerie(p);
  const i = p.mio.lado, gano = p.ganador === i, nadie = p.ganador === null, n = Math.round((Date.parse(Z.hoy) - Date.parse(p.fecha)) / 864e5), G = p.glad[i], falto = p.resumen?.ausente;
  return `<section class="anoche">${G ? fig(G.clase, COLOR[i], G.aspecto) : ''}<div><h2>${n === 0 ? 'Hoy' : n === 1 ? 'Anoche' : `El ${dia(p.fecha).split(/[ ,]/)[0]}`} ${nadie ? 'no hubo pelea' : gano ? 'ganaste' : 'perdiste'}</h2><p>${nadie ? 'Ninguno de los dos ludus tenía a nadie en condiciones de pelear.' : falto ? gano ? `${esc(p.ludus[1 - i])} no pudo presentar gladiador.` : 'No tenías a nadie en condiciones de pelear.' : `${p.falta?.[1 - i] ? INCONVENIENTE : ''}${esc(G.nombre)} ${gano ? 'le ganó a' : 'perdió contra'} ${esc(p.glad[1 - i].nombre)}, ${p.falta?.[1 - i] ? 'suplente' : `de ${esc(p.ludus[1 - i])}`}.`}</p>
    <ul class="pag" data-p="anoche">${[...dejo(p, G?.nombre), ...p.cambios.map(esc)].map(x => `<li>${x}</li>`).join('')}</ul><p class="fila"><button class="fuerte" data-a="visto">Preparar la de hoy</button>${p.repetible ? `<a class="boton" href="#ver/${p.id}">Ver la repetición</a>` : ''}</p></div></section>`;
}
const INCONVENIENTE = 'Tu adversario tuvo un inconveniente. ';
// La que no se peleó por no mandar a nadie.
const vFalta = p => `<section class="anoche"><div><h2>No te presentaste</h2><p>${p.mio.falta ? `No mandaste a nadie a pelear: perdiste la fecha y ${p.mio.falta} de fama.` : 'No te quedaba ningún gladiador: perdiste la fecha.'}${p.ganador === null ? '' : ' En tu lugar peleó un suplente.'}</p><ul class="pag" data-p="anoche">${p.cambios.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="fila"><button class="fuerte" data-a="visto">Preparar la próxima</button></p></div></section>`;
// La de la tarde: varios duelos. Muestra a los propios y cómo salió cada uno.
function vAnocheSerie(p) {
  const i = p.mio.lado, gano = p.ganador === i, n = Math.round((Date.parse(Z.hoy) - Date.parse(p.fecha)) / 864e5), ds = p.duelos ?? [], mios = ds.map(d => d.glad[i]).filter((g, k, xs) => g && xs.findIndex(x => x?.nombre === g.nombre) === k), ult = ds.findLast(d => d.repetible);
  const uno = d => { const [g, r] = [d.glad[i], d.glad[1 - i]], w = d.ganador === i; return `${d.orden === 3 ? 'Final: ' : ''}${g && r ? `${esc(g.nombre)} ${w ? 'le ganó a' : 'perdió contra'} ${esc(r.nombre)}` : w ? 'el rival no tenía a nadie más' : 'no tenías a nadie más'}`; };
  return `<section class="anoche">${mios.length ? `<div class="grupo">${mios.map(g => fig(g.clase, COLOR[i], g.aspecto)).join('')}</div>` : ''}<div><h2>${n === 0 ? 'Hoy' : n === 1 ? 'Anoche' : `El ${dia(p.fecha).split(/[ ,]/)[0]}`} ${gano ? 'ganaste' : 'perdiste'}</h2><p>${ds.length ? p.falta?.[1 - i] ? `${INCONVENIENTE}Duelos contra dos suplentes.` : `Duelos contra ${esc(p.ludus[1 - i])}.` : gano ? `${esc(p.ludus[1 - i])} no pudo presentar gladiador.` : 'No tenías a nadie en condiciones de pelear.'}</p>
    <ul class="pag" data-p="anoche">${[...ds.map(uno), ...dejo(p, ds.find(d => d.mio?.murio)?.glad[i]?.nombre ?? 'Tu gladiador'), ...p.cambios.map(esc)].map(x => `<li>${x}</li>`).join('')}</ul><p class="fila"><button class="fuerte" data-a="visto">Preparar la próxima</button>${ult ? `<a class="boton" href="#ver/${ult.id}">Ver ${ult.orden === 3 ? 'la final' : 'la repetición'}</a>` : ''}</p></div></section>`;
}
// Algo que pasó hoy y pide elegir entre dos salidas. Aparece al entrar y después queda en Entrenar.
const sucesoDeHoy = () => `${E.ludus.id}:${E.hoy}`;
function vSuceso() {
  const s = E.suceso, enPelea = donde()[0] === 'ludus', que = xs => xs.map(([t, bien]) => `<small class="${bien ? 'mejor' : 'peor'}">${t}</small>`).join(''), listo = s.elegida !== null, seguir = `<button class="${listo ? 'fuerte' : 'suelto'}" data-a="luego">${!listo ? 'Decidir después' : enPelea ? 'Preparar la pelea' : 'Volver a entrenar'}</button>`;
  const grupo = `<div class="grupo">${s.quienes.map(g => fig(g.clase, 'rojo', g.aspecto)).join('')}${s.bestia ? fig(s.bestia, 'azul') : ''}</div>`;
  if (listo) return `<section class="anoche suceso">${grupo}<div><h2>${s.bien === null ? s.titulo : s.bien ? 'Salió bien' : 'Salió mal'}</h2><p>${s.opcion}.</p><ul class="pag" data-p="suceso">${s.que.map(([t, bien]) => `<li class="${bien ? 'mejor' : 'peor'}">${t}</li>`).join('')}${s.notas.map(n => `<li><strong>${esc(n)}</strong></li>`).join('')}</ul><p class="fila">${seguir}</p></div></section>`;
  return `<section class="anoche suceso">${grupo}<div><h2>${s.titulo}</h2><p>${esc(s.texto)}</p><div class="salidas">${s.opciones.map((o, i) => `<button data-a="suceso" data-v="${i}" data-f="s${i}" ${o.traba ? 'disabled' : ''}><b>${o.n}</b>${que(o.seguro)}${o.azar.map(x => que([[`${x.p}%: ${x.que.map(([t]) => t).join(', ')}`, x.que[0][1]]])).join('')}${o.traba ? `<small><strong>${esc(o.traba)}</strong></small>` : ''}</button>`).join('')}</div><p class="fila">${seguir}<span class="chico">Vale solo por hoy.</span></p></div></section>`;
}
// La apuesta: a quién mando, con qué táctica, y cómo le iría contra cada uno de los tres que puede mandar el rival.
function vPelea() {
  const mo = vMote() || vBautizo(); if (mo) return mo;
  const an = vAnoche(); if (an) return an; if (E.suceso && guardado.get('suceso') !== sucesoDeHoy()) return vSuceso();
  const g = E.gladiadores.find(x => x.id === E.elegido), r = E.rival, p = r && todas().find(x => x.id === r.pelea), yo = p?.b === E.ludus.id ? 1 : 0, tit = E.gladiadores.find(x => x.id === E.ludus.titular);
  const noVoy = !!p?.noVoy, sinSanos = !E.gladiadores.some(x => x.sano), cuesta = p ? E.reglas.falta[p.tipo] : 0;
  const mios = E.gladiadores.map(x => `<button class="carta mia" data-a="titular" data-id="${x.id}" data-f="m${x.id}" aria-pressed="${x === g && !noVoy}" ${(x.sano || sinSanos) && !noVoy ? '' : 'disabled'}>${cartaMia(x, COLOR[yo])}<small>${!x.sano && x === g && !noVoy ? 'Sale herido' : x.sano ? x === g && !noVoy ? 'Sale a pelear' : 'Tocá para mandarlo' : 'Herido'}</small></button>`).join('');
  const cruce = x => { const q = ambienteDe(g.clase, x.clase), c = CLASES[x.clase]; return `<small class="${['peor', '', 'mejor'][q + 1]}">${['Te gana de ambiente', 'Ambiente parejo', 'Le ganás de ambiente'][q + 1]}</small>${c.novato ? '' : `<small class="${c.conviene === g.tactica ? 'mejor' : c.evitar === g.tactica ? 'peor' : ''}">${c.conviene === g.tactica ? 'Tu táctica lo complica' : c.evitar === g.tactica ? 'Tu táctica le sirve' : `Lo complica ${min(TACTICAS[c.conviene].nombre)}`}</small>`}`; };
  return `<div class="cita"></div><div class="mesa pag" data-p="mesa"><div data-nombre="Tu gladiador"><h3>A quién mandás</h3><div class="cartas">${mios}</div>${noVoy ? `<p class="mandar"><strong>No mandás a nadie: perdés la fecha y ${cuesta} de fama.</strong><button class="fuerte" data-a="presentarse" data-id="${p.id}" data-v="1">Mandar a alguien</button></p>` : ''}${tit && !tit.sano && g && !noVoy && tit !== g ? `<p>${esc(tit.nombre)} está herido: sale ${esc(g.nombre)}.</p>` : ''}
      ${noVoy ? '' : g ? `<fieldset class="tacticas"><legend>Su táctica</legend>${Object.entries(TACTICAS).map(([k, t]) => `<label data-pista="${esc(`${t.nombre}|${t.d}|Le gana a ${min(TACTICAS[t.vence].nombre)}.`)}"><input type="radio" name="tactica" value="${k}" data-c="tactica" data-id="${g.id}" data-f="t${k}" ${k === g.tactica ? 'checked' : ''}><b>${t.nombre}</b><span>${t.d}</span></label>`).join('')}<div class="sueltos"><a class="suelto" href="#practica/${g.id}">Practicar</a>${p?.acepta[yo] ? `<button type="button" class="suelto" data-a="presentarse" data-id="${p.id}" data-v="0" data-pista="No mandar a nadie|Perdés la fecha y ${cuesta} de fama. Tu rival pelea con un suplente.|Podés arrepentirte hasta que empiece.">No mandar a nadie</button>` : ''}</div></fieldset>` : '<p><strong>No tenés a nadie en condiciones de pelear.</strong> Si nadie se cura a tiempo, perdés la fecha.</p>'}</div>
    ${r ? `<div data-nombre="El rival"><h3>${esc(r.ludus)} manda a uno de estos</h3><div class="cartas">${r.gladiadores.map(x => `<div class="carta ${x.sano || !r.gladiadores.some(y => y.sano) ? '' : 'no'}">${fig(x.clase, COLOR[1 - yo], x.aspecto)}<b>${esc(x.nombre)}</b><span>${clase(x.clase)}</span>${x.sano ? g ? cruce(x) : '' : `<small>${r.gladiadores.some(y => y.sano) ? 'Herido, no puede salir' : 'Herido, pero puede salir'}</small>`}<dl class="num chicas">${(n => [...Object.keys(STATS), 'maestria'].map(k => `<div data-pista="${pistaIc(k)}"><dt aria-label="${AREAS[k].nombre}">${ic(k, { t: 22 })}</dt><dd>${n[k]}</dd></div>`).join(''))(conEquipo(x.n, x.equipo))}</dl></div>`).join('')}</div><p class="chico">A cuál manda y su táctica se saben recién cuando empieza.</p></div>` : ''}</div>`;
}

// La carta de un gladiador propio: el nombre arriba, a la izquierda su clase y lo que tiene puesto, abajo sus stats y el dibujo de su elemento.
const cuad = (x, nombre, d) => `<span class="cuad" aria-label="${esc(nombre)}" data-pista="${esc(`${nombre}|${d}`)}">${x}</span>`;
function cartaMia(x, color) {
  const eq = x.equipo ?? {}, e = especieDe(x), n = conEquipo(x.n, x.equipo), dosManos = !otraMano(eq.arma).length;
  const col = [cuad(`<img src="/web/bestia-${e}-${color}.webp" alt="" draggable="false">`, nombreDe(x), CLASES[x.clase].ventaja),
    ...Object.entries(LUGARES).filter(([l]) => !(l === 'escudo' && dosManos)).map(([l, nom]) => EQUIPO[eq[l]] ? cuad(ic(eq[l], { t: 26 }), EQUIPO[eq[l]].nombre, EQUIPO[eq[l]].d) : `<span class="cuad vacio" aria-label="${nom}: nada" data-pista="${esc(`${nom}|No tiene nada puesto.`)}"></span>`)];
  const tira = [cuad(icono(ESPECIES[e].ambiente), AMBIENTES[ESPECIES[e].ambiente].nombre, `${nombreDe(x)}. ${AMBIENTES[ESPECIES[e].ambiente].d}`), ...[...Object.keys(STATS), 'maestria'].map(k => `<span class="cuad st st-${k}" aria-label="${AREAS[k].nombre} ${n[k]}" data-pista="${pistaIc(k)}">${ic(k, { t: 18 })}<b>${n[k]}</b></span>`)];
  return `<b class="nom">${esc(x.nombre)}</b><span class="col">${col.join('')}</span>${fig(x.clase, color, x.aspecto, e)}<span class="tira">${tira.join('')}</span>`;
}
// Ponerle nombre: se pregunta al llegar cada gladiador, y en su ficha se puede cambiar. El mote, si lo ganó, se queda.
const nombrar = (g, boton) => { const base = g.mote ? g.nombre.slice(0, -g.mote.length - 1) : g.nombre; return `<form class="nombrar fila" data-nombrar="${g.id}"><label>Nombre<input name="nombre" value="${esc(base)}" required minlength="2" maxlength="14" autocomplete="off"></label><button class="fuerte">${boton}</button></form>`; };
function vBautizo() {
  const g = E.gladiadores.find(x => !x.bautizado); if (!g) return '';
  const base = g.mote ? g.nombre.slice(0, -g.mote.length - 1) : g.nombre;
  return `<section class="anoche">${fig(g.clase, 'rojo', g.aspecto)}<div><h2>Se llama ${esc(base)}</h2><p>Es el nombre con el que llegó a tu ludus. ¿Le querés poner otro? El mote se lo gana en el Coliseo.</p>${nombrar(g, 'Ponerle este nombre')}<p class="fila"><button data-a="nombrar" data-id="${g.id}">Dejarlo ${esc(base)}</button></p></div></section>`;
}
// El cartel del mote: lo pone el Coliseo al que vence a un jefe, según cómo peleó. Se muestra una vez.
function vMote() {
  const g = E.gladiadores.find(x => x.mote && !guardado.get('mote' + x.id)); if (!g) return '';
  const base = g.nombre.slice(0, -g.mote.length - 1), dicho = E.novedades.find(n => n.texto.includes(`bautizó a ${base}!`));
  return `<section class="anoche mote">${fig(g.clase, 'rojo', g.aspecto, especieDe(g))}<div><h2>¡El Coliseo bautizó a ${esc(base)}!</h2><p class="grande">Desde hoy es <strong>${esc(g.nombre)}</strong>.</p>${dicho ? `<p>${esc(dicho.texto.split('! ')[1] ?? '')}</p>` : ''}<p class="fila"><button class="fuerte" data-a="mote" data-id="${g.id}">¡Que se escuche!</button></p></div></section>`;
}

// ---------- Pestañas ----------
// Una fila de personajes para elegir y, al lado, la ficha del elegido.
const fila = (xs, sel) => `<div class="elenco">${xs.map(([href, c, color, n, s, asp]) => `<a href="#${href}" ${href.split('/')[1] === String(sel) ? 'aria-current="true"' : ''}>${fig(c, color, asp)}<span><b>${n}</b><small>${s}</small></span></a>`).join('')}</div>`;
const pide = q => Object.entries(q).map(([k, v]) => `${min(AREAS[k].nombre)} ${v}`).join(', ').replace(/, ([^,]*)$/, ' y $1');
const plata = c => { const f = c - E.ludus.dinero; return f > 0 ? `te faltan ${$$(f)}` : ''; };
const nro = n => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const nivel = (g, k, x = 0) => { const n = g.n[k], f = n > 9 ? 0 : (g[k] - puntosDe(n)) / SUBE[n - 1]; return `<b class="num">${n + x}${x ? `<small>+${x}</small>` : ''}</b><i class="nv" style="--n:${n * 10}%;--f:${(n + f) * 10}%;--e:${(n + x) * 10}%"></i>`; }, faltan = (g, k) => g.n[k] > 9 ? 'Ya está al máximo.' : `Faltan ${Math.ceil(puntosDe(g.n[k] + 1) - g[k])} puntos para ${g.n[k] + 1}.`;
const stats = g => `<div class="st">${[...Object.keys(STATS), 'maestria'].map(k => `<div><span>${AREAS[k].nombre}</span>${nivel(g, k)}</div>`).join('')}</div>`;
// Cómo pelea: su estilo y cuántas heridas aguanta.
const modo = g => { const f = { clase: g.clase, ...Object.fromEntries(Object.entries(conEquipo(g.n, g.equipo)).map(([k, v]) => [k, interno(v)])) }, e = ESTILOS[estiloDe(f)]; return `<p>${e ? `<strong>${e.nombre}.</strong> ${e.d}` : '<strong>Parejo.</strong> Despunta cuando una stat se separa del resto.'} Aguanta ${aguanteDe(f)} heridas.</p>`; };
// La maestría en otras bestias sirve para enfrentarlas.
const conoce = g => { const o = Object.entries(g.maestrias).map(([k, v]) => [k, nivelDe(v)]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]); return o.length ? `<p>Sabe enfrentar: ${o.map(([k, n]) => `${min(CLASES[k].nombre)} ${n}`).join(', ')}.</p>` : ''; };
// Lo que aprende un novato, y la graduación cuando llega.
function novato(g) {
  const m = g.n.maestria, L = [[1, 'Atacar, cubrirse, desviar y esquivar'], ...basicasPorVenir(g).map(b => [b.maestria, `${icono(b.elemento)}${b.nombre}: ${min(b.d)}`]), [GRADUA, 'Graduarse: elegir animal y arma']].sort((x, y) => x[0] - y[0]), an = g.animales ?? [], el = elegido.get(g.id) ?? an[0];
  // Primero el animal (uno de los dos de su elemento) y después el arma: cualquiera. La de su animal sube la maestría más rápido.
  const armas = Object.entries(g.costoClase).sort(([a], [b]) => (ESPECIES[el]?.arma === b) - (ESPECIES[el]?.arma === a) || an.some(x => ESPECIES[x].arma === b) - an.some(x => ESPECIES[x].arma === a));
  return `${m >= GRADUA ? `<li class="elige"><strong>Ya puede graduarse.</strong> Elegí su animal:<div class="fila">${an.map(x => `<button class="${x === el ? 'fuerte' : ''}" data-a="animal" data-id="${g.id}" data-k="${x}" aria-pressed="${x === el}"><b>${ESPECIES[x].nombre}</b><small>${ESPECIES[x].d} Trae ${min(STATS[ESPECIES[x].stat].nombre)}.</small></button>`).join('')}</div></li><li class="elige">Y su arma: cualquiera sirve, pero las habilidades de cada una piden sus stats.<div class="gradua">${armas.map(([k, c]) => `<button class="${plata(c) ? '' : 'fuerte'}" data-a="graduar" data-id="${g.id}" data-k="${k}" data-e="${el}" data-n="${esc(g.nombre)}" data-x="${esc(vendeAlGraduar(g, k))}" ${plata(c) ? 'disabled' : ''}>${fig(k, 'rojo', g.aspecto, el)}<b>${CLASES[k].arma}</b><span>${ESPECIES[el]?.arma === k ? 'La de su animal: la maestría sube más rápido. ' : ''}${CLASES[k].ventaja} Pide ${min(STATS[CLASES[k].principal].nombre)}.</span><span>Equipo: ${$$(c)}${plata(c) ? `, ${plata(c)}` : ''}</span></button>`).join('')}</div></li>` : ''}${L.map(([n, t]) => `<li class="${m >= n ? 'si' : ''}">${m >= n ? `<strong>${t}</strong>` : `${t} Llega con maestría ${n}.`}</li>`).join('')}${g.arma ? `<li>Trae el arma de <strong>${min(CLASES[g.arma].nombre)}</strong>: si se gradúa con ella, ahorra parte del equipo.</li>` : ''}`;
}
// Una de dos habilidades por nivel de maestría. Los rangos suben solos. Qué hace cada una está en su cuadrito.
const deHoy = () => E.rival?.gladiadores ?? [], pistaDe = (g, h) => pistaHab(g.clase, h, { yo: g.n, rango: rangoDe(g.clase, h, g.n), rivales: deHoy(), pide: rangoDe(g.clase, h, g.n) ? '' : pide(requisitos(g.clase, h)) });
function habilidades(g) {
  const una = h => ficha(h, pistaDe(g, h));
  return `<li class="si"><strong>Básicas:</strong> ${basicasDe(g).map(b => `${icono(b.elemento)}${b.nombre}`).join(', ')}. Cargar le gana a la estocada, la estocada al contragolpe y el contragolpe a cargar.</li>${CLASES[g.clase].habilidades.filter(h => !h.nv).map(h => h.id === 'red' && EQUIPO[g.equipo?.escudo]?.linea !== 'red' ? `<li>${una(h)} Necesita una red puesta.</li>` : `<li class="si">${una(h)}</li>`).join('')}${NIVELES_HAB.map(nv => {
    const ops = opcionesDe(g.clase, nv), h = ops.find(x => x.op === g.elige[nv]), otra = ops.find(x => x !== h), va = x => cumple(g.n, requisitos(g.clase, x));
    if (h) { const ra = rangoDe(g.clase, h, g.n), c = E.reglas.cambio.costo[nv], sig = ra < 3 && requisitos(g.clase, h, ra + 1); return `<li class="si">${una(h)}${ra ? ` Rango ${ra}${sig ? `; el ${ra + 1}, con ${pide(sig)}` : ''}.` : ''}${dominio(g, h)}${g.estudiando && g.estudia === nv ? ` <strong class="peor">La aprende el ${dia(g.estudia_hasta)}.</strong>` : ''}
      ${va(otra) && !g.estudiando ? `<div class="fila cambio">En su lugar: ${una(otra)}<button class="suelto" data-a="elegir" data-id="${g.id}" data-nv="${nv}" data-op="${otra.op}" data-n="${esc(otra.nombre)}" data-c="${c}" ${plata(c) ? 'disabled' : ''}>Cambiar por ${$$(c)} y ${E.reglas.cambio.dias} días${plata(c) ? `, ${plata(c)}` : ''}</button></div>` : ''}</li>`; }
    if (!ops.some(va)) return `<li>${ops.map(una).join(' o ')} ${g.n.maestria < nv ? `con maestría ${nv}` : 'cuando suba las stats'}</li>`;
    return `<li class="elige"><strong>Elegí una:</strong><div>${ops.map(x => `<button class="${va(x) ? 'fuerte' : 'falta'}" data-a="elegir" data-id="${g.id}" data-nv="${nv}" data-op="${x.op}" data-pista="${esc(pistaDe(g, x))}" ${va(x) ? '' : 'aria-disabled="true"'}><b>${x.deja ? iconoEstado(x.deja) : ''}${x.nombre}</b>${va(x) ? '' : `<small>Pide ${pide(requisitos(g.clase, x))}</small>`}</button>`).join('')}</div></li>`; }).join('')}`;
}
// Dominio: sube usándola en peleas de verdad.
const dominio = (g, h) => { const p = g.dominio?.[h.id] ?? 0, d = dominioDe(p); return ` Dominio ${d} de ${MAX_DOMINIO}${d < MAX_DOMINIO ? ` (${Math.floor(p)} de ${DOMINIO[d]} puntos)` : ''}.`; };
// Lo que el equipo pierde al graduarse con esa clase (un escudo con arma a dos manos): el servidor lo vende por la mitad.
const vendeAlGraduar = (g, clase) => { const e = { ...g.equipo }; if (EQUIPO[e.arma]?.nivel === 1) e.arma = armaInicial(clase); return Object.entries(e).filter(([l, x]) => l !== 'arma' && EQUIPO[x] && !leSirve(clase, x, e)).map(([, x]) => EQUIPO[x].nombre.toLowerCase()).join(' y '); };
const elegido = new Map(); // el animal que se está mirando para graduar a cada novato
const porCiento = n => `${Math.round(n * 100)}%`;
// Qué entrena esta noche: la stat, con cuánta fuerza, y el ejercicio del día.
function entreno(g) {
  const T = E.reglas.entrenar, area = areaDe(g.entrena), otra = g.entrena.split(':')[1], J = JUEGOS[area], r = T.ritmos[g.ritmo] ?? T.ritmos.normal, x = g.marcaHoy;
  const suma = sumaEquipo(g.equipo), boton = k => { const x = Math.min(10 - g.n[k], suma[k] ?? 0); return `<button class="fila-st" data-a="entrena" data-id="${g.id}" data-v="${k}" data-f="en${k}" aria-pressed="${g.entrena === k}" aria-label="${AREAS[k].nombre} ${g.n[k] + x}${x ? `, ${x} del equipo` : ''}" data-pista="${esc(`${AREAS[k].nombre}|${AREAS[k].d}${x ? ` El equipo le suma ${x}.` : ''}|${faltan(g, k)}`)}"><span class="sq st-${k}">${ic(k, { t: 34 })}</span>${nivel(g, k, x)}</button>`; };
  return `<div class="stats" data-nombre="Qué entrena">${equipo(g)}${[...Object.keys(STATS), 'maestria'].map(boton).join('')}
      <label>Aprender a enfrentar<select data-c="entrena" data-id="${g.id}" data-f="e${g.id}"><option value="maestria" ${otra ? '' : 'selected'}>A nadie en especial</option>${BESTIAS.filter(k => k !== g.clase).map(k => `<option value="maestria:${k}" ${k === otra ? 'selected' : ''}>${CLASES[k].nombre}</option>`).join('')}</select></label></div>
    <div class="plan" data-nombre="Cómo entrena">${g.estudiando ? `<p class="grande">Está aprendiendo una habilidad hasta el ${dia(g.estudia_hasta)}. Hasta entonces no suma puntos.</p>` : !g.sano ? `<p class="grande peor">${g.cura ? `Herido: ${enCama(g) ? 'está en la enfermería' : 'espera cama en la enfermería'} y se cura a las ${horaDe(g.cura.hasta)}` : `Herido hasta el ${dia(g.baja_hasta)}`}. Hasta entonces descansa.</p>` : `<div class="ritmos" role="group" aria-label="Con cuánta fuerza entrena">${Object.entries(T.ritmos).map(([k, y]) => `<button data-a="ritmo" data-id="${g.id}" data-v="${k}" data-f="r${k}" aria-pressed="${k === g.ritmo}"><span class="gotas">${ic('gota', { t: 18 }).repeat(Math.max(1, Math.round(y.x * 2 - 0.4)))}</span><b>${y.nombre}</b><small>${y.lastima ? `<strong class="peor">Riesgo ${porCiento(T.riesgo)}</strong>` : 'Sin riesgo'}</small></button>`).join('')}</div>
      <p class="grande">Esta noche suma <strong>${nro(g.suma)} puntos</strong> de ${min(AREAS[area].nombre)}${otra ? ` contra ${min(CLASES[otra].nombre)}` : ''}.${r.lastima ? ` Entrenando fuerte, ${Math.round(T.riesgo * 100)} de cada 100 noches se lastima y descansa un día.` : ''}</p>
      <div class="ejercicio"><div><h3>${J.nombre}</h3><p>${g.jugo === E.hoy ? `Hoy sacó ${g.ultima} de 100.` : J.d} ${x ? `<strong>Suma ${porCiento(T.juego * x / 100)} más hasta el ${dia(g.marca_hasta).split(/[ ,]/)[0]}.</strong>` : g.jugo === E.hoy ? '' : `Suma hasta un ${porCiento(T.juego)} más, por ${T.noches} noches.`}</p></div>${g.jugo === E.hoy ? '' : `<a class="boton fuerte" href="#ejercicio/${g.id}">${x ? 'Mejorar la nota' : 'Hacer el ejercicio'}</a>`}</div>`}</div>`;
}
function vEntrenar() {
  const [, id, sub = 'plan'] = donde(), g = E.gladiadores.find(x => x.id === +id) ?? E.gladiadores.find(x => x.id === E.elegido) ?? E.gladiadores[0], libres = E.ludus.camas - E.gladiadores.length; if (!g) return '<p class="grande">No tenés gladiadores.</p>';
  const S = { plan: 'Entrenamiento', saber: CLASES[g.clase].novato ? 'Oficio' : 'Habilidades', ficha: 'Ficha', puestos: 'Puestos' };
  const cuerpo = sub === 'puestos' ? `<ul class="lista obras pag" data-p="puestos"><li class="dia" data-junto>Cada puesto del patio rinde más puntos por noche</li>${Object.keys(E.ludus.espacios).map(filaEspacio).join('')}</ul>`
    : sub === 'saber' ? `<ul class="habs pag hueso" data-p="h${g.id}">${CLASES[g.clase].novato ? novato(g) : habilidades(g)}</ul>`
    : sub === 'ficha' ? `<div class="pag hueso datos" data-p="f${g.id}"><h3>${esc(g.nombre)}</h3><p>${quien(g)}. Ganó ${g.victorias} y perdió ${g.derrotas}.</p>${modo(g)}<p>Moral ${Math.round(g.moral)}. Cobra ${g.sueldo} por día.</p>${nombrar(g, 'Cambiarle el nombre')}${conoce(g)}${libres > 0 ? `<p>Te ${libres === 1 ? 'queda una cama libre' : `quedan ${libres} camas libres`}. <a href="#puerta">Ver quién espera en la puerta</a></p>` : ''}<p><button data-a="despedir" data-id="${g.id}" data-n="${esc(g.nombre)}">Despedir a ${esc(g.nombre)}</button></p></div>`
      : `<div class="pag dosCol" data-p="plan">${entreno(g)}</div>`;
  return `<div class="fichero solo"><div class="detalle"><div class="subs">${Object.entries(S).map(([k, n]) => solapa(`#entrenar/${g.id}/${k}`, ICONO[k], n, k === (S[sub] ? sub : 'plan'))).join('')}${E.suceso?.elegida === null ? '<a class="hoy" href="#suceso">Hoy</a>' : ''}</div>${cuerpo}</div></div>`;
}
function vPuerta() {
  const L = E.ludus, lleno = E.gladiadores.length >= L.camas, boton = x => lleno ? '' : plata(x.prima) ? `<button disabled>Cuesta ${$$(x.prima)}, ${plata(x.prima)}</button>` : `<button class="fuerte" data-a="contratar" data-id="${x.id}">Contratar por ${$$(x.prima)}</button>`;
  return `<p>${lleno ? `<strong>Tenés las ${L.camas} camas ocupadas.</strong> ${L.camas < 3 ? 'Podés <a href="#barracas">agregar la tercera</a> o' : 'Hay que'} <a href="#entrenar">despedir a uno</a>.` : `Novatos de ${min(AMBIENTES[L.elemento].nombre)} que esperan solo por vos hasta el lunes.`}</p>${E.voluntarios.length ? `<div class="puestos pag" data-p="puerta">${E.voluntarios.map(g => `<article class="puesto">${fig(g.clase, 'azul', g.aspecto)}<div><h3>${esc(g.nombre)}</h3><p>${g.arma ? `Trae el arma de ${min(CLASES[g.arma].nombre)}. ` : ''}Pide ${$$(g.prima)} para firmar y ${g.sueldo} por día.</p>${stats(g)}${boton(g)}</div></article>`).join('')}</div>` : '<p class="grande">No queda nadie esperando. El lunes llega otra tanda.</p>'}`;
}
function vEntrenadores() {
  const L = E.ludus, lleno = E.entrenadores.length >= L.lugaresEntrenador, uno = (e, b) => `<li><span><strong>${esc(e.nombre)}</strong><span class="datos"><span data-pista="${esc(`${AREAS[e.area].nombre}, nivel ${e.nivel}|Acelera a los que entrenan ${min(AREAS[e.area].nombre)}.`)}">${ic(e.area, { t: 26 })}${tramos(e.nivel, 3)}</span><span data-pista="Acelera|Suma un ${Math.round(e.nivel * E.reglas.entrenar.ayuda * 100)}% a ese entrenamiento.">${ic('entrenamiento', { t: 26 })}+${Math.round(e.nivel * E.reglas.entrenar.ayuda * 100)}%</span><span data-pista="Sueldo|Cobra ${e.sueldo} sestercios por día.">${ic('moneda', { t: 26 })}${e.sueldo} por día</span></span></span>${b}</li>`;
  return `<p class="cuantos" data-pista="${pistaIc('entrenadores')}" aria-label="Tenés ${E.entrenadores.length} de ${L.lugaresEntrenador} entrenadores">${ic('entrenadores', { t: 34 })}<b>${E.entrenadores.length} / ${L.lugaresEntrenador}</b></p><ul class="lista pag" data-p="entrenadores">${E.entrenadores.length ? `<li class="dia" data-junto>Los tuyos</li>${E.entrenadores.map(e => uno(e, `<button data-a="despedirEntrenador" data-id="${e.id}" data-n="${esc(e.nombre)}">Despedir</button>`)).join('')}` : ''}<li class="dia" data-junto>Se ofrecen hoy</li>${E.mercado.entrenadores.map(e => uno(e, lleno ? '' : plata(e.prima) ? `<button disabled class="precio" aria-label="Cuesta ${$$(e.prima)}, ${plata(e.prima)}">${ic('moneda', { t: 26 })}${$$(e.prima)}<small>${plata(e.prima)}</small></button>` : `<button class="fuerte precio" data-a="contratarEntrenador" data-id="${e.id}" aria-label="Contratar por ${$$(e.prima)}" data-pista="Contratar|Lo sumás hoy por ${$$(e.prima)} sestercios.">${ic('moneda', { t: 26 })}${$$(e.prima)}</button>`)).join('') || '<li>Hoy no queda ninguno.</li>'}</ul>`;
}
// Arma, otra mano (escudo o red) y armadura de cada gladiador. Lo que se saca se vende por la mitad. No hay cascos: se luce la cabeza de cada especie.
const chips = suma => Object.entries(suma).map(([k, v]) => `<span class="chip ${v < 0 ? 'resta' : ''}" aria-label="${v < 0 ? 'menos' : 'más'} ${Math.abs(v)} de ${min(AREAS[k].nombre)}">${ic(k, { t: 22 })}${v < 0 ? '−' : '+'}${Math.abs(v)}</span>`).join('');
function equipo(g) {
  return `<div class="equipo">${Object.entries(LUGARES).map(([l, n]) => { const id = g.equipo?.[l], e = EQUIPO[id], sinMano = l === 'escudo' && !otraMano(g.equipo?.arma).length;
    if (sinMano) return `<span class="eq vacio ocupada" aria-label="${n}: su arma ocupa las dos manos" data-pista="${esc(`${n}|Su arma ocupa las dos manos.`)}">${ic(id ?? g.equipo?.arma, { t: 40 })}</span>`;
    return `<a href="#armeria/${g.id}" class="eq ${e ? '' : 'vacio'}" aria-label="${n}: ${e ? e.nombre : 'vacío'}" data-pista="${esc(e ? `${e.nombre}|${e.d}` : `${n}|Vacío. Tocá para ver qué hay en la armería.`)}">${ic(e ? id : l === 'escudo' ? (otraMano(g.equipo?.arma)[0] === 'red' ? 'redCanamo' : 'parmaMadera') : 'tunicaTierra', { t: 40 })}${e ? `<span class="bons">${chips(e.suma)}</span>` : '<span class="mas">+</span>'}</a>`; }).join('')}</div>`;
}
function vArmeria() {
  const [, id] = donde(), g = E.gladiadores.find(x => x.id === +id) ?? E.gladiadores.find(x => x.id === E.elegido) ?? E.gladiadores[0]; if (!g) return '<p class="grande">No tenés gladiadores.</p>';
  const pieza = ([k, e]) => { const puesta = g.equipo?.[e.lugar], ya = puesta === k, suelta = e.lugar === 'arma' && EQUIPO[g.equipo?.escudo] && !otraMano(k).includes(EQUIPO[g.equipo.escudo].linea) ? g.equipo.escudo : null;
    const vende = [puesta, suelta].filter(x => EQUIPO[x]), vuelve = vende.reduce((t, x) => t + Math.round(EQUIPO[x].precio * VUELVE), 0), neto = e.precio - vuelve;
    const boton = ya ? `<strong>Puesta</strong>${e.lugar === 'arma' ? '' : ` <button data-a="sacarEquipo" data-id="${g.id}" data-k="${e.lugar}" data-n="${esc(e.nombre)}" data-v="${Math.round(e.precio * VUELVE)}">Vender por ${$$(Math.round(e.precio * VUELVE))}</button>`}`
      : plata(neto) ? `<button disabled class="precio" aria-label="Cuesta ${$$(neto)}, ${plata(neto)}">${ic('moneda', { t: 24 })}${$$(neto)}<small>${plata(neto)}</small></button>`
      : `<button class="fuerte precio" data-a="equipar" data-id="${g.id}" data-k="${k}" data-n="${esc(e.nombre)}" data-v="${Math.max(0, neto)}" data-x="${esc(vende.map(x => EQUIPO[x].nombre).join(' y '))}" aria-label="Comprar ${esc(e.nombre)} por ${$$(neto)}" data-pista="${esc(`Comprar|${neto <= 0 ? 'Gratis' : `${$$(neto)} sestercios`}${vuelve ? `, con lo que te dan por ${vende.map(x => min(EQUIPO[x].nombre)).join(' y ')}` : ''}.`)}">${ic('moneda', { t: 24 })}${$$(Math.max(0, neto))}</button>`;
    const color = LINEAS[e.linea].color; return `<li class="${ya ? 'ya' : ''}"${color ? ` style="--rama:var(--${color})"` : ''}><span class="pieza" data-pista="${esc(`${e.nombre}|${e.d}`)}">${ic(k, { t: 44 })}<span><b>${e.nombre}</b>${tramos(e.nivel, 3)}</span><span class="bons">${chips(e.suma)}</span></span>${boton}</li>`; };
  return `<div class="fichero solo"><div class="detalle"><p class="chico">${esc(g.nombre)}. Suma en la pelea, hasta 3 por stat. Todo se mejora en tres niveles. Puede usar cualquier arma, pero las habilidades de su clase piden lo que da la suya. Al cambiar una pieza, la anterior se vende por la mitad.</p><ul class="lista armeria pag" data-p="armeria${g.id}">${Object.entries(LINEAS).map(([l, L]) => { const ps = Object.entries(EQUIPO).filter(([k, e]) => e.linea === l && leSirve(g.clase, k, g.equipo)); return ps.length ? `<li class="dia" data-junto>${L.nombre}${!CLASES[g.clase].novato && lineaArma(g.clase) === l ? ' · la de su clase' : ''}<small> ${L.d}</small></li>${ps.map(pieza).join('')}` : ''; }).join('')}${otraMano(g.equipo?.arma).length ? '' : `<li class="dia" data-junto>${LUGARES.escudo}<small> Su arma ocupa las dos manos: no lleva escudo.</small></li>`}</ul></div></div>`;
}
// Salir va en el mismo renglón que el resumen, para que la lista de cuentas tenga más alto.
function vCuentas(salir = '') {
  const sueldos = [...E.gladiadores, ...E.entrenadores].reduce((n, x) => n + x.sueldo, 0), I = E.ludus.ingresos, entra = I.arena + I.taller;
  return `<p class="fila resumen"><span>Los sueldos te cuestan ${$$(sueldos)} por día${entra ? ` y el ludus junta ${$$(entra)}` : ''}.</span>${salir}</p><ul class="lista pag" data-p="cuentas">${E.novedades.map(n => `<li><span>${esc(n.texto)} <span class="suave">${dia(n.fecha)}</span></span>${n.monto ? `<span class="num ${n.monto > 0 ? 'mas' : 'menos'}">${n.monto > 0 ? '+' : ''}${$$(n.monto)}</span>` : ''}</li>`).join('')}</ul>`;
}
const tramos = (n, de) => `<span class="tramos" role="img" aria-label="nivel ${n} de ${de}">${Array.from({ length: de }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</span>`;
const sinPlata = c => plata(c) ? 'disabled' : '', paga = c => plata(c) ? `, ${plata(c)}` : '';
const filaEspacio = k => { const e = E.ludus.espacios[k], R = E.reglas.espacios, c = R.costo[e.n], d = R.dias[e.n]; return `<li><span><b>${AREAS[k].nombre}</b>${tramos(e.anda, 5)}<span class="suave">${nro(R.puntos[e.anda - 1])} puntos por noche${e.anda < e.n ? '' : c ? `. Sigue: ${nro(R.puntos[e.n])}, ${d === 1 ? 'tarda un día' : `tarda ${d} días`}` : ''}</span></span>${e.anda < e.n ? `<strong>En obra hasta el ${dia(e.hasta)}</strong>` : c ? `<button data-a="obra" data-k="${k}" data-f="o${k}" ${sinPlata(c)}>Ampliar por ${$$(c)}${paga(c)}</button>` : '<strong>Al máximo</strong>'}</li>`; };
const filaMejora = k => { const L = E.ludus, m = E.mejoras[k], n = L.mejoras[k], c = m.costo[n], falta = m.pide && !L.mejoras[m.pide]; return `<li><span><b>${m.nombre}</b>${m.costo.length > 1 ? tramos(n, m.costo.length) : ''}<span class="suave">${c ? `${n ? 'Sigue: ' : ''}${m.d[n]}` : `Tenés: ${m.d[n - 1]}`}</span></span>${!c ? '<strong>Hecho</strong>' : falta ? `<span class="suave">Primero hace falta ${min(E.mejoras[m.pide].nombre)}</span>` : `<button class="${n ? '' : 'fuerte'}" data-a="mejorar" data-k="${k}" data-f="m${k}" ${sinPlata(c)}>${m.costo.length > 1 && n ? 'Mejorar' : 'Construir'} por ${$$(c)}${paga(c)}</button>`}</li>`; };
// La obra de un edificio, arriba de lo que se hace adentro.
const obras = (...ks) => `<ul class="lista obras">${ks.map(filaMejora).join('')}</ul>`;
function vObras() {
  return `<ul class="lista obras pag" data-p="obras"><li class="dia" data-junto>Dónde entrenan</li>${Object.keys(E.ludus.espacios).map(filaEspacio).join('')}
    <li class="dia" data-junto>Mejoras del ludus</li>${Object.keys(E.mejoras).map(filaMejora).join('')}</ul>`;
}
function vCasa() {
  const L = E.ludus; return `${L.invitado ? `<p class="ojo"><span>Jugás como invitado: <strong>si cerrás sesión o no entrás en 2 días, se pierde todo.</strong></span>${I.google ? ' <a href="/entrar/google">Guardar con Google</a>' : ''}</p>` : ''}${vCuentas(`<button class="salir" data-a="salir">${ic('salir', { t: 26 })}Salir</button>`)}`;
}
function vBarracas() {
  const L = E.ludus, libres = L.camas - E.gladiadores.length;
  return `${obras('cama')}<ul class="lista pag" data-p="barracas"><li class="dia" data-junto>Duermen acá</li>${E.gladiadores.map(g => `<li><span><b>${esc(g.nombre)}</b>, ${esc(nombreDe(g))}<br><span class="suave">Cobra ${g.sueldo} por día.</span></span><a class="boton" href="#entrenar/${g.id}/ficha">Ver ficha</a></li>`).join('')}${libres > 0 ? `<li><span>${libres === 1 ? 'Queda una cama libre' : `Quedan ${libres} camas libres`}.</span><a class="boton" href="#puerta">Ver quién espera en la puerta</a></li>` : ''}</ul>`;
}
// Cura sola, por orden: primero las heridas leves. Los turnos los calcula el servidor.
function vEnfermeria() {
  const h = E.gladiadores.filter(g => !g.sano).sort((a, b) => (a.cura?.desde ?? 9e15) - (b.cura?.desde ?? 9e15)), en = E.ludus.enfermeria, ocupadas = h.filter(enCama).length;
  const fila = g => `<li><span><b>${esc(g.nombre)}</b><br><span class="suave">Herida ${g.herida === 'grave' ? 'grave' : 'leve'}. ${!g.cura ? `Herido hasta el ${dia(g.baja_hasta)}.` : enCama(g) ? `En la cama: se cura a las ${horaDe(g.cura.hasta)}.` : `Espera cama: entra a las ${horaDe(g.cura.desde)} y se cura a las ${horaDe(g.cura.hasta)}.`}</span></span></li>`;
  return `${obras('enfermeria')}<ul class="lista pag" data-p="enfermeria"><li class="dia" data-junto>${en.camas === 1 ? `Una cama, ${ocupadas ? 'ocupada' : 'libre'}` : `${ocupadas} de ${en.camas} camas ocupadas`}</li>${h.length ? h.map(fila).join('') : `<li><span>Nadie está herido. Si alguien se lastima, entra solo: una herida leve se cura en ${en.minutos.leve} minutos y una grave en ${en.minutos.grave}.</span></li>`}</ul>`;
}
function vTaller() {
  const v = E.gladiadores.reduce((n, g) => n + g.victorias, 0), t = E.reglas.taller;
  return `${obras('taller')}<p>Tus gladiadores suman ${v} ${v === 1 ? 'victoria' : 'victorias'}. ${E.ludus.mejoras.taller ? `El taller junta <strong>${$$(E.ludus.ingresos.taller)} por día</strong>.` : `Con el taller, serían ${$$(Math.min(t.tope, v * t.victoria))} por día.`}</p>`;
}
function vArena() {
  const puede = E.ludus.mejoras.arena > 2, ya = E.eventos.some(p => p.a === E.ludus.id && Date.parse(p.fecha) > Date.parse(E.hoy) - 7 * 864e5);
  return `<ul class="lista obras pag" data-p="arena">${['arena', 'puestos', 'toldo'].map(filaMejora).join('')}<li class="dia" data-junto>Peleas en tu casa</li><li><span>Con la arena en nivel 3 invitás a otro ludus a pelear acá, una vez por semana. Te queda la taquilla y nadie muere.</span>${puede && ya ? '<strong>Ya invitaste esta semana.</strong>' : puede ? `<form class="fila evento" id="evento"><label>A quién invitás<select id="rival">${E.rivales.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label><button class="fuerte">Invitar para mañana</button></form>` : ''}</li>${cartelera(E.eventos.filter(mia))}</ul>`;
}
// La serie de la tarde va en una fila y abajo cada duelo, con su En vivo o su Repetición.
const DUELO = { 1: 'Duelo 1', 2: 'Duelo 2', 3: 'Final' };
const pelea = p => p.formato === 'duelos' ? filaPelea({ ...p, glad: [null, null] }, 'Duelos ' + horaDe(p.inicio)) + (p.duelos ?? []).map(d => filaPelea(d, DUELO[d.orden], 'duelo')).join('') : filaPelea(p, horaDe(p.inicio));
const filaPelea = (p, centro, extra = '') => { const r = p.estado === 'terminada', x = i => `<span class="${i ? '' : 'l'} ${r && p.ganador === 1 - i ? 'perdio' : i ? 'azul' : 'rojo'}"><b>${esc(p.ludus[i])}</b>${p.glad[i] ? `<small>${icono(ESPECIES[p.glad[i].especie ?? p.glad[i].clase]?.ambiente ?? CLASES[p.glad[i].clase].ambiente)}${esc(p.glad[i].nombre)}${p.resumen?.vive === false && p.ganador !== i ? '. Murió' : ''}</small>` : ''}</span>`; return `<li class="pj ${extra}">${x(0)}<span class="h num">${centro}</span>${x(1)}<span class="x">${p.estado === 'envivo' ? `<a class="boton fuerte" href="#vivo/${p.id}">En vivo</a>` : p.repetible ? `<a class="boton" href="#ver/${p.id}">Repetición</a>` : ''}</span></li>`; };
const cartelera = ps => { let d; return ps.map(p => (p.fecha !== d ? `<li class="dia" data-junto>${cuando(d = p.fecha)} ${+p.fecha.slice(8)}</li>` : '') + pelea(p)).join(''); };
function vLiga() {
  return `<div class="pag liga" data-p="liga"><h2>${E.novatos ? 'División de novatos' : `División ${E.ludus.division} de ${E.divisiones}`}</h2><p>Se pelea de lunes a viernes: a las ${E.hora}, uno contra uno, y a las ${E.tarde}, duelos con final entre los dos gladiadores de cada ludus. ${E.novatos ? 'El primero sube a pelear con los que ya se graduaron.' : 'El primero sube y el último baja.'}</p><table><thead><tr><th>Ludus</th><th class="d">Peleas</th><th class="d">Ganadas</th><th class="d" title="Hechas menos recibidas">Heridas</th></tr></thead><tbody>${E.tabla.map(l => `<tr class="${l.id === E.ludus.id ? 'yo' : ''}"><td>${esc(l.nombre)}</td><td class="d">${l.pj}</td><td class="d">${l.g}</td><td class="d">${l.dif > 0 ? '+' : ''}${l.dif}</td></tr>`).join('')}</tbody></table></div>`;
}
function vFechas() { return `<ul class="lista pag" data-p="fechas">${cartelera(E.liga)}</ul>`; }
// El jefe de la semana: dos gladiadores tuyos contra él, el sábado a la tarde. Uno por semana; nadie muere.
function vJefe() {
  const J = E.jefe; if (!J) return ''; const mio = J.peleas.find(p => p.a === E.ludus.id), [pl] = E.reglas.jefe.gana;
  const boton = mio ? (mio.estado === 'pendiente' && J.abierto ? `<button data-a="jefe" data-v="0">Bajarme</button>` : '') : !J.abierto ? '<strong>Ya está en la arena.</strong>' : J.puede ? `<button class="fuerte" data-a="jefe" data-v="1">Anotarme</button>` : '<strong>Hacen falta dos graduados.</strong>';
  return `<li class="dia" data-junto>Jefe de la semana</li><li class="invita"><span><b>${J.nombre}</b>, ${J.titulo}, con ${min(CLASES[J.clase].arma)}. ${dia(J.fecha)} a las ${horaDe(J.inicio)}: dos de tus gladiadores contra él. Tiene todo al máximo y todas las habilidades de su arma. Nadie muere; si le ganan, ${$$(pl)} y mucha fama. Un intento por semana.</span>${boton}</li>${cartelera(J.peleas)}`;
}
function vColiseo() {
  const inv = [...E.coliseo, ...E.eventos].filter(p => mia(p) && p.estado === 'pendiente' && !(p.tipo === 'evento' && p.a === E.ludus.id)), puede = E.ludus.mejoras.arena > 2, ya = E.eventos.some(p => p.a === E.ludus.id && Date.parse(p.fecha) > Date.parse(E.hoy) - 7 * 864e5);
  return `<p>Sábados y domingos, con los ludus de más fama: a las ${E.hora}, uno contra uno. A las ${E.tarde}, el sábado duelos con final y el domingo los cuatro a la vez. Paga mejor, pero acá sí se puede morir.</p><ul class="lista pag" data-p="coliseo">
    ${inv.map(p => { const ok = p.acepta[p.a === E.ludus.id ? 0 : 1]; return `<li class="invita"><span><b>${ok ? 'Vas a pelear' : 'Te invitan a pelear'}${p.tipo === 'evento' ? ` en la arena de ${esc(p.ludus[0])}` : ' en el Coliseo'}</b><br>${dia(p.fecha)} a las ${horaDe(p.inicio)}${p.formato === 'duelos' ? ', duelos con final' : p.formato === 'cuatro' ? ', los cuatro a la vez' : ''}, ${esc(p.ludus.join(' contra '))}</span><button class="${ok ? '' : 'fuerte'}" data-a="invitacion" data-id="${p.id}" data-v="${ok ? 0 : 1}">${ok ? 'Bajarme' : 'Aceptar la pelea'}</button></li>`; }).join('')}
    ${E.coliseo.length ? cartelera(E.coliseo) : '<li><strong>Las invitaciones salen el viernes.</strong></li>'}
    ${vJefe()}
    <li class="dia" data-junto>Arenas propias</li><li><span>Con la arena en nivel 3 invitás a otro ludus a pelear en tu casa, una vez por semana. Te queda la taquilla y nadie muere.</span>${puede && ya ? '<strong>Ya invitaste esta semana.</strong>' : puede ? `<form class="fila evento" id="evento"><label>A quién invitás<select id="rival">${E.rivales.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label><button class="fuerte">Invitar para mañana</button></form>` : '<a class="boton" href="#arena">Ver la arena</a>'}</li>${cartelera(E.eventos)}</ul>`;
}
const barra = n => Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join(''), de5 = n => Math.max(1, Math.min(5, Math.round(n)));
const pega = c => { const g = Object.values(CLASES[c].golpes).filter(x => x.filo), p = g.reduce((n, x) => n + x.peso, 0); return g.reduce((n, x) => n + x.peso * x.filo, 0) / p; };
const NOTAS = { Vida: c => CLASES[c].aguante, Golpe: c => de5(pega(c) * 10), Velocidad: c => de5((CLASES[c].vel - 2.4) / 0.21) };
function vClases() {
  const [, q] = donde(), k = BESTIAS.includes(q) ? q : 'reglas', c = CLASES[k], orden = Object.keys(AMBIENTES).flatMap(a => BESTIAS.filter(x => CLASES[x].ambiente === a)), nov = novatoDe(E.ludus.elemento);
  const cuerpo = !c ? `<div class="pag hueso datos" data-p="reglas"><h3>Agua le gana a tierra, tierra a aire, aire a agua</h3><p>El ambiente ayuda pero no decide: gana cerca de 6 de cada 10. Con la táctica que complica al rival, ese cruce se empareja.</p><h3>Todos empiezan de novatos</h3><p>Arrancan todos con 1 en todo y un punto más en lo de su elemento: tierra en fuerza, aire en agilidad y agua en resistencia y maestría. Todos bloquean, desvían y esquivan.</p><h3>Tres habilidades básicas</h3><p>Cargar (tierra) pega doble después de un segundo. El contragolpe (agua) para el próximo golpe y lo devuelve. La estocada (aire) entra con un dash y pasa cualquier defensa. Cargar le gana a la estocada, la estocada al contragolpe y el contragolpe a cargar. Mientras se prepara, sobre la cabeza aparece un círculo del color de su elemento. Cada uno arranca con la de su elemento y aprende las otras dos con los dos niveles de maestría que siguen.</p><p>Con maestría 4 se gradúan: elegís una de las dos bestias de su elemento y le comprás el equipo. Después eligen una de dos habilidades con maestría 4, 5, 7 y 9.</p><p><a class="boton" href="/laboratorio">Probarlas en el laboratorio</a></p></div>`
    : `<div class="pag dosCol" data-p="b${k}"><div class="hueso bestia" data-nombre="Cómo es">${fig(k, 'rojo')}<div><h3>${icono(c.ambiente, true)}${c.nombre}</h3><p>${c.arma}. ${c.ventaja} ${c.contra}</p><dl class="notas">${Object.entries(NOTAS).map(([n, f]) => `<dt>${n}</dt><dd role="img" aria-label="${f(k)} de 5">${barra(f(k))}</dd>`).join('')}</dl><p>Lo complica <strong>${min(TACTICAS[c.conviene].nombre)}</strong>; le sirve que el rival elija ${min(TACTICAS[c.evitar].nombre)}. El equipo cuesta ${$$(c.equipo)}.</p></div></div>
      <ul class="habs hueso" data-nombre="Habilidades">${c.habilidades.filter(h => !h.nv).map(h => `<li class="si">${ficha(h, pistaHab(k, h))} ${h.id === 'red' ? 'Con una red puesta (se compra en la Armería)' : 'Viene con el equipo'}</li>`).join('')}${NIVELES_HAB.map(nv => `<li><strong>Con maestría ${nv}, una:</strong><div class="fila">${opcionesDe(k, nv).map(h => ficha(h, pistaHab(k, h, { pide: pideTexto(k, h) }))).join('')}</div></li>`).join('')}</ul></div>`;
  return `<div class="fichero">${fila([['clases/reglas', nov, 'rojo', 'Lo básico', 'Cómo funciona'], ...orden.map(x => [`clases/${x}`, x, 'rojo', CLASES[x].nombre, AMBIENTES[CLASES[x].ambiente].nombre])], k)}<div class="detalle">${cuerpo}</div></div>`;
}
app.addEventListener('submit', e => { if (e.target.dataset.nombrar) { e.preventDefault(); return hacer('nombrar', { id: +e.target.dataset.nombrar, nombre: e.target.nombre.value }, `Ahora se llama ${e.target.nombre.value.trim()}.`); } if (e.target.id === 'evento') { e.preventDefault(); hacer('evento', { rival: +$('#rival').value }, 'Invitación enviada para mañana.'); } });
app.addEventListener('change', e => { const d = e.target.dataset; if (d.c) tocando = 0, hacer('gladiador', { id: +d.id, [d.c]: e.target.value }); });
app.addEventListener('click', e => {
  const l = e.target.closest('[data-lugar]'); if (l) return void (location.hash = EDIFICIOS[l.dataset.lugar]);
  const b = e.target.closest('[data-a]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; const a = b.dataset.a, id = +b.dataset.id;
  if (a === 'completa') return cambiarCompleta(true); // el botón del ludus: vuelve a pedir pantalla completa aunque se haya apagado
  if (a === 'salir' && E.ludus.invitado && !confirm(`Jugás como invitado. Si cerrás sesión, ${E.ludus.nombre} se pierde para siempre. ¿Cerrar igual?`)) return;
  if (a === 'salir') return api('salir', {}).then(() => { E = null; location.hash = ''; I.alta = false; entrada(); }).catch(x => avisar(x.message));
  if (a === 'mote') { guardado.set('mote' + id, 1); return dibujar(); }
  if (a === 'nombrar') return hacer(a, { id }, 'Listo.');
  if (a === 'contratar') return hacer(a, { id }, 'Firmó con tu ludus.').then(() => { if (E.gladiadores.some(x => !x.bautizado)) location.hash = 'ludus'; });
  if (a === 'visto') { E.anoche ? guardado.set('visto', verla(E.anoche)) : guardado.set('practico', E.ludus.id); if (b.dataset.q !== 'cerrar' && location.hash !== '#pelea') return void (location.hash = 'pelea'); return dibujar(); }
  if (a === 'presentarse') return hacer(a, { id, va: b.dataset.v === '1' });
  if (a === 'luego') { guardado.set('suceso', sucesoDeHoy()); if (donde()[0] === 'suceso') location.hash = 'entrenar'; return dibujar(); }
  if (a === 'suceso') { if (donde()[0] !== 'ludus') guardado.set('suceso', sucesoDeHoy()); return hacer(a, { opcion: +b.dataset.v }); }
  if (a === 'entrena' || a === 'ritmo') return hacer('gladiador', { id, [a]: b.dataset.v }); if (a === 'denuevo') return ruta();
  if (a === 'agendar') return agendar();
  if (a === 'compartir') return compartir(id, b.dataset.n);
  if (a === 'titular') return hacer('gladiador', { id, titular: true }); if (a === 'invitacion') return hacer(a, { id, acepta: b.dataset.v === '1' });
  if (a === 'obra') return hacer(a, { espacio: b.dataset.k }, 'Empezó la obra.'); if (a === 'mejorar') { nuevaObra = b.dataset.k; return hacer(a, { mejora: b.dataset.k }, 'Listo.'); }
  if (a === 'animal') { elegido.set(id, b.dataset.k); return dibujar(); }
  if (a === 'equipar') { if (confirm(`¿Comprar ${min(b.dataset.n)} por ${$$(+b.dataset.v)}?${b.dataset.x ? ` Vendés ${min(b.dataset.x)} por la mitad.` : ''}`)) hacer(a, { id, pieza: b.dataset.k }, `Listo: ${b.dataset.n}.`); return; } // cuesta plata: pregunta, como al vender
  if (a === 'sacarEquipo') { if (confirm(`¿Vender ${min(b.dataset.n)} por ${$$(+b.dataset.v)}?`)) hacer(a, { id, lugar: b.dataset.k }, 'Vendida.'); return; }
  if (a === 'jefe') return hacer(a, { entra: b.dataset.v === '1' }, b.dataset.v === '1' ? `Anotado para el sábado contra ${E.jefe.nombre}.` : 'Te bajaste.');
  if (a === 'graduar') { const n = min(nombreDe({ clase: b.dataset.k, especie: b.dataset.e })); if (confirm(`¿${b.dataset.n} se gradúa de ${n}? Es para siempre.${b.dataset.x ? ` Su arma nueva no deja usar ${b.dataset.x}: se vende por la mitad.` : ''}`)) hacer(a, { id, clase: b.dataset.k, especie: b.dataset.e }, `Ahora es ${n}.`); return; }
  if (a === 'elegir') { if (b.dataset.c && !confirm(`¿Cambiar por ${b.dataset.n}? Cuesta ${$$(+b.dataset.c)} y pelea sin ninguna de las dos por ${E.reglas.cambio.dias} días.`)) return; return hacer(a, { id, nivel: +b.dataset.nv, op: b.dataset.op }, 'Aprendida.'); }
  if (a.startsWith('despedir') && !confirm(`¿Despedir a ${b.dataset.n}? Se va del ludus y no vuelve.${a === 'despedir' ? ' Su equipo se vende por la mitad.' : ''}`)) return; hacer(a, { id }, a.startsWith('contratar') ? 'Firmó con tu ludus.' : '');
});

// ---------- Pelea en vivo o repetida ----------
function marcoPelea(id) { // sin id, es una práctica
  const comparte = id ? `<button data-a="compartir" data-id="${id}" data-n="Pelea de gladiadores">Compartir</button>` : '';
  app.innerHTML = `<div class="pelea"><div id="v"></div><div class="menu"><button data-k="menu" aria-expanded="false">Menú</button><div class="opciones" hidden><a class="boton" href="${E ? '/#ludus' : '/'}">${E ? 'Volver al ludus' : 'Abrir un ludus'}</a><button data-k="son"></button><button data-k="san"></button><button data-k="comp"${hayCompleta() ? '' : ' hidden'}></button>${comparte}</div></div>
    <div class="mandos" id="trib" hidden><div id="lado"></div><div id="mando" hidden></div><div id="acc"></div></div>
    <div class="final"><div id="res"></div><div class="fila" id="pie" hidden>${E ? '<a class="boton fuerte" id="volver" href="/#ludus">Volver al ludus</a>' : '<a class="boton fuerte" href="/">Abrir un ludus</a>'}<span id="otra"></span>${comparte}</div></div></div>`;
  const v = new Vista($('#v')), menu = $('.menu'), ops = $('.opciones'), son = $('[data-k=son]'), san = $('[data-k=san]'), suena = () => { const on = v.sonido(); son.textContent = on ? 'Sonido: sí' : 'Sonido: no'; son.setAttribute('aria-pressed', on); return on; };
  son.textContent = 'Sonido: no'; if (guardado.get('sonido') && navigator.userActivation?.hasBeenActive) suena(); const sangra = () => { v.arena.sangre = !guardado.get('sinSangre'); san.textContent = v.arena.sangre ? 'Ocultar la sangre' : 'Mostrar la sangre'; }; sangra();
  const comp = $('[data-k=comp]'), pone = () => { comp.textContent = completaSi() ? 'Sin pantalla completa' : 'Pantalla completa'; }; pone();
  const abre = si => { ops.hidden = !si; menu.firstChild.setAttribute('aria-expanded', si); };
  menu.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'son') guardado.set('sonido', suena() ? 1 : ''); if (k === 'san') { guardado.set('sinSangre', v.arena.sangre ? 1 : ''); sangra(); } if (k === 'comp') { cambiarCompleta(!completaSi()); pone(); } abre(k === 'menu' && ops.hidden); };
  menu.onkeydown = e => { if (e.key === 'Escape') { abre(false); menu.firstChild.focus(); } };
  $('.pelea').addEventListener('click', e => { if (!menu.contains(e.target)) abre(false); }); return v;
}
// lado: cuál es el propio, o null si se mira de afuera. deja: renglones con lo que se llevó.
function resultado(g, r, lado = null, deja = []) {
  $('#pie').hidden = false; $('#res').className = 'pag'; requestAnimationFrame(() => $('#res') && paginar($('#res'), 'final' + r.ganador)); const w = r.ganador, P = g[1 - w], mio = g[lado], lineas = `<ul>${r.lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`, consejo = mio ? r.consejos?.[lado] ?? (lado !== w && r.consejo) : r.consejo;
  $('#res').innerHTML = mio ? `<h2>${lado === w ? '¡Ganaste!' : 'Perdiste'}</h2><p><strong>${esc(mio.nombre)}</strong> ${lado === w ? 'le ganó a' : 'perdió contra'} ${esc(g[1 - lado].nombre)}.</p>${deja.length ? `<ul class="deja">${deja.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${r.lineas.length ? `<h3 data-junto>Cómo perdió ${esc(P.nombre)}</h3>${lineas}` : ''}${consejo ? `<p><strong>Para ${esc(mio.nombre)}:</strong> ${esc(consejo)}</p>` : ''}`
    : `<h2>Ganó ${esc(g[w].nombre)}</h2>${r.vive === false ? `<p>No hubo clemencia para ${esc(P.nombre)}.</p>` : ''}${lineas}${consejo ? `<p>Para ${esc(P.nombre)}: ${esc(consejo)}</p>` : ''}`;
}
// El final de una pelea propia: trae del servidor lo que dejó, y ya no hace falta contarla al volver.
async function propia(id, g, r, lado, ya) {
  resultado(g, r, lado, ya && dejo(ya, g[lado].nombre)); const v = $('#volver'); if (v) { v.textContent = 'Preparar la próxima pelea'; v.href = '/#pelea'; }
  try { recibir(await api('estado')); } catch { return; } const p = [E.anoche, ...todas()].find(x => x?.id === id && x.mio); if (!p) return;
  if (E.anoche?.id === id) guardado.set('visto', verla(E.anoche)); if ($('#res') && $('#volver') === v) resultado(g, r, lado, dejo(p, g[lado].nombre));
  if (E.ludus.invitado && I.google && $('#res')) $('#res').insertAdjacentHTML('beforeend', '<p class="guardar"><strong>¿Querés seguir otro día?</strong> Jugás como invitado: si cerrás sesión, se pierde todo. <a href="/entrar/google">Guardar mi ludus con Google</a></p>');
}
// Con los cuatro a la vez, cada ludus aparece con sus dos nombres. Con dos, es la pelea de siempre.
const equipos = s => s.modo === 'jefe' ? [{ ...s.g[0], nombre: `${s.g[0].nombre} y ${s.g[2].nombre}` }, s.g[1]] : s.modo ? [0, 1].map(b => ({ ...s.g[b], nombre: `${s.g[b].nombre} y ${s.g[b + 2].nombre}` })) : s.g; // jefe: 0 y 2 son el ludus, 1 el jefe
function enVivo(id, cortada) {
  const v = marcoPelea(id), es = new EventSource('/api/envivo/' + id); let bando = 0, s, fin = false, votado = false, tomar = 0, propio = null, echado = false;
  const mandar = (r, o) => api(r, { id, ...o }).catch(e => avisar(e.message)), fuera = () => { $('#trib').hidden = true; avisar('Roja: el juez te sacó del estadio. Tu gladiador sigue solo.'); };
  const tribuna = botonesTribuna($('#acc'), tipo => mandar('publico', { tipo, bando }).then(r => { if (r?.tarjeta === 'amarilla') { $('#acc').classList.add('amarilla'); avisar('Amarilla: el juez te vio. Si te ve otra trampa, te saca del estadio.'); } if (r?.tarjeta === 'roja') { echado = true; fuera(); } }));
  // Quién decide se recuerda de una pelea a otra.
  const poder = botonesHabilidad($('#mando'), hab => mandar('habilidad', { hab }), lado => mandar('esquivar', { lado }), valor => { try { localStorage.mando = valor ? 1 : ''; } catch { } mandar('manual', { valor }); });
  const act = (s, b) => { tribuna(s, b); if (!$('#mando').hidden) poder(s, b); };
  es.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.k === 'hola') {
      s = d.f; v.preparar(s, d.aspectos, d.equipos); if (d.falta > 0) { v.arena.festejar(); v.cartel(equipos(s).map(x => x.nombre).join(' contra '), d.falta * 1000); }
      propio = d.a === E?.ludus.id ? 0 : d.b === E?.ludus.id ? 1 : null; if (d.suplente && propio !== null) avisar(INCONVENIENTE + 'Pelea un suplente.'); bando = propio ?? 0; echado = !!d.fuera; $('#acc').classList.toggle('amarilla', !!d.amarilla); $('#trib').hidden = !E || echado; $('#mando').hidden = propio === null || !!s.modo; let aMano = false; try { aMano = !!localStorage.mando; } catch { } if (propio !== null && aMano && !echado && !s.g[bando].manual && !s.fin) tomar = setTimeout(() => mandar('manual', { valor: true }), d.falta * 1000 + 300);
      const lado = () => { $('#lado').innerHTML = propio !== null ? '' : `<span>Apoyo a</span>${[0, 1].map(i => `<button data-l="${i}" aria-pressed="${i === bando}">${esc(equipos(s)[i].nombre)}</button>`).join('')}`; }; lado(); $('#lado').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { bando = +b.dataset.l; lado(); act(s, bando); } }; act(s, bando);
    }
    if (d.k === 'foto') { s = d.f; v.mostrar(s); act(s, bando); }
    if (d.k === 'voto') { votado = true; const p = equipos(s)[1 - s.fin.ganador]; $('#trib').hidden = true; $('#res').innerHTML = `<h2>${esc(p.nombre)} pide clemencia</h2><p class="suave">El organizador escucha a la tribuna, pero decide él.${E ? ` Tenés ${d.segundos} segundos.` : ''}</p>${E ? '<div class="fila" style="margin-top:10px"><button class="fuerte" data-w="1">Que viva</button><button data-w="0">Que muera</button></div>' : ''}`; $('#res').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { mandar('voto', { vive: b.dataset.w === '1' }); $('#res').innerHTML = '<h2>El organizador decide…</h2>'; } }; }
    if (d.k === 'fin') { fin = true; $('#pie').hidden = false; es.close(); $('#trib').hidden = true; if (votado) { v.arena.veredicto(d.r.vive); v.cartel(d.r.vive ? 'Vive' : 'Muere', 2500, !d.r.vive); } propio === null ? resultado(equipos(s), d.r) : propia(id, equipos(s), d.r, propio); otra(id); }
  };
  es.onerror = () => { if (!fin && es.readyState === 2) { es.close(); if (cortada) return cortada(); $('#res').innerHTML = '<p>La pelea ya terminó o se cortó la conexión. Buscá la repetición en la liga o el Coliseo.</p>'; $('#pie').hidden = false; } };
  return () => { clearTimeout(tomar); es.close(); v.cerrar(); };
}
function repetir(id) {
  const v = marcoPelea(id); let s, d, i = 0, acum = -2; api('repeticion/' + id).then(x => { d = x; s = crearCombate(d.a, d.b, d.semilla, d.juez); const orden = Array.isArray(d.a) ? Array.isArray(d.b) ? [d.a[0], d.b[0], d.a[1], d.b[1]] : [d.a[0], d.b, d.a[1]] : [d.a, d.b]; v.preparar(foto(s), orden.map(x => x.aspecto), orden.map(x => x.equipo)); }).catch(e => avisar(e.message));
  v.alCuadro = dt => { if (!s || s.fin) return; acum += dt; let paso; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; while (i < d.acciones.length && d.acciones[i].tick <= s.tick) aplicar(s, d.acciones[i++]); avanzar(s); v.mostrar(foto(s)); } if (s.fin) { if (d.pelea.resumen.vive === false) setTimeout(() => v.arena.veredicto(false), 1500); const r = { ganador: s.fin.ganador, ...d.pelea.resumen }, lado = d.pelea.mio?.lado; lado === undefined ? resultado(equipos(s), r) : propia(id, equipos(s), r, lado, d.pelea); otra(id); } };
  return () => v.cerrar();
}

// El minijuego del día: qué hay que hacer, jugarlo, y la nota que pone el servidor. Todo en la misma pantalla.
function ejercicio(id) {
  const g = E.gladiadores.find(x => x.id === id), J = g && JUEGOS[areaDe(g.entrena)]; let cierra = null, vivo = true; if (!J) { location.hash = 'entrenar'; return () => { }; }
  const vuelta = `#entrenar/${id}`, suena = () => !!guardado.get('sonido'), marco = (h, clase = '') => { app.innerHTML = `<div class="juego ${clase}">${h}</div>`; };
  const portada = () => { marco(`<div class="tarjeta">${fig(g.clase, 'rojo', g.aspecto)}<h2>${J.nombre}</h2><p>${J.d}${areaDe(g.entrena) === 'agilidad' ? '' : ' Sirve cualquier parte de la pantalla o la barra espaciadora.'}</p><p>Nivel ${g.n[areaDe(g.entrena)]}. Una vez por día; jugar mal no le resta nada.</p>
      <label class="tilde"><input type="checkbox" id="tranquilo" ${guardado.get('tranquilo') ? 'checked' : ''}> Más tranquilo: es más fácil y la nota llega a 70</label><p class="fila"><button class="fuerte" data-j="ir">Empezar</button><button data-j="son" aria-pressed="${suena()}">Sonido: ${suena() ? 'sí' : 'no'}</button><a class="boton" href="${vuelta}">Ahora no</a></p></div>`); $('[data-j=ir]').focus();
    $('.juego').onclick = e => { const k = e.target.closest('[data-j]')?.dataset.j; if (k === 'son') { guardado.set('sonido', suena() ? '' : 1); e.target.textContent = `Sonido: ${suena() ? 'sí' : 'no'}`; e.target.setAttribute('aria-pressed', suena()); } if (k === 'ir') { const t = $('#tranquilo').checked; guardado.set('tranquilo', t ? 1 : ''); empezar(t); } }; };
  const empezar = async t => { let d; try { d = await api(`reto/${id}${t ? '/tranquilo' : ''}`); } catch (e) { avisar(e.message); if (vivo) location.hash = vuelta; return; } if (!vivo) return; marco(`<h2 class="titulo">${J.nombre}</h2><div class="patio"></div>`, 'jugando'); cierra = jugar($('.patio'), d, suena, terminar); };
  const terminar = async marcas => { cierra = null; try { recibir(await api('entreno', { id, marcas })); } catch (e) { avisar(e.message); if (vivo) location.hash = vuelta; return; } if (!vivo) return;
    const n = E.gladiadores.find(x => x.id === id), T = E.reglas.entrenar; $('.golpe')?.remove(); $('.juego').insertAdjacentHTML('beforeend', `<div class="tarjeta fin">${fig(n.clase, 'rojo', n.aspecto)}<h2>${elogio(n.ultima)}: ${n.ultima} de 100</h2><p class="grande">${n.marcaHoy > n.ultima ? `Le queda la nota de antes, ${n.marcaHoy}. ` : ''}Esta noche suma <strong>${nro(n.suma)} puntos</strong>, un ${porCiento(T.juego * n.marcaHoy / 100)} más.</p><p>Le dura hasta el ${dia(n.marca_hasta)}, mientras siga con ${min(AREAS[areaDe(n.entrena)].nombre)}.</p><p class="fila"><a class="boton fuerte" href="${vuelta}">Listo</a>${(o => o ? `<a class="boton" href="#ejercicio/${o.id}">Seguir con ${esc(o.nombre)}</a>` : '')(E.gladiadores.find(x => x.id !== id && x.sano && !x.estudiando && x.jugo !== E.hoy && JUEGOS[areaDe(x.entrena)]))}</p></div>`); $('.fin .boton').focus(); };
  if (g.jugo === E.hoy || !g.sano || g.estudiando) { location.hash = vuelta; return () => { }; } portada(); return () => { vivo = false; cierra?.(); };
}

// Práctica: con las reglas de siempre, pero todo pasa en el navegador y no queda nada guardado.
function practicar(id) {
  const v = marcoPelea(0); let s, acum = -2.5, vivo = true; const usar = o => { const r = s && aplicar(s, { bando: 0, ...o }); if (s && !r.ok) avisar('Ahora no puede.'); else if (r?.visto) avisar(`${juezDe(s.juez).nombre} vio la silla. En una pelea de verdad es amarilla, y con la segunda te sacan del estadio.`); };
  $('#lado').innerHTML = '<span>Práctica</span>';
  const tribuna = botonesTribuna($('#acc'), tipo => usar({ tipo })), poder = botonesHabilidad($('#mando'), hab => usar({ tipo: 'habilidad', hab }), valor => usar({ tipo: 'esquivar', valor }), valor => { guardado.set('mando', valor ? 1 : ''); usar({ tipo: 'manual', valor }); act(); }), act = () => { const f = foto(s); tribuna(f, 0); poder(f, 0); };
  api('practica/' + id).then(([a, b]) => { if (!vivo) return; s = crearCombate(a, b, Math.random() * 2 ** 31 | 0, 'caracol'); /* con juez, como en la liga */ if (guardado.get('mando')) aplicar(s, { bando: 0, tipo: 'manual', valor: true }); v.preparar(foto(s), [a.aspecto, b.aspecto], [a.equipo, b.equipo]); $('#trib').hidden = $('#mando').hidden = false; act(); }).catch(e => { if (!vivo) return; avisar(e.message); location.hash = 'ludus'; });
  v.alCuadro = dt => {
    if (!s || s.fin) return; acum += dt; let paso; if (acum < 0) return; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; avanzar(s); v.mostrar(foto(s)); } act(); if (!s.fin) return;
    const [a, b] = [s.g[0].tactica, s.g[1].tactica].map(k => TACTICAS[k]), choque = a === b ? 'Los dos salieron con la misma táctica' : `Tu táctica, ${min(a.nombre)}, ${TACTICAS[a.vence] === b ? 'le gana a' : 'pierde contra'} la del rival, ${min(b.nombre)}`;
    guardado.set('practico', E.ludus.id); $('#trib').hidden = true; resultado(s.g, { ganador: s.fin.ganador, ...explicar(s) }, 0, [choque]); $('#otra').innerHTML = '<button data-a="denuevo">Practicar de nuevo</button>';
  };
  return () => { vivo = false; v.cerrar(); };
}

async function otra(id) { // al terminar, ofrece una pelea más
  try { const { vivo, ultimas } = await api('cartelera'), ps = (vivo.length ? vivo : ultimas).filter(p => p.id !== id), c = $('#otra'); if (c && ps.length) c.innerHTML = `<a class="boton" href="/pelea/${ps[Math.random() * ps.length | 0].id}">Mirar otra pelea</a>`; } catch { /* sin otra pelea no pasa nada */ }
}

// El enlace para compartir, /pelea/ID: sirve antes, durante y después de la pelea, con o sin cuenta.
const enlazada = +/^\/pelea\/(\d+)$/.exec(location.pathname)?.[1] || 0;
function publica(id) {
  let cierra = null, timer = 0, vivo = true;
  const vuelve = ms => { timer = setTimeout(ver, ms); }, limpia = () => { clearTimeout(timer); clearInterval(timer); cierra?.(); cierra = null; };
  const cartel = (h, pie) => { app.innerHTML = `<div class="anuncio"><div class="tope">${h}${pie}<p class="fila"><button data-a="compartir" data-id="${id}" data-n="Pelea de gladiadores">Compartir</button><a class="boton fuerte" href="/">${E ? 'Volver al ludus' : 'Abrir un ludus'}</a><span id="otra"></span></p></div></div>`; };
  async function ver() {
    let p; try { p = enHora(await api('pelea/' + id)).pelea; } catch (e) { if (!vivo) return; if (!e.codigo) return vuelve(4000); limpia(); return cartel('<h1>No está</h1>', `<p>${esc(e.message)}</p>`); }
    if (!vivo) return; limpia();
    if (p.estado === 'envivo') return void (cierra = enVivo(id, () => vuelve(2500)));
    // Duelos con final: se muestra el duelo que está en vivo; entre uno y otro, se espera el siguiente.
    const enCurso = p.duelos?.find(d => d.estado === 'envivo'); if (enCurso) return void (cierra = enVivo(enCurso.id, () => vuelve(2500)));
    if (p.repetible) return void (cierra = repetir(id));
    const duelo = `<h1><span class="rojo">${esc(p.ludus[0])}</span> <span>contra</span> <span class="azul">${esc(p.ludus[1])}</span></h1>`;
    if (p.formato === 'duelos' && p.estado !== 'pendiente') { const ds = (p.duelos ?? []).filter(d => d.repetible).map(d => `<a class="boton" href="/pelea/${d.id}">${DUELO[d.orden]}</a>`).join(''); cartel(duelo, `<p>${p.estado === 'terminada' ? 'Los duelos terminaron.' : 'Entre duelo y duelo: el siguiente empieza enseguida.'}</p>${ds ? `<p class="fila">${ds}</p>` : ''}`); return p.estado === 'terminada' ? void otra(id) : vuelve(4000); }
    if (p.estado === 'terminada') { cartel(duelo, '<p>Esta pelea ya terminó y no tiene repetición.</p>'); return void otra(id); }
    cartel(duelo, `<p class="cuando">${cuando(p.fecha)} ${horaDe(p.inicio)}</p><p>${p.tipo === 'coliseo' ? 'En el Coliseo. ' : ''}${p.formato === 'duelos' ? 'Duelos con final: primero los titulares, después los otros dos y, si ganó uno cada uno, la final. ' : p.formato === 'duelo' ? `${DUELO[p.orden]} de la tarde. ` : ''}Se mira acá, sin cuenta. Empieza sola en <strong class="num" id="falta"></strong></p>`);
    const pasa = () => { const n = (p.inicio - Date.now() - desfase) / 1000 | 0; if (n < 0) { clearInterval(timer); return vuelve(2500); } const f = x => String(x).padStart(2, '0'); $('#falta').textContent = `${n >= 86400 ? (n / 86400 | 0) + ' d ' : ''}${f((n / 3600 | 0) % 24)}:${f((n / 60 | 0) % 60)}:${f(n % 60)}`; }; timer = setInterval(pasa, 1000); pasa();
  }
  ver(); return () => { vivo = false; limpia(); };
}

async function ruta() {
  cerrarPelea?.(); cerrarPelea = null; cerrarMuestra?.(); const [t, id] = location.hash.slice(1).split('/'); if (enlazada) return void (cerrarPelea = publica(enlazada));
  if (E && t === 'vivo') return void (cerrarPelea = enVivo(+id)); if (E && t === 'ver') return void (cerrarPelea = repetir(+id)); if (E && t === 'practica') return void (cerrarPelea = practicar(+id)); if (E && t === 'ejercicio') return void (cerrarPelea = ejercicio(+id));
  if (E) try { recibir(await api('estado')); } catch { } dibujar();
}
async function cargar() { try { recibir(await api('estado')); if (E.ludus.invitado) try { I = await api('ingreso'); } catch { }
  const q = { '#progreso-guardado': 'Listo: tu ludus quedó guardado con tu cuenta de Google.', '#cuenta-ocupada': 'Esa cuenta de Google ya tiene un ludus. Seguís como invitado.' }[location.hash]; if (q) { avisar(q); history.replaceState(null, '', '/'); }
  await ruta(); } catch (e) { if (e.codigo === 401) { E = null; try { I = await api('ingreso'); } catch { } enlazada ? ruta() : entrada(); } else avisar('No se pudo conectar con el servidor.'); } }
addEventListener('hashchange', ruta);
// Esc cierra el panel. Con el teclado, Enter o espacio entran a un edificio.
addEventListener('keydown', e => {
  if (!E || cerrarPelea || e.target.matches?.('input,select,textarea')) return; const l = e.target.closest?.('[data-lugar]');
  if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = EDIFICIOS[l.dataset.lugar]; }
  if (e.key === 'Escape' && $('.pueblo .panel')) $('.panel .cerrar').click();
});
let ultima = Date.now(), tocando = 0; // con una lista recién abierta no se redibuja, para no cerrarla
for (const t of ['pointerdown', 'keydown']) addEventListener(t, e => { if (e.target.matches?.('select')) tocando = Date.now(); });
setInterval(async () => { // cuenta regresiva, y estado fresco cada 30 s o cuando arranca una pelea
  if (!E || cerrarPelea) return; proxima(); const t = Date.now(), toca = todas().some(p => p.estado === 'pendiente' && p.inicio + 1500 < t + desfase);
  if (t - ultima > (toca ? 3000 : 30000) && !document.hidden) { ultima = t; try { recibir(await api('estado')); if (Date.now() - tocando > 15000) dibujar(); } catch { } }
}, 1000);
cargar();
