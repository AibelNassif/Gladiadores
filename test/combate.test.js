import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASES, BESTIAS, TACTICAS, ESTILOS, AMBIENTES, NIVELES_HAB, SUBE, TOPE, interno, nivelDe, puntosDe, habilidadesDe, basicasDe, opcionesDe, requisitos, conRango, novatoDe, bestiasDe, ventajaDe, ESTADOS, INMUNE, duraEstado } from '../comun/clases.js';
import { CONFIG, crearCombate, avanzar, accionPublico, accionJugador, aplicar, simular, explicar, foto } from '../comun/combate.js';

const C = BESTIAS, TA = Object.keys(TACTICAS);
const g = (clase, o = {}) => ({ nombre: clase, clase, tactica: 'mover', fuerza: 50, agilidad: 50, resistencia: 50, maestria: 50, ...o });
const muchas = (n, a, b) => Array.from({ length: n }, (_, i) => simular(a(i), b(i), i * 7919 + 13));

test('misma semilla y mismas acciones dan la misma pelea', () => {
  const ac = [{ tick: 80, bando: 0, tipo: 'silla' }, { tick: 120, bando: 1, tipo: 'consejo' }, { tick: 300, bando: 0, tipo: 'alentar' }];
  const a = simular(g('pulpo'), g('tatu'), 42, ac), b = simular(g('pulpo'), g('tatu'), 42, ac);
  assert.deepEqual(foto(a), foto(b)); assert.deepEqual(a.historia, b.historia);
});

test('las peleas duran lo previsto y se definen con pocos golpes', () => {
  const p = muchas(640, i => g(C[i % C.length], { tactica: TA[i % 3] }), i => g(C[(i >> 3) % C.length], { tactica: TA[(i >> 2) % 3] }));
  for (const s of p) {
    assert.ok(s.real <= CONFIG.segundosMax + 0.2, `duró ${s.real}`); assert.ok(s.historia.length <= s.g[0].aguante + s.g[1].aguante - 1);
    assert.ok(explicar(s).lineas.length > 0);
    for (const x of s.g) assert.ok(Number.isFinite(x.x + x.y + x.postura));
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
    let gana = 0; const N = 640; for (let i = 0; i < N; i++) { const l = i & 1, x = g(C[(i >> 1) % C.length], { [k]: 75 }), y = g(C[(i >> 4) % C.length]); if (simular(l ? y : x, l ? x : y, i * 31337).fin.ganador === l) gana++; }
    assert.ok(gana / N > 0.53, `${k}: ${gana / N}`);
  }
});

test('el público inclina poco: no gasta nada, pero cada acción tiene su espera', () => {
  let gana = 0; const N = 800;
  for (let i = 0; i < N; i++) {
    const s = crearCombate(g(C[i % C.length]), g(C[(i >> 3) % C.length]), i * 65537), lado = i & 1;
    while (!s.fin) { for (const a of Object.keys(CONFIG.acciones)) accionPublico(s, lado, a); avanzar(s); }
    if (s.fin.ganador === lado) gana++;
  }
  assert.ok(gana / N < 0.59, `con la tribuna a pleno gana ${gana / N}`);
  assert.equal(accionPublico(crearCombate(g('halcon'), g('halcon'), 1), 0, 'constructor').ok, false);
});

// La misma suma de stats repartida distinto tiene que dar peleas distintas, y todas tienen que poder ganar.
test('cada estilo pelea a su manera y ninguno manda', () => {
  const E = Object.keys(ESTILOS), con = e => Object.fromEntries(E.map(k => [ESTILOS[k].stat, k === e ? 62 : 48])), q = {};
  for (const e of E) {
    const x = q[e] = { parries: 0, esquives: 0, gana: 0, heridas: 0, jugada: 0 }, N = 480;
    for (let i = 0; i < N; i++) {
      const s = crearCombate(g(C[i % C.length], { tactica: TA[i % 3], ...con(e) }), g(C[(i >> 3) % C.length], { tactica: TA[(i >> 2) % 3], ...con(E[i % 4]) }), i * 7919 + 5); assert.equal(s.g[0].estilo, e);
      while (!s.fin) for (const v of avanzar(s)) if (v.de === 0 && (v.estado ?? v.t) === { demoledor: 'sacude', veloz: 'dash', roca: 'cambio', tecnico: 'desarmado' }[e]) x.jugada++;
      x.parries += s.g[0].datos.parries; x.esquives += s.g[0].datos.esquives; if (!s.fin.ganador) { x.gana++; x.heridas += s.historia.filter(h => h.de === 0).length; }
    }
    assert.ok(x.gana / N > 0.4 && x.gana / N < 0.6, `${e} gana ${x.gana / N}`); assert.ok(x.jugada / N > 0.15, `${e} casi no muestra su jugada: ${x.jugada / N}`); x.heridas /= x.gana; // jugada: con las básicas hay menos roces sueltos y la roca contesta un poco menos
  }
  assert.ok(q.veloz.esquives > q.demoledor.esquives * 1.7, `veloz ${q.veloz.esquives}, demoledor ${q.demoledor.esquives}`); assert.ok(q.tecnico.parries > q.demoledor.parries * 1.8); assert.ok(q.demoledor.heridas < q.veloz.heridas - 0.2);
});

