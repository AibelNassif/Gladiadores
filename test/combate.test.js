import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASES, TACTICAS, ESTILOS, habilidadesDe } from '../comun/clases.js';
import { CONFIG, crearCombate, avanzar, accionPublico, accionJugador, aplicar, simular, explicar, foto } from '../comun/combate.js';

const C = Object.keys(CLASES), TA = Object.keys(TACTICAS);
const g = (clase, o = {}) => ({ nombre: clase, clase, tactica: 'mover', fuerza: 50, agilidad: 50, resistencia: 50, maestria: 50, ...o });
const muchas = (n, a, b) => Array.from({ length: n }, (_, i) => simular(a(i), b(i), i * 7919 + 13));

test('misma semilla y mismas acciones dan la misma pelea', () => {
  const ac = [{ tick: 80, bando: 0, tipo: 'silla' }, { tick: 120, bando: 1, tipo: 'consejo' }, { tick: 300, bando: 0, tipo: 'alentar' }];
  const a = simular(g('retiarius'), g('murmillo'), 42, ac), b = simular(g('retiarius'), g('murmillo'), 42, ac);
  assert.deepEqual(foto(a), foto(b)); assert.deepEqual(a.historia, b.historia);
});

test('las peleas duran lo previsto y se definen con pocos golpes', () => {
  const p = muchas(640, i => g(C[i % 8], { tactica: TA[i % 3] }), i => g(C[(i >> 3) % 8], { tactica: TA[(i >> 2) % 3] }));
  for (const s of p) {
    assert.ok(s.real <= CONFIG.segundosMax + 0.2, `duró ${s.real}`); assert.ok(s.historia.length <= s.g[0].aguante + s.g[1].aguante - 1);
    assert.ok(explicar(s).lineas.length > 0);
    for (const x of s.g) assert.ok(Number.isFinite(x.x + x.y + x.postura + x.aire));
  }
  const d = p.map(s => s.real).sort((a, b) => a - b), med = d[320]; assert.ok(med > 16 && med < 34, `mediana ${med}`);
  assert.ok(p.filter(s => s.fin.motivo === 'tiempo').length < 640 * 0.08);
  const total = k => p.reduce((n, s) => n + s.g[0].datos[k] + s.g[1].datos[k], 0) / 640;
  assert.ok(total('ataques') < 24 && total('roces') < 7, 'pocos golpes, y que valgan');
  assert.ok(total('bloqueos') + total('parries') + total('esquives') > total('roces'), 'la mayoría de los ataques se defienden');
});

test('ninguna clase domina', () => {
  for (const a of C) {
    let gana = 0, n = 0;
    for (const b of C) if (b !== a) for (let i = 0; i < 60; i++) { const l = i & 1, o = { tactica: TA[i % 3] }, q = { tactica: TA[(i / 3 | 0) % 3] }; if (simular(l ? g(b, q) : g(a, o), l ? g(a, o) : g(b, q), i * 104729 + n).fin.ganador === l) gana++; n++; }
    const w = gana / n; assert.ok(w > 0.37 && w < 0.63, `${a} gana ${(w * 100).toFixed(0)}%`);
  }
});

test('cada stat ayuda', () => {
  for (const k of ['fuerza', 'agilidad', 'resistencia', 'maestria']) {
    let gana = 0; const N = 640; for (let i = 0; i < N; i++) { const l = i & 1, x = g(C[(i >> 1) % 8], { [k]: 75 }), y = g(C[(i >> 4) % 8]); if (simular(l ? y : x, l ? x : y, i * 31337).fin.ganador === l) gana++; }
    assert.ok(gana / N > 0.53, `${k}: ${gana / N}`);
  }
});

test('el público inclina poco y no puede pasarse del tope', () => {
  let gana = 0; const N = 800;
  for (let i = 0; i < N; i++) {
    const s = crearCombate(g(C[i % 8]), g(C[(i >> 3) % 8]), i * 65537), lado = i & 1;
    while (!s.fin) { for (const a of Object.keys(CONFIG.acciones)) accionPublico(s, lado, a); avanzar(s); }
    assert.ok(s.g[lado].publico >= 0); if (s.fin.ganador === lado) gana++;
  }
  assert.ok(gana / N < 0.59, `con la tribuna a pleno gana ${gana / N}`);
  assert.equal(accionPublico(crearCombate(g('thraex'), g('thraex'), 1), 0, 'constructor').ok, false);
});

// La misma suma de stats repartida distinto tiene que dar peleas distintas, y todas tienen que poder ganar.
test('cada estilo pelea a su manera y ninguno manda', () => {
  const E = Object.keys(ESTILOS), con = e => Object.fromEntries(E.map(k => [ESTILOS[k].stat, k === e ? 62 : 48])), q = {};
  for (const e of E) {
    const x = q[e] = { parries: 0, esquives: 0, gana: 0, heridas: 0, jugada: 0 }, N = 480;
    for (let i = 0; i < N; i++) {
      const s = crearCombate(g(C[i % 8], { tactica: TA[i % 3], ...con(e) }), g(C[(i >> 3) % 8], { tactica: TA[(i >> 2) % 3], ...con(E[i % 4]) }), i * 7919 + 5); assert.equal(s.g[0].estilo, e);
      while (!s.fin) for (const v of avanzar(s)) if (v.de === 0 && v.t === { demoledor: 'sacude', veloz: 'dash', roca: 'cambio', tecnico: 'desarma' }[e]) x.jugada++;
      x.parries += s.g[0].datos.parries; x.esquives += s.g[0].datos.esquives; if (!s.fin.ganador) { x.gana++; x.heridas += s.historia.filter(h => h.de === 0).length; }
    }
    assert.ok(x.gana / N > 0.4 && x.gana / N < 0.6, `${e} gana ${x.gana / N}`); assert.ok(x.jugada / N > 0.2, `${e} casi no muestra su jugada: ${x.jugada / N}`); x.heridas /= x.gana;
  }
  assert.ok(q.veloz.esquives > q.demoledor.esquives * 1.8); assert.ok(q.tecnico.parries > q.demoledor.parries * 1.8); assert.ok(q.demoledor.heridas < q.veloz.heridas - 0.2);
});

