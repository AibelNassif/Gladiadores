// Clases libres (especie + arma), dominio de habilidades y jefes del Coliseo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearJuego } from '../servidor/juego.js';
import { REGLAS, usarHabilidades, ficha, rinde, aprenderPeleando } from '../servidor/reglas.js';
import { simular, crearCombate, avanzar, foto, explicar, CONFIG, accionPublico } from '../comun/combate.js';
import { CLASES, ESPECIES, ANIMALES, BESTIAS, puntosDe, interno, habilidadesDe, conDominio, dominioDe, DOMINIO, aguanteDe, nombreDe } from '../comun/clases.js';
import { fichaJefe, jefeDeSemana, JEFES } from '../comun/jefe.js';

const LUN = Date.parse('2027-01-04T12:00:00Z'), DIA = 864e5;
const mundo = (o = {}) => { const m = { t: LUN }; m.j = crearJuego({ ahora: () => m.t, ...o }); m.j.iniciar(); return m; };
const pasar = (m, dias) => { for (let i = 0; i < dias; i++) { m.t += DIA; m.j.latido(); } };
const G = (clase, especie, nv = 8, extra = {}) => { const n = { fuerza: nv, agilidad: nv, resistencia: nv, maestria: nv }; return { nombre: `${especie ?? clase}`, clase, ...(especie && { especie }), tactica: 'mover', n, elige: { 4: 'a', 5: 'b', 7: 'a', 9: 'b' }, maestrias: {}, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, interno(v)])), ...extra }; };
const pelea = s => { while (!s.fin) avanzar(s); return s; };

test('con su arma de siempre, especie + arma pelea igual que la bestia de antes', () => {
  for (const c of BESTIAS) for (let i = 0; i < 4; i++) {
    const a = simular(G(c), G(BESTIAS[i]), 100 + i), b = simular(G(c, c), G(BESTIAS[i], BESTIAS[i]), 100 + i);
    assert.deepEqual([b.fin, b.tick, b.historia], [a.fin, a.tick, a.historia], c);
  }
});

test('cualquier especie usa cualquier arma: el cuerpo pone velocidad y elemento, el arma golpes, aguante y habilidades', () => {
  const s = crearCombate(G('toro', 'pulpo'), G('tatu', 'tatu'), 7), g = s.g[0];
  assert.equal(g.vel, ESPECIES.pulpo.vel); assert.ok(g.golpes.hachazo, 'trae los golpes del espadón'); assert.equal(g.aguante, aguanteDe(G('toro'))); assert.ok(g.ventaja > s.g[1].ventaja, 'el pulpo es de agua, que le gana a tierra');
  assert.equal(nombreDe({ clase: 'toro', especie: 'pulpo' }), 'Pulpo con espadón a dos manos'); assert.equal(nombreDe({ clase: 'toro', especie: 'toro' }), 'Toro'); assert.equal(nombreDe({ clase: 'toro' }), 'Toro');
  pelea(s); assert.ok(s.fin);
  for (const e of ANIMALES) assert.ok(BESTIAS.includes(ESPECIES[e].arma) && ESPECIES[e].stat);
});

test('el dominio sube con el uso y mejora un poco la habilidad', () => {
  const g = { clase: 'toro', fuerza: puntosDe(8), agilidad: puntosDe(8), resistencia: puntosDe(8), maestria: puntosDe(9), elige: { 4: 'a', 5: 'a', 7: 'a', 9: 'a' }, dominio: {} };
  const sube = usarHabilidades(g, { partir: 5, embestida: 1 }); assert.equal(g.dominio.partir, 4, 'uno por pelear y hasta tres por usarla'); assert.equal(g.dominio.bravura, 1, 'la pasiva suma uno por pelea'); assert.deepEqual(sube, []);
  g.dominio.partir = DOMINIO[0] - 1; assert.deepEqual(usarHabilidades(g, {}).map(x => [x.nombre, x.nivel]), [['Partir al medio', 1]]);
  assert.equal(dominioDe(DOMINIO.at(-1)), 5); assert.equal(dominioDe(0), 0);
  const f = ficha({ ...g, id: 1, maestrias: {}, moral: 50, energia: 100 }); assert.equal(f.dominio.partir, 1); assert.ok(!f.dominio.bravura);
  const h = CLASES.toro.habilidades.find(x => x.id === 'partir'), d = conDominio(h, 5); assert.ok(d.activa.espera < h.activa.espera && d.golpe.filo > h.golpe.filo && d.dominio === 5);
  assert.equal(conDominio(h, 0), h); const T = G('toro', undefined, 10, { elige: { 4: 'a', 5: 'a', 7: 'a', 9: 'a' } }); assert.ok(habilidadesDe({ ...T, dominio: { partir: 5 } }).find(x => x.id === 'partir').golpe.filo > habilidadesDe(T).find(x => x.id === 'partir').golpe.filo);
  const pv = { clase: 'novatoAgua', elige: {}, dominio: {}, fuerza: 0, agilidad: 0, resistencia: 0, maestria: 0 }; assert.deepEqual(usarHabilidades(pv, {}), []);
});