test('sin agilidad ni maestría no hay esquives ni parry; la resistencia da aguante y la fuerza, daño', () => {
  const cuenta = o => muchas(240, i => g(C[i % C.length], o), i => g(C[(i >> 3) % C.length])).reduce((n, s) => n + s.g[0].datos.parries + s.g[0].datos.esquives, 0) / 240;
  assert.ok(cuenta({ agilidad: 20, maestria: 20 }) < cuenta({ agilidad: 70, maestria: 70 }) / 3.5); // la estocada no se esquiva ni se desvía: con las básicas hay algo menos de las dos
  const ag = (c, r) => crearCombate(g(c, { resistencia: r }), g('halcon'), 1).g[0].aguante; assert.deepEqual([ag('pulpo', 20), ag('halcon', 50), ag('tatu', 90)], [2, 3, 6]);
  const fuerte = f => { const h = muchas(240, i => g(C[i % C.length], { fuerza: f }), i => g(C[(i >> 3) % C.length])).flatMap(s => s.historia.filter(x => x.de === 0)); return h.filter(x => x.grave).length / h.length; };
  assert.ok(fuerte(80) > fuerte(20) * 3);
});

test('las tácticas son piedra, papel o tijera, y cada clase tiene una que la complica', () => {
  const N = 3600, gana = (a, b) => { let n = 0; for (let i = 0; i < N; i++) { const l = i & 1, x = g(C[(i >> 1) % C.length], { tactica: a }), y = g(C[(i >> 4) % C.length], { tactica: b }); n += simular(l ? y : x, l ? x : y, i * 7919 + 3).fin.ganador === l; } return n / N; };
  for (const a of TA) { const w = gana(a, TACTICAS[a].vence); assert.ok(w > 0.53 && w < 0.74, `${a}: ${w}`); assert.equal(TACTICAS[TACTICAS[TACTICAS[a].vence].vence].vence, a); }
  for (const c of C) {
    const contra = t => { let n = 0; const M = 630; for (let i = 0; i < M; i++) { const l = i & 1, x = g(C[(i >> 1) % C.length], { tactica: t }), y = g(c, { tactica: TA[i % 3] }); n += simular(l ? y : x, l ? x : y, i * 104729 + 7).fin.ganador === l; } return n / M; };
    const bien = contra(CLASES[c].conviene), mal = contra(CLASES[c].evitar); assert.ok(bien > mal + 0.06, `${c}: conviene ${bien}, evitar ${mal}`);
  }
});

test('contraataque: frena y devuelve; apurado deja expuesto; y lo hecho a mano se repite igual', () => {
  let frena = 0, falla = 0;
  for (let i = 0; i < 300; i++) {
    const a = g(C[i % C.length]), b = g('tatu', { fuerza: 60 }), s = crearCombate(a, b, i * 31), ac = []; const hace = o => { const x = { tick: s.tick, bando: 0, ...o }; if (aplicar(s, x).ok) ac.push(x); }; hace({ tipo: 'manual', valor: true });
    while (!s.fin) { const r = s.g[1]; if (i % 2 ? s.tick % 90 === 50 : r.est === 'prepara' && r.te < 0.3) hace({ tipo: 'habilidad', hab: 'contra' }); if (i % 3 === 0 && s.tick % 70 === 0) for (const k in s.g[0].activas) hace({ tipo: 'habilidad', hab: k }); for (const e of avanzar(s)) if (e.de === 0) { frena += e.t === 'contraataque' && !(i % 2); falla += e.t === 'contra-falla' && i % 2; } }
    if (i < 40) assert.deepEqual(foto(simular(a, b, i * 31, ac)), foto(s));
  }
  assert.ok(frena > 100, `frenó ${frena}`); assert.ok(falla > 60, `falló ${falla}`);
  assert.equal(accionJugador(crearCombate(g('halcon', { maestria: 5 }), g('halcon'), 1), 0, { tipo: 'habilidad', hab: 'contra' }).motivo, 'no-tiene');
});

