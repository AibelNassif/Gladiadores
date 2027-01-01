// Muestra una pelea: escena 3D, marcador, carteles, relato y sonido.
// Recibe fotos (combate.js: foto) vengan del servidor, de una repetición o del laboratorio.
import { CLASES, ESPECIES, AMBIENTES, ESTILOS, ESTADOS, rangoDe, nombreDe, especieDe, basicaDe } from '/comun/clases.js';
import { CONFIG, ZONAS, causaTexto, juezDe } from '/comun/combate.js';
import { Coliseo } from './coliseo.js';
import { iconoEstado, pistaHab, pistaEstado, unaVez, esc } from './pista.js';

const golpeDe = (c, id) => (CLASES[c].golpes[id] ?? CLASES[c].habilidades.find(h => h.id === id)?.golpe)?.nombre ?? 'un golpe';
// Un dibujo por ambiente: gota, montaña y pluma.
const TRAZO = { agua: 'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13Z', tierra: 'M1 21 8 6l4 7 3-5 8 13Z', aire: 'M2 20C3 9 11 3 22 3c0 4-2 6-5 7 1 0 2 0 3 .5-2 3-5 4-8 4l3 1c-3 3-6 3-9 2l-2 4Z' };
export const icono = (a, nombra) => `<svg class="ic" viewBox="0 0 24 24" fill="var(--${a})" ${nombra ? `role="img" aria-label="${AMBIENTES[a].nombre}"` : 'aria-hidden="true"'}><path d="${TRAZO[a]}"/></svg>`;
const habDe = (c, id) => CLASES[c].habilidades.find(h => h.id === id) ?? basicaDe(id) ?? (id === 'red' ? CLASES.pulpo.habilidades.find(h => h.id === 'red') : undefined); // la red la tira el que la tenga puesta
// Las básicas: qué le gana a qué. El círculo sobre la cabeza dice el tipo (su elemento), no cuál ni cuándo sale.
const VENCE = { tierra: 'aire', agua: 'tierra', aire: 'agua' }, CONTRA = { aire: 'cargar', tierra: 'contragolpe', agua: 'estocadaAire' };
const pistaInt = el => { const b = basicaDe(CONTRA[el]); return `Viene algo de ${AMBIENTES[el].nombre.toLowerCase()}|No se sabe cuándo sale. Lo de ${AMBIENTES[el].nombre.toLowerCase()} le gana a lo de ${AMBIENTES[VENCE[el]].nombre.toLowerCase()}.|Lo para: ${b.nombre.toLowerCase()} (${AMBIENTES[b.elemento].nombre.toLowerCase()}).`; };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class Vista {
  constructor(caja) {
    caja.innerHTML = `<section aria-label="Arena" class="ring"><div class="marcador">${[0, 1, 2, 3].map(i => `${i === 1 ? '<span class="reloj">0:00</span>' : ''}<div class="rincon${i === 3 ? ' der' : ''}"${i > 1 ? ' hidden' : ''}><b></b><small></small><div class="cruces" role="img" data-pista="Vida|Cada tramo es una herida que aguanta. Si se apagan todos, pierde.|Una herida grave apaga dos y una brutal, tres."></div><div class="medidor" data-pista="Aguante|Pegar, esquivar y usar habilidades lo gastan; cubrirse un golpe, menos. Si se vacía, el próximo golpe que entra lastima.|Se recupera al separarse."><span>Aguante</span><div class="barra"><i></i><u></u></div></div></div>`).join('')}</div>
      <div class="pista"><canvas role="img" aria-label="Dos gladiadores mitad bestia peleando en la arena, vista desde arriba"></canvas><div class="flot" aria-hidden="true"></div>${[0, 1, 2, 3].map(() => '<div class="pies"></div><button type="button" class="viene" data-movil="1" hidden></button>').join('')}</div>
      <div class="cartel" aria-live="polite"></div><ul class="relato"></ul></section>`;
    const q = x => caja.querySelector(x);
    this.flot = q('.flot'); this.cart = q('.cartel'); this.rel = q('.relato'); this.reloj = q('.reloj'); this.lados = [...caja.querySelectorAll('.rincon')]; this.pies = [...caja.querySelectorAll('.pies')]; this.viene = [...caja.querySelectorAll('.viene')];
    this.arena = new Coliseo(q('canvas'), { calmo }); this.s = null; this.antes = 0; this.vivo = true;
    this.caja = caja; this.n = 0;
    requestAnimationFrame(t => this.cuadro(t));
  }
  cerrar() { this.vivo = false; this.ac?.close(); this.arena.cerrar(); }
  cuadro(t) {
    if (!this.vivo) return; requestAnimationFrame(x => this.cuadro(x));
    const dt = Math.min(0.1, (t - this.antes) / 1000 || 0); this.antes = t;
    this.alCuadro?.(dt); if (this.s) { if (!(this.n++ % 12)) this.medir(); this.arena.animar(this.s, dt * this.s.vel); this.encima(this.s); }
  }
  // Cuánto tapan los controles arriba y abajo, para que la cámara deje la pelea en el hueco.
  medir() {
    const P = this.caja.closest('.pelea') ?? this.caja, H = P.clientHeight, alto = P.clientWidth < H, ve = q => { const e = P.querySelector(q); return e?.getClientRects().length ? e.getBoundingClientRect() : null; }, m = ve('.marcador')?.bottom ?? 0, f = ve('.final'), c = ve('.mandos');
    P.style.setProperty('--marc', Math.round(m) + 'px'); this.arena.margen = [alto ? m : m * 0.5, f && alto ? Math.min(H * 0.5, H - f.top) : alto && c ? Math.max(0, H - Math.min(...[...P.querySelector('.mandos').querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect().top), H)) : 40, f && !alto ? f.width : 0];
  }
  // Con los cuatro a la vez (s.modo), el marcador muestra a los dos de cada ludus: arriba los que arrancan en la mitad de atrás.
  // Contra un jefe (s.modo 'jefe') son tres: los dos del ludus a la izquierda y el jefe solo a la derecha.
  preparar(s, asp, eqs) { this.s = s; const cuatro = s.g.length > 2, jefe = s.modo === 'jefe'; this.caja.querySelector('.marcador').classList.toggle('cuatro', cuatro); this.caja.querySelector('.marcador').classList.toggle('jefe', jefe); this.lados.forEach((L, i) => { L.hidden = i > 1 && !cuatro || i >= s.g.length; }); this.arena.preparar(s, asp, eqs); this.rel.textContent = ''; this.flot.textContent = ''; this.cartel(jefe ? `${s.g[0].nombre} y ${s.g[2].nombre} contra ${s.g[1].nombre}` : cuatro ? `${s.g[0].nombre} y ${s.g[2].nombre} contra ${s.g[1].nombre} y ${s.g[3].nombre}` : `${s.g[0].nombre} contra ${s.g[1].nombre}`, 2500); this.marcar(); }
  // Muestra una foto. Los eventos se cuentan una sola vez.
  mostrar(s) { this.s = s; if (s.ev.length) { this.arena.eventos(s, s.ev); for (const e of s.ev) this.contar(s, e); } this.marcar(); }
  marcar() {
    const s = this.s, n = s.real | 0; this.reloj.textContent = `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`;
    s.g.forEach((g, i) => {
      const L = this.lados[i], h = L.querySelector('.cruces'), [ba] = L.querySelectorAll('.barra'), zonas = [...new Set(g.heridas.map(x => x.zona))];
      L.querySelector('b').textContent = g.nombre; L.classList.toggle('fuera', !!g.fuera); const sm = L.querySelector('small'), tx = (g.jefe ? `${ESPECIES[especieDe(g)].nombre}, jefe` : nombreDe(g)) + (g.estilo ? `, ${ESTILOS[g.estilo].nombre.toLowerCase()}` : '') + (zonas.length ? `, herido en ${zonas.map(z => ZONAS[z]).join(' y ')}` : ''); if (sm.dataset.t !== tx) { sm.dataset.t = tx; sm.innerHTML = icono(ESPECIES[especieDe(g)].ambiente) + '<span></span>'; sm.lastChild.textContent = tx; }
      if (h.dataset.n !== `${g.puntos}/${g.aguante}`) { const antes = h.dataset.p === undefined ? g.puntos : +h.dataset.p; h.dataset.p = g.puntos; h.dataset.n = `${g.puntos}/${g.aguante}`; h.setAttribute('aria-label', `${g.puntos} de ${g.aguante} heridas`); h.innerHTML = Array.from({ length: g.aguante }, (_, k) => `<i class="${k < g.puntos ? 'si' : ''}"></i>`).join(''); if (g.puntos > antes) { for (let k = antes; k < g.puntos; k++) h.children[k]?.classList.add('recien'); L.classList.remove('golpe'); void L.offsetWidth; L.classList.add('golpe'); } }
      ba.firstChild.style.width = g.postura + '%'; if (ba.children[1]) ba.children[1].style.width = g.postura + '%'; // la blanca baja con retraso: se ve cuánto costó ba.classList.toggle('baja', g.postura < 35); // una sola barra: aguante (guardia y aire juntos)
    });
  }
  // Estados al pie de cada uno, con cuenta regresiva, y arriba de la cabeza el aviso de una habilidad fuerte.
  encima(s) {
    s.g.forEach((g, i) => {
      const P = this.pies[i], V = this.viene[i], b = this.arena.g[i]?.raiz.position ?? { x: g.x, z: g.y }, ids = s.fin ? [] : Object.keys(g.estados), k = ids.map(id => id + g.estados[id][1]).join();
      if (P.dataset.k !== k) { P.dataset.k = k; for (const x of [...P.children]) if (!ids.includes(x.dataset.e)) x.remove(); for (const id of ids) { let x = P.querySelector(`[data-e=${id}]`); if (!x) { x = document.createElement('button'); x.type = 'button'; x.dataset.e = id; x.dataset.movil = 1; x.innerHTML = iconoEstado(id) + '<b></b><i></i>'; P.append(x); } x.dataset.pista = pistaEstado(id, g, g.estados[id][1]); x.setAttribute('aria-label', x.dataset.pista.split('|')[0]); } }
      for (const x of P.children) { const [t, total] = g.estados[x.dataset.e], n = String(Math.ceil(t)); if (x.children[1].textContent !== n) x.children[1].textContent = n; x.lastChild.style.width = 100 * t / total + '%'; }
      if (ids.length) { const [x, y] = this.arena.aPantalla(b.x, 0, b.z); P.style.transform = `translate(${x}px,${y}px) translate(-50%,${(s.g[g.contra ?? 1 - i] ?? g).y > g.y + 0.6 ? '-8px' : '20px'})`; for (const x of P.children) unaVez('estado-' + x.dataset.e, x); }
      const el = s.fin ? null : g.intencion, id = s.fin || el ? null : g.est === 'brama' ? 'bramido' : g.est === 'prepara' && habDe(g.clase, g.golpe)?.golpe ? g.golpe : null; V.hidden = !id && !el; if (!id && !el) return void (V.dataset.h = '');
      if (el) { if (V.dataset.h !== 'int:' + el) { V.dataset.h = 'int:' + el; V.className = 'viene int'; V.dataset.el = el; V.innerHTML = `<span>${icono(el)}</span>`; V.dataset.pista = pistaInt(el); V.setAttribute('aria-label', `Viene algo de ${AMBIENTES[el].nombre.toLowerCase()}`); } }
      else if (V.dataset.h !== id) { V.className = 'viene'; const h = habDe(g.clase, id), r = s.g[g.contra ?? 1 - i] ?? g; V.dataset.h = id; V.innerHTML = `<span>${iconoEstado(h.deja ?? 'golpe')}</span>`; V.dataset.pista = `Viene ${h.nombre}|${h.d}|Contra: ${h.c}.`; V.setAttribute('aria-label', `Viene ${h.nombre}`); }
      const [x, y] = this.arena.aPantalla(b.x, 3.1, b.z); V.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; unaVez('viene', V, 3500);
    });
    for (const [c, si, q] of [['heridas', s.g.findIndex(g => g.puntos), '.cruces'], ['guardia', s.g.findIndex(g => g.est === 'abierto'), '.barra'], ['aire', s.g.findIndex(g => g.postura < 25), '.barra']]) if (si >= 0) unaVez(c, this.lados[si].querySelector(q));
  }
  cartel(t, ms = 1200, sangre = false) { this.cart.innerHTML = t && '<span></span>'; if (t) this.cart.firstChild.textContent = t; this.cart.classList.toggle('sangre', sangre); clearTimeout(this.ct); this.ct = setTimeout(() => this.cart.textContent = '', ms); }
  decir(t) { const li = document.createElement('li'); li.textContent = t; this.rel.prepend(li); while (this.rel.children.length > 3) this.rel.lastChild.remove(); }
  flota(i, t, clase = '') {
    const g = this.s.g[i], [x, y] = this.arena.aPantalla(g.x, 2.7, g.y), e = document.createElement('span'); e.textContent = t; e.className = clase; this.flot.append(e);
    const p = `translate(${x}px,${y}px) translate(-50%,-50%)`; e.animate([{ transform: p + ' scale(.7)', opacity: 1 }, { transform: p + ' scale(1.1)', opacity: 1, offset: 0.15 }, { transform: p + ' translateY(-40px)', opacity: 0 }], { duration: 1050, easing: 'ease-out' }).onfinish = () => e.remove();
  }
  contar(s, e) {
    if (e.t === 'fin') { if (s.modo === 'jefe') { this.cartel(e.ganador ? `Ganó ${s.g[1].nombre}` : `¡Le ganaron a ${s.g[1].nombre}!`, 3000); return; } if (s.g.length > 2) { const w = e.ganador; this.cartel(`Ganan ${s.g[w].nombre} y ${s.g[w + 2].nombre}`, 2800); return; } const p = s.g[1 - e.ganador].nombre; if (e.motivo !== 'nocaut') this.cartel(e.motivo === 'tiempo' ? 'Se acabó el tiempo' : `${p} se rinde`, 2500); return; }
    // Los cuatro a la vez: uno queda afuera, otro se mete a ayudar, y si queda uno de cada lado, se cruzan.
    if (e.t === 'cae') { this.flota(e.de, e.motivo === 'nocaut' ? 'nocaut' : 'afuera', 'r'); this.ola(0.9); return this.decir(`${s.g[e.de].nombre} queda afuera.`); }
    if (e.t === 'entra') { this.cartel('¡Dos contra uno!'); this.ola(0.8); return this.decir(`${s.g[e.de].nombre} se mete a ayudar contra ${s.g[e.a].nombre}.`); }
    if (e.t === 'gira') { this.cartel(`¡${s.g[1].nombre} se da vuelta!`, 1600); this.ola(0.7); return this.decir(`${s.g[1].nombre} se da vuelta y va contra ${s.g[e.a].nombre}.`); }
    if (e.t === 'solo') { this.cartel('¡Queda uno solo!', 1800); this.ola(0.9); return this.decir(`${s.g[e.de].nombre} sigue solo contra ${s.g[1].nombre}.`); }
    if (e.t === 'final') { this.cartel('¡Mano a mano!', 2000); this.ola(1); return this.decir(`Quedan ${s.g[e.de].nombre} y ${s.g[e.a].nombre}: se cruzan con lo que les queda.`); }
    if (e.t === 'tarjeta') { const j = juezDe(e.juez)?.nombre ?? 'El juez'; if (e.tarjeta === 'roja') { this.cartel('¡Roja!'); return this.decir(`${j} le saca la segunda a ${e.quien} y lo echa del estadio.`); } this.flota(e.de, 'amarilla', 'o'); return this.decir(`${j} vio la trampa de ${e.quien}: amarilla.`); }
    if (e.t === 'publico') return this.decir(`${e.quien} ${{ alentar: 'alienta a', consejo: 'le grita un consejo a', abuchear: 'abuchea al rival de', silla: 'tira una silla para ayudar a' }[e.tipo]} ${s.g[e.de].nombre}.`);
    const o = e.a ?? 1 - e.de, A = s.g[e.de].nombre, B = s.g[o].nombre, G = e.golpe && golpeDe(s.g[e.de].clase, e.golpe);
    switch (e.t) {
      case 'cruce': this.decir(`${A} va a buscarlo.`); break;
      case 'prepara': if (e.pesado) this.flota(e.de, 'golpe pesado', 'r'); break;
      case 'finta': this.flota(e.de, 'finta', 'o'); this.decir(`${B} se come la finta de ${A}.`); break;
      case 'finta-leida': this.flota(e.de, 'no le creyó'); break;
      case 'anticipa': this.cartel('¡Se la leyó!'); this.metal(1100, 0.5, 0.12); this.ola(0.9); this.decir(`${A} ya conocía ${golpeDe(s.g[o].clase, e.golpe)} de ${B} y lo estaba esperando.`); break;
      case 'estado': { const n = ESTADOS[e.estado].nombre; if (e.estado === 'desarmado') { this.cartel('¡Desarmado!'); this.metal(1700, 0.8, 0.16); this.ola(0.9); } else this.flota(o, n.toLowerCase(), 'r'); this.decir(`${A} deja ${n.toLowerCase()} a ${B}.`); break; }
      case 'firme': this.flota(e.de, 'se mantiene firme', 'g'); break;
      case 'habilidad': { const h = habDe(s.g[e.de].clase, e.hab); this.flota(e.de, h.nombre, 'g'); if (h.activa.tipo === 'golpe' || h.activa.tipo === 'estado') this.decir(`${A} usa ${h.nombre}.`); if (e.hab === 'camuflaje' || e.hab === 'furia') this.ola(0.6); break; }
      case 'brama': this.cartel('¡Bramido!'); this.ruido(120, 0.6, 0.9); this.ola(1); this.decir(`${B} se queda sin aguante con el bramido de ${A}.`); break;
      case 'tiembla': this.cartel('¡Tiembla la arena!'); this.ruido(110, 0.5, 1); this.ola(0.8); this.decir(`${B} trastabilla con el golpe de ${A}.`); break;
      case 'aire': if (s.g[o].efectos.includes('oculto')) this.flota(o, 'era una sombra', 'o'); break;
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
      case 'frena': this.flota(o, 'frenado', 'o'); this.decir(`${B} se topa con el aguijón.`); break;
      case 'red': this.decir(`${A} tira la red.`); break;
      case 'contragolpe': this.cartel(e.carga ? '¡Le devolvió el cargado!' : '¡Contragolpe!'); this.metal(1200, 0.7, 0.16); this.ola(1); this.decir(`${A} para ${golpeDe(s.g[o].clase, e.golpe)} de ${B} y se lo devuelve entero.`); break;
      case 'carga-primero': this.cartel('¡Lo esperaba cargado!'); this.ruido(200, 0.4, 0.9); this.ola(1); this.decir(`${B} entró con la estocada y ${A} le soltó el golpe cargado.`); break;
      case 'rompe-contragolpe': this.flota(o, 'lo pasó', 'r'); this.decir(`La estocada de ${A} pasa el contragolpe de ${B}.`); break;
      case 'estocada': this.flota(o, 'estocada', 'r'); this.ruido(600, 0.15, 0.3); break;
      case 'enreda': this.cartel('¡Atrapado!'); break;
      case 'red-falla': this.flota(o, e.zafa ? 'zafa' : 'falla'); break;
      case 'silla': this.ruido(300, 0.25, 0.6); this.decir(e.visto ? `${juezDe(s.juez)?.nombre ?? 'El juez'} vio la silla: no cuenta.` : e.acierto ? `Una silla le pega a ${B}.` : `Una silla le pasa cerca a ${B}.`); break;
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

// Mando del gladiador propio: quién decide, esquivar y sus habilidades. alUsar(hab), alSaltar(lado), alMando(aMano).
// Teclas: flechas para saltar hacia ese costado, 1 a 5 para las habilidades.
const FLECHA = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-9-3H1V-9L10 0 1 9V3H-9Z" fill="currentColor"/></svg>';
export function botonesHabilidad(caja, alUsar, alSaltar, alMando) {
  let hecho = '', lado = null; caja.className = 'mando';
  caja.innerHTML = `<div class="quien" role="group" aria-label="Quién decide"><button data-m="0" data-pista="Pelea solo|Esquiva y usa las habilidades cuando le parece.|Igual podés tocarlas.">Pelea solo</button><button data-m="1" data-pista="Lo manejo yo|Camina y pega solo.|Vos elegís cuándo saltar y cuándo usar las habilidades.">Lo manejo yo</button></div><div class="toques"><div class="saltos">${[1, -1].map(l => `<button data-l="${l}">${FLECHA}<b>Esquivar</b><i></i></button>`).join('')}</div><div class="habilidades"></div></div>`;
  const quien = caja.firstChild, saltos = caja.querySelector('.saltos'), habs = caja.querySelector('.habilidades');
  caja.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) alMando(b.dataset.m === '1'); else if (b.dataset.l) alSaltar(+b.dataset.l); else if (b.getAttribute('aria-disabled') !== 'true') alUsar(b.dataset.h); };
  const tecla = e => {
    if (!caja.isConnected) return removeEventListener('keydown', tecla); if (caja.closest('[hidden]') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const f = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (f && lado && !saltos.hidden) { e.preventDefault(); const p = lado(1); if (!saltos.firstChild.disabled) alSaltar(p[0] * f[0] + p[1] * f[1] >= 0 ? 1 : -1); return; }
    const b = habs.children[e.key - 1]; if (b?.dataset.h && b.getAttribute('aria-disabled') !== 'true') { e.preventDefault(); alUsar(b.dataset.h); }
  }; addEventListener('keydown', tecla);
  return (s, bando) => {
    const g = s.g[bando], r = s.g[1 - bando], ids = Object.keys(g.habs), k = g.clase + ids + r.nombre + r.clase + JSON.stringify([g.n, r.n]); if (k !== hecho) { hecho = k; habs.innerHTML = ids.map((id, i) => { const h = habDe(g.clase, id); return `<button data-h="${id}"${h.elemento ? ` class="basica" data-el="${h.elemento}"` : ''} data-pista="${esc(h.elemento ? `${h.nombre}|${h.d}|Le gana a lo de ${AMBIENTES[VENCE[h.elemento]].nombre.toLowerCase()}. Lo para ${h.c}.` : pistaHab(g.clase, h, { yo: g.n, rango: rangoDe(g.clase, h, g.n), rivales: [r] }))}"><b>${h.elemento ? icono(h.elemento) : h.deja ? iconoEstado(h.deja) : ''}${h.nombre}</b><kbd>${i + 1}</kbd><i></i></button>`; }).join('') || `<p>${CLASES[g.clase].novato ? g.sabe ? 'Todavía no tiene habilidades: esquivá con los botones.' : 'Todavía pelea solo. Con maestría 3 vas a poder esquivar.' : 'No tiene habilidades para tocar.'}</p>`; }
    for (const b of quien.querySelectorAll('button')) { const si = String(+(b.dataset.m === '1') === +g.manual); if (b.getAttribute('aria-pressed') !== si) b.setAttribute('aria-pressed', si); }
    saltos.hidden = quien.hidden = !g.sabe;
    // Las flechas apuntan a donde va a caer en la pantalla.
    const dx = g.x - r.x, dy = g.y - r.y; lado = l => [-dy * l + dx * 0.2, dx * l + dy * 0.2]; const trabado = g.estados.atontado || g.estados.desarmado, quieto = !!s.fin || !g.sabe || g.paso > 0 || g.aire < CONFIG.dash.costo;
    for (const b of saltos.children) { const [x, y] = lado(+b.dataset.l); b.firstChild.style.transform = `rotate(${Math.atan2(y, x)}rad)`; if (b.disabled !== quieto) b.disabled = quieto; b.lastChild.style.width = Math.min(100, 100 * g.paso / CONFIG.paso.espera) + '%'; b.setAttribute('aria-label', `Esquivar hacia ${Math.abs(x) > Math.abs(y) ? x > 0 ? 'la derecha' : 'la izquierda' : y > 0 ? 'abajo' : 'arriba'}`); }
    const viene = r.est === 'prepara' && (CLASES[r.clase].golpes[r.golpe] ?? habDe(r.clase, r.golpe)?.golpe)?.pesado, vendido = ['abierto', 'enredado', 'caido'].includes(r.est);
    for (const b of habs.querySelectorAll('button')) { const h = habDe(g.clase, b.dataset.h), a = h.activa, f = g.habs[b.dataset.h], no = !!s.fin || f > 0 || !!trabado; if (b.getAttribute('aria-disabled') !== String(no)) b.setAttribute('aria-disabled', no); b.classList.toggle('ya', !no && (h.elemento ? r.intencion === VENCE[h.elemento] : a.tipo === 'contra' ? viene : vendido)); b.lastElementChild.style.width = Math.min(100, 100 * f / (a.espera ?? CLASES[g.clase].red.espera)) + '%'; }
  };
}

// Botones de la tribuna. alTocar(tipo) se encarga de mandar la acción. No gastan nada: cada una tiene su espera.
// En la tribuna solo queda la silla: alentar, gritar consejo y abuchear salieron de la pantalla (pedido de Aibel, 1 de enero de 2027). Las reglas no cambian.
const TRIBUNA = ['silla'];
export function botonesTribuna(caja, alTocar) {
  caja.className = 'acciones'; caja.innerHTML = Object.entries(CONFIG.acciones).filter(([k]) => TRIBUNA.includes(k)).map(([k, a]) => `<button data-k="${k}" data-pista="${a.nombre}|${a.d}.|Después hay que esperar ${a.espera} segundos para repetirla.">${a.nombre}<small></small><i></i></button>`).join('');
  // El juez de esta pelea y hacia dónde mira. Una trampa pasa solo con el juez de espaldas: si te ve, amarilla; la segunda, afuera.
  const juez = document.createElement('p'); juez.className = 'juez'; juez.innerHTML = '<span class="palco" aria-hidden="true"></span><span></span>'; caja.prepend(juez); let visto = null; const dice = juez.lastChild;
  const OJO = { mira: 'te mira', va: 'se da vuelta…', espalda: 'de espaldas', vuelve: '¡vuelve a mirar!' };
  caja.onclick = e => { const b = e.target.closest('button'); if (b) alTocar(b.dataset.k); };
  return (s, bando) => { if (visto !== s.juez) { visto = s.juez; const j = juezDe(s.juez); juez.hidden = !j; if (j) juez.dataset.pista = `${j.nombre}|Es el juez. Mira a la tribuna y cada tanto se da vuelta. ${j.d}.|La silla es trampa: pasa solo si está de espaldas. Si te ve, amarilla. Si te ve otra, te saca del estadio.`; }
    const ojo = s.ojo?.est ?? ''; if (juez.dataset.est !== ojo) { juez.dataset.est = ojo; dice.textContent = ojo ? `${juezDe(s.juez).nombre}: ${OJO[ojo]}` : ''; } caja.querySelector('[data-k=silla]')?.classList.toggle('ya', ojo === 'espalda'); for (const b of caja.querySelectorAll('button')) { const c = CONFIG.acciones[b.dataset.k], g = s.g[bando], falta = Math.max(0, (g.listo[b.dataset.k] ?? 0) - s.t), n = falta > 0 ? String(Math.ceil(falta)) : ''; b.disabled = !!s.fin || falta > 0; if (b.children[0].textContent !== n) b.children[0].textContent = n; b.lastElementChild.style.width = 100 * falta / c.espera + '%'; } };
}

