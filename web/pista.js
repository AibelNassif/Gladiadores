// Cuadrito de ayuda: una o dos líneas al lado de lo que se señala. Con mouse o teclado se abre solo; en celular, dejando
// el dedo apoyado. El texto va en data-pista="Título|línea|línea" (pistaHab y pistaEstado lo arman; dentro de un HTML, pasarlo por esc).
import { CLASES, ESTADOS, duraEstado, interno, requisitos, conRango } from '/comun/clases.js';
import { sacaGuardia } from '/comun/combate.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), min = s => s.toLowerCase(), S = n => n.toFixed(1).replace('.', ',').replace(',0', '');
const entre = (a, f) => { const v = a.map(f), x = Math.min(...v), y = Math.max(...v); return S(x) === S(y) ? S(x) : `${S(x)} a ${S(y)}`; };

// ---------- Íconos de estado ----------
const TRAZO = {
  sangrando: ['#ff4a2e', 'M3 5c5 2 7 7 6 16C6 16 3 11 3 5Zm7-3c5 3 7 9 5 19-3-6-6-11-5-19Zm8 1c4 4 4 9 1 16-1-6-3-10-1-16Z'],
  envenenado: ['#8fd14f', 'M8 2h8v3h-1v4l5 8c1 3-1 5-3 5H7c-2 0-4-2-3-5l5-8V5H8Z'],
  lento: ['#b79bff', 'M12 1a5 5 0 0 1 4.6 7H19l3 14H2L5 8h2.4A5 5 0 0 1 12 1Zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  atontado: ['#ffc02e', 'M12 1l3 7.5 8 .5-6 5 2 8.5-7-4.5-7 4.5L7 14 1 9l8-.5Z'],
  expuesto: ['#ff8a5c', 'M11 2 3 4v8c0 5 4 8 8 10l-2-8 4-3-4-3Zm3 0 7 2v8c0 5-3 8-7 10l1-8 3-3-5-4Z'],
  debilitado: ['#9fb4d8', 'M8 2h8v10h6L12 22 2 12h6Z'],
  desarmado: ['#fff0cf', 'M22 2v6l-7 7-2-4-4-2 7-7ZM7 11l2 3 3 3-2 2 1 2-2 2-3-3-3 3-2-2 3-3-3-3 2-2 2 1Z'],
  muralla: ['#ffc02e', 'M12 1 3 4v8c0 5 4 9 9 11 5-2 9-6 9-11V4Z'],
  furia: ['#ff4a2e', 'M13 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 3-5 3-9 3 1 4 3 4 5 2-3 3-6 2-10Z'],
  oculto: ['#d9c6ff', 'M12 5C6 5 2 9 1 12c1 3 5 7 11 7s10-4 11-7c-1-3-5-7-11-7Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z'],
  golpe: ['#dc2f18', 'M9 1h6l-1 14h-4Zm3 16a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z'],
};
export const iconoEstado = id => `<svg class="ic est-${id}" viewBox="-1 -1 26 26" fill="${TRAZO[id][0]}" fill-rule="evenodd" aria-hidden="true"><path d="${TRAZO[id][1]}"/></svg>`;

// ---------- Textos ----------
// Qué le hace un estado a cada uno. rivales: [{ nombre, clase, n }]; con varios da el rango.
const DANO = {
  sangrando: (e, t) => `pierde ${entre(t, x => Math.round(x * e.guardia))} de aguante`, envenenado: (e, t) => `pierde ${entre(t, x => Math.round(x * e.aire))} de aguante`,
  lento: () => 'se mueve y esquiva 30% menos', atontado: (e, t, r) => r.length && r.every(x => CLASES[x.clase].novato) ? 'es novato y no usa habilidades: no le hace nada' : 'se queda sin habilidades',
  expuesto: () => 'la próxima herida es más grave', debilitado: () => 'pega 25% menos', desarmado: () => 'solo se cubre y esquiva',
};
const aQuien = r => r.length === 1 ? `a ${r[0].nombre}` : r.length ? 'al rival de hoy' : 'al rival', durar = (id, r, k) => (r.length ? r : [{ n: { resistencia: 5 } }]).map(x => duraEstado(id, x.n.resistencia, k));
const junta = (...l) => l.join('|');

// yo: niveles del dueño, para saber cuánto pega. pide: agrega los requisitos al título.
export function pistaHab(clase, base, { yo, rango = 1, rivales = [], pide = '' } = {}) {
  const h = conRango(base, rango || 1), a = h.activa, k = 0.9 + (rango || 1) * 0.1; let t = h.d, ef = '';
  if (a?.tipo === 'contra') t += ` Dura ${S(a.ventana)} s.`; if (a?.tipo === 'estado' && a.dura > 0.5) t += ` Dura ${S(a.dura)} s.`; if (!a) t += ' Siempre activa.';
  if (h.deja) { const d = durar(h.deja, rivales, k); ef = `Deja ${min(ESTADOS[h.deja].nombre)} ${aQuien(rivales)} ${entre(d, x => x)} s: ${DANO[h.deja](ESTADOS[h.deja], d, rivales)}. `; }
  else if (h.golpe && yo) ef = `${aQuien(rivales).replace('a', 'A')} le saca ${Math.round(sacaGuardia(h.golpe, clase, interno(yo.fuerza)))} de aguante. `;
  return junta(h.nombre + (rango > 1 ? `, rango ${rango}` : '') + (pide ? ` (pide ${pide})` : ''), t, `${ef}Contra: ${h.c}.`);
}
const PROPIOS = { muralla: 'muralla', furia: 'furia', oculto: 'camuflaje' };
export function pistaEstado(id, g, total) {
  if (PROPIOS[id]) { const h = CLASES[g.clase].habilidades.find(x => x.id === PROPIOS[id]); return junta(h.nombre, `${h.d} Dura ${S(total)} s.`, `Contra: ${h.c}.`); }
  const e = ESTADOS[id]; const q = e.guardia ? ` y le saca ${Math.round(total * e.guardia)} de aguante` : e.aire ? ` y le saca ${Math.round(total * e.aire)} de aguante` : id === 'atontado' && CLASES[g.clase].novato ? ', pero un novato no usa habilidades' : '';
  return junta(e.nombre, e.d, `A ${g.nombre} le dura ${S(total)} s${q}. Conviene ${e.c}.`);
}
export const pideTexto = (clase, h) => { const { maestria, ...q } = requisitos(clase, h); return Object.entries(q).map(([k, v]) => `${k} ${v}`).join(' y '); };
// Nombre corto que abre su cuadrito.
export const ficha = (h, pista, extra = '') => `<button type="button" class="hab" data-pista="${esc(pista)}" ${extra}>${h.deja ? iconoEstado(h.deja) : ''}${h.nombre}</button>`;

// ---------- El cuadrito ----------
const caja = document.createElement('div'); caja.id = 'pista'; caja.setAttribute('role', 'tooltip'); caja.hidden = true; document.body.append(caja);
let de = null, sale = 0, solo = false, dedo = 0, largo = false;
function ubicar() {
  if (!de) return; if (!de.isConnected || !de.getClientRects().length) return cerrar();
  const r = de.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return cerrar(); const w = caja.offsetWidth, h = caja.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight, lim = (v, a, b) => Math.max(a, Math.min(b, v)); let x, y;
  if (!largo && r.right + 10 + w <= W - 8) { x = r.right + 10; y = r.top; } else if (!largo && r.left - 10 - w >= 8) { x = r.left - 10 - w; y = r.top; }
  else if (de.dataset.movil) { x = r.left + r.width / 2 - w / 2; y = document.querySelector('.marcador').getBoundingClientRect().bottom + 8; } // en celular va arriba, para no tapar la pelea
  else { x = r.left + r.width / 2 - w / 2; y = r.top - h - 12; if (y < 8) y = r.bottom + 12; }
  caja.style.transform = `translate(${Math.round(lim(x, 8, W - w - 8))}px,${Math.round(lim(y, 8, H - h - 8))}px)`; requestAnimationFrame(ubicar);
}
function abrir(el, automatico = false, texto = null) {
  clearTimeout(sale); if (el === de && !solo) return; const [t, ...l] = (texto ?? el.dataset.pista).split('|'), nuevo = !de; de?.removeAttribute('aria-describedby');
  caja.innerHTML = '<b></b>' + l.map(() => '<p></p>').join(''); caja.firstChild.textContent = t; l.forEach((x, i) => caja.children[i + 1].textContent = x);
  de = el; solo = automatico; caja.hidden = false; el.setAttribute('aria-describedby', 'pista'); if (nuevo) ubicar();
}
function cerrar(ya = true) { clearTimeout(sale); if (!ya) { sale = setTimeout(cerrar, de?.dataset.movil ? 1400 : 90); return; } de?.removeAttribute('aria-describedby'); de = null; solo = false; caja.hidden = true; }
const dueno = e => e.target.closest?.('[data-pista]');
addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const d = dueno(e); if (d) abrir(d); else if (de && !solo) cerrar(false); });
document.documentElement.addEventListener('pointerleave', () => de && !solo && cerrar(false));
addEventListener('focusin', e => { const d = dueno(e); if (d?.matches(':focus-visible')) abrir(d); }); addEventListener('focusout', () => de && !solo && !dedo && cerrar(false));
addEventListener('keydown', e => e.key === 'Escape' && de && cerrar());
// Dedo apoyado: a los 0,35 s abre, y ese toque ya no cuenta como apretar el botón.
addEventListener('pointerdown', e => { largo = false; if (e.pointerType === 'mouse') return; if (de) cerrar(); const d = dueno(e); if (d) dedo = setTimeout(() => { largo = true; abrir(d); }, 350); });
const suelta = () => { clearTimeout(dedo); dedo = 0; if (largo && de) cerrar(de.dataset.movil ? false : true); }; addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
addEventListener('click', e => { if (largo) { e.stopPropagation(); e.preventDefault(); largo = false; } }, true);
addEventListener('contextmenu', e => { if (dueno(e) && (largo || dedo)) e.preventDefault(); });

// Cada cosa nueva se explica sola la primera vez que aparece, y nunca más. Si hay otro cuadrito abierto, espera a la próxima.
const visto = new Set((() => { try { return JSON.parse(localStorage.visto ?? '[]'); } catch { return []; } })());
export function unaVez(clave, el, ms = 4500, texto = null) {
  if (visto.has(clave) || de || !el?.dataset.pista) return; visto.add(clave); try { localStorage.visto = JSON.stringify([...visto]); } catch { }
  abrir(el, true, texto); sale = setTimeout(cerrar, ms);
}
// Igual, pero espera a que el elemento se vea en pantalla.
export function alVer(clave, el, ms, texto) {
  if (visto.has(clave) || !el) return; new IntersectionObserver((v, o) => { if (v.some(x => x.isIntersecting)) { unaVez(clave, el, ms, texto); if (visto.has(clave)) o.disconnect(); } }, { rootMargin: '-15% 0px' }).observe(el);
}