test('conocer la clase rival ayuda, sin decidir la pelea', () => {
  let n = 0; const N = 1000; for (let i = 0; i < N; i++) { const l = i & 1, c = C[(i >> 4) % C.length], x = g(C[(i >> 1) % C.length], { maestrias: { [c]: 80 } }), y = g(c); n += simular(l ? y : x, l ? x : y, i * 7919).fin.ganador === l; }
  assert.ok(n / N > 0.53 && n / N < 0.7, `gana ${n / N}`);
});

test('la foto no delata las fintas', () => { const s = crearCombate(g('halcon'), g('halcon'), 5); while (!s.fin) { avanzar(s); assert.ok(!JSON.stringify(foto(s)).includes('"finta":')); } });

const nv = (clase, n, elige, o = {}) => ({ nombre: clase, clase, tactica: 'mover', n, elige, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])), ...o });
const N10 = { fuerza: 10, agilidad: 10, resistencia: 10, maestria: 10 }, TODAS = op => Object.fromEntries(NIVELES_HAB.map(x => [x, op]));

test('del 1 al 10: cada nivel cuesta un 70% más', () => {
  assert.equal(TOPE, 1680); for (let i = 1; i < 9; i++) assert.ok(Math.abs(SUBE[i] / SUBE[i - 1] - 1.7) < 0.04); for (let n = 1; n <= 10; n++) { assert.equal(nivelDe(puntosDe(n)), n); if (n > 1) assert.equal(nivelDe(puntosDe(n) - 0.1), n - 1); }
  assert.deepEqual([interno(1), interno(10)], [15, 90]);
});

test('48 habilidades: dos por nivel, con requisitos y tres rangos', () => {
  assert.equal(C.reduce((n, c) => n + CLASES[c].habilidades.filter(h => h.nv).length, 0), 48);
  for (const c of C) for (const x of NIVELES_HAB) {
    const ops = opcionesDe(c, x); assert.deepEqual(ops.map(h => h.op), ['a', 'b']); assert.notEqual(ops[0].id, ops[1].id);
    for (const h of ops) { const q = requisitos(c, h), justo = { fuerza: 1, agilidad: 1, resistencia: 1, ...q }, tiene = n => habilidadesDe({ clase: c, n, elige: { [x]: h.op } }).find(y => y.id === h.id); assert.equal(tiene(justo)?.rango, 1); for (const k in q) if (q[k] > 1) assert.ok(!tiene({ ...justo, [k]: q[k] - 1 }), `${c} ${h.id} sin ${k}`); assert.equal(tiene({ fuerza: 1, agilidad: 1, resistencia: 1, ...requisitos(c, h, 2) }).rango, 2); assert.equal(tiene(N10).rango, 3); for (const v of Object.values(requisitos(c, h, 3))) assert.ok(v <= 10); }
  }
  assert.deepEqual(requisitos('avispa', opcionesDe('avispa', 7)[0], 3), { maestria: 9, agilidad: 7, fuerza: 4 });
  assert.deepEqual([1, 2, 3].map(x => conRango(opcionesDe('avispa', 7)[0], x).golpe.serie), [2, 2, 3]);
  assert.equal(habilidadesDe({ clase: 'toro', n: N10, elige: {} }).length, 0, 'sin elegir no hay habilidad'); assert.equal(habilidadesDe({ clase: 'pulpo', n: N10, elige: {} })[0].id, 'red', 'la red viene con el equipo');
});

test('todas las habilidades se usan, y las que se activan funcionan en la pelea', () => {
  for (const op of ['a', 'b']) for (const c of C) {
    const usos = {}, evs = {}; for (let i = 0; i < 60; i++) { const s = crearCombate(nv(c, N10, TODAS(op)), nv(C[i % 6], N10, TODAS(i & 1 ? 'a' : 'b'), { tactica: TA[i % 3] }), i * 7919 + 1); while (!s.fin) for (const e of avanzar(s)) if (e.de === 0) { evs[e.t] = 1; if (e.hab) usos[e.hab] = (usos[e.hab] ?? 0) + 1; } }
    for (const h of CLASES[c].habilidades) if (h.activa && (!h.nv || h.op === op) && h.activa.tipo !== 'contra') assert.ok(usos[h.id] >= 10, `${c}: ${h.id} se usó ${usos[h.id] ?? 0} veces en 60 peleas`);
    assert.ok(evs.contraataque, `${c} ${op} nunca contraatacó`);
  }
});