test('afinidad: la stat de la especie entrena más rápido y la maestría sube más con su arma de siempre', () => {
  const base = { entrena: 'resistencia', ritmo: 'normal', energia: 100, marca: 0 }, esp = { resistencia: 1, maestria: 1, fuerza: 1, agilidad: 1 };
  const x = rinde({ ...base, clase: 'toro', especie: 'pulpo' }, [], esp, ''), y = rinde({ ...base, clase: 'toro', especie: 'toro' }, [], esp, '');
  assert.equal(x, y * (1 + REGLAS.afinidad.stat), 'el pulpo trae resistencia de nacimiento');
  const p = { clase: 'pulpo', especie: 'pulpo', maestria: 0, maestrias: {} }, q = { clase: 'toro', especie: 'pulpo', maestria: 0, maestrias: {} };
  aprenderPeleando(p, 'liga', true, 'tatu'); aprenderPeleando(q, 'liga', true, 'tatu'); assert.equal(p.maestria, q.maestria * (1 + REGLAS.afinidad.maestria));
});

test('jefes: dos contra uno, el jefe con todo al máximo, y la pelea se repite igual', () => {
  const J = fichaJefe('tiburon', 'pulpo', 'frente'); assert.equal(J.n.maestria, 10); assert.equal(habilidadesDe(J).length, 9, 'la red y las ocho de su arma'); assert.ok(habilidadesDe(J).every(h => !h.nv || h.rango === 3 && h.dominio === 5));
  assert.equal(aguanteDe(J), ESPECIES.tiburon.tope); assert.equal(aguanteDe(fichaJefe('oso', 'tatu')), ESPECIES.oso.tope + JEFES.oso.extra.tatu);
  for (let n = 0; n < 6; n++) { const j = jefeDeSemana(n); assert.ok(ESPECIES[j.especie].armas.includes(j.clase)); } assert.notEqual(jefeDeSemana(0).clase, jefeDeSemana(3).clase, 'cada vez que vuelve usa la otra escuela');
  let gana = 0, gira = 0;
  for (let i = 0; i < 60; i++) {
    const par = [G('halcon', 'halcon', 10, { id: 1 }), G('toro', 'toro', 10, { id: 2 })], s = pelea(crearCombate(par, J, 500 + i)), t = pelea(crearCombate(par, J, 500 + i));
    assert.deepEqual([s.fin, s.tick, s.g[1].puntos], [t.fin, t.tick, t.g[1].puntos]); assert.ok(s.real <= CONFIG.jefeMax + 1); gana += s.fin.ganador === 0; gira += s.cambios;
    const f = foto(s); assert.equal(f.modo, 'jefe'); assert.equal(f.g.length, 3); assert.deepEqual(f.g.map(x => x.bando), [0, 1, 0]); assert.ok(explicar(s).lineas.length);
  }
  assert.ok(gana > 10 && gana < 50, `dos al máximo ganan a veces: ${gana} de 60`); assert.ok(gira > 0, 'el jefe se da vuelta hacia el que lo lastima por la espalda');
});