test('sin agilidad ni maestría no hay esquives ni parry; la resistencia da aguante y la fuerza, daño', () => {
  const cuenta = o => muchas(240, i => g(C[i % 8], o), i => g(C[(i >> 3) % 8])).reduce((n, s) => n + s.g[0].datos.parries + s.g[0].datos.esquives, 0) / 240;
  assert.ok(cuenta({ agilidad: 20, maestria: 20 }) < cuenta({ agilidad: 70, maestria: 70 }) / 4);
  const ag = (c, r) => crearCombate(g(c, { resistencia: r }), g('thraex'), 1).g[0].aguante; assert.deepEqual([ag('retiarius', 20), ag('thraex', 50), ag('murmillo', 90)], [2, 3, 6]);
  const fuerte = f => { const h = muchas(240, i => g(C[i % 8], { fuerza: f }), i => g(C[(i >> 3) % 8])).flatMap(s => s.historia.filter(x => x.de === 0)); return h.filter(x => x.grave).length / h.length; };
  assert.ok(fuerte(80) > fuerte(20) * 3);
});

test('las tácticas son piedra, papel o tijera, y cada clase tiene una que la complica', () => {
  const N = 900, gana = (a, b) => { let n = 0; for (let i = 0; i < N; i++) { const l = i & 1, x = g(C[(i >> 1) % 8], { tactica: a }), y = g(C[(i >> 4) % 8], { tactica: b }); n += simular(l ? y : x, l ? x : y, i * 7919 + 3).fin.ganador === l; } return n / N; };
  for (const a of TA) { const w = gana(a, TACTICAS[a].vence); assert.ok(w > 0.53 && w < 0.74, `${a}: ${w}`); assert.equal(TACTICAS[TACTICAS[TACTICAS[a].vence].vence].vence, a); }
  for (const c of C) {
    const contra = t => { let n = 0; const M = 630; for (let i = 0; i < M; i++) { const l = i & 1, x = g(C[(i >> 1) % 8], { tactica: t }), y = g(c, { tactica: TA[i % 3] }); n += simular(l ? y : x, l ? x : y, i * 104729 + 7).fin.ganador === l; } return n / M; };
    const bien = contra(CLASES[c].conviene), mal = contra(CLASES[c].evitar); assert.ok(bien > mal + 0.06, `${c}: conviene ${bien}, evitar ${mal}`);
  }
});

test('contraataque: frena y devuelve; apurado deja expuesto; y lo hecho a mano se repite igual', () => {
  let frena = 0, falla = 0;
  for (let i = 0; i < 300; i++) {
    const a = g(C[i % 8]), b = g('murmillo', { fuerza: 60 }), s = crearCombate(a, b, i * 31), ac = []; const hace = o => { const x = { tick: s.tick, bando: 0, ...o }; if (aplicar(s, x).ok) ac.push(x); }; hace({ tipo: 'manual', valor: true });
    while (!s.fin) { const r = s.g[1]; if (i % 2 ? s.tick % 90 === 50 : r.est === 'prepara' && r.te < 0.3) hace({ tipo: 'habilidad', hab: 'contra' }); if (i % 3 === 0 && s.tick % 70 === 0) for (const k in s.g[0].activas) hace({ tipo: 'habilidad', hab: k }); for (const e of avanzar(s)) if (e.de === 0) { frena += e.t === 'contraataque' && !(i % 2); falla += e.t === 'contra-falla' && i % 2; } }
    if (i < 40) assert.deepEqual(foto(simular(a, b, i * 31, ac)), foto(s));
  }
  assert.ok(frena > 100, `frenó ${frena}`); assert.ok(falla > 60, `falló ${falla}`);
  assert.equal(accionJugador(crearCombate(g('thraex', { maestria: 5 }), g('thraex'), 1), 0, { tipo: 'habilidad', hab: 'contra' }).motivo, 'no-tiene');
});

test('conocer la clase rival ayuda, sin decidir la pelea', () => {
  let n = 0; const N = 1000; for (let i = 0; i < N; i++) { const l = i & 1, c = C[(i >> 4) % 8], x = g(C[(i >> 1) % 8], { maestrias: { [c]: 80 } }), y = g(c); n += simular(l ? y : x, l ? x : y, i * 7919).fin.ganador === l; }
  assert.ok(n / N > 0.53 && n / N < 0.7, `gana ${n / N}`);
});

test('la foto no delata las fintas', () => { const s = crearCombate(g('thraex'), g('thraex'), 5); while (!s.fin) { avanzar(s); assert.ok(!JSON.stringify(foto(s)).includes('"finta":')); } });

test('la maestría destraba habilidades', () => {
  assert.deepEqual([0, 10, 25, 50, 75].map(n => habilidadesDe('retiarius', n).length), [1, 2, 3, 4, 5]); for (const c of C) assert.ok(habilidadesDe(c, 10).some(h => h.activa) && habilidadesDe(c, 75).length >= 4);
  assert.ok(!crearCombate(g('retiarius', { maestria: 10 }), g('murmillo'), 1).g[0].golpes.gancho);
  assert.ok(crearCombate(g('retiarius', { maestria: 30 }), g('murmillo'), 1).g[0].golpes.gancho);
});