test('los golpes especiales salen en el momento justo, no al azar', () => {
  let bien = 0, n = 0; for (let i = 0; i < 400; i++) { const s = crearCombate(nv(C[i % 6], N10, TODAS(i & 2 ? 'a' : 'b')), nv(C[(i / 6 | 0) % 6], N10, TODAS('a')), i * 104729 + 9); let antes = null; while (!s.fin) { const r = s.g[1]; antes = { est: r.est, expuesto: r.expuesto, postura: r.postura }; for (const e of avanzar(s)) if (e.t === 'habilidad' && e.de === 0 && s.g[0].activas[e.hab].tipo === 'golpe' && !s.g[0].golpes[e.hab].basica) { n++; bien += ['abierto', 'enredado', 'caido', 'recupera', 'aturdido', 'herido', 'bloquea', 'brama'].includes(antes.est) || antes.expuesto > 0 || antes.postura < 65; } } }
  assert.ok(n > 300 && bien / n > 0.7, `${bien} de ${n}`); // las básicas se quedan con algunos de los mejores momentos
});

test('las tres básicas: cada uno arranca con la de su elemento y suma las otras con maestría, y el triángulo se cumple', () => {
  const n = m => ({ fuerza: 2, agilidad: 2, resistencia: 2, maestria: m }), ids = (el, m) => basicasDe(nv(novatoDe(el), n(m))).map(b => b.id);
  assert.deepEqual([ids('tierra', 1), ids('tierra', 2), ids('tierra', 3)], [['cargar'], ['cargar', 'estocadaAire'], ['cargar', 'estocadaAire', 'contragolpe']]);
  assert.deepEqual([ids('aire', 1), ids('aire', 3)], [['estocadaAire'], ['estocadaAire', 'contragolpe', 'cargar']]);
  assert.deepEqual([ids('agua', 2), ids('agua', 3), ids('agua', 4)], [['contragolpe'], ['contragolpe', 'cargar'], ['contragolpe', 'cargar', 'estocadaAire']], 'agua nace con maestría 2: también arranca con una');
  assert.equal(basicasDe(nv('toro', N10)).length, 3, 'el graduado las tiene todas');
  // Desviar y esquivar los sabe cualquiera desde el primer día.
  const d = { parries: 0, esquives: 0 }; for (let i = 0; i < 200; i++) { const s = simular(nv(novatoDe('tierra'), n(1)), nv(novatoDe('aire'), n(1)), i * 7919 + 3); d.parries += s.g[0].datos.parries; d.esquives += s.g[0].datos.esquives; } assert.ok(d.parries > 20 && d.esquives > 20, JSON.stringify(d));
  // Tierra contra aire: la estocada que llega mientras carga se come el golpe cargado. Agua contra tierra: el contragolpe lo devuelve. Aire contra agua: la estocada pasa.
  const pone = (a, b, sem) => { const s = crearCombate(a, b, sem); s.fase = 'cruce'; s.faseT = 9; s.cruce = { quien: 0, golpes: 0, max: 9 }; Object.assign(s.g[0], { x: -1, y: 0 }); Object.assign(s.g[1], { x: 0.6, y: 0 }); return s; };
  const T = nv(novatoDe('tierra'), n(3)), A = nv(novatoDe('aire'), n(3)), W = nv(novatoDe('agua'), n(4));
  let s = pone(T, A, 1); s.g[0].manual = s.g[1].manual = true; assert.ok(accionJugador(s, 0, { tipo: 'habilidad', hab: 'cargar' }).ok); for (let k = 0; k < 6; k++) avanzar(s); assert.equal(foto(s).g[0].intencion, 'tierra', 'el círculo dice de qué tipo es');
  accionJugador(s, 1, { tipo: 'habilidad', hab: 'estocadaAire' }); let ev = []; for (let k = 0; k < 40 && !s.fin; k++) ev.push(...avanzar(s)); assert.ok(ev.some(e => e.t === 'carga-primero' && e.de === 0), 'el cargado sale primero'); assert.ok(s.g[1].puntos > 0, 'y lastima al que entró');
  s = pone(W, T, 2); s.g[0].manual = s.g[1].manual = true; accionJugador(s, 1, { tipo: 'habilidad', hab: 'cargar' }); for (let k = 0; k < 12; k++) avanzar(s); assert.ok(accionJugador(s, 0, { tipo: 'habilidad', hab: 'contragolpe' }).ok); assert.equal(foto(s).g[0].intencion, 'agua');
  ev = []; for (let k = 0; k < 30 && !s.fin; k++) ev.push(...avanzar(s)); assert.ok(ev.some(e => e.t === 'contragolpe' && e.de === 0 && e.carga), 'el contragolpe devuelve el cargado'); assert.ok(s.g[1].postura < 40, `el que cargó pierde la guardia: ${s.g[1].postura}`);
  s = pone(A, W, 3); s.g[0].manual = s.g[1].manual = true; accionJugador(s, 1, { tipo: 'habilidad', hab: 'contragolpe' }); accionJugador(s, 0, { tipo: 'habilidad', hab: 'estocadaAire' }); ev = []; for (let k = 0; k < 30 && !s.fin; k++) ev.push(...avanzar(s)); assert.ok(ev.some(e => e.t === 'rompe-contragolpe'), 'la estocada pasa el contragolpe');
  // Recién llegados, cada elemento le gana al suyo cerca de 6 de cada 10.
  const gana = (x, y) => { let w = 0; for (let i = 0; i < 900; i++) { const l = i & 1, B = { tierra: { fuerza: 2 }, aire: { agilidad: 2 }, agua: { resistencia: 2, maestria: 2 } }, P = el => nv(novatoDe(el), { fuerza: 1, agilidad: 1, resistencia: 1, maestria: 1, ...B[el] }, {}, { tactica: TA[(l ? i / 3 | 0 : i) % 3] }), X = P(x), Y = P(y); w += simular(l ? Y : X, l ? X : Y, i * 7919 + 11).fin.ganador === l; } return w / 900; };
  for (const [x, y] of [['tierra', 'aire'], ['aire', 'agua'], ['agua', 'tierra']]) { const p = gana(x, y); assert.ok(p > 0.53 && p < 0.72, `${x} contra ${y}: ${p}`); }
  for (const a in AMBIENTES) assert.equal(bestiasDe(a).length, 2);
});

