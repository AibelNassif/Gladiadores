// Muestra una pelea: escena 3D, marcador, carteles, relato y sonido.
// Recibe fotos (combate.js: foto) vengan del servidor, de una repetición o del laboratorio.
import { CLASES, ESTILOS } from '/comun/clases.js';
import { CONFIG, ZONAS, causaTexto } from '/comun/combate.js';
import { Arena } from './arena3d.js';

const golpeDe = (c, id) => (CLASES[c].golpes[id] ?? CLASES[c].habilidades.find(h => h.id === id)?.golpe)?.nombre ?? 'un golpe';
const habDe = (c, id) => CLASES[c].habilidades.find(h => h.id === id);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class Vista {
  constructor(caja) {
    caja.innerHTML = `<section aria-label="Arena"><div class="marcador">${[0, 1].map(i => `${i ? '<span class="reloj">0:00</span>' : ''}<div class="rincon"><b></b><small></small><div class="cruces" role="img"></div><div class="barra" title="Guardia"><i></i></div><div class="barra aire" title="Aire"><i></i></div></div>`).join('')}</div>
      <div class="pista"><canvas role="img" aria-label="Dos gladiadores peleando en la arena"></canvas><div class="flot" aria-hidden="true"></div><div class="cartel" aria-live="polite"></div></div></section>
      <div class="tope leyenda" style="margin-top:20px;width:100%"><div class="fila"><p class="suave" style="flex:1 1 300px">Cada casillero es una herida que aguanta: si se llenan, pierde. Los golpes graves tachan dos y los brutales tres. Barra gruesa: guardia, si se vacía queda vendido. Barra fina: aire.</p><button data-k="son" aria-pressed="false">Sonido</button><button data-k="san" aria-pressed="true">Sangre</button></div><ul class="relato"></ul></div>`;
    const q = x => caja.querySelector(x);
    this.flot = q('.flot'); this.cart = q('.cartel'); this.rel = q('.relato'); this.reloj = q('.reloj'); this.lados = [...caja.querySelectorAll('.rincon')];
    this.arena = new Arena(q('canvas'), { calmo }); this.s = null; this.antes = 0; this.vivo = true;
    const son = q('[data-k=son]'), san = q('[data-k=san]');
    son.onclick = () => son.setAttribute('aria-pressed', this.sonido());
    san.onclick = () => { this.arena.sangre = !this.arena.sangre; san.setAttribute('aria-pressed', this.arena.sangre); };
    requestAnimationFrame(t => this.cuadro(t));
  }
  cerrar() { this.vivo = false; this.ac?.close(); this.arena.r.dispose(); this.arena.r.forceContextLoss(); }
  cuadro(t) {
    if (!this.vivo) return; requestAnimationFrame(x => this.cuadro(x));
    const dt = Math.min(0.1, (t - this.antes) / 1000 || 0); this.antes = t;
    this.alCuadro?.(dt); if (this.s) this.arena.animar(this.s, dt * this.s.vel);
  }
  preparar(s) { this.s = s; this.arena.preparar(s); this.rel.textContent = ''; this.flot.textContent = ''; this.cartel(`${s.g[0].nombre} contra ${s.g[1].nombre}`, 2500); this.marcar(); }
  // Muestra una foto. Los eventos se cuentan una sola vez.
  mostrar(s) { this.s = s; if (s.ev.length) { this.arena.eventos(s, s.ev); for (const e of s.ev) this.contar(s, e); } this.marcar(); }
  marcar() {
    const s = this.s, n = s.real | 0; this.reloj.textContent = `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`;
    s.g.forEach((g, i) => {
      const L = this.lados[i], h = L.querySelector('.cruces'), [ba, ai] = L.querySelectorAll('.barra'), zonas = [...new Set(g.heridas.map(x => x.zona))];
      L.querySelector('b').textContent = g.nombre; L.querySelector('small').textContent = CLASES[g.clase].nombre + (g.estilo ? ` ${ESTILOS[g.estilo].nombre.toLowerCase()}` : '') + (zonas.length ? `, herido en ${zonas.map(z => ZONAS[z]).join(' y ')}` : '');
      if (h.dataset.n !== `${g.puntos}/${g.aguante}`) { h.dataset.n = `${g.puntos}/${g.aguante}`; h.setAttribute('aria-label', `${g.puntos} de ${g.aguante} heridas`); h.innerHTML = Array.from({ length: g.aguante }, (_, k) => `<svg viewBox="0 0 24 24" class="${k < g.puntos ? 'si' : ''}">${k < g.puntos ? '<path d="M4 3l16 18M21 4L3 20"/>' : ''}</svg>`).join(''); }
      ba.firstChild.style.width = g.postura + '%'; ba.classList.toggle('baja', g.postura < 35); ai.firstChild.style.width = g.aire + '%';
    });
  }
  cartel(t, ms = 1200, sangre = false) { this.cart.innerHTML = t && '<span></span>'; if (t) this.cart.firstChild.textContent = t; this.cart.classList.toggle('sangre', sangre); clearTimeout(this.ct); this.ct = setTimeout(() => this.cart.textContent = '', ms); }
  decir(t) { const li = document.createElement('li'); li.textContent = t; this.rel.prepend(li); while (this.rel.children.length > 5) this.rel.lastChild.remove(); }
  flota(i, t, clase = '') {
    const g = this.s.g[i], [x, y] = this.arena.aPantalla(g.x, 2.7, g.y), e = document.createElement('span'); e.textContent = t; e.className = clase; this.flot.append(e);
    const p = `translate(${x}px,${y}px) translate(-50%,-50%)`; e.animate([{ transform: p + ' scale(.7)', opacity: 1 }, { transform: p + ' scale(1.1)', opacity: 1, offset: 0.15 }, { transform: p + ' translateY(-40px)', opacity: 0 }], { duration: 1050, easing: 'ease-out' }).onfinish = () => e.remove();
  }
  contar(s, e) {
    if (e.t === 'fin') { const p = s.g[1 - e.ganador].nombre; if (e.motivo !== 'nocaut') this.cartel(e.motivo === 'tiempo' ? 'Se acabó el tiempo' : `${p} se rinde`, 2500); return; }
    if (e.t === 'publico') return this.decir(`${e.quien} ${{ alentar: 'alienta a', consejo: 'le grita un consejo a', abuchear: 'abuchea al rival de', silla: 'tira una silla para ayudar a' }[e.tipo]} ${s.g[e.de].nombre}.`);
    const o = 1 - e.de, A = s.g[e.de].nombre, B = s.g[o].nombre, G = e.golpe && golpeDe(s.g[e.de].clase, e.golpe);
    switch (e.t) {
      case 'cruce': this.decir(`${A} va a buscarlo.`); break;
      case 'prepara': if (e.pesado) this.flota(e.de, 'golpe pesado', 'r'); break;
      case 'finta': this.flota(e.de, 'finta', 'o'); this.decir(`${B} se come la finta de ${A}.`); break;
      case 'finta-leida': this.flota(e.de, 'no le creyó'); break;
      case 'anticipa': this.cartel('¡Se la leyó!'); this.metal(1100, 0.5, 0.12); this.ola(0.9); this.decir(`${A} ya conocía ${golpeDe(s.g[o].clase, e.golpe)} de ${B} y lo estaba esperando.`); break;
      case 'desarma': this.cartel('¡Desarmado!'); this.metal(1700, 0.8, 0.16); this.ola(0.9); this.decir(`${A} le saca el arma de lugar a ${B}.`); break;
      case 'habilidad': { const h = habDe(s.g[e.de].clase, e.hab); this.flota(e.de, h.nombre, 'g'); if (h.activa.tipo === 'golpe') this.decir(`${A} usa ${h.nombre}.`); break; }
      case 'contraataque': this.cartel(e.justo ? '¡Contraataque justo!' : '¡Contraataque!'); this.metal(1300, 0.7, 0.16); this.ola(1); this.decir(`${A} frena ${golpeDe(s.g[o].clase, e.golpe)} de ${B} y lo devuelve.`); break;
      case 'contra-falla': this.flota(e.de, 'se apuró', 'r'); this.decir(`${A} se apuró con el contraataque y quedó expuesto.`); break;
      case 'cambio': this.flota(e.de, 'ni se movió', 'g'); this.decir(`${A} aguanta el golpe y contesta con ${G}.`); break;
      case 'sacude': this.flota(o, 'lo sacude', 'r'); this.ruido(260, 0.25, 0.6); break;
      case 'dash': this.ruido(700, 0.12, 0.12); break;
      case 'roce': this.ruido(500, 0.1, 0.25); break;
      case 'bloqueo': this.metal(e.pesado ? 420 : 760, 0.22, 0.08); if (e.pesado) this.flota(o, 'aguanta'); break;
      case 'parry': this.flota(o, '¡Parry!', 'g'); this.metal(1500, 0.6, 0.14); this.ola(0.7); this.decir(`¡Parry! ${B} le desvía ${G} a ${A}.`); break;
      case 'esquive': this.flota(o, 'esquiva'); this.decir(`${B} esquiva ${G}.`); break;
      case 'abre': this.flota(o, 'vendido', 'r'); this.ola(0.6); this.decir(`${B} quedó vendido: ${causaTexto(e.causa)}.`); break;
      case 'armadura': this.cartel('El pectoral lo salva'); this.metal(300, 0.6, 0.2); this.decir(`El pectoral de ${B} para ${G}.`); break;
      case 'herida': this.cartel(`${e.brutal ? '¡Golpe brutal' : e.grave ? 'Herida grave' : 'Herida'} en ${ZONAS[e.zona]}${e.brutal ? '!' : ''}`, 1700, true); this.ruido(240, 0.3, 0.8); this.ola(1); this.decir(`${A} acierta ${G} en ${ZONAS[e.zona]} de ${B}.`); break;
      case 'nocaut': this.cartel('¡Nocaut!', 2200, true); this.ruido(160, 0.4, 0.9); this.ola(1); this.decir(`${A} lo duerme con ${G}.`); break;
      case 'derriba': this.cartel('¡Al piso!'); this.ruido(180, 0.3, 0.7); this.decir(`${A} voltea a ${B}.`); break;
      case 'frena': this.flota(o, 'frenado', 'o'); this.decir(`${B} se topa con la punta de la lanza.`); break;
      case 'red': this.decir(`${A} tira la red.`); break;
      case 'enreda': this.cartel('¡Atrapado!'); break;
      case 'red-falla': this.flota(o, e.zafa ? 'zafa' : 'falla'); break;
      case 'silla': this.ruido(300, 0.25, 0.6); this.decir(e.acierto ? `Una silla le pega a ${B}.` : `Una silla le pasa cerca a ${B}.`); break;
    }
  }
  // Sonido hecho con ruido, sin archivos.
  sonido() {
    if (this.ac) { const on = this.ac.state === 'running'; on ? this.ac.suspend() : this.ac.resume(); return !on; }
    const ac = this.ac = new AudioContext(), b = this.buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(); this.trib = ac.createGain(); n.buffer = b; n.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; this.trib.gain.value = 0.03; n.connect(f).connect(this.trib).connect(ac.destination); n.start(); return true;
  }
  sal(v, dura) { if (this.ac?.state !== 'running') return null; const g = this.ac.createGain(), t = this.ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura); g.connect(this.ac.destination); return g; }
  metal(f, dura, v) { const g = this.sal(v, dura); if (g) for (const m of [1, 1.51, 2.33]) { const o = this.ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f * m * (0.95 + Math.random() * 0.1); o.connect(g); o.start(); o.stop(this.ac.currentTime + dura); } }
  ruido(f, dura, v) { const g = this.sal(v, dura); if (!g) return; const n = this.ac.createBufferSource(), l = this.ac.createBiquadFilter(); n.buffer = this.buf; l.type = 'lowpass'; l.frequency.value = f; n.connect(l).connect(g); n.start(0, Math.random()); n.stop(this.ac.currentTime + dura); }
  ola(v) { if (this.ac?.state !== 'running') return; const g = this.trib.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.03 + v * 0.13, t, 0.1); g.setTargetAtTime(0.03, t + 0.6 + v, 0.7); }
}

