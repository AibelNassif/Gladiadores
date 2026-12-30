// Nada se desliza: lo que no entra en la pantalla se reparte en páginas.
// paginar(caja, clave): reparte los hijos de la caja en tandas que entran en su alto y agrega los botones para pasar.
// Un hijo con data-junto (un título) no queda solo al final de una página. La página se recuerda por clave.
const pagina = new Map();
export function paginar(caja, clave) {
  caja.style.height = ''; if (!caja.isConnected || !caja.clientHeight) return; caja.querySelector(':scope>.pasar')?.remove(); const hijos = [...caja.children]; for (const h of hijos) h.classList.remove('fuera'); if (!hijos.length) return;
  const marco = caja.getBoundingClientRect(), z = marco.height / caja.offsetHeight, base = marco.top / z + parseFloat(getComputedStyle(caja).paddingTop), pie = parseFloat(getComputedStyle(caja).paddingBottom), H = caja.clientHeight - parseFloat(getComputedStyle(caja).paddingTop) - pie, m = hijos.map(h => { const r = h.getBoundingClientRect(); return [r.top / z - base, r.bottom / z - base]; });
  if (Math.max(...m.map(x => x[1])) <= H + 1) { caja.dataset.paginas = 1; return; }
  const lugar = parseFloat(getComputedStyle(caja).getPropertyValue('--pie')), ALTO = isNaN(lugar) ? 56 : lugar; // lo que ocupan los botones
  const corta = [0]; let desde = m[0][0];
  for (let i = 1; i < hijos.length; i++) if (m[i][1] - desde > H - ALTO) {
    let k = i; /* una fila no se parte */ while (k > 0 && Math.abs(m[k - 1][0] - m[i][0]) < 2) k--; while (k > 0 && hijos[k - 1].hasAttribute('data-junto')) k--; // la fila entera, con su título
    if (k <= corta.at(-1)) { if (Math.abs(m[i][0] - desde) < 2) continue; k = i; } if (k > corta.at(-1)) { corta.push(k); desde = m[k][0]; }
  }
  if (caja.classList.contains('pag')) caja.style.height = caja.offsetHeight + 'px'; const n = corta.length; caja.dataset.paginas = n; if (n < 2) return; // un solo hijo más alto que la caja: la caja lo deja deslizar
  const ir = p => { p = Math.max(0, Math.min(n - 1, p)); pagina.set(clave, p); hijos.forEach((h, i) => h.classList.toggle('fuera', i < corta[p] || i >= (corta[p + 1] ?? 1e9))); [a.disabled, b.disabled] = [p === 0, p === n - 1]; num.textContent = `${p + 1} de ${n}`; const no = i => hijos[corta[i]]?.dataset.nombre; a.textContent = no(p - 1) ?? 'Anterior'; b.textContent = no(p + 1) ?? 'Siguiente'; };
  const pasar = document.createElement('div'); pasar.className = 'pasar'; pasar.innerHTML = `<button type="button" data-f="ant-${clave}">Anterior</button><span class="num" aria-live="polite"></span><button type="button" data-f="sig-${clave}">Siguiente</button>`;
  const [a, num, b] = pasar.children; a.onclick = () => ir(pagina.get(clave) - 1); b.onclick = () => ir(pagina.get(clave) + 1); caja.append(pasar); ir(pagina.get(clave) ?? 0);
  let quieto = 0, x0 = null; caja.onwheel = e => { if (Math.abs(e.deltaY) < 8 || Date.now() - quieto < 350) return; quieto = Date.now(); ir(pagina.get(clave) + Math.sign(e.deltaY)); };
  caja.ontouchstart = e => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }; caja.ontouchend = e => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) ir(pagina.get(clave) + (Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : -Math.sign(dy))); };
}