test('el elemento pesa más con los años', () => { const v = m => ventajaDe('mover', 'mover', 'tatu', 'pulpo', m) - ventajaDe('mover', 'mover', 'cangrejo', 'pulpo', m) - (ventajaDe('mover', 'mover', 'tatu', 'cangrejo', 1) - ventajaDe('mover', 'mover', 'cangrejo', 'cangrejo', 1)) ; assert.ok(v(2) < v(5) && v(5) < v(9)); });

test('cada ambiente le gana al que le toca, sin decidir la pelea', () => {
  for (const [a, x] of Object.entries(AMBIENTES)) {
    const de = q => C.filter(c => CLASES[c].ambiente === q); assert.equal(de(a).length, 2); assert.equal(AMBIENTES[AMBIENTES[x.vence].vence].vence, a);
    let n = 0; const N = 720; for (let i = 0; i < N; i++) { const l = i & 1, m = g(de(a)[(i >> 1) % 2], { tactica: TA[(i >> 3) % 3] }), o = g(de(x.vence)[(i >> 2) % 2], { tactica: TA[(i / 24 | 0) % 3] }); n += simular(l ? o : m, l ? m : o, i * 7919 + 11).fin.ganador === l; }
    assert.ok(n / N > 0.52 && n / N < 0.68, `${a} contra ${x.vence}: ${n / N}`);
  }
});

test('manejar a mano da una ventaja chica: el que manda es el mánager', () => {
  // Esquiva o contraataca a tiempo seis de cada diez golpes, y pega cuando el rival queda vendido.
  let w = 0, esq = 0; const N = 900;
  for (let i = 0; i < N; i++) {
    const l = i & 1, o = { fuerza: 45, agilidad: 45, resistencia: 45, maestria: 45 }, x = g(C[(i >> 1) % C.length], { ...o, tactica: TA[i % 3] }), y = g(C[(i / 12 | 0) % C.length], { ...o, tactica: TA[(i / 3 | 0) % 3] }), s = crearCombate(l ? y : x, l ? x : y, i * 7919 + 3); let q = i * 31 % 97, visto = 0, visto2 = null; accionJugador(s, l, { tipo: 'manual', valor: true });
    while (!s.fin) {
      const el = s.g[1 - l], n = el.datos.ataques + el.datos.fintas, hab = h => accionJugador(s, l, { tipo: 'habilidad', hab: h }).ok; q = (q * 57 + 13) % 1009;
      if (el.est === 'prepara' && el.te < 0.26 && el.te > 0.05 && visto !== n) { visto = n; if (q % 10 < 6 && !(el.golpes[el.golpe].pesado && hab('contra'))) esq += accionJugador(s, l, { tipo: 'esquivar', valor: q & 1 ? 1 : -1 }).ok; }
      if (['abierto', 'enredado'].includes(el.est) || s.fase === 'cruce' && q % 40 === 0) for (const k in s.g[l].activas) if (k !== 'contra' && !s.g[l].golpes[k]?.basica && s.g[l].activas[k].tipo !== 'contragolpe') hab(k);
      const av = foto(s).g[1 - l].intencion; if (av && av !== visto2 && q % 10 < 6) hab({ tierra: 'contragolpe', agua: 'estocadaAire', aire: 'cargar' }[av]); visto2 = av; // lee el círculo del rival seis de cada diez veces
      avanzar(s);
    }
    w += s.fin.ganador === l;
  }
  assert.ok(w / N > 0.5 && w / N < 0.67, `a mano gana ${w / N}`); assert.ok(esq > N, `esquivó ${esq}`);
});