// Mando del gladiador propio: quién decide y sus habilidades. alUsar(hab), alMando(aMano). También con las teclas 1 a 4.
export function botonesHabilidad(caja, alUsar, alMando) {
  let hecho = ''; caja.className = 'mando'; caja.innerHTML = '<div class="fila quien" role="group" aria-label="Quién decide las habilidades"><button data-m="0">Decide él</button><button data-m="1">Decido yo</button><p class="suave"></p></div><div class="habilidades"></div>';
  const [quien, habs] = caja.children;
  caja.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.dataset.m ? alMando(b.dataset.m === '1') : alUsar(b.dataset.h); };
  const tecla = e => { if (!caja.isConnected) return removeEventListener('keydown', tecla); if (caja.closest('[hidden]') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const b = habs.children[e.key - 1]; if (b && !b.disabled) { e.preventDefault(); alUsar(b.dataset.h); } }; addEventListener('keydown', tecla);
  return (s, bando) => {
    const g = s.g[bando], r = s.g[1 - bando], ids = Object.keys(g.habs), k = g.clase + ids; if (k !== hecho) { hecho = k; habs.innerHTML = ids.map((id, i) => { const h = habDe(g.clase, id); return `<button data-h="${id}"><b>${h.nombre}</b><kbd>${i + 1}</kbd><small>${h.d}</small><i></i></button>`; }).join('') || '<p>Todavía no tiene habilidades para usar: la primera llega con maestría 10.</p>'; }
    for (const b of quien.querySelectorAll('button')) { const si = String(+(b.dataset.m === '1') === +g.manual); if (b.getAttribute('aria-pressed') !== si) b.setAttribute('aria-pressed', si); }
    const t = g.manual ? 'Las habilidades salen solo cuando las tocás.' : 'Usa las habilidades solo. Igual podés tocarlas.', p = quien.querySelector('p'); if (p.textContent !== t) p.textContent = t;
    const viene = r.est === 'prepara' && (CLASES[r.clase].golpes[r.golpe] ?? habDe(r.clase, r.golpe)?.golpe)?.pesado, vendido = ['abierto', 'enredado', 'caido'].includes(r.est);
    for (const b of habs.querySelectorAll('button')) { const a = habDe(g.clase, b.dataset.h).activa, f = g.habs[b.dataset.h], no = !!s.fin || f > 0; if (b.disabled !== no) b.disabled = no; b.classList.toggle('ya', !no && (a.tipo === 'contra' ? viene : vendido)); b.lastElementChild.style.width = Math.min(100, 100 * f / (a.espera ?? CLASES[g.clase].red.espera)) + '%'; }
  };
}

// Botones de la tribuna. alTocar(tipo) se encarga de mandar la acción.
export function botonesTribuna(caja, alTocar) {
  caja.className = 'acciones'; caja.innerHTML = Object.entries(CONFIG.acciones).map(([k, a]) => `<button data-k="${k}">${a.nombre}<small>${a.d}. Cuesta ${a.costo}</small><i></i></button>`).join('');
  const queda = document.createElement('p'); queda.style.marginBottom = '10px'; caja.before(queda);
  caja.onclick = e => { const b = e.target.closest('button'); if (b) alTocar(b.dataset.k); };
  return (s, bando) => { queda.textContent = `A tu tribuna le quedan ${s.g[bando].publico} de ${CONFIG.presupuestoPublico} puntos de influencia.`; for (const b of caja.children) { const c = CONFIG.acciones[b.dataset.k], g = s.g[bando], falta = Math.max(0, (g.listo[b.dataset.k] ?? 0) - s.t); b.disabled = !!s.fin || falta > 0 || g.publico < c.costo; b.lastElementChild.style.width = c.espera > 100 ? 0 : 100 * falta / c.espera + '%'; } };
}
