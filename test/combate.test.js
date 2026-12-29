import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASES, TACTICAS, habilidadesDe } from '../comun/clases.js';
import { CONFIG, crearCombate, avanzar, accionPublico, simular, explicar, foto } from '../comun/combate.js';

const C = Object.keys(CLASES), TA = Object.keys(TACTICAS);
const g = (clase, o = {}) => ({ nombre: clase, clase, tactica: 'mover', fuerza: 50, agilidad: 50, inteligencia: 50, resistencia: 50, maestria: 50, ...o });
const muchas = (n, a, b) => Array.from({ length: n }, (_, i) => simular(a(i), b(i), i * 7919 + 13));

test('misma semilla y mismas acciones dan la misma pelea', () => {
  const ac = [{ tick: 80, bando: 0, tipo: 'silla' }, { tick: 120, bando: 1, tipo: 'consejo' }, { tick: 300, bando: 0, tipo: 'alentar' }];
  const a = simular(g('retiarius'), g('murmillo'), 42, ac), b = simular(g('retiarius'), g('murmillo'), 42, ac);
  assert.deepEqual(foto(a), foto(b)); assert.deepEqual(a.historia, b.historia);
});

test('las peleas duran lo previsto y se definen con pocos golpes', () => {
  const p = muchas(640, i => g(C[i % 8], { tactica: TA[i % 3] }), i => g(C[(i >> 3) % 8], { tactica: TA[(i >> 2) % 3] }));
  for (const s of p) {
    assert.ok(s.real <= CONFIG.segundosMax + 0.2, `duró ${s.real}`); assert.ok(s.historia.length <= 2 * CONFIG.heridasMax);
    assert.ok(explicar(s).lineas.length > 0);
    for (const x of s.g) assert.ok(Number.isFinite(x.x + x.y + x.postura + x.aire));
  }
  const d = p.map(s => s.real).sort((a, b) => a - b), med = d[320]; assert.ok(med > 30 && med < 65, `mediana ${med}`);
  assert.ok(p.filter(s => s.fin.motivo === 'tiempo').length < 640 * 0.08);
  const total = k => p.reduce((n, s) => n + s.g[0].datos[k] + s.g[1].datos[k], 0) / 640;
  assert.ok(total('parries') > 1.5 && total('esquives') > 2 && total('fintasOk') > 0.7, 'tiene que haber parry, esquives y fintas para ver');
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
  for (const k of ['fuerza', 'agilidad', 'inteligencia', 'resistencia', 'maestria']) {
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

test('la maestría destraba habilidades', () => {
  assert.deepEqual([0, 25, 50, 75].map(n => habilidadesDe('retiarius', n).length), [0, 1, 2, 3]);
  assert.ok(!crearCombate(g('retiarius', { maestria: 10 }), g('murmillo'), 1).g[0].golpes.gancho);
  assert.ok(crearCombate(g('retiarius', { maestria: 30 }), g('murmillo'), 1).g[0].golpes.gancho);
});