test('jefe del Coliseo: anotarse, uno por semana, el sábado a la tarde, premio y nadie muere', () => {
  const m = mundo(), a = m.j.registrar('Los Valientes', 'x', 'agua'), A = m.j.acciones, J = () => m.j.estado(a).jefe;
  assert.equal(J().fecha, '2027-01-09'); assert.ok(ESPECIES[J().especie].jefe); assert.throws(() => A.jefe(a, { entra: true }), /dos gladiadores graduados/);
  const [g1, g2] = m.j.estado(a).gladiadores; for (const [g, c] of [[g1, 'pulpo'], [g2, 'toro']]) m.j.hacer('UPDATE gladiadores SET clase = ?, especie = ?, fuerza = ?, agilidad = ?, resistencia = ?, maestria = ? WHERE id = ?', c, 'pulpo', puntosDe(9), puntosDe(9), puntosDe(9), puntosDe(10), g.id);
  A.jefe(a, { entra: true }); assert.throws(() => A.jefe(a, { entra: true }), /Ya estás anotado/); A.jefe(a, { entra: false }); A.jefe(a, { entra: true });
  assert.equal(J().peleas.length, 1); assert.equal(J().peleas[0].ludus[1], JEFES[J().especie].nombre); assert.ok(!m.j.estado(a).rival || m.j.estado(a).rival.pelea !== J().peleas[0].id, 'el jefe no es "el próximo rival"');
  m.j.hacer("UPDATE peleas SET estado = 'cancelada' WHERE tipo <> 'jefe'");
  pasar(m, 6); const p = m.j.uno("SELECT * FROM peleas WHERE tipo = 'jefe'"); assert.equal(p.estado, 'terminada'); assert.equal(new Date(p.inicio).toISOString(), '2027-01-09T19:00:00.000Z', 'sábado a las 16');
  assert.equal(m.j.uno('SELECT SUM(muerto) n FROM gladiadores WHERE ludus_id = ?', a).n, 0, 'contra un jefe nadie muere');
  const [premio] = REGLAS.jefe[p.ganador === 0 ? 'gana' : 'pierde']; assert.ok(m.j.estado(a).novedades.some(n => n.monto === premio));
  assert.ok(Object.keys(m.j.estado(a).gladiadores[0].dominio).length, 'pelear contra el jefe también suma dominio');
  assert.throws(() => A.jefe(a, { entra: true }), /ya está en la arena|Ya enfrentaste/); pasar(m, 2); assert.notEqual(J().especie, m.j.uno("SELECT jefe FROM peleas WHERE tipo = 'jefe'").jefe.split(':')[0], 'la semana que viene es otro jefe');
  const r = m.j.repeticion(p.id, a), s = simular(r.a, r.b, r.semilla, r.acciones, r.juez); assert.equal(s.fin.ganador, p.ganador, 'la repetición sale igual'); m.j.cerrar();
});

test('graduarse eligiendo animal de su elemento y cualquier arma', () => {
  const m = mundo(), a = m.j.registrar('Los Raros', 'x', 'agua'), A = m.j.acciones, id = m.j.estado(a).gladiadores[0].id;
  m.j.hacer('UPDATE gladiadores SET maestria = ? WHERE id = ?', puntosDe(4), id);
  assert.throws(() => A.graduar(a, { id, clase: 'toro', especie: 'toro' }), /no es de su elemento/); assert.throws(() => A.graduar(a, { id, clase: 'martillo', especie: 'pulpo' }), /arma no existe/);
  A.graduar(a, { id, clase: 'toro', especie: 'pulpo' }); const g = m.j.estado(a).gladiadores.find(x => x.id === id); assert.deepEqual([g.clase, g.especie], ['toro', 'pulpo']);
  assert.equal(m.j.estado(a).ludus.dinero, REGLAS.dineroInicial - CLASES.toro.equipo); assert.ok(m.j.estado(a).novedades.some(n => /pulpo con espadón/.test(n.texto))); m.j.cerrar();
});

test('jefe: no se gana por tiempo, la tribuna no se recarga al darse vuelta ni al quedar uno, y lo usado cuenta', () => {
  let gira = 0, solos = 0;
  for (let i = 0; i < 40; i++) {
    const J = fichaJefe(['tiburon', 'oso', 'aguila'][i % 3], ['pulpo', 'toro', 'halcon'][i % 3], 'frente'), par = [G('halcon', 'halcon', 10, { id: 1 }), G('toro', 'toro', 10, { id: 2 })], s = crearCombate(par, J, 700 + i), ok = [0, 0];
    let usados = {}; const cuando = [[], []];
    while (!s.fin) { for (const b of [0, 1]) if (accionPublico(s, b, 'alentar').ok) { ok[b]++; cuando[b].push(s.t); } usados = { ...s.g[0].usos }; const antes = s.s; avanzar(s); if (s.ev.some(e => e.t === 'solo')) { solos++; for (const [k, v] of Object.entries(antes.g[0] === s.g[s.frente] ? usados : {})) assert.ok((s.g[s.frente].usos[k] ?? 0) >= v); } gira += s.ev.some(e => e.t === 'gira'); }
    for (const c of cuando) for (let k = 1; k < c.length; k++) assert.ok(c[k] - c[k - 1] >= CONFIG.acciones.alentar.espera - 1e-6, `la espera no se reinicia: ${c}`);
    assert.ok(!(s.fin.motivo === 'tiempo' && s.fin.ganador === 0), 'si se acaba el tiempo, gana el jefe');
  }
  assert.ok(gira > 0 && solos > 0, `pasaron las dos cosas: gira ${gira}, solo ${solos}`);
});