// Corre la pelea paso a paso y le muestra a mira(s, eventos) cada momento.
const seguir = (a, b, semilla, mira) => { const s = crearCombate(a, b, semilla); while (!s.fin) mira(s, avanzar(s)); return s; };
const CON = BESTIAS.flatMap(c => CLASES[c].habilidades.filter(h => h.deja).map(h => ({ c, h })));
const con = (c, h, o = {}) => g(c, { fuerza: 78, agilidad: 78, resistencia: 68, maestria: 82, elige: { [h.nv]: h.op }, ...o });

test('catorce de las 24 habilidades nuevas dejan un estado, y todas lo aplican peleando', () => {
  assert.equal(CON.length, 14); assert.ok(CON.every(({ h }) => h.op === 'b')); assert.deepEqual(new Set(CON.map(x => x.h.deja)), new Set(Object.keys(ESTADOS)));
  for (const { c, h } of CON) { let n = 0; for (let i = 0; i < 90; i++) seguir(con(c, h, { tactica: TA[i % 3] }), g(C[i % 6], { fuerza: 70, agilidad: 70, maestria: 70 }), i * 7919 + 1, (s, ev) => { n += ev.filter(e => e.t === 'estado' && e.de === 0 && e.estado === h.deja).length; }); assert.ok(n > 9, `${h.id}: ${n} en 90 peleas`); }
  for (const c of C) for (const h of CLASES[c].habilidades) assert.ok(h.d.length <= 60 && h.c.length <= 32, `${h.id}: el texto no entra en el cuadrito`);
});

test('ningún freno deja sin actuar más de 1,5 segundos, y después hay 3 de inmunidad', () => {
  for (const id in ESTADOS) for (let r = 1; r <= 10; r++) if (ESTADOS[id].fuerte) assert.ok(duraEstado(id, r, 1.2) <= 1.5);
  let frenos = 0;
  for (let i = 0; i < 360; i++) {
    const { c, h } = CON[i % CON.length], quieto = [0, 0], fin = [-9, -9], antes = [false, false];
    seguir(con(c, h, { tactica: TA[i % 3] }), g(C[(i / 3 | 0) % 6], { fuerza: 78, agilidad: 78, maestria: 82, elige: { 4: 'b', 5: 'b', 7: 'b', 9: 'b' } }), i * 104729 + 5, s => s.g.forEach((x, k) => {
      const f = (x.estados.desarmado?.t ?? 0) > 0 || ['enredado', 'caido'].includes(x.est) || x.est === 'aturdido' && (antes[k] || x.te > 0.5); // el sacudón de cualquier golpe, de menos de medio segundo, no es un freno
      quieto[k] = f ? quieto[k] + CONFIG.dt : 0; assert.ok(quieto[k] <= 1.5 + CONFIG.dt * 2, `${x.clase} quieto ${quieto[k]} (${x.est})`);
      if (f && !antes[k]) { frenos++; assert.ok(s.t - fin[k] > INMUNE - 0.1, `${x.clase}: otro freno a los ${s.t - fin[k]} s (${x.est})`); } if (!f && antes[k]) fin[k] = s.t; antes[k] = f;
    }));
  }
  assert.ok(frenos > 100, `${frenos} frenos`);
});

