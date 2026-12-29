// Pantallas del ludus. Habla con la API; las reglas están en el servidor.
import { CLASES, TACTICAS, STATS, ESTILOS, estiloDe, aguanteDe } from '/comun/clases.js';
import { CONFIG, crearCombate, avanzar, aplicar, foto } from '/comun/combate.js';
import { Vista, botonesTribuna, botonesHabilidad } from './vista.js';

const app = document.getElementById('app'), $ = (q, r = app) => r.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $$ = n => Math.round(n).toLocaleString('es-AR');
const AREAS = { ...STATS, maestria: { nombre: 'Maestría', d: 'Destraba habilidades de la clase.' }, descanso: { nombre: 'Descansar' } };
const op = (o, x) => Object.entries(o).map(([k, c]) => `<option value="${k}" ${k === x ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
const opEntrena = g => op({ ...AREAS, maestria: { nombre: `Maestría de ${CLASES[g.clase].nombre.toLowerCase()}` } }, g.entrena) + `<optgroup label="Aprender otra clase">${op(Object.fromEntries(Object.entries(CLASES).filter(([k]) => k !== g.clase).map(([k, c]) => [`maestria:${k}`, { nombre: `Maestría de ${c.nombre.toLowerCase()}` }])), g.entrena)}</optgroup>`;
const dia = f => new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const horaDe = ms => new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: Z.zona });
let E = null, Z = null, desfase = 0, cerrarPelea = null;

function avisar(t) { const a = document.getElementById('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('si'), 3500); }
async function api(ruta, datos) {
  const r = await fetch('/api/' + ruta, datos ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) } : undefined), o = await r.json();
  if (!r.ok) throw Object.assign(new Error(o.error), { codigo: r.status }); return o;
}
const enHora = e => { Z = { hoy: e.hoy, zona: e.zona }; desfase = e.ahora - Date.now(); return e; }; // Z: día y zona del servidor, con o sin cuenta
const recibir = e => { E = enHora(e); };
async function hacer(ruta, datos, ok) { try { recibir(await api(ruta, datos)); if (ok) avisar(ok); dibujar(); } catch (e) { avisar(e.message); dibujar(); } }

const fig = (c, color, x = '') => `<i class="fig ${color} ${x}" style="--m:url(/web/fig-${c}-m.webp);--t:url(/web/fig-${c}.webp)"></i>`;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const cuando = f => { const n = Math.round((Date.parse(f) - Date.parse(Z.hoy)) / 864e5); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : (d => d[0].toUpperCase() + d.slice(1))(DIAS[new Date(f + 'T12:00:00Z').getUTCDay()]); };

// ---------- Entrada ----------
function entrada(modo = 'registro') {
  const nuevo = modo === 'registro';
  app.innerHTML = `<div class="entrada"><div class="tope"><h1>Gladiadores</h1><div class="mirar" hidden></div><div class="dos"><div class="afi"><div class="duelo" aria-hidden="true">${fig('retiarius', 'rojo')}${fig('murmillo', 'azul', 'espejo')}</div>
      <ol><li>Abrís un ludus: una escuela de gladiadores. Empezás con tres.</li><li>Durante el día elegís qué entrena cada uno y quién sale a pelear.</li><li>A la noche, siempre a la misma hora, pelean solos. Dura menos de dos minutos y se mira en vivo.</li></ol></div>
    <form><div class="solapas"><button type="button" data-m="registro" aria-pressed="${nuevo}">Abrir un ludus</button><button type="button" data-m="entrar" aria-pressed="${!nuevo}">Ya tengo uno</button></div>
      <label>Nombre del ludus<input id="nombre" name="nombre" required minlength="3" maxlength="24" autocomplete="username"></label><label>Clave${nuevo ? ', de 8 caracteres o más' : ''}<input id="clave" name="clave" type="password" required minlength="8" autocomplete="${nuevo ? 'new' : 'current'}-password"></label>
      ${nuevo ? `<fieldset class="eleg"><legend>Tu primer gladiador</legend><div>${Object.entries(CLASES).map(([k, c], i) => `<label>${fig(k, '')}<input type="radio" name="clase" value="${k}" ${i === 2 ? 'checked' : ''}>${c.nombre}</label>`).join('')}</div></fieldset><p class="info" aria-live="polite" style="min-height:4.4em"></p>` : ''}
      <button class="fuerte">${nuevo ? 'Abrir el ludus' : 'Entrar'}</button></form></div></div></div>`;
  invitarAMirar(); const f = $('form'), info = () => { if (!nuevo) return; const c = CLASES[f.clase.value]; $('.info').textContent = `${c.arma}. ${c.ventaja} ${c.contra}`; }; f.onchange = info; info();
  $('.solapas').onclick = e => { const m = e.target.dataset.m; if (m && m !== modo) { const n = f.nombre.value; entrada(m); $('#nombre').value = n; $(`[data-m=${m}]`).focus(); } };
  f.onsubmit = async e => { e.preventDefault(); try { await api(modo, { nombre: f.nombre.value, clave: f.clave.value, clase: f.clase?.value }); await cargar(); } catch (x) { avisar(x.message); } };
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
const TABS = { ludus: ['Ludus', vLudus], mercado: ['Mercado', vMercado], liga: ['Liga', vLiga], coliseo: ['Coliseo', vColiseo], clases: ['Clases', vClases] };
const todas = () => [...E.liga, ...E.coliseo].sort((a, b) => a.inicio - b.inicio), mia = p => p.a === E.ludus.id || p.b === E.ludus.id;
function dibujar() {
  const [tab, id] = location.hash.slice(1).split('/'); if (!E) return entrada();
  if (tab === 'vivo' || tab === 'ver') return; // la pantalla de pelea se maneja sola
  const t = TABS[tab] ? tab : 'ludus', L = E.ludus, foco = document.activeElement?.dataset?.f;
  app.innerHTML = `<header class="cab"><div class="tope"><h1>${esc(L.nombre)}</h1><span class="num">${$$(L.dinero)} sestercios</span><span class="num">Fama ${$$(L.fama)}</span><button data-a="salir">Salir</button>
    <nav>${Object.entries(TABS).map(([k, [n]]) => `<a href="#${k}" ${k === t ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div></header>${t === 'ludus' ? '<div class="afiche"></div>' : ''}<main class="tope hoja">${TABS[t][1]()}</main>`;
  proxima(); if (foco) $(`[data-f="${foco}"]`)?.focus();
}
function proxima() {
  const c = $('.afiche'); if (!c || !E) return; const t = Date.now() + desfase, viva = todas().filter(p => p.estado === 'envivo'), v = viva.find(mia) ?? viva[0], p = v ?? todas().find(x => mia(x) && x.estado === 'pendiente') ?? todas().find(x => x.estado === 'pendiente');
  const quienes = p && `<p class="quienes"><span class="rojo">${esc(p.ludus[0])}</span> contra <span class="azul">${esc(p.ludus[1])}</span></p>`, g = E.gladiadores.find(x => x.id === E.elegido); let h, falta = '';
  if (v) h = `<div class="cuando">En vivo</div>${quienes}<p class="pie"><a class="boton fuerte" href="#vivo/${v.id}">Ir a la tribuna</a></p>`;
  else if (p) { const s = Math.max(0, (p.inicio - t) / 1000 | 0), f = n => String(n).padStart(2, '0'); falta = `${s >= 86400 ? (s / 86400 | 0) + ' d ' : ''}${f((s / 3600 | 0) % 24)}:${f((s / 60 | 0) % 60)}:${f(s % 60)}`; h = `<div class="cuando">${cuando(p.fecha)}<br>${horaDe(p.inicio)}</div>${quienes}<p class="pie">${mia(p) && g ? `Sale ${esc(g.nombre)}. ` : ''}Faltan <span class="num" id="falta"></span></p><p><button data-a="compartir" data-id="${p.id}" data-n="${esc(p.ludus.join(' contra '))}">Invitar a mirar</button></p>`; }
  else h = '<div class="cuando">Hasta<br>el lunes</div><p class="pie">No quedan peleas esta semana. El lunes empieza otra fecha de liga.</p>';
  if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = `<div class="tope"><div class="txt">${h}</div>${fig(g?.clase ?? 'murmillo', p?.b === E.ludus.id ? 'azul' : 'rojo')}</div>`; }
  const x = $('#falta'); if (x) x.textContent = falta;
}

// ---------- Pestañas ----------
const maes = g => g.maestrias[g.clase] ?? 5;
const stats = g => `<dl class="st">${[...Object.keys(STATS), 'maestria'].map(k => `<div class="${g.entrena === k && g.ludus_id ? 'on' : ''}"><dt>${k === 'maestria' ? 'Maestría' : STATS[k].nombre}</dt><dd>${Math.floor(k === 'maestria' ? maes(g) : g[k])}</dd></div>`).join('')}</dl>`;
// Cómo pelea: su estilo y cuántas heridas aguanta.
const modo = g => { const f = { ...g, maestria: maes(g) }, e = ESTILOS[estiloDe(f)]; return `<p style="margin-top:10px">${e ? `<strong>${e.nombre}.</strong> ${e.d}` : '<strong>Parejo.</strong> Todavía no tiene un estilo propio: despunta cuando una stat se separa del resto.'} Aguanta ${aguanteDe(f)} heridas.</p>`; };
// La maestría en otras clases sirve para enfrentarlas.
const conoce = g => { const o = Object.entries(g.maestrias).filter(([k, v]) => k !== g.clase && v >= 1).sort((a, b) => b[1] - a[1]); return o.length ? `<p>Sabe enfrentar: ${o.map(([k, v]) => `${CLASES[k].nombre.toLowerCase()} ${Math.floor(v)}`).join(', ')}.</p>` : ''; };
// El próximo rival, qué táctica lo complica y si la que tiene puesta sirve.
function informe(g) {
  const r = E.rival; if (!r || !g) return ''; const c = CLASES[r.clase], n = t => TACTICAS[t].nombre.toLowerCase(), e = ESTILOS[estiloDe(r)], v = c.conviene === g.tactica ? 'Es la que tenés puesta.' : c.evitar === g.tactica ? '<strong>Tenés puesta la que le hace el juego.</strong>' : `Tenés puesta ${n(g.tactica)}.`;
  return `<section class="informe"><h2>Enfrente</h2><p><strong>${esc(r.nombre)}</strong>, ${c.nombre.toLowerCase()}${e ? ` ${e.nombre.toLowerCase()}` : ''}, maestría ${Math.floor(r.maestria)}. ${c.ventaja} ${c.contra}</p><p>Contra un ${c.nombre.toLowerCase()} conviene <strong>${n(c.conviene)}</strong> y hay que evitar ${n(c.evitar)}. ${v}</p><p class="suave">Entre tácticas: ir al frente le gana a moverse, moverse le gana a esperar, y esperar le gana a ir al frente. La del rival no se sabe hasta la pelea, y puede cambiar de gladiador.</p></section>`;
}
const habs = (c, m) => `<ul class="habs">${CLASES[c].habilidades.map(h => `<li class="${m >= h.nivel ? 'si' : ''}"><strong>${h.nombre}</strong>${m >= h.nivel ? '' : `, con maestría ${h.nivel}`}. ${h.d}${h.activa ? ' <em>Se usa en la pelea.</em>' : ''}</li>`).join('')}</ul>`;
function vLudus() {
  const sueldos = [...E.gladiadores, ...E.entrenadores].reduce((n, x) => n + x.sueldo, 0);
  return `${informe(E.gladiadores.find(g => g.id === E.elegido))}<section class="sec"><h2>El plantel</h2><p>Entrenan cada noche después de las peleas. En rojo, lo que está entrenando cada uno. Sale el titular; si está herido, el mejor que haya. La maestría sube poco entrenando y mucho peleando, sobre todo en el Coliseo.</p>${E.gladiadores.map(g => { const sale = g.id === E.elegido; return `<article class="g ${sale ? 'sale' : ''}">${fig(g.clase, sale ? 'rojo' : 'suave')}
      <div><div class="nom"><h3>${esc(g.nombre)}</h3><span>${CLASES[g.clase].nombre}, ganó ${g.victorias} y perdió ${g.derrotas}</span></div>
        <p>${g.sano ? (sale ? '<strong>Sale en la próxima pelea.</strong> ' : '') : `<span class="menos">Herido hasta el ${dia(g.baja_hasta)}.</span> `}Energía ${Math.round(g.energia)}, moral ${Math.round(g.moral)}.</p>${stats(g)}${modo(g)}${conoce(g)}${habs(g.clase, maes(g))}</div>
      <div class="campos"><label>Entrena<select id="e${g.id}" data-c="entrena" data-id="${g.id}" data-f="e${g.id}">${opEntrena(g)}</select></label><label>Táctica<select id="t${g.id}" data-c="tactica" data-id="${g.id}" data-f="t${g.id}">${op(TACTICAS, g.tactica)}</select></label><label>Clase<select id="c${g.id}" data-c="clase" data-id="${g.id}" data-f="c${g.id}">${op(CLASES, g.clase)}</select></label></div>
      <div class="fila bot">${g.id === E.ludus.titular ? '<strong>Es el titular</strong>' : `<button data-a="titular" data-id="${g.id}">Poner de titular</button>`}<button class="suelto" data-a="despedir" data-id="${g.id}" data-n="${esc(g.nombre)}">Despedir</button></div></article>`; }).join('')}</section>
    <section class="sec"><h2>Entrenadores</h2>${E.entrenadores.length ? `<ul class="lista">${E.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${AREAS[e.area].nombre.toLowerCase()} nivel ${e.nivel}</span><span class="fila"><span>${e.sueldo} por día</span><button class="suelto" data-a="despedirEntrenador" data-id="${e.id}" data-n="${esc(e.nombre)}">Despedir</button></span></li>`).join('')}</ul>` : '<p>No tenés ninguno. Un entrenador acelera a todos los que practican su especialidad. <a href="#mercado">Buscar en el mercado</a></p>'}</section>
    <section class="sec"><h2>Cuentas</h2><p>Los sueldos te cuestan ${$$(sueldos)} por día.</p><ul class="lista">${E.novedades.map(n => `<li><span>${esc(n.texto)} <span class="suave">${dia(n.fecha)}</span></span>${n.monto ? `<span class="num ${n.monto > 0 ? 'mas' : 'menos'}">${n.monto > 0 ? '+' : ''}${$$(n.monto)}</span>` : ''}</li>`).join('')}</ul></section>`;
}
function vMercado() {
  const boton = (x, a) => { const f = x.prima - E.ludus.dinero; return f > 0 ? `<button disabled>Cuesta ${$$(x.prima)}, te faltan ${$$(f)}</button>` : `<button class="fuerte" data-a="${a}" data-id="${x.id}">Contratar por ${$$(x.prima)}</button>`; };
  return `<section><h2>Voluntarios</h2><p>Todos los ludus ven el mismo mercado y cambia cada día. El primero que firma se lo lleva.</p>${E.mercado.gladiadores.map(g => `<article class="g">${fig(g.clase, 'azul')}<div><div class="nom"><h3>${esc(g.nombre)}</h3><span>${CLASES[g.clase].nombre}</span></div><p>${CLASES[g.clase].arma}. ${CLASES[g.clase].ventaja}</p>${stats(g)}${modo(g)}${conoce(g)}</div><div class="campos">${boton(g, 'contratar')}<p>Sueldo: ${g.sueldo} por día</p></div></article>`).join('')}</section>
    <section class="sec"><h2>Entrenadores</h2><ul class="lista">${E.mercado.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${AREAS[e.area].nombre.toLowerCase()} nivel ${e.nivel}<br><span class="suave">Acelera ese entrenamiento un ${e.nivel * 30}%. Sueldo: ${e.sueldo} por día</span></span>${boton(e, 'contratarEntrenador')}</li>`).join('')}</ul></section>`;
}
const pelea = p => { const r = p.estado === 'terminada', x = i => `<span class="${i ? '' : 'l'} ${r && p.ganador !== i ? 'perdio' : i ? 'azul' : 'rojo'}"><b>${esc(p.ludus[i])}</b>${p.glad[i] ? `<small>${esc(p.glad[i].nombre)}, ${CLASES[p.glad[i].clase].nombre.toLowerCase()}${p.resumen?.vive === false && p.ganador !== i ? '. Murió' : ''}</small>` : ''}</span>`; return `<li class="pj">${x(0)}<span class="h num">${horaDe(p.inicio)}</span>${x(1)}<span class="x">${p.estado === 'envivo' ? `<a class="boton fuerte" href="#vivo/${p.id}">En vivo</a>` : p.repetible ? `<a class="boton" href="#ver/${p.id}">Repetición</a>` : ''}</span></li>`; };
const cartelera = ps => { let d; return `<ul class="lista">${ps.map(p => (p.fecha !== d ? `<li class="dia">${cuando(d = p.fecha)} ${+p.fecha.slice(8)}</li>` : '') + pelea(p)).join('')}</ul>`; };
function vLiga() {
  return `<section><h2>División ${E.ludus.division} de ${E.divisiones}</h2><p>Se pelea de lunes a viernes. El primero sube y el último baja.</p><table><thead><tr><th>Ludus</th><th class="d">Peleas</th><th class="d">Ganadas</th><th class="d" title="Hechas menos recibidas">Heridas</th></tr></thead><tbody>${E.tabla.map(l => `<tr class="${l.id === E.ludus.id ? 'yo' : ''}"><td>${esc(l.nombre)}${l.bot ? ' <span class="suave">(computadora)</span>' : ''}</td><td class="d">${l.pj}</td><td class="d">${l.g}</td><td class="d">${l.dif > 0 ? '+' : ''}${l.dif}</td></tr>`).join('')}</tbody></table></section><section class="sec"><h2>Cartelera de la semana</h2>${cartelera(E.liga)}</section>`;
}
function vColiseo() {
  const inv = E.coliseo.filter(p => mia(p) && p.estado === 'pendiente');
  return `<section><h2>Coliseo</h2><p>Sábados y domingos. Cada viernes se invita a los ludus con más fama; el domingo pelean los cuatro primeros. Paga mejor, pero acá sí se puede morir.</p>
    ${inv.map(p => { const ok = p.acepta[p.a === E.ludus.id ? 0 : 1]; return `<div class="invita"><div><h3>${ok ? 'Vas a pelear' : 'Te invitan a pelear'}</h3><p>${dia(p.fecha)} a las ${horaDe(p.inicio)}, ${esc(p.ludus.join(' contra '))}</p></div><button data-a="invitacion" data-id="${p.id}" data-v="${ok ? 0 : 1}">${ok ? 'Bajarme' : 'Aceptar la pelea'}</button></div>`; }).join('')}
    ${E.coliseo.length ? cartelera(E.coliseo) : '<p style="margin-top:16px"><strong>Las invitaciones salen el viernes.</strong></p>'}</section>`;
}
function vClases() {
  return `<section><div class="fila"><h2 style="margin-right:auto">Las ocho clases</h2><a class="boton" href="/laboratorio">Probarlas en el laboratorio</a></div><div class="clases">${Object.entries(CLASES).map(([k, c], i) => `<article>${fig(k, i % 2 ? 'azul' : 'rojo')}<div><h3>${c.nombre}</h3><p class="suave">${c.arma}</p><p>${c.ventaja} ${c.contra}</p></div>${habs(k, 0)}</article>`).join('')}</div></section>`;
}
app.addEventListener('change', e => { const d = e.target.dataset; if (d.c) hacer('gladiador', { id: +d.id, [d.c]: e.target.value }); });
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = +b.dataset.id;
  if (a === 'salir') return api('salir', {}).then(() => { E = null; location.hash = ''; entrada(); }).catch(x => avisar(x.message));
  if (a === 'compartir') return compartir(id, b.dataset.n);
  if (a === 'titular') return hacer('gladiador', { id, titular: true }); if (a === 'invitacion') return hacer(a, { id, acepta: b.dataset.v === '1' });
  if (a.startsWith('despedir') && !confirm(`¿Despedir a ${b.dataset.n}? Se va del ludus y no vuelve.`)) return; hacer(a, { id }, a.startsWith('contratar') ? 'Firmó con tu ludus.' : '');
});

