// Pantallas del ludus. Habla con la API; las reglas están en el servidor.
import { CLASES, BESTIAS, AMBIENTES, TACTICAS, STATS, ESTILOS, NIVELES_HAB, GRADUA, SUBE, ambienteDe, estiloDe, aguanteDe, nivelDe, puntosDe, interno, novatoDe, bestiasDe, opcionesDe, requisitos, cumple, rangoDe } from '/comun/clases.js';
import { CONFIG, crearCombate, avanzar, aplicar, explicar, foto } from '/comun/combate.js';
import { Vista, icono, botonesTribuna, botonesHabilidad } from './vista.js';
import { Coliseo } from './coliseo.js';
import { alVer, ficha, iconoEstado, pideTexto, pistaHab } from './pista.js';

const app = document.getElementById('app'), $ = (q, r = app) => r.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $$ = n => Math.round(n).toLocaleString('es-AR');
const AREAS = { ...STATS, maestria: { nombre: 'Maestría', d: 'El oficio: con 4 se gradúa y después destraba habilidades.' }, descanso: { nombre: 'Descansar' } };
const op = (o, x) => Object.entries(o).map(([k, c]) => `<option value="${k}" ${k === x ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
const opEntrena = g => op(AREAS, g.entrena) + `<optgroup label="Aprender a enfrentar">${op(Object.fromEntries(BESTIAS.filter(k => k !== g.clase).map(k => [`maestria:${k}`, { nombre: CLASES[k].nombre }])), g.entrena)}</optgroup>`;
const dia = f => new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const horaDe = ms => new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: Z.zona });
let E = null, Z = null, I = {}, /* cómo se entra: { google, alta } */ desfase = 0, cerrarPelea = null, cerrarMuestra = null;

const guardado = { get(k) { try { return localStorage[k]; } catch { } }, set(k, v) { try { localStorage[k] = v; } catch { } } };
function avisar(t) { const a = document.getElementById('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('si'), 3500); }
async function api(ruta, datos) {
  const r = await fetch('/api/' + ruta, datos ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) } : undefined), o = await r.json();
  if (!r.ok) throw Object.assign(new Error(o.error), { codigo: r.status }); return o;
}
const enHora = e => { Z = { hoy: e.hoy, zona: e.zona }; desfase = e.ahora - Date.now(); return e; }; // Z: día y zona del servidor, con o sin cuenta
const recibir = e => { E = enHora(e); };
async function hacer(ruta, datos, ok) { try { recibir(await api(ruta, datos)); if (ok) avisar(ok); dibujar(); } catch (e) { avisar(e.message); dibujar(); } }

const COLOR = ['rojo', 'azul'], K = BESTIAS, min = t => t.toLowerCase();
const fig = (c, color) => `<img class="fig" src="/web/bestia-${c}-${color}.webp" width="560" height="660" alt="" draggable="false">`;
const clase = c => `${icono(CLASES[c].ambiente, true)}${CLASES[c].nombre}`;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const cuando = f => { const n = Math.round((Date.parse(f) - Date.parse(Z.hoy)) / 864e5); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : (d => d[0].toUpperCase() + d.slice(1))(DIAS[new Date(f + 'T12:00:00Z').getUTCDay()]); };

// ---------- Entrada ----------
const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
function entrada(modo = 'registro') {
  const alta = I.google && I.alta, invitado = modo === 'invitado', puerta = I.google && !alta && !invitado, sinClave = alta || invitado, nuevo = !puerta && (sinClave || modo === 'registro');
  const jugar = '<div class="sinCuenta"><button type="button" data-i>Jugar como invitado</button><p>Sin cuenta. <strong>Si cerrás sesión, se pierde todo tu progreso.</strong></p></div>';
  app.innerHTML = `<div class="entrada"><div class="escena"><canvas aria-hidden="true"></canvas><h1>Gladiadores</h1></div>
    <div class="tope dos"><div><p class="lema">Mitad persona, mitad bestia. Vos los entrenás, ellos pelean.</p>
      <ol><li>Abrís un ludus, una escuela de gladiadores, de agua, de tierra o de aire. Empezás con dos novatos.</li><li>Cada día elegís qué entrena cada uno, quién sale a pelear y con qué táctica. Cuando un novato aprende el oficio, se gradúa y elegís en qué bestia se convierte.</li><li>A la noche, siempre a la misma hora, pelean. Dura menos de dos minutos y se mira en vivo.</li></ol><div class="mirar" hidden></div></div>
    ${puerta ? `<form action="/entrar/google"><h2>Entrá a tu ludus</h2><p>Si es tu primera vez, después elegís el nombre y el elemento.</p><button class="google">${G}Continuar con Google</button><p>Google solo nos confirma que sos vos, con un código. No le pedimos tu nombre, tu correo ni tus contactos.</p>${jugar}</form>` : `<form>${invitado ? '<h2>Jugá como invitado</h2><p class="ojo"><strong>Si cerrás sesión, se pierde todo tu progreso.</strong> También si borrás los datos del navegador o pasás 30 días sin entrar.</p>' : alta ? '<h2>Abrí tu ludus</h2>' : `<div class="solapas"><button type="button" data-m="registro" aria-pressed="${nuevo}">Abrir un ludus</button><button type="button" data-m="entrar" aria-pressed="${!nuevo}">Ya tengo uno</button></div>`}
      <label>Nombre del ludus<input id="nombre" name="nombre" required minlength="3" maxlength="24" autocomplete="${sinClave ? 'off' : 'username'}"></label>${sinClave ? '' : `<label>Clave${nuevo ? ', de 8 caracteres o más' : ''}<input id="clave" name="clave" type="password" required minlength="8" autocomplete="${nuevo ? 'new' : 'current'}-password"></label>`}
      ${nuevo ? `<fieldset class="eleg"><legend>El elemento de tu ludus, para siempre</legend><div>${Object.entries(AMBIENTES).map(([k, a], i) => `<label>${fig(novatoDe(k), 'rojo')}<input type="radio" name="elemento" value="${k}" ${i === 0 ? 'checked' : ''}><span>${icono(k)}${a.nombre}</span></label>`).join('')}</div></fieldset><p class="info" aria-live="polite"></p>` : ''}
      <button class="fuerte">${nuevo ? 'Abrir el ludus' : 'Entrar'}</button>${alta ? '<p><a href="/entrar/google">Usar otra cuenta de Google</a></p>' : invitado ? '<p><button type="button" class="suelto" data-v>Volver</button></p>' : jugar}</form>`}</div></div>`;
  muestra($('.escena canvas')); invitarAMirar(); const q = { '#ingreso-cancelado': 'No entraste: se canceló en Google.', '#ingreso-fallo': 'No se pudo entrar con Google. Probá de nuevo.' }[location.hash]; if (q) { avisar(q); history.replaceState(null, '', '/'); }
  $('[data-i]')?.addEventListener('click', () => { entrada('invitado'); $('#nombre').focus(); }); $('[data-v]')?.addEventListener('click', () => entrada());
  if (puerta) return; const f = $('form'), info = () => { if (!nuevo) return; const a = AMBIENTES[f.elemento.value]; $('.info').innerHTML = `${a.d} Tus gladiadores se gradúan de <strong>${bestiasDe(f.elemento.value).map(c => min(CLASES[c].nombre)).join(' o ')}</strong>. Le gana a ${min(AMBIENTES[a.vence].nombre)}.`; }; f.onchange = info; info();
  if (!sinClave) $('.solapas').onclick = e => { const m = e.target.dataset.m; if (m && m !== modo) { const n = f.nombre.value; entrada(m); $('#nombre').value = n; $(`[data-m=${m}]`).focus({ preventScroll: true }); } };
  f.onsubmit = async e => { e.preventDefault(); try { await api(invitado ? 'registro' : modo, { invitado: invitado || undefined, nombre: f.nombre.value, clave: f.clave?.value, elemento: f.elemento?.value }); await cargar(); } catch (x) { avisar(x.message); if (alta && x.codigo === 401) { I.alta = false; entrada(); } } };
}
// Detrás del título pelean dos al azar, una pelea tras otra. No cuenta para nada.
function muestra(cv) {
  cerrarMuestra?.(); const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; let v, s, f, fin = 0, acum = 0, antes = 0, vivo = true; try { v = new Coliseo(cv, { calmo }); } catch { return; } // sin WebGL queda el título
  const uno = c => ({ nombre: '', clase: c, tactica: Object.keys(TACTICAS)[Math.random() * 3 | 0], fuerza: 50, agilidad: 50, resistencia: 50, maestria: 60 });
  const nueva = () => { const a = Math.random() * 6 | 0, b = (a + 1 + Math.random() * 5 | 0) % 6; s = crearCombate(uno(K[a]), uno(K[b]), Math.random() * 2 ** 31); f = foto(s); v.preparar(f); fin = 0; if (calmo) while (s.tick < 90 && !s.fin) { avanzar(s); f = foto(s); } }; nueva();
  const cuadro = t => { if (!vivo) return; requestAnimationFrame(cuadro); const dt = Math.min(0.1, (t - antes) / 1000 || 0.016); antes = t; if (document.hidden || cv.getBoundingClientRect().bottom < 0) return; if (calmo) return v.animar(f, v.listo ? 0.0001 : 0.5), void (v.listo = true);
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

// ---------- Marco ----------
const TABS = { ludus: ['Ludus', vLudus], obras: ['Obras', vObras], puerta: ['Puerta', vPuerta], liga: ['Liga', vLiga], coliseo: ['Coliseo', vColiseo], clases: ['Bestias', vClases] };
const todas = () => [...E.liga, ...E.coliseo, ...E.eventos].sort((a, b) => a.inicio - b.inicio), mia = p => p.a === E.ludus.id || p.b === E.ludus.id;
function dibujar() {
  const [tab] = location.hash.slice(1).split('/'); if (!E) return entrada();
  if (['vivo', 'ver', 'practica'].includes(tab)) return; // la pantalla de pelea se maneja sola
  cerrarMuestra?.(); const t = TABS[tab] ? tab : 'ludus', L = E.ludus, foco = document.activeElement?.dataset?.f, rival = $('#rival')?.value;
  app.innerHTML = `<header class="cab"><div class="tope"><h1>${icono(L.elemento, true)}${esc(L.nombre)}</h1><span class="num plata">${$$(L.dinero)} sestercios</span><span class="num">Fama ${$$(L.fama)}</span><button data-a="salir">Salir</button>
    <nav>${Object.entries(TABS).map(([k, [n]]) => `<a href="#${k}" ${k === t ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div></header>${L.invitado ? `<p class="ojo"><span class="tope"><span>Jugás como invitado: <strong>si cerrás sesión, se pierde todo.</strong></span>${I.google ? '<a href="/entrar/google">Guardar mi ludus con Google</a>' : ''}</span></p>` : ''}${t === 'ludus' ? `${vAnoche()}<section class="apuesta"><div class="tope"><div class="cita"></div>${vApuesta()}</div></section>` : ''}<main class="tope hoja">${TABS[t][1]()}</main>`;
  if (rival && $(`#rival option[value="${rival}"]`)) $('#rival').value = rival;
  proxima(); if (foco) $(`[data-f="${foco}"]`)?.focus();
  alVer('ayuda', $('.elige [data-pista]') ?? $('.hab'), 6000, 'Qué hace cada una|Pasá el mouse por encima. En el celular, dejá el dedo apoyado.');
}
function proxima() {
  const c = $('.cita'); if (!c || !E) return; const t = Date.now() + desfase, viva = todas().filter(p => p.estado === 'envivo'), v = viva.find(mia) ?? viva[0], p = v ?? todas().find(x => mia(x) && x.estado === 'pendiente') ?? todas().find(x => x.estado === 'pendiente');
  const quienes = p && `<p class="quienes"><span class="rojo">${esc(p.ludus[0])}</span> contra <span class="azul">${esc(p.ludus[1])}</span></p>`; let h, falta = '';
  if (v) h = `<h2>En vivo</h2>${quienes}<p class="pie"><a class="boton fuerte" href="#vivo/${v.id}">Ir a la tribuna</a></p>`;
  else if (p) { const s = Math.max(0, (p.inicio - t) / 1000 | 0), f = n => String(n).padStart(2, '0'); falta = `${s >= 86400 ? (s / 86400 | 0) + ' d ' : ''}${f((s / 3600 | 0) % 24)}:${f((s / 60 | 0) % 60)}:${f(s % 60)}`; h = `<h2>${cuando(p.fecha)} ${horaDe(p.inicio)}</h2>${quienes}<p class="pie">${mia(p) && !p.acepta[p.a === E.ludus.id ? 0 : 1] ? '<a href="#coliseo"><strong>Falta aceptar la invitación.</strong></a> ' : ''}Faltan <strong class="num" id="falta"></strong> <button class="suelto" data-a="compartir" data-id="${p.id}" data-n="${esc(p.ludus.join(' contra '))}">Invitar a mirar</button></p>`; }
  else h = '<h2>Hasta el lunes</h2><p class="pie">No quedan peleas esta semana. El lunes empieza otra fecha de liga.</p>';
  if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
  const x = $('#falta'); if (x) x.textContent = falta;
}
// Lo que dejó una pelea propia, en renglones. Sirve al final de la pelea y al volver.
const dejo = (p, nombre) => { const m = p.mio, L = []; if (m.plata) L.push(`<strong class="mas">+${$$(m.plata)} sestercios</strong>${m.murio ? ', con la compensación del organizador' : ''}`);
  if (m.murio) return [...L, `<strong class="menos">${esc(nombre)} murió en la arena.</strong>`];
  if (m.puntos) L.push(`${m.sube ? `<strong>Subió a maestría ${m.sube}</strong>` : 'Maestría'}: sumó ${m.puntos} ${m.puntos === 1 ? 'punto' : 'puntos'}${m.gradua ? '. <strong>Ya puede graduarse</strong>' : ''}`);
  if (m.herido) L.push(`<strong class="menos">Herido hasta el ${dia(m.herido)}</strong>`); return L; };
const verla = p => `${p.id}:${p.cambios.length}`;
// Al volver, primero qué pasó. El primer día, en cambio, invita a practicar.
function vAnoche() {
  const p = E.anoche, g = E.gladiadores.find(x => x.id === E.elegido) ?? E.gladiadores[0];
  if (!p) return !g || guardado.get('practico') === String(E.ludus.id) ? '' : `<section class="anoche"><div class="tope">${fig(g.clase, 'rojo')}<div><h2>Tu primera pelea puede ser ahora</h2><p>Probá a ${esc(g.nombre)} contra un rival parejo. No hay premio ni heridas, y podés repetir las veces que quieras.</p><p class="fila"><a class="boton fuerte" href="#practica/${g.id}">Pelea de práctica</a></p></div></div></section>`;
  if (guardado.get('visto') === verla(p)) return '';
  const i = p.mio.lado, gano = p.ganador === i, n = Math.round((Date.parse(Z.hoy) - Date.parse(p.fecha)) / 864e5), G = p.glad[i], falto = p.resumen?.ausente;
  return `<section class="anoche"><div class="tope">${G ? fig(G.clase, COLOR[i]) : ''}<div><h2>${n === 0 ? 'Hoy' : n === 1 ? 'Anoche' : `El ${dia(p.fecha).split(/[ ,]/)[0]}`} ${gano ? 'ganaste' : 'perdiste'}</h2><p>${falto ? gano ? `${esc(p.ludus[1 - i])} no pudo presentar gladiador.` : 'No tenías a nadie en condiciones de pelear.' : `${esc(G.nombre)} ${gano ? 'le ganó a' : 'perdió contra'} ${esc(p.glad[1 - i].nombre)}, de ${esc(p.ludus[1 - i])}.`}</p>
    <ul>${[...dejo(p, G?.nombre), ...p.cambios.map(esc)].map(x => `<li>${x}</li>`).join('')}</ul><p class="fila">${p.repetible ? `<a class="boton" href="#ver/${p.id}">Ver la repetición</a>` : ''}<button data-a="visto">Listo</button></p></div></div></section>`;
}
// La apuesta: a quién mando, con qué táctica, y cómo le iría contra cada uno de los tres que puede mandar el rival.
function vApuesta() {
  const g = E.gladiadores.find(x => x.id === E.elegido), r = E.rival, p = r && todas().find(x => x.id === r.pelea), yo = p?.b === E.ludus.id ? 1 : 0, tit = E.gladiadores.find(x => x.id === E.ludus.titular);
  const mios = E.gladiadores.map(x => `<button class="carta" data-a="titular" data-id="${x.id}" data-f="m${x.id}" aria-pressed="${x === g}" ${x.sano ? '' : 'disabled'}>${fig(x.clase, COLOR[yo])}<b>${esc(x.nombre)}</b><span>${clase(x.clase)}</span><small>${x.sano ? x === g ? 'Sale a pelear' : `Energía ${Math.round(x.energia)}` : 'Herido'}</small></button>`).join('');
  const cruce = x => { const q = ambienteDe(g.clase, x.clase), c = CLASES[x.clase]; return `<small class="${['peor', '', 'mejor'][q + 1]}">${['Te gana de ambiente', 'Ambiente parejo', 'Le ganás de ambiente'][q + 1]}</small>${c.novato ? '' : `<small class="${c.conviene === g.tactica ? 'mejor' : c.evitar === g.tactica ? 'peor' : ''}">${c.conviene === g.tactica ? 'Tu táctica lo complica' : c.evitar === g.tactica ? 'Tu táctica le sirve' : `Lo complica ${min(TACTICAS[c.conviene].nombre)}`}</small>`}`; };
  return `<div class="mesa"><div><h3>A quién mandás</h3><div class="cartas">${mios}</div>${tit && !tit.sano && g ? `<p>${esc(tit.nombre)} está herido: sale ${esc(g.nombre)}.</p>` : ''}
      ${g ? `<fieldset class="tacticas"><legend>Con qué táctica sale ${esc(g.nombre)}</legend>${Object.entries(TACTICAS).map(([k, t]) => `<label><input type="radio" name="tactica" value="${k}" data-c="tactica" data-id="${g.id}" data-f="t${k}" ${k === g.tactica ? 'checked' : ''}><b>${t.nombre}</b><span>${t.d}</span></label>`).join('')}</fieldset><p class="fila"><a class="boton" href="#practica/${g.id}">Practicar con esta táctica</a></p>` : '<p><strong>No tenés a nadie en condiciones de pelear.</strong> Si nadie se cura a tiempo, perdés la fecha.</p>'}</div>
    ${r ? `<div><h3>${esc(r.ludus)} manda a uno de estos</h3><div class="cartas">${r.gladiadores.map(x => `<div class="carta ${x.sano ? '' : 'no'}">${fig(x.clase, COLOR[1 - yo])}<b>${esc(x.nombre)}</b><span>${clase(x.clase)}</span>${x.sano ? g ? cruce(x) : '' : '<small>Herido, no puede salir</small>'}<dl class="num">${[...Object.keys(STATS), 'maestria'].map(k => `<div><dt>${AREAS[k].nombre}</dt><dd>${x.n[k]}</dd></div>`).join('')}</dl></div>`).join('')}</div><p>A cuál manda se sabe recién cuando empieza, y su táctica también. Agua le gana a tierra, tierra a aire y aire a agua: ayuda, pero no decide.</p></div>` : ''}</div>`;
}

// ---------- Pestañas ----------
// Nivel del 1 al 10. La barra tiene diez tramos y el último encendido se va llenando hasta el siguiente.
const stats = g => `<dl class="st">${[...Object.keys(STATS), 'maestria'].map(k => { const n = g.n[k], f = n > 9 ? 0 : (g[k] - puntosDe(n)) / SUBE[n - 1], falta = n > 9 ? '' : ` title="Faltan ${Math.ceil(puntosDe(n + 1) - g[k])} puntos para ${n + 1}"`; return `<div class="${g.entrena === k && g.ludus_id ? 'on' : ''}"${falta}><dt>${AREAS[k].nombre}</dt><dd>${n}</dd><i style="--n:${n * 10}%;--f:${(n + f) * 10}%"></i></div>`; }).join('')}</dl>`;
// Cómo pelea: su estilo y cuántas heridas aguanta.
const modo = g => { const f = { clase: g.clase, ...Object.fromEntries(Object.entries(g.n).map(([k, v]) => [k, interno(v)])) }, e = ESTILOS[estiloDe(f)]; return `<p>${e ? `<strong>${e.nombre}.</strong> ${e.d}` : '<strong>Parejo.</strong> Todavía no tiene un estilo propio: despunta cuando una stat se separa del resto.'} Aguanta ${aguanteDe(f)} heridas.</p>`; };
// La maestría en otras bestias sirve para enfrentarlas.
const conoce = g => { const o = Object.entries(g.maestrias).map(([k, v]) => [k, nivelDe(v)]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]); return o.length ? `<p>Sabe enfrentar: ${o.map(([k, n]) => `${min(CLASES[k].nombre)} ${n}`).join(', ')}.</p>` : ''; };
const pide = q => Object.entries(q).map(([k, v]) => `${min(AREAS[k].nombre)} ${v}`).join(', ').replace(/, ([^,]*)$/, ' y $1');
const plata = c => { const f = c - E.ludus.dinero; return f > 0 ? `te faltan ${$$(f)}` : ''; };
// Lo que aprende un novato, y la graduación cuando llega.
function novato(g) {
  const m = g.n.maestria, L = [[1, 'Atacar y cubrirse'], [2, 'Desviar'], [3, 'Esquivar a un costado'], [GRADUA, 'Graduarse y elegir su bestia']];
  return `<ul class="habs">${L.map(([n, t]) => `<li class="${m >= n ? 'si' : ''}">${m >= n ? `<strong>${t}</strong>` : `${t}, con maestría ${n}`}</li>`).join('')}</ul>${g.orientado ? `<p>Vino orientado a <strong>${min(CLASES[g.orientado].nombre)}</strong>${g.arma ? ' y trae el arma: ahorra parte del equipo' : ''}.</p>` : ''}
    ${m >= GRADUA ? `<div class="gradua"><h4>Ya puede graduarse</h4>${Object.entries(g.equipo).map(([k, c]) => `<button class="${plata(c) ? '' : 'fuerte'}" data-a="graduar" data-id="${g.id}" data-k="${k}" data-n="${esc(g.nombre)}" ${plata(c) ? 'disabled' : ''}>${fig(k, 'rojo')}<b>${CLASES[k].nombre}</b><span>${CLASES[k].ventaja}</span><span>Equipo: ${$$(c)}${plata(c) ? `, ${plata(c)}` : ''}</span></button>`).join('')}</div>` : ''}`;
}
// Una de dos habilidades por nivel de maestría. Los rangos suben solos. Qué hace cada una está en su cuadrito.
const deHoy = () => E.rival?.gladiadores ?? [], pistaDe = (g, h) => pistaHab(g.clase, h, { yo: g.n, rango: rangoDe(g.clase, h, g.n), rivales: deHoy(), pide: rangoDe(g.clase, h, g.n) ? '' : pide(requisitos(g.clase, h)) });
function habilidades(g) {
  const una = h => ficha(h, pistaDe(g, h));
  return `<ul class="habs">${CLASES[g.clase].habilidades.filter(h => !h.nv).map(h => `<li class="si">${una(h)}</li>`).join('')}${NIVELES_HAB.map(nv => {
    const ops = opcionesDe(g.clase, nv), h = ops.find(x => x.op === g.elige[nv]), otra = ops.find(x => x !== h), va = x => cumple(g.n, requisitos(g.clase, x));
    if (h) { const ra = rangoDe(g.clase, h, g.n), c = E.reglas.cambio.costo[nv], sig = ra < 3 && requisitos(g.clase, h, ra + 1); return `<li class="si">${una(h)}${ra ? ` Rango ${ra}${sig ? `; el ${ra + 1}, con ${pide(sig)}` : ''}.` : ''}${g.estudiando && g.estudia === nv ? ` <strong class="peor">La aprende el ${dia(g.estudia_hasta)}.</strong>` : ''}
      <details><summary>Cambiar</summary><div class="fila">${una(otra)}${va(otra) && !g.estudiando ? `<button data-a="elegir" data-id="${g.id}" data-nv="${nv}" data-op="${otra.op}" data-n="${esc(otra.nombre)}" data-c="${c}" ${plata(c) ? 'disabled' : ''}>Cambiar por ${$$(c)} y ${E.reglas.cambio.dias} días${plata(c) ? `, ${plata(c)}` : ''}</button>` : ''}</div></details></li>`; }
    if (!ops.some(va)) return `<li>${ops.map(una).join(' o ')} ${g.n.maestria < nv ? `con maestría ${nv}` : 'cuando suba las stats'}</li>`;
    return `<li class="elige"><strong>Elegí una:</strong><div>${ops.map(x => `<button class="${va(x) ? 'fuerte' : 'falta'}" data-a="elegir" data-id="${g.id}" data-nv="${nv}" data-op="${x.op}" data-pista="${esc(pistaDe(g, x))}" ${va(x) ? '' : 'aria-disabled="true"'}><b>${x.deja ? iconoEstado(x.deja) : ''}${x.nombre}</b>${va(x) ? '' : `<small>Pide ${pide(requisitos(g.clase, x))}</small>`}</button>`).join('')}</div></li>`; }).join('')}</ul>`;
}
function vLudus() {
  const sueldos = [...E.gladiadores, ...E.entrenadores].reduce((n, x) => n + x.sueldo, 0), libres = E.ludus.camas - E.gladiadores.length, I = E.ludus.ingresos, entra = I.arena + I.taller;
  return `<section><h2>Tus gladiadores</h2><p>Entrenan cada noche después de las peleas. La maestría sube poco entrenando y mucho peleando, sobre todo en el Coliseo.</p>${E.gladiadores.map(g => `<article class="g"><div class="retrato">${fig(g.clase, 'rojo')}</div>
      <div class="dat"><h3>${esc(g.nombre)}</h3><p>${clase(g.clase)}. Ganó ${g.victorias} y perdió ${g.derrotas}.</p>
        <p>${g.sano ? '' : `<strong class="peor">Herido hasta el ${dia(g.baja_hasta)}.</strong> `}Energía ${Math.round(g.energia)}, moral ${Math.round(g.moral)}.</p>${stats(g)}
        <label>Qué entrena<select id="e${g.id}" data-c="entrena" data-id="${g.id}" data-f="e${g.id}">${opEntrena(g)}</select></label></div>
      <div class="sabe">${modo(g)}${conoce(g)}${CLASES[g.clase].novato ? novato(g) : habilidades(g)}<button class="suelto" data-a="despedir" data-id="${g.id}" data-n="${esc(g.nombre)}">Despedir a ${esc(g.nombre)}</button></div></article>`).join('')}
      ${libres > 0 ? `<div class="libre"><p><strong>Te ${libres === 1 ? 'queda un lugar' : `quedan ${libres} lugares`}.</strong> ${E.voluntarios.length ? `En la puerta hay ${E.voluntarios.length} esperando.` : 'El lunes llegan voluntarios nuevos.'}</p><a class="boton fuerte" href="#puerta">Ir a la puerta</a></div>` : ''}</section>
    <section class="sec"><h2>Entrenadores</h2>${E.entrenadores.length ? `<ul class="lista">${E.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${AREAS[e.area].nombre.toLowerCase()} nivel ${e.nivel}</span><span class="fila"><span>${e.sueldo} por día</span><button class="suelto" data-a="despedirEntrenador" data-id="${e.id}" data-n="${esc(e.nombre)}">Despedir</button></span></li>`).join('')}</ul>` : '<p>No tenés ninguno. Un entrenador acelera a todos los que practican su especialidad. <a href="#puerta">Ver quién se ofrece</a></p>'}</section>
    <section class="sec"><h2>Cuentas</h2><p>Los sueldos te cuestan ${$$(sueldos)} por día${entra ? ` y el ludus junta ${$$(entra)}` : ''}. Suben con el nivel de cada gladiador.</p><ul class="lista">${E.novedades.map(n => `<li><span>${esc(n.texto)} <span class="suave">${dia(n.fecha)}</span></span>${n.monto ? `<span class="num ${n.monto > 0 ? 'mas' : 'menos'}">${n.monto > 0 ? '+' : ''}${$$(n.monto)}</span>` : ''}</li>`).join('')}</ul></section>`;
}
function vPuerta() {
  const L = E.ludus, lleno = E.gladiadores.length >= L.camas, boton = (x, a) => a === 'contratar' && lleno ? '' : a !== 'contratar' && E.entrenadores.length >= L.lugaresEntrenador ? '' : plata(x.prima) ? `<button disabled>Cuesta ${$$(x.prima)}, ${plata(x.prima)}</button>` : `<button class="fuerte" data-a="${a}" data-id="${x.id}">Contratar por ${$$(x.prima)}</button>`;
  return `<section><h2>Voluntarios en tu puerta</h2><p>Son novatos de ${min(AMBIENTES[L.elemento].nombre)} y esperan solo por vos hasta el lunes, cuando llega otra tanda. Con una Puerta mejor vienen más, y más preparados.</p>${lleno ? `<p class="nota">Tenés las ${L.camas} camas ocupadas. ${L.camas < 3 ? 'Podés <a href="#obras">agregar la tercera</a> o' : 'Hay que'} <a href="#ludus">despedir a uno</a>.</p>` : ''}${E.voluntarios.length ? `<div class="puestos">${E.voluntarios.map(g => `<article class="g puesto"><div class="retrato">${fig(g.clase, 'azul')}</div><div class="dat"><h3>${esc(g.nombre)}</h3><p>${clase(g.clase)}${g.orientado ? `, orientado a ${min(CLASES[g.orientado].nombre)}` : ''}.${g.arma ? ' Trae el arma.' : ''}</p>${stats(g)}</div><div class="sabe">${modo(g)}<p>Pide ${$$(g.prima)} para firmar y ${g.sueldo} por día.</p>${boton(g, 'contratar')}</div></article>`).join('')}</div>` : '<p style="margin-top:16px"><strong>No queda nadie esperando.</strong> El lunes llega otra tanda.</p>'}</section>
    <section class="sec"><h2>Entrenadores</h2><p>Todos los ludus ven a los mismos y cambian cada día. El primero que firma se lo lleva.</p>${E.entrenadores.length >= L.lugaresEntrenador ? `<p class="nota">Ya tenés ${L.lugaresEntrenador} entrenadores, que es lo que entra.</p>` : ''}<ul class="lista">${E.mercado.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${min(AREAS[e.area].nombre)} nivel ${e.nivel}<br><span class="suave">Suma un ${Math.round(e.nivel * E.reglas.entrenar.ayuda * 100)}% a ese entrenamiento. Sueldo: ${e.sueldo} por día</span></span>${boton(e, 'contratarEntrenador')}</li>`).join('')}</ul></section>`;
}
const nro = n => n.toLocaleString('es-AR'), tramos = (n, de) => `<span class="tramos" role="img" aria-label="nivel ${n} de ${de}">${Array.from({ length: de }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</span>`;
function vObras() {
  const L = E.ludus, R = E.reglas.espacios, sinPlata = c => plata(c) ? 'disabled' : '', paga = c => plata(c) ? `, ${plata(c)}` : '';
  return `<section><h2>Dónde entrenan</h2><p>Cada noche, el que entrena suma los puntos de ese espacio. Mientras dura la obra se entrena como antes.</p><ul class="lista obras">${Object.entries(L.espacios).map(([k, e]) => { const c = R.costo[e.n], d = R.dias[e.n]; return `<li><span><b>${AREAS[k].nombre}</b>${tramos(e.anda, 5)}<span class="suave">${nro(R.puntos[e.anda - 1])} puntos por noche</span></span>${e.anda < e.n ? `<strong>En obra hasta el ${dia(e.hasta)}: va a dar ${nro(R.puntos[e.n - 1])}</strong>` : c ? `<button data-a="obra" data-k="${k}" data-f="o${k}" ${sinPlata(c)}>Ampliar a ${nro(R.puntos[e.n])} por ${$$(c)}${paga(c)}. ${d === 1 ? 'Tarda un día' : `Tarda ${d} días`}</button>` : '<strong>Al máximo</strong>'}</li>`; }).join('')}</ul></section>
    <section class="sec"><h2>Mejoras del ludus</h2><p>Quedan listas en el momento.${L.ingresos.arena + L.ingresos.taller ? ` Con las que tenés entran ${$$(L.ingresos.arena + L.ingresos.taller)} por día.` : ' La arena propia y el taller dejan plata todos los días.'}</p><ul class="lista obras">${Object.entries(E.mejoras).map(([k, m]) => { const n = L.mejoras[k], c = m.costo[n], falta = m.pide && !L.mejoras[m.pide]; return `<li><span><b>${m.nombre}</b>${m.costo.length > 1 ? tramos(n, m.costo.length) : ''}<span class="suave">${n ? `Tenés: ${m.d[n - 1]} ` : ''}${c ? `${n ? 'Sigue: ' : ''}${m.d[n]}` : ''}</span></span>${!c ? '<strong>Hecho</strong>' : falta ? `<span class="suave">Primero hace falta ${min(E.mejoras[m.pide].nombre)}</span>` : `<button data-a="mejorar" data-k="${k}" data-f="m${k}" ${sinPlata(c)}>${m.costo.length > 1 && n ? 'Mejorar' : 'Construir'} por ${$$(c)}${paga(c)}</button>`}</li>`; }).join('')}</ul></section>`;
}
const pelea = p => { const r = p.estado === 'terminada', x = i => `<span class="${i ? '' : 'l'} ${r && p.ganador !== i ? 'perdio' : i ? 'azul' : 'rojo'}"><b>${esc(p.ludus[i])}</b>${p.glad[i] ? `<small>${icono(CLASES[p.glad[i].clase].ambiente)}${esc(p.glad[i].nombre)}, ${CLASES[p.glad[i].clase].nombre.toLowerCase()}${p.resumen?.vive === false && p.ganador !== i ? '. Murió' : ''}</small>` : ''}</span>`; return `<li class="pj">${x(0)}<span class="h num">${horaDe(p.inicio)}</span>${x(1)}<span class="x">${p.estado === 'envivo' ? `<a class="boton fuerte" href="#vivo/${p.id}">En vivo</a>` : p.repetible ? `<a class="boton" href="#ver/${p.id}">Repetición</a>` : ''}</span></li>`; };
const cartelera = ps => { let d; return `<ul class="lista">${ps.map(p => (p.fecha !== d ? `<li class="dia">${cuando(d = p.fecha)} ${+p.fecha.slice(8)}</li>` : '') + pelea(p)).join('')}</ul>`; };
function vLiga() {
  return `<section><h2>${E.novatos ? 'División de novatos' : `División ${E.ludus.division} de ${E.divisiones}`}</h2><p>Se pelea de lunes a viernes. ${E.novatos ? 'Acá empiezan todos: el primero sube a pelear con los que ya se graduaron.' : 'El primero sube y el último baja.'}</p><table><thead><tr><th>Ludus</th><th class="d">Peleas</th><th class="d">Ganadas</th><th class="d" title="Hechas menos recibidas">Heridas</th></tr></thead><tbody>${E.tabla.map(l => `<tr class="${l.id === E.ludus.id ? 'yo' : ''}"><td>${esc(l.nombre)}${l.bot ? ' <span class="suave">(computadora)</span>' : ''}</td><td class="d">${l.pj}</td><td class="d">${l.g}</td><td class="d">${l.dif > 0 ? '+' : ''}${l.dif}</td></tr>`).join('')}</tbody></table></section><section class="sec"><h2>Cartelera de la semana</h2>${cartelera(E.liga)}</section>`;
}
function vColiseo() {
  const inv = [...E.coliseo, ...E.eventos].filter(p => mia(p) && p.estado === 'pendiente' && !(p.tipo === 'evento' && p.a === E.ludus.id)), puede = E.ludus.mejoras.arena > 2;
  return `<section><h2>Coliseo</h2><p>Sábados y domingos. Cada viernes se invita a los ludus con más fama; el domingo pelean los cuatro primeros. Paga mejor, pero acá sí se puede morir.</p>
    ${inv.map(p => { const ok = p.acepta[p.a === E.ludus.id ? 0 : 1]; return `<div class="invita"><div><h3>${ok ? 'Vas a pelear' : 'Te invitan a pelear'}${p.tipo === 'evento' ? ` en la arena de ${esc(p.ludus[0])}` : ' en el Coliseo'}</h3><p>${dia(p.fecha)} a las ${horaDe(p.inicio)}, ${esc(p.ludus.join(' contra '))}</p></div><button class="${ok ? '' : 'fuerte'}" data-a="invitacion" data-id="${p.id}" data-v="${ok ? 0 : 1}">${ok ? 'Bajarme' : 'Aceptar la pelea'}</button></div>`; }).join('')}
    ${E.coliseo.length ? cartelera(E.coliseo) : '<p style="margin-top:16px"><strong>Las invitaciones salen el viernes.</strong></p>'}</section>
    <section class="sec"><h2>Arenas propias</h2><p>Con la arena en nivel 3 invitás a otro ludus a pelear en tu casa, una vez por semana. Te queda la taquilla y nadie muere.</p>${puede && E.eventos.some(p => p.a === E.ludus.id && p.estado !== 'cancelada') ? '<p style="margin-top:12px"><strong>Ya invitaste esta semana.</strong></p>' : puede ? `<form class="fila evento" id="evento"><label>A quién invitás<select id="rival">${E.rivales.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label><button class="fuerte">Invitar para mañana</button></form>` : `<p style="margin-top:12px"><a class="boton" href="#obras">Ver la obra de la arena</a></p>`}${E.eventos.length ? cartelera(E.eventos) : ''}</section>`;
}
const barra = n => Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join(''), de5 = n => Math.max(1, Math.min(5, Math.round(n)));
const pega = c => { const g = Object.values(CLASES[c].golpes).filter(x => x.filo), p = g.reduce((n, x) => n + x.peso, 0); return g.reduce((n, x) => n + x.peso * x.filo, 0) / p; };
const NOTAS = { Vida: c => CLASES[c].aguante, Golpe: c => de5(pega(c) * 10), Velocidad: c => de5((CLASES[c].vel - 2.4) / 0.21) };
function vClases() {
  return `<section><h2>Agua le gana a tierra, tierra a aire, aire a agua</h2><p>El ambiente ayuda pero no decide: gana cerca de 6 de cada 10. Con la táctica que complica al rival, ese cruce se empareja.</p><p style="margin-top:16px"><a class="boton" href="/laboratorio">Probarlas en el laboratorio</a></p></section>
    <section class="sec"><h2>Todos empiezan de novatos</h2><div class="novatos">${Object.keys(AMBIENTES).map(a => fig(novatoDe(a), 'rojo')).join('')}<p>Con maestría 1 atacan y se cubren. Con 2 aprenden a desviar, con 3 a esquivar y con 4 se gradúan: elegís una de las dos bestias de su elemento y le comprás el equipo. Después eligen una de dos habilidades con maestría 4, 5, 7 y 9.</p></div></section>
    ${Object.entries(AMBIENTES).map(([a, x]) => `<section class="sec"><h2>${icono(a)}${x.nombre}</h2><p>${x.d}</p><div class="clases">${K.filter(k => CLASES[k].ambiente === a).map((k, i) => { const c = CLASES[k]; return `<article class="bestia"><div class="retrato">${fig(k, COLOR[i])}</div><div><h3>${c.nombre}</h3><p>${c.arma}.</p><dl class="notas">${Object.entries(NOTAS).map(([n, f]) => `<dt>${n}</dt><dd role="img" aria-label="${f(k)} de 5">${barra(f(k))}</dd>`).join('')}</dl></div><div class="sabe"><p>${c.ventaja} ${c.contra}</p><p>Lo complica <strong>${min(TACTICAS[c.conviene].nombre)}</strong>; le sirve que el rival elija ${min(TACTICAS[c.evitar].nombre)}.</p><p>El equipo cuesta ${$$(c.equipo)}.</p><ul class="habs">${c.habilidades.filter(h => !h.nv).map(h => `<li class="si">${ficha(h, pistaHab(k, h))} Viene con el equipo</li>`).join('')}${NIVELES_HAB.map(nv => `<li><strong>Con maestría ${nv}, una:</strong><div class="fila">${opcionesDe(k, nv).map(h => ficha(h, pistaHab(k, h, { pide: pideTexto(k, h) }))).join('')}</div></li>`).join('')}</ul></div></article>`; }).join('')}</div></section>`).join('')}`;
}
app.addEventListener('submit', e => { if (e.target.id === 'evento') { e.preventDefault(); hacer('evento', { rival: +$('#rival').value }, 'Invitación enviada para mañana.'); } });
app.addEventListener('change', e => { const d = e.target.dataset; if (d.c) tocando = 0, hacer('gladiador', { id: +d.id, [d.c]: e.target.value }); });
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; const a = b.dataset.a, id = +b.dataset.id;
  if (a === 'salir' && E.ludus.invitado && !confirm(`Jugás como invitado. Si cerrás sesión, ${E.ludus.nombre} se pierde para siempre. ¿Cerrar igual?`)) return;
  if (a === 'salir') return api('salir', {}).then(() => { E = null; location.hash = ''; I.alta = false; entrada(); }).catch(x => avisar(x.message));
  if (a === 'visto') { guardado.set('visto', verla(E.anoche)); return dibujar(); } if (a === 'denuevo') return ruta();
  if (a === 'compartir') return compartir(id, b.dataset.n);
  if (a === 'titular') return hacer('gladiador', { id, titular: true }); if (a === 'invitacion') return hacer(a, { id, acepta: b.dataset.v === '1' });
  if (a === 'obra') return hacer(a, { espacio: b.dataset.k }, 'Empezó la obra.'); if (a === 'mejorar') return hacer(a, { mejora: b.dataset.k }, 'Listo.');
  if (a === 'graduar') { if (confirm(`¿${b.dataset.n} se gradúa de ${min(CLASES[b.dataset.k].nombre)}? Es para siempre.`)) hacer(a, { id, clase: b.dataset.k }, `Ahora es ${min(CLASES[b.dataset.k].nombre)}.`); return; }
  if (a === 'elegir') { if (b.dataset.c && !confirm(`¿Cambiar por ${b.dataset.n}? Cuesta ${$$(+b.dataset.c)} y pelea sin ninguna de las dos por ${E.reglas.cambio.dias} días.`)) return; return hacer(a, { id, nivel: +b.dataset.nv, op: b.dataset.op }, 'Aprendida.'); }
  if (a.startsWith('despedir') && !confirm(`¿Despedir a ${b.dataset.n}? Se va del ludus y no vuelve.`)) return; hacer(a, { id }, a.startsWith('contratar') ? 'Firmó con tu ludus.' : '');
});

// ---------- Pelea en vivo o repetida ----------
function marcoPelea(id) { // sin id, es una práctica
  app.innerHTML = `<div class="pelea"><div id="v"></div><div class="tope" id="trib" hidden><div class="fila" id="lado" style="margin-block:14px 10px"></div><div id="mando" hidden></div><div id="acc"></div></div><div class="tope" id="res" style="margin-top:22px"></div>${E ? '' : '<div class="tope" id="sumate" style="margin-top:22px"><p>Estás mirando sin cuenta. Con un ludus propio podés alentar, abuchear y mandar a pelear a tus gladiadores.</p></div>'}<div class="tope fila" style="margin-top:18px">${E ? '' : '<a class="boton fuerte" href="/">Abrir un ludus</a>'}${id ? `<button data-a="compartir" data-id="${id}" data-n="Pelea de gladiadores">Compartir</button>` : ''}<span id="otra"></span>${E ? '<a class="boton" id="volver" href="/#ludus">Volver al ludus</a>' : ''}</div></div>`; scrollTo(0, 0);
  const v = new Vista($('#v')); return v;
}
// lado: cuál es el propio, o null si se mira de afuera. deja: renglones con lo que se llevó.
function resultado(g, r, lado = null, deja = []) {
  const w = r.ganador, P = g[1 - w], mio = g[lado], lineas = `<ul>${r.lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`, consejo = mio ? r.consejos?.[lado] ?? (lado !== w && r.consejo) : r.consejo;
  $('#res').innerHTML = mio ? `<h2>${lado === w ? '¡Ganaste!' : 'Perdiste'}</h2><p><strong>${esc(mio.nombre)}</strong> ${lado === w ? 'le ganó a' : 'perdió contra'} ${esc(g[1 - lado].nombre)}.</p>${deja.length ? `<ul class="deja">${deja.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${r.lineas.length ? `<h3>Cómo perdió ${esc(P.nombre)}</h3>${lineas}` : ''}${consejo ? `<p><strong>Para ${esc(mio.nombre)}:</strong> ${esc(consejo)}</p>` : ''}`
    : `<h2>Ganó ${esc(g[w].nombre)}</h2>${r.vive === false ? `<p>No hubo clemencia para ${esc(P.nombre)}.</p>` : ''}${lineas}${consejo ? `<p>Para ${esc(P.nombre)}: ${esc(consejo)}</p>` : ''}`;
}
// El final de una pelea propia: trae del servidor lo que dejó, y ya no hace falta contarla al volver.
async function propia(id, g, r, lado, ya) {
  resultado(g, r, lado, ya && dejo(ya, g[lado].nombre)); const v = $('#volver'); if (v) { v.textContent = 'Preparar la próxima pelea'; v.classList.add('fuerte'); }
  try { recibir(await api('estado')); } catch { return; } const p = [E.anoche, ...todas()].find(x => x?.id === id && x.mio); if (!p) return;
  if (E.anoche?.id === id) guardado.set('visto', verla(E.anoche)); if ($('#res') && $('#volver') === v) resultado(g, r, lado, dejo(p, g[lado].nombre));
}
function enVivo(id, cortada) {
  const v = marcoPelea(id), es = new EventSource('/api/envivo/' + id); let bando = 0, s, fin = false, votado = false, tomar = 0, propio = null;
  const mandar = (r, o) => api(r, { id, ...o }).catch(e => avisar(e.message)), tribuna = botonesTribuna($('#acc'), tipo => mandar('publico', { tipo, bando }));
  // Quién decide se recuerda de una pelea a otra.
  const poder = botonesHabilidad($('#mando'), hab => mandar('habilidad', { hab }), lado => mandar('esquivar', { lado }), valor => { try { localStorage.mando = valor ? 1 : ''; } catch { } mandar('manual', { valor }); });
  const act = (s, b) => { tribuna(s, b); if (!$('#mando').hidden) poder(s, b); };
  es.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.k === 'hola') {
      s = d.f; v.preparar(s); if (d.falta > 0) { v.arena.festejar(); v.cartel(`${s.g[0].nombre} contra ${s.g[1].nombre}`, d.falta * 1000); }
      propio = d.a === E?.ludus.id ? 0 : d.b === E?.ludus.id ? 1 : null; bando = propio ?? 0; $('#trib').hidden = !E; $('#mando').hidden = propio === null; let aMano = false; try { aMano = !!localStorage.mando; } catch { } if (propio !== null && aMano && !s.g[bando].manual && !s.fin) tomar = setTimeout(() => mandar('manual', { valor: true }), d.falta * 1000 + 300);
      const lado = () => { $('#lado').innerHTML = propio !== null ? `<span>Tu gladiador es ${esc(s.g[bando].nombre)}</span>` : `<span>Apoyo a</span>${[0, 1].map(i => `<button data-l="${i}" aria-pressed="${i === bando}">${esc(s.g[i].nombre)}</button>`).join('')}`; }; lado(); $('#lado').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { bando = +b.dataset.l; lado(); act(s, bando); } }; act(s, bando);
    }
    if (d.k === 'foto') { s = d.f; v.mostrar(s); act(s, bando); }
    if (d.k === 'voto') { votado = true; const p = s.g[1 - s.fin.ganador]; $('#trib').hidden = true; $('#res').innerHTML = `<h2>${esc(p.nombre)} pide clemencia</h2><p class="suave">El organizador escucha a la tribuna, pero decide él.${E ? ` Tenés ${d.segundos} segundos.` : ''}</p>${E ? '<div class="fila" style="margin-top:10px"><button class="fuerte" data-w="1">Que viva</button><button data-w="0">Que muera</button></div>' : ''}`; $('#res').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { mandar('voto', { vive: b.dataset.w === '1' }); $('#res').innerHTML = '<h2>El organizador decide…</h2>'; } }; }
    if (d.k === 'fin') { fin = true; es.close(); $('#trib').hidden = true; if (votado) { v.arena.veredicto(d.r.vive); v.cartel(d.r.vive ? 'Vive' : 'Muere', 2500, !d.r.vive); } propio === null ? resultado(s.g, d.r) : propia(id, s.g, d.r, propio); otra(id); }
  };
  es.onerror = () => { if (!fin && es.readyState === 2) { es.close(); if (cortada) return cortada(); $('#res').innerHTML = '<p>La pelea ya terminó o se cortó la conexión. Buscá la repetición en la liga o el Coliseo.</p>'; } };
  return () => { clearTimeout(tomar); es.close(); v.cerrar(); };
}
function repetir(id) {
  const v = marcoPelea(id); let s, d, i = 0, acum = -2; api('repeticion/' + id).then(x => { d = x; s = crearCombate(d.a, d.b, d.semilla); v.preparar(foto(s)); }).catch(e => avisar(e.message));
  v.alCuadro = dt => { if (!s || s.fin) return; acum += dt; let paso; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; while (i < d.acciones.length && d.acciones[i].tick <= s.tick) aplicar(s, d.acciones[i++]); avanzar(s); v.mostrar(foto(s)); } if (s.fin) { if (d.pelea.resumen.vive === false) setTimeout(() => v.arena.veredicto(false), 1500); const r = { ganador: s.fin.ganador, ...d.pelea.resumen }, lado = d.pelea.mio?.lado; lado === undefined ? resultado(s.g, r) : propia(id, s.g, r, lado, d.pelea); otra(id); } };
  return () => v.cerrar();
}

// Práctica: con las reglas de siempre, pero todo pasa en el navegador y no queda nada guardado.
function practicar(id) {
  const v = marcoPelea(0); let s, acum = -2.5, vivo = true; const usar = o => { if (s && !aplicar(s, { bando: 0, ...o }).ok) avisar('Ahora no puede.'); };
  $('#sumate')?.remove(); $('#lado').innerHTML = '<span>Práctica: no hay premio ni heridas</span>';
  const tribuna = botonesTribuna($('#acc'), tipo => usar({ tipo })), poder = botonesHabilidad($('#mando'), hab => usar({ tipo: 'habilidad', hab }), valor => usar({ tipo: 'esquivar', valor }), valor => { guardado.set('mando', valor ? 1 : ''); usar({ tipo: 'manual', valor }); act(); }), act = () => { const f = foto(s); tribuna(f, 0); poder(f, 0); };
  api('practica/' + id).then(([a, b]) => { if (!vivo) return; s = crearCombate(a, b, Math.random() * 2 ** 31 | 0); if (guardado.get('mando')) aplicar(s, { bando: 0, tipo: 'manual', valor: true }); v.preparar(foto(s)); $('#trib').hidden = $('#mando').hidden = false; act(); }).catch(e => { if (!vivo) return; avisar(e.message); location.hash = 'ludus'; });
  v.alCuadro = dt => {
    if (!s || s.fin) return; acum += dt; let paso; if (acum < 0) return; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; avanzar(s); v.mostrar(foto(s)); } act(); if (!s.fin) return;
    const [a, b] = [s.g[0].tactica, s.g[1].tactica].map(k => TACTICAS[k]), choque = a === b ? 'Los dos salieron con la misma táctica' : `Tu táctica, ${min(a.nombre)}, ${TACTICAS[a.vence] === b ? 'le gana a' : 'pierde contra'} la del rival, ${min(b.nombre)}`;
    guardado.set('practico', E.ludus.id); $('#trib').hidden = true; resultado(s.g, { ganador: s.fin.ganador, ...explicar(s) }, 0, [choque]); $('#otra').innerHTML = '<button class="fuerte" data-a="denuevo">Practicar de nuevo</button>';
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
    if (p.repetible) return void (cierra = repetir(id));
    const duelo = `<h1><span class="rojo">${esc(p.ludus[0])}</span> <span>contra</span> <span class="azul">${esc(p.ludus[1])}</span></h1>`;
    if (p.estado === 'terminada') { cartel(duelo, '<p>Esta pelea ya terminó y no tiene repetición.</p>'); return void otra(id); }
    cartel(duelo, `<p class="cuando">${cuando(p.fecha)} ${horaDe(p.inicio)}</p><p>${p.tipo === 'coliseo' ? 'En el Coliseo. ' : ''}Se mira acá, sin cuenta. Empieza sola en <strong class="num" id="falta"></strong></p>`);
    const pasa = () => { const n = (p.inicio - Date.now() - desfase) / 1000 | 0; if (n < 0) { clearInterval(timer); return vuelve(2500); } const f = x => String(x).padStart(2, '0'); $('#falta').textContent = `${n >= 86400 ? (n / 86400 | 0) + ' d ' : ''}${f((n / 3600 | 0) % 24)}:${f((n / 60 | 0) % 60)}:${f(n % 60)}`; }; timer = setInterval(pasa, 1000); pasa();
  }
  ver(); return () => { vivo = false; limpia(); };
}

async function ruta() {
  cerrarPelea?.(); cerrarPelea = null; cerrarMuestra?.(); const [t, id] = location.hash.slice(1).split('/'); if (enlazada) return void (cerrarPelea = publica(enlazada));
  if (E && t === 'vivo') return void (cerrarPelea = enVivo(+id)); if (E && t === 'ver') return void (cerrarPelea = repetir(+id)); if (E && t === 'practica') return void (cerrarPelea = practicar(+id));
  if (E) try { recibir(await api('estado')); } catch { } dibujar();
}
async function cargar() { try { recibir(await api('estado')); if (E.ludus.invitado) try { I = await api('ingreso'); } catch { }
  const q = { '#progreso-guardado': 'Listo: tu ludus quedó guardado con tu cuenta de Google.', '#cuenta-ocupada': 'Esa cuenta de Google ya tiene un ludus. Seguís como invitado.' }[location.hash]; if (q) { avisar(q); history.replaceState(null, '', '/'); }
  await ruta(); } catch (e) { if (e.codigo === 401) { E = null; try { I = await api('ingreso'); } catch { } enlazada ? ruta() : entrada(); } else avisar('No se pudo conectar con el servidor.'); } }
addEventListener('hashchange', ruta);
let ultima = Date.now(), tocando = 0; // con una lista recién abierta no se redibuja, para no cerrarla
for (const t of ['pointerdown', 'keydown']) addEventListener(t, e => { if (e.target.matches?.('select')) tocando = Date.now(); });
setInterval(async () => { // cuenta regresiva, y estado fresco cada 30 s o cuando arranca una pelea
  if (!E || cerrarPelea) return; proxima(); const t = Date.now(), toca = todas().some(p => p.estado === 'pendiente' && p.inicio + 1500 < t + desfase);
  if (t - ultima > (toca ? 3000 : 30000) && !document.hidden) { ultima = t; try { recibir(await api('estado')); if (Date.now() - tocando > 15000) dibujar(); } catch { } }
}, 1000);
cargar();