test('cada estado hace lo suyo', () => {
  // Pone el estado a mano en la mitad de la pelea y compara con la misma pelea sin él.
  const mide = (id, f) => { let n = 0; for (let i = 0; i < 240; i++) { const s = crearCombate(g(C[i % 6], { maestria: 82, agilidad: 70, tactica: TA[i % 3] }), g(C[(i / 6 | 0) % 6], { maestria: 70 }), i * 7919 + 3); for (let t = 0; t < 1200 && !s.fin; t++) { if (id) s.g[0].estados[id] = { t: 1, total: 1 }; const a = { x: s.g[0].x, y: s.g[0].y, postura: s.g[1].postura, aire: s.g[0].aire }, ev = avanzar(s); n += f(s, ev, a); } } return n; };
  const habs = (s, ev) => ev.filter(e => e.t === 'habilidad' && e.de === 0).length, golpes = (s, ev) => ev.filter(e => e.t === 'prepara' && e.de === 0).length;
  assert.equal(mide('atontado', habs), 0); assert.equal(mide('desarmado', golpes), 0); assert.ok(mide(null, habs) > 100 && mide(null, golpes) > 1000);
  const p = (id, f) => { const v = [0, 1].map(k => { const s = crearCombate(g('toro'), g('tatu'), 5); if (k) s.g[0].estados[id] = { t: 1, total: 1 }; const a = f(s); for (let t = 0; t < 15; t++) avanzar(s); return Math.abs(f(s) - a); }); return v; };
  const s = crearCombate(g('toro'), g('tatu'), 5); s.g[0].postura = 80; s.g[0].estados.sangrando = { t: 9, total: 9 }; const o = crearCombate(g('toro'), g('tatu'), 5); o.g[0].postura = 80; for (let t = 0; t < 20; t++) { avanzar(s); avanzar(o); } assert.ok(s.g[0].postura < o.g[0].postura - 1);
  const [sin, lento] = p('lento', s => s.g[0].x); assert.ok(sin > 0 && lento < sin * 0.8, `${sin} ${lento}`);
  const v = crearCombate(g('toro'), g('tatu'), 5), w = crearCombate(g('toro'), g('tatu'), 5); v.g[0].postura = w.g[0].postura = 60; v.g[0].estados.envenenado = { t: 9, total: 9 }; for (let t = 0; t < 20; t++) { avanzar(v); avanzar(w); } assert.ok(v.g[0].postura < w.g[0].postura - 1);
  // Debilitado, el que pega gana menos. Expuesto, el que recibe la herida la recibe peor.
  const gana = id => { let n = 0; for (let i = 0; i < 400; i++) { const l = i & 1, s = crearCombate(g(C[(i >> 1) % 6]), g(C[(i / 12 | 0) % 6]), i * 7919 + 3); while (!s.fin) { s.g[l].estados[id] = { t: 1, total: 1 }; avanzar(s); } n += s.fin.ganador === l; } return n / 400; };
  for (const id of ['debilitado', 'expuesto']) assert.ok(gana(id) < 0.45, `${id}: ${gana(id)}`);
});

test('la foto trae los estados con su cuenta regresiva', () => {
  const f = foto(crearCombate(g('pulpo'), g('toro'), 1)).g[0]; assert.equal(f.publico, undefined, 'la tribuna no tiene influencia que gastar'); assert.ok(Number.isFinite(f.red));
  let n = 0; for (let i = 0; i < 40; i++) seguir(con('avispa', CLASES.avispa.habilidades.find(h => h.id === 'veneno')), g('toro'), i * 31 + 1, s => { for (const [t, total] of Object.values(foto(s).g[1].estados)) { n++; assert.ok(t >= 0 && t <= total + 0.01 && total <= 7); } }); assert.ok(n > 100);
});

test('la pantalla no delata la finta: mismo tiempo y mismo aire que un golpe', () => {
  let fintas = 0;
  for (let i = 0; i < 60; i++) { const s = crearCombate(g(C[i % 6]), g(C[(i / 6 | 0) % 6]), i * 7919 + 3); let antes = foto(s); while (!s.fin) { avanzar(s); const f = foto(s); for (const e of s.ev) if (e.t === 'prepara') { const x = f.g[e.de]; if (x.est !== 'prepara') continue; fintas += !!e.finta; assert.equal(x.te, 1); if (antes.g[e.de].est === 'libre' && !s.ev.some(h => h.t === 'habilidad')) assert.ok(Math.abs(x.aire - antes.g[e.de].aire) <= 1, 'el aire no baja al preparar (el costo de una habilidad sí se ve)'); } antes = f; } }
  assert.ok(fintas > 20);
});

test('atrapado en la red no se contraataca', () => {
  let n = 0; for (let i = 0; i < 400; i++) { const s = crearCombate(g('pulpo'), g(C[i % 6]), i * 104729 + 1); while (!s.fin) { avanzar(s); if (s.ev.some(e => e.t === 'enreda' && e.de === 0)) { n++; assert.equal(s.g[1].ventana, 0); } } } assert.ok(n > 50);
});