// ---------- Pelea en vivo o repetida ----------
function marcoPelea(id) {
  app.innerHTML = `<div class="pelea"><div id="v"></div><div class="tope" id="trib" hidden><div class="fila" id="lado" style="margin-block:14px 10px"></div><div id="mando" hidden></div><div id="acc"></div></div><div class="tope" id="res" style="margin-top:22px"></div>${E ? '' : '<div class="tope" id="sumate" style="margin-top:22px"><p>Estás mirando sin cuenta. Con un ludus propio podés alentar, abuchear y mandar a pelear a tus gladiadores.</p></div>'}<div class="tope fila" style="margin-top:18px">${E ? '' : '<a class="boton fuerte" href="/">Abrir un ludus</a>'}<button data-a="compartir" data-id="${id}" data-n="Pelea de gladiadores">Compartir</button><span id="otra"></span>${E ? '<a class="boton" href="/#ludus">Volver al ludus</a>' : ''}</div></div>`; scrollTo(0, 0);
  const v = new Vista($('#v')); return v;
}
const resultado = (g, r) => { $('#res').innerHTML = `<h2>Ganó ${esc(g[r.ganador].nombre)}</h2>${r.vive === false ? `<p>No hubo clemencia para ${esc(g[1 - r.ganador].nombre)}.</p>` : ''}<ul>${r.lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${r.consejo ? `<p>Para ${esc(g[1 - r.ganador].nombre)}: ${esc(r.consejo)}</p>` : ''}`; };
function enVivo(id, cortada) {
  const v = marcoPelea(id), es = new EventSource('/api/envivo/' + id); let bando = 0, s, fin = false;
  const mandar = (r, o) => api(r, { id, ...o }).catch(e => avisar(e.message)), tribuna = botonesTribuna($('#acc'), tipo => mandar('publico', { tipo, bando }));
  // Quién decide se recuerda de una pelea a otra.
  const poder = botonesHabilidad($('#mando'), hab => mandar('habilidad', { hab }), valor => { try { localStorage.mando = valor ? 1 : ''; } catch { } mandar('manual', { valor }); });
  const act = (s, b) => { tribuna(s, b); if (!$('#mando').hidden) poder(s, b); };
  es.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.k === 'hola') {
      s = d.f; v.preparar(s); if (d.falta > 0) { v.arena.festejo = 1.5; v.cartel(`${s.g[0].nombre} contra ${s.g[1].nombre}`, d.falta * 1000); }
      const propio = d.a === E?.ludus.id ? 0 : d.b === E?.ludus.id ? 1 : null; bando = propio ?? 0; $('#trib').hidden = !E; $('#mando').hidden = propio === null; let aMano = false; try { aMano = !!localStorage.mando; } catch { } if (propio !== null && aMano && !s.g[bando].manual && !s.fin) setTimeout(() => mandar('manual', { valor: true }), d.falta * 1000 + 300);
      const lado = () => { $('#lado').innerHTML = propio !== null ? `<span>Tu gladiador es ${esc(s.g[bando].nombre)}</span>` : `<span>Apoyo a</span>${[0, 1].map(i => `<button data-l="${i}" aria-pressed="${i === bando}">${esc(s.g[i].nombre)}</button>`).join('')}`; }; lado(); $('#lado').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { bando = +b.dataset.l; lado(); act(s, bando); } }; act(s, bando);
    }
    if (d.k === 'foto') { s = d.f; v.mostrar(s); act(s, bando); }
    if (d.k === 'voto') { const p = s.g[1 - s.fin.ganador]; $('#trib').hidden = true; setTimeout(() => { if (!fin) v.arena.palco = true; }, 2000); $('#res').innerHTML = `<h2>${esc(p.nombre)} pide clemencia</h2><p class="suave">El organizador escucha a la tribuna, pero decide él.${E ? ` Tenés ${d.segundos} segundos.` : ''}</p>${E ? '<div class="fila" style="margin-top:10px"><button class="fuerte" data-w="1">Que viva</button><button data-w="0">Que muera</button></div>' : ''}`; $('#res').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { mandar('voto', { vive: b.dataset.w === '1' }); $('#res').innerHTML = '<h2>El organizador decide…</h2>'; } }; }
    if (d.k === 'fin') { fin = true; es.close(); $('#trib').hidden = true; if (d.r.vive !== undefined && v.arena.palco) { v.arena.veredicto(d.r.vive); v.cartel(d.r.vive ? 'Vive' : 'Muere', 2000); } setTimeout(() => v.arena.palco = false, 2500); resultado(s.g, d.r); otra(id); }
  };
  es.onerror = () => { if (!fin && es.readyState === 2) { es.close(); if (cortada) return cortada(); $('#res').innerHTML = '<p>La pelea ya terminó o se cortó la conexión. Buscá la repetición en la liga o el Coliseo.</p>'; } };
  return () => { es.close(); v.cerrar(); };
}
function repetir(id) {
  const v = marcoPelea(id); let s, d, i = 0, acum = -2; api('repeticion/' + id).then(x => { d = x; s = crearCombate(d.a, d.b, d.semilla); v.preparar(foto(s)); }).catch(e => avisar(e.message));
  v.alCuadro = dt => { if (!s || s.fin) return; acum += dt; let paso; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; while (i < d.acciones.length && d.acciones[i].tick <= s.tick) aplicar(s, d.acciones[i++]); avanzar(s); v.mostrar(foto(s)); } if (s.fin) { if (d.pelea.resumen.vive === false) setTimeout(() => v.arena.veredicto(false), 1500); resultado(s.g, { ganador: s.fin.ganador, ...d.pelea.resumen }); otra(id); } };
  return () => v.cerrar();
}

