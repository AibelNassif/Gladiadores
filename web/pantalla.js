// La pantalla del celular: modo computadora de Chrome y pantalla completa.
const guarda = { get(k) { try { return localStorage[k]; } catch { } }, set(k, v) { try { localStorage[k] = v; } catch { } } };
const tactil = matchMedia('(pointer: coarse)').matches;

// Chrome en Android con "Sitio para computadoras" no hace caso al viewport y dibuja la página a unos 1.000 px de ancho:
// todo queda chiquito. Se nota porque dice ser Linux de escritorio y tiene pantalla táctil, o porque la ventana es mucho
// más ancha que la pantalla. Se agranda lo que se lee con zoom (--z) hasta un ancho de celular, y se avisa una vez.
function escritorio() {
  // Solo en celulares: dedo como puntero principal y pantalla alargada (las tabletas y las notebooks táctiles, no).
  const dedo = matchMedia('(pointer: coarse)').matches, largo = Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) > 1.75;
  const ua = /X11; Linux x86_64/.test(navigator.userAgent), ancho = screen.width && innerWidth / screen.width > 1.3;
  return dedo && largo && (ua || ancho);
}
function ajustar() {
  const r = document.documentElement; if (!escritorio()) { r.style.removeProperty('--z'); r.classList.remove('escritorio'); return; }
  const z = Math.min(3, Math.max(1, innerHeight > innerWidth ? innerWidth / 412 : innerHeight / 360));
  if (z < 1.15) { r.style.removeProperty('--z'); r.classList.remove('escritorio'); return; }
  r.style.setProperty('--z', z.toFixed(3)); r.classList.add('escritorio');
  if (!guarda.get('avisoEscritorio')) {
    guarda.set('avisoEscritorio', 1); const a = document.getElementById('aviso');
    if (a) { a.textContent = 'Tu Chrome está en modo computadora y lo agrandé a mano. Se ve mejor si lo sacás: menú ⋮ y destildá «Sitio para computadoras».'; a.classList.add('si'); setTimeout(() => a.classList.remove('si'), 9000); }
  }
}
ajustar(); addEventListener('resize', ajustar); addEventListener('orientationchange', () => setTimeout(ajustar, 300));

// Pantalla completa: en el celular, como los juegos de la tienda, sin la barra del navegador (en horizontal suma un
// tercio de alto). Se pide con el primer toque, porque el navegador solo la da después de tocar algo. Si la persona
// sale (con el gesto de volver), no se insiste en esa visita. Se apaga desde el menú de la pelea.
const sePuede = () => tactil && document.fullscreenEnabled && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
let salio = false, pedida = false;
export const completaSi = () => guarda.get('sinCompleta') !== '1';
export const enCompleta = () => !!document.fullscreenElement;
export function pedirCompleta() {
  if (!sePuede() || enCompleta() || !completaSi() || salio) return;
  pedida = true; document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { pedida = false; });
}
export function cambiarCompleta(si) {
  guarda.set('sinCompleta', si ? '' : '1'); salio = false;
  if (si) pedirCompleta(); else if (enCompleta()) document.exitFullscreen().catch(() => { });
}
export const hayCompleta = sePuede;
document.addEventListener('fullscreenchange', () => { if (!enCompleta() && pedida) salio = true; pedida = enCompleta(); dispatchEvent(new Event('resize')); });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') pedirCompleta(); }, true);
// Girar el celular es empezar de nuevo: si había salido de la pantalla completa, el próximo toque la vuelve a pedir.
screen.orientation?.addEventListener('change', () => { salio = false; });
addEventListener('orientationchange', () => { salio = false; });