test('el juez: ve las trampas salvo de espaldas, se da vuelta con aviso, la vista no pega y la repetición sale igual', () => {
  const tira = juez => { let vistas = 0, pegan = 0, espalda = 0; const N = 600; for (let i = 0; i < N; i++) { const s = crearCombate(g(C[i % 6]), g(C[(i / 6 | 0) % 6]), i * 7919 + 3, juez); for (let t = 0; t < 20 + (i * 37) % 300 && !s.fin; t++) avanzar(s); if (s.fin) continue;
    const libre = s.ojo?.est === 'espalda', r = accionPublico(s, i & 1, 'silla'); espalda += libre; assert.equal(r.visto, !!s.ojo && !libre); if (r.visto) vistas++; while (s.proy.length && !s.fin) for (const e of avanzar(s)) if (e.t === 'silla' && e.acierto) { pegan++; assert.ok(!e.visto); } } return [vistas / N, pegan / N, espalda / N]; };
  const [v0, p0] = tira(null); assert.equal(v0, 0); assert.ok(p0 > 0.42, `sin juez la silla pega como siempre: ${p0}`); // algunas peleas ya terminaron antes de tirarla
  for (const k of Object.keys(CONFIG.jueces)) { const [v, , e] = tira(k); assert.ok(v > 0.4 && v < 0.85, `${k} ve ${v}`); assert.ok(e > 0.15, `${k}: de espaldas ${e}`); }
  // El giro dura lo que dice su juez y avisa antes de volver a mirar.
  for (const [k, j] of Object.entries(CONFIG.jueces)) { const s = crearCombate(g('toro'), g('tatu'), 7, k), vistos = []; let desde = 0; while (!s.fin && vistos.length < 6) for (const e of avanzar(s)) if (e.t === 'juez') { vistos.push([e.est, s.real - desde]); desde = s.real; }
    for (let i = 1; i < vistos.length; i++) if (['espalda', 'mira'].includes(vistos[i][0])) assert.ok(Math.abs(vistos[i][1] - j.giro) < 0.15, `${k} gira en ${vistos[i][1]}`);
    assert.deepEqual(vistos.map(x => x[0]).slice(0, 4), ['va', 'espalda', 'vuelve', 'mira'].slice(0, Math.min(4, vistos.length))); }
  assert.equal(accionPublico(crearCombate(g('halcon'), g('halcon'), 1, 'lechuza'), 0, 'alentar').visto, false, 'alentar no es trampa');
  assert.equal(crearCombate(g('halcon'), g('halcon'), 1, 'constructor').juez, null);
  for (let i = 0; i < 30; i++) { const a = g(C[i % 6]), b = g('tatu'), s = crearCombate(a, b, i * 31, 'caracol'), ac = []; while (!s.fin) { if (s.tick % 150 === 60) { const x = { tick: s.tick, bando: i & 1, tipo: 'silla' }; if (aplicar(s, x).ok) ac.push(x); } avanzar(s); } assert.deepEqual(foto(simular(a, b, i * 31, ac, 'caracol')), foto(s)); }
  const f = foto(crearCombate(g('toro'), g('tatu'), 7, 'caracol')); assert.deepEqual(f.ojo, { est: 'mira' }, 'no dice cuándo se va a dar vuelta');
});

test('la red y el escudo cuentan si están puestos', () => {
  const tiene = (o, i = 0) => crearCombate(g(o.clase, o), g('toro'), 7).g[i];
  assert.ok(tiene({ clase: 'pulpo' }).activas.red, 'sin equipo (jefes, fichas viejas) pelea como su clase');
  assert.ok(!tiene({ clase: 'pulpo', equipo: { arma: 'tridenteHierro' } }).activas.red, 'pulpo sin red no la tira');
  assert.ok(tiene({ clase: 'pulpo', equipo: { arma: 'tridenteHierro', escudo: 'redCanamo' } }).activas.red);
  const toro = tiene({ clase: 'toro', equipo: { arma: 'tridenteHierro', escudo: 'redPlomos' } }); assert.ok(toro.activas.red && toro.habilidades.includes('red'), 'otra clase con red también la tira');
  const sin = tiene({ clase: 'tatu', equipo: { arma: 'espadaHierro' } }), con = tiene({ clase: 'tatu', equipo: { arma: 'espadaHierro', escudo: 'scutumMadera' } });
  assert.ok(sin.escudo < 0.2 && con.escudo > 0.7, 'el tatú bloquea con el scutum puesto'); assert.ok(!Object.values(sin.golpes).some(a => a.tipo === 'escudo'), 'sin escudo no hay empujón');
  assert.equal(tiene({ clase: 'toro', equipo: { arma: 'mandobleHierro' } }).escudo, CLASES.toro.escudo, 'a dos manos se cubre como su clase');
  const s = simular(g('toro', { equipo: { arma: 'tridenteHierro', escudo: 'redCanamo' } }), g('tatu'), 11); assert.ok(s.g[0].datos.redes > 0, 'la tira en la pelea');
});