async function otra(id) { // al terminar, ofrece una pelea más
  try { const { vivo, ultimas } = await api('cartelera'), ps = (vivo.length ? vivo : ultimas).filter(p => p.id !== id), c = $('#otra'); if (c && ps.length) c.innerHTML = `<a class="boton" href="/pelea/${ps[Math.random() * ps.length | 0].id}">Mirar otra pelea</a>`; } catch { /* sin otra pelea no pasa nada */ }
}

// El enlace para compartir, /pelea/ID: sirve antes, durante y después de la pelea, con o sin cuenta.
const enlazada = +/^\/pelea\/(\d+)$/.exec(location.pathname)?.[1] || 0;
function publica(id) {
  let cierra = null, timer = 0, vivo = true;
  const vuelve = ms => { timer = setTimeout(ver, ms); }, limpia = () => { clearTimeout(timer); clearInterval(timer); cierra?.(); cierra = null; };
  const cartel = (h, pie) => { app.innerHTML = `<div class="entrada anuncio"><div class="tope">${h}${pie}<p class="fila"><button data-a="compartir" data-id="${id}" data-n="Pelea de gladiadores">Compartir</button><a class="boton fuerte" href="/">${E ? 'Volver al ludus' : 'Abrir un ludus'}</a><span id="otra"></span></p></div></div>`; };
  async function ver() {
    let p; try { p = enHora(await api('pelea/' + id)).pelea; } catch (e) { if (!vivo) return; if (!e.codigo) return vuelve(4000); limpia(); return cartel('<h1>No está</h1>', `<p>${esc(e.message)}</p>`); }
    if (!vivo) return; limpia();
    if (p.estado === 'envivo') return void (cierra = enVivo(id, () => vuelve(2500)));
    if (p.repetible) return void (cierra = repetir(id));
    const duelo = `<h1><span class="rojo">${esc(p.ludus[0])}</span> contra <span class="azul">${esc(p.ludus[1])}</span></h1>`;
    if (p.estado === 'terminada') { cartel(duelo, '<p>Esta pelea ya terminó y no tiene repetición.</p>'); return void otra(id); }
    cartel(duelo, `<p class="cuando">${cuando(p.fecha)} ${horaDe(p.inicio)}</p><p>${p.tipo === 'coliseo' ? 'En el Coliseo. ' : ''}Se mira acá, sin cuenta. Empieza sola en <strong class="num" id="falta"></strong></p>`);
    const pasa = () => { const n = (p.inicio - Date.now() - desfase) / 1000 | 0; if (n < 0) { clearInterval(timer); return vuelve(2500); } const f = x => String(x).padStart(2, '0'); $('#falta').textContent = `${n >= 86400 ? (n / 86400 | 0) + ' d ' : ''}${f((n / 3600 | 0) % 24)}:${f((n / 60 | 0) % 60)}:${f(n % 60)}`; }; timer = setInterval(pasa, 1000); pasa();
  }
  ver(); return () => { vivo = false; limpia(); };
}

async function ruta() {
  cerrarPelea?.(); cerrarPelea = null; const [t, id] = location.hash.slice(1).split('/'); if (enlazada) return void (cerrarPelea = publica(enlazada));
  if (E && t === 'vivo') return void (cerrarPelea = enVivo(+id)); if (E && t === 'ver') return void (cerrarPelea = repetir(+id));
  if (E) try { recibir(await api('estado')); } catch { } dibujar();
}
async function cargar() { try { recibir(await api('estado')); await ruta(); } catch (e) { if (e.codigo === 401) { E = null; enlazada ? ruta() : entrada(); } else avisar('No se pudo conectar con el servidor.'); } }
addEventListener('hashchange', ruta);
let ultima = Date.now();
setInterval(async () => { // cuenta regresiva, y estado fresco cada 30 s o cuando arranca una pelea
  if (!E || cerrarPelea) return; proxima(); const t = Date.now(), toca = todas().some(p => p.estado === 'pendiente' && p.inicio + 1500 < t + desfase);
  if (t - ultima > (toca ? 3000 : 30000)) { ultima = t; try { recibir(await api('estado')); if (!['SELECT', 'INPUT'].includes(document.activeElement?.tagName)) dibujar(); } catch { } }
}, 1000);
cargar();
