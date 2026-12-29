// Pantallas del ludus. Habla con la API; las reglas están en el servidor.
import { CLASES, TACTICAS, STATS } from '/comun/clases.js';
import { CONFIG, crearCombate, avanzar, accionPublico, foto } from '/comun/combate.js';
import { Vista, botonesTribuna } from './vista.js';

const app = document.getElementById('app'), $ = (q, r = app) => r.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $$ = n => Math.round(n).toLocaleString('es-AR');
const AREAS = { ...STATS, maestria: { nombre: 'Maestría en su arma', d: 'Destraba habilidades de la clase.' }, descanso: { nombre: 'Descansar' } };
const op = (o, x) => Object.entries(o).map(([k, c]) => `<option value="${k}" ${k === x ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
const dia = f => new Date(f + 'T12:00:00Z').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const horaDe = ms => new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: E.zona });
let E = null, desfase = 0, cerrarPelea = null;

function avisar(t) { const a = document.getElementById('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('si'), 3500); }
async function api(ruta, datos) {
  const r = await fetch('/api/' + ruta, datos ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) } : undefined), o = await r.json();
  if (!r.ok) throw Object.assign(new Error(o.error), { codigo: r.status }); return o;
}
const recibir = e => { E = e; desfase = e.ahora - Date.now(); };
async function hacer(ruta, datos, ok) { try { recibir(await api(ruta, datos)); if (ok) avisar(ok); dibujar(); } catch (e) { avisar(e.message); dibujar(); } }

// ---------- Entrada ----------
function entrada() {
  app.innerHTML = `<form class="entrada"><h1>Gladiadores</h1><p>Administrá tu ludus, entrená voluntarios y mirá sus peleas todas las noches.</p>
    <label>Nombre del ludus<input name="nombre" required minlength="3" maxlength="24" autocomplete="username"></label><label>Clave<input name="clave" type="password" required minlength="8" autocomplete="current-password"></label>
    <button class="oro" value="entrar">Entrar</button>
    <label>Si es tu primera vez, elegí la clase de tu primer gladiador<select name="clase">${op(CLASES)}</select></label><p class="info"></p><button value="registro">Abrir un ludus nuevo</button></form>`;
  const f = $('form'), info = () => { const c = CLASES[f.clase.value]; $('.info').textContent = `${c.arma}. ${c.ventaja} ${c.contra}`; }; f.clase.onchange = info; info();
  f.onsubmit = async e => { e.preventDefault(); try { await api(e.submitter.value, { nombre: f.nombre.value, clave: f.clave.value, clase: f.clase.value }); await cargar(); } catch (x) { avisar(x.message); } };
}

// ---------- Marco ----------
const TABS = { ludus: ['Ludus', vLudus], mercado: ['Mercado', vMercado], liga: ['Liga', vLiga], coliseo: ['Coliseo', vColiseo], clases: ['Clases', vClases] };
const todas = () => [...E.liga, ...E.coliseo].sort((a, b) => a.inicio - b.inicio), mia = p => p.a === E.ludus.id || p.b === E.ludus.id;
function dibujar() {
  const [tab, id] = location.hash.slice(1).split('/'); if (!E) return entrada();
  if (tab === 'vivo' || tab === 'ver') return; // la pantalla de pelea se maneja sola
  const t = TABS[tab] ? tab : 'ludus', L = E.ludus, foco = document.activeElement?.dataset?.f;
  app.innerHTML = `<header class="cab"><h1>${esc(L.nombre)}</h1><span class="num">${$$(L.dinero)} sestercios</span><span class="num">Fama ${$$(L.fama)}</span><button class="lin" data-a="salir">Salir</button></header>
    <nav>${Object.entries(TABS).map(([k, [n]]) => `<a href="#${k}" ${k === t ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="prox"></div><div class="p">${TABS[t][1]()}</div>`;
  proxima(); if (foco) $(`[data-f="${foco}"]`)?.focus();
}
function proxima() {
  const c = $('.prox'); if (!c || !E) return; const t = Date.now() + desfase, viva = todas().filter(p => p.estado === 'envivo'), v = viva.find(mia) ?? viva[0], p = todas().find(x => mia(x) && x.estado === 'pendiente') ?? todas().find(x => x.estado === 'pendiente');
  let h; if (v) h = `<div><b>En vivo</b><p>${esc(v.ludus.join(' contra '))}</p></div><a class="boton oro" href="#vivo/${v.id}">Ir a la tribuna</a>`;
  else if (p) { const s = Math.max(0, (p.inicio - t) / 1000 | 0), f = n => String(n).padStart(2, '0'); h = `<div><p>${mia(p) ? 'Tu próxima pelea' : 'Próxima pelea'}, ${dia(p.fecha)} a las ${horaDe(p.inicio)}</p><b>${esc(p.ludus.join(' contra '))}</b></div><span class="num">${s > 86400 ? (s / 86400 | 0) + ' d ' : ''}${f((s / 3600 | 0) % 24)}:${f((s / 60 | 0) % 60)}:${f(s % 60)}</span>`; }
  else h = '<p>No hay más peleas esta semana. El lunes empieza otra fecha de liga.</p>';
  if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
}

// ---------- Pestañas ----------
const maes = g => g.maestrias[g.clase] ?? 5;
const stats = g => `<dl class="st">${[...Object.keys(STATS), 'maestria'].map(k => { const v = k === 'maestria' ? maes(g) : g[k]; return `<dt class="${g.entrena === k && g.ludus_id ? 'on' : ''}">${k === 'maestria' ? 'Maestría' : STATS[k].nombre}</dt><dd class="medidor"><i style="width:${v}%"></i></dd><dd class="v num">${v.toFixed(g.ludus_id ? 1 : 0)}</dd>`; }).join('')}</dl>`;
const habs = g => `<ul class="habs">${CLASES[g.clase].habilidades.map(h => `<li class="${maes(g) >= h.nivel ? '' : 'no'}"><strong>${h.nombre}</strong>${maes(g) >= h.nivel ? '' : ` (maestría ${h.nivel})`}: ${h.d}</li>`).join('')}</ul>`;
function vLudus() {
  const sueldos = [...E.gladiadores, ...E.entrenadores].reduce((n, x) => n + x.sueldo, 0);
  return `<section><h2>Gladiadores</h2><p class="suave">Entrenan todas las noches después de las peleas. Pelea el titular; si no está sano, el mejor disponible.</p>${E.gladiadores.map(g => `<article class="g"><div><h3>${esc(g.nombre)}<br><small>${g.victorias} ganadas, ${g.derrotas} perdidas</small></h3>
      <p>Energía ${Math.round(g.energia)}, moral ${Math.round(g.moral)}</p><p>${g.sano ? (g.id === E.elegido ? '<strong>Sale a la próxima pelea</strong>' : 'Disponible') : `<span class="menos">Herido hasta el ${dia(g.baja_hasta)}</span>`}</p>
      <div class="fila" style="margin-top:10px">${g.id === E.ludus.titular ? '<span class="suave">Titular</span>' : `<button data-a="titular" data-id="${g.id}">Poner de titular</button>`}<button class="lin" data-a="despedir" data-id="${g.id}">Despedir</button></div></div>
      <div>${stats(g)}${habs(g)}</div>
      <div class="campos"><label>Entrena<select data-c="entrena" data-id="${g.id}" data-f="e${g.id}">${op(AREAS, g.entrena)}</select></label><label>Táctica<select data-c="tactica" data-id="${g.id}" data-f="t${g.id}">${op(TACTICAS, g.tactica)}</select></label><label>Clase<select data-c="clase" data-id="${g.id}" data-f="c${g.id}">${op(CLASES, g.clase)}</select></label><p class="suave">${TACTICAS[g.tactica].d}</p></div></article>`).join('')}</section>
    <section class="sec"><h2>Entrenadores</h2>${E.entrenadores.length ? `<ul class="lista">${E.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${AREAS[e.area].nombre.toLowerCase()} nivel ${e.nivel}</span><span class="fila"><span class="suave">${e.sueldo} por día</span><button class="lin" data-a="despedirEntrenador" data-id="${e.id}">Despedir</button></span></li>`).join('')}</ul>` : '<p class="suave">Todavía no contrataste a nadie. Un entrenador acelera a todos los que practican su especialidad.</p>'}</section>
    <section class="sec"><h2>Cuentas</h2><p class="suave">Pagás ${$$(sueldos)} de sueldos por día.</p><ul class="lista">${E.novedades.map(n => `<li><span>${esc(n.texto)} <span class="suave">${dia(n.fecha)}</span></span>${n.monto ? `<span class="num ${n.monto > 0 ? 'mas' : 'menos'}">${n.monto > 0 ? '+' : ''}${$$(n.monto)}</span>` : ''}</li>`).join('')}</ul></section>`;
}
function vMercado() {
  const boton = (x, a) => `<button class="oro" data-a="${a}" data-id="${x.id}" ${E.ludus.dinero < x.prima ? 'disabled' : ''}>Contratar por ${$$(x.prima)}</button>`;
  return `<section><h2>Voluntarios</h2><p class="suave">El mercado es el mismo para todos y se renueva cada día. El primero que firma se lo lleva.</p>${E.mercado.gladiadores.map(g => `<article class="g"><div><h3>${esc(g.nombre)}<br><small>${CLASES[g.clase].nombre}. ${CLASES[g.clase].arma}</small></h3><p>${CLASES[g.clase].ventaja}</p></div><div>${stats(g)}</div><div class="campos"><p>${g.sueldo} de sueldo por día</p>${boton(g, 'contratar')}</div></article>`).join('')}</section>
    <section class="sec"><h2>Entrenadores</h2><ul class="lista">${E.mercado.entrenadores.map(e => `<li><span><strong>${esc(e.nombre)}</strong>, ${AREAS[e.area].nombre.toLowerCase()} nivel ${e.nivel}<br><span class="suave">Acelera ese entrenamiento un ${e.nivel * 30}%. ${e.sueldo} por día</span></span>${boton(e, 'contratarEntrenador')}</li>`).join('')}</ul></section>`;
}
const pelea = p => { const r = p.estado === 'terminada', x = i => `${esc(p.ludus[i])}${p.glad[i] ? ` <span class="suave">(${esc(p.glad[i].nombre)}, ${CLASES[p.glad[i].clase].nombre.toLowerCase()})</span>` : ''}`; return `<li><span>${r && p.ganador === 0 ? `<strong>${x(0)}</strong>` : x(0)} contra ${r && p.ganador === 1 ? `<strong>${x(1)}</strong>` : x(1)}<br><span class="suave">${dia(p.fecha)}, ${horaDe(p.inicio)}${r ? `. Ganó ${esc(p.ludus[p.ganador])}${p.resumen?.vive === false ? '. No hubo clemencia' : ''}` : ''}</span></span><span class="fila">${p.estado === 'envivo' ? `<a class="boton oro" href="#vivo/${p.id}">Ver en vivo</a>` : p.repetible ? `<a class="boton lin" href="#ver/${p.id}">Repetición</a>` : ''}</span></li>`; };
function vLiga() {
  return `<section><h2>División ${E.ludus.division} de ${E.divisiones}</h2><p class="suave">Se juega de lunes a viernes. El primero sube y el último baja.</p><table><thead><tr><th>Ludus</th><th class="d">Peleas</th><th class="d">Ganadas</th><th class="d" title="Heridas hechas menos recibidas">Heridas</th></tr></thead><tbody>${E.tabla.map(l => `<tr class="${l.id === E.ludus.id ? 'yo' : ''}"><td>${esc(l.nombre)}${l.bot ? ' <span class="suave">(computadora)</span>' : ''}</td><td class="d num">${l.pj}</td><td class="d num">${l.g}</td><td class="d num">${l.dif > 0 ? '+' : ''}${l.dif}</td></tr>`).join('')}</tbody></table></section><section class="sec"><h2>Peleas de la semana</h2><ul class="lista">${E.liga.map(pelea).join('')}</ul></section>`;
}
function vColiseo() {
  const inv = E.coliseo.filter(p => mia(p) && p.estado === 'pendiente');
  return `<section><h2>Coliseo</h2><p class="suave">Sábados y domingos. Los viernes se invita a los ludus con más fama; el domingo pelean los cuatro primeros. Paga mejor, pero acá sí se puede morir.</p>
    ${inv.map(p => { const ok = p.acepta[p.a === E.ludus.id ? 0 : 1]; return `<div class="prox" style="margin:14px 0 0"><div><b>${ok ? 'Vas a pelear' : 'Tenés una invitación'}</b><p>${dia(p.fecha)} a las ${horaDe(p.inicio)}: ${esc(p.ludus.join(' contra '))}</p></div><button class="${ok ? 'lin' : 'oro'}" data-a="invitacion" data-id="${p.id}" data-v="${ok ? 0 : 1}">${ok ? 'Bajarme' : 'Aceptar'}</button></div>`; }).join('')}
    <ul class="lista">${E.coliseo.map(pelea).join('') || '<li>Las invitaciones salen el viernes.</li>'}</ul></section>`;
}
function vClases() {
  return `<section><div class="fila"><h2 style="margin-right:auto">Clases</h2><a class="boton" href="/laboratorio">Probar en el laboratorio</a></div><div class="clases" style="margin-top:14px">${Object.entries(CLASES).map(([k, c]) => `<article><h3>${c.nombre}</h3><p class="suave">${c.arma}</p><p>${c.ventaja}</p><p>${c.contra}</p><ul class="habs">${c.habilidades.map(h => `<li><strong>${h.nombre}</strong> (maestría ${h.nivel}): ${h.d}</li>`).join('')}</ul></article>`).join('')}</div></section>`;
}
app.addEventListener('change', e => { const d = e.target.dataset; if (d.c) hacer('gladiador', { id: +d.id, [d.c]: e.target.value }); });
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = +b.dataset.id;
  if (a === 'salir') return api('salir', {}).then(() => { E = null; location.hash = ''; entrada(); }).catch(x => avisar(x.message));
  if (a === 'titular') return hacer('gladiador', { id, titular: true }); if (a === 'invitacion') return hacer(a, { id, acepta: b.dataset.v === '1' });
  if (a.startsWith('despedir') && !confirm('¿Lo despedís? No se puede deshacer.')) return; hacer(a, { id }, a.startsWith('contratar') ? 'Firmó con tu ludus.' : '');
});

// ---------- Pelea en vivo o repetida ----------
function marcoPelea() {
  app.innerHTML = `<div id="v"></div><div class="p" id="trib" hidden><div class="fila" id="lado" style="margin-bottom:10px"></div><div id="acc"></div></div><div class="p" id="res"></div><div class="p"><a class="boton lin" href="#ludus">Volver al ludus</a></div>`; scrollTo(0, 0);
  const v = new Vista($('#v')); return v;
}
const resultado = (g, r) => { $('#res').innerHTML = `<h2>Ganó ${esc(g[r.ganador].nombre)}</h2>${r.vive === false ? `<p>No hubo clemencia para ${esc(g[1 - r.ganador].nombre)}.</p>` : ''}<ul>${r.lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${r.consejo ? `<p>Para ${esc(g[1 - r.ganador].nombre)}: ${esc(r.consejo)}</p>` : ''}`; };
function enVivo(id) {
  const v = marcoPelea(), es = new EventSource('/api/envivo/' + id); let bando = 0, s, fin = false;
  const mandar = (r, o) => api(r, { id, ...o }).catch(e => avisar(e.message)), act = botonesTribuna($('#acc'), tipo => mandar('publico', { tipo, bando }));
  es.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.k === 'hola') {
      s = d.f; v.preparar(s); if (d.falta > 0) { v.arena.festejo = 1.5; v.cartel(`${s.g[0].nombre} contra ${s.g[1].nombre}`, d.falta * 1000); }
      const propio = d.a === E.ludus.id ? 0 : d.b === E.ludus.id ? 1 : null; bando = propio ?? 0; $('#trib').hidden = false;
      const lado = () => { $('#lado').innerHTML = propio !== null ? `<span>Tu gladiador es ${esc(s.g[bando].nombre)}</span>` : `<span>Apoyo a</span>${[0, 1].map(i => `<button data-l="${i}" aria-pressed="${i === bando}">${esc(s.g[i].nombre)}</button>`).join('')}`; }; lado(); $('#lado').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { bando = +b.dataset.l; lado(); act(s, bando); } }; act(s, bando);
    }
    if (d.k === 'foto') { s = d.f; v.mostrar(s); act(s, bando); }
    if (d.k === 'voto') { const p = s.g[1 - s.fin.ganador]; $('#trib').hidden = true; setTimeout(() => { if (!fin) v.arena.palco = true; }, 2000); $('#res').innerHTML = `<h2>${esc(p.nombre)} pide clemencia</h2><p class="suave">El organizador escucha a la tribuna, pero decide él. Tenés ${d.segundos} segundos.</p><div class="fila" style="margin-top:10px"><button class="oro" data-w="1">Que viva</button><button data-w="0">Que muera</button></div>`; $('#res').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { mandar('voto', { vive: b.dataset.w === '1' }); $('#res').innerHTML = '<h2>El organizador decide…</h2>'; } }; }
    if (d.k === 'fin') { fin = true; es.close(); $('#trib').hidden = true; if (d.r.vive !== undefined && v.arena.palco) { v.arena.veredicto(d.r.vive); v.cartel(d.r.vive ? 'Vive' : 'Muere', 2000); } setTimeout(() => v.arena.palco = false, 2500); resultado(s.g, d.r); }
  };
  es.onerror = () => { if (!fin && es.readyState === 2) { es.close(); $('#res').innerHTML = '<p>La pelea ya terminó o se cortó la conexión. Buscá la repetición en la liga o el Coliseo.</p>'; } };
  return () => { es.close(); v.cerrar(); };
}
function repetir(id) {
  const v = marcoPelea(); let s, d, i = 0, acum = -2; api('repeticion/' + id).then(x => { d = x; s = crearCombate(d.a, d.b, d.semilla); v.preparar(foto(s)); }).catch(e => avisar(e.message));
  v.alCuadro = dt => { if (!s || s.fin) return; acum += dt; let paso; while (!s.fin && acum >= (paso = CONFIG.dt / (s.lento > 0 ? 0.35 : 1))) { acum -= paso; while (i < d.acciones.length && d.acciones[i].tick <= s.tick) accionPublico(s, d.acciones[i].bando, d.acciones[i++].tipo); avanzar(s); v.mostrar(foto(s)); } if (s.fin) { if (d.pelea.resumen.vive === false) setTimeout(() => v.arena.veredicto(false), 1500); resultado(s.g, { ganador: s.fin.ganador, ...d.pelea.resumen }); } };
  return () => v.cerrar();
}

async function ruta() {
  cerrarPelea?.(); cerrarPelea = null; const [t, id] = location.hash.slice(1).split('/');
  if (E && t === 'vivo') return void (cerrarPelea = enVivo(+id)); if (E && t === 'ver') return void (cerrarPelea = repetir(+id));
  if (E) try { recibir(await api('estado')); } catch { } dibujar();
}
async function cargar() { try { recibir(await api('estado')); await ruta(); } catch (e) { if (e.codigo === 401) { E = null; entrada(); } else avisar('No se pudo conectar con el servidor.'); } }
addEventListener('hashchange', ruta);
let ultima = Date.now();
setInterval(async () => { // cuenta regresiva, y estado fresco cada 30 s o cuando arranca una pelea
  if (!E || cerrarPelea) return; proxima(); const t = Date.now(), toca = todas().some(p => p.estado === 'pendiente' && p.inicio + 1500 < t + desfase);
  if (t - ultima > (toca ? 3000 : 30000)) { ultima = t; try { recibir(await api('estado')); if (!['SELECT', 'INPUT'].includes(document.activeElement?.tagName)) dibujar(); } catch { } }
}, 1000);
cargar();
