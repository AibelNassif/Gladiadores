// Nada se desliza: lo que no entra en la pantalla se reparte en páginas.
// paginar(caja, clave): reparte los hijos de la caja en tandas que entran en su alto y agrega los botones para pasar.
// Un título (h2 a h4, o un hijo con data-junto) no queda solo al final de una página. La página se recuerda por clave.
// Si la caja está en un panel con encabezado, los botones van ahí, entre el título y la X: no le quitan alto al contenido
// ni tapan nada (revisión del 2 de enero de 2027). Si no, van abajo, y se reserva exactamente lo que ocupan.
const pagina = new Map();
const titulo = h => h.matches('h2,h3,h4,[data-junto]');
export function paginar(caja, clave) {
  caja._pasar?.remove(); caja._pasar = null; caja.style.height = ''; caja.classList.remove('paginada');
  if (!caja.isConnected || !caja.clientHeight) return; const hijos = [...caja.children]; for (const h of hijos) h.classList.remove('fuera'); if (!hijos.length) return;
  const cs = getComputedStyle(caja), marco = caja.getBoundingClientRect(), z = marco.height / caja.offsetHeight || 1, base = marco.top / z + parseFloat(cs.paddingTop), H = caja.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const mide = () => hijos.map(h => { const r = h.getBoundingClientRect(); return [r.top / z - base, r.bottom / z - base]; });
  let m = mide(); if (Math.max(...m.map(x => x[1])) <= H + 1) { caja.dataset.paginas = 1; return; }
  // Los botones se arman antes de cortar, para saber cuánto lugar ocupan.
  const pasar = document.createElement('div'); pasar.className = 'pasar'; pasar.innerHTML = `<button type="button" data-f="ant-${clave}">Anterior</button><span class="num" aria-live="polite">1 de 9</span><button type="button" data-f="sig-${clave}">Siguiente</button>`;
  const cab = caja.closest('.panel')?.querySelector(':scope>header');
  if (cab && !cab.querySelector('.pasar')) { pasar.classList.add('en-cab'); cab.insertBefore(pasar, cab.querySelector('.cerrar')); } else caja.append(pasar);
  caja._pasar = pasar;
  let ALTO = 0; if (!pasar.classList.contains('en-cab')) { caja.classList.add('paginada'); ALTO = Math.max(0, marco.bottom - pasar.getBoundingClientRect().top) / z + 4; m = mide(); }
  const corta = [0]; let desde = m[0][0];
  for (let i = 1; i < hijos.length; i++) if (m[i][1] - desde > H - ALTO + 2) { // 2 px de tolerancia: el borde de abajo de la última fila puede quedar al ras
    let k = i; /* una fila no se parte */ while (k > 0 && Math.abs(m[k - 1][0] - m[i][0]) < 2) k--; while (k > 0 && titulo(hijos[k - 1])) k--; // la fila entera, con su título
    if (k <= corta.at(-1)) { if (Math.abs(m[i][0] - desde) < 2) continue; k = i; } if (k > corta.at(-1)) { corta.push(k); desde = m[k][0]; }
  }
  const n = corta.length; caja.dataset.paginas = n;
  if (n < 2) { pasar.remove(); caja._pasar = null; caja.classList.remove('paginada'); return; } // un solo hijo más alto que la caja: la caja lo deja deslizar
  if (caja.classList.contains('pag')) caja.style.height = caja.offsetHeight + 'px';
  const [a, num, b] = pasar.children, no = i => hijos[corta[i]]?.dataset.nombre, desliza = () => caja.scrollHeight > caja.clientHeight + 2;
  const ir = p => { p = Math.max(0, Math.min(n - 1, p)); pagina.set(clave, p); hijos.forEach((h, i) => h.classList.toggle('fuera', i < corta[p] || i >= (corta[p + 1] ?? 1e9))); [a.disabled, b.disabled] = [p === 0, p === n - 1]; num.textContent = `${p + 1} de ${n}`; a.textContent = no(p - 1) ?? 'Anterior'; b.textContent = no(p + 1) ?? 'Siguiente'; caja.scrollTop = 0; };
  a.onclick = () => ir(pagina.get(clave) - 1); b.onclick = () => ir(pagina.get(clave) + 1); ir(pagina.get(clave) ?? 0);
  // Rueda y dedo pasan de página; si la página es más alta que la caja, primero se desliza dentro de ella.
  let quieto = 0, x0 = null; caja.onwheel = e => { if (Math.abs(e.deltaY) < 8 || Date.now() - quieto < 350 || desliza()) return; quieto = Date.now(); ir(pagina.get(clave) + Math.sign(e.deltaY)); };
  caja.ontouchstart = e => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; };
  caja.ontouchend = e => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (desliza() && Math.abs(dy) > Math.abs(dx)) return; if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) ir(pagina.get(clave) + (Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : -Math.sign(dy))); };
}
