import test from 'node:test';
import assert from 'node:assert/strict';
import { crearJuego } from '../servidor/juego.js';
import { crearServidor } from '../servidor/web.js';
import { crearGoogle } from '../servidor/google.js';
import { REGLAS, entrenarUnDia, aprenderPeleando, nuevoNovato, moteDe, niveles, ingresos, mejorasNuevas, diasDeHerida, ficha, ENFERMERIA, turnosEnfermeria } from '../servidor/reglas.js';
import { simular, avanzar, foto, CONFIG } from '../comun/combate.js';
import { TACTICAS } from '../comun/clases.js';
import { CLASES, ESPECIES, puntosDe, nivelDe, novatoDe, bestiasDe } from '../comun/clases.js';
import { reto, nota, franjaEn, pasoRoca } from '../comun/entreno.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const LUN = Date.parse('2027-01-04T12:00:00Z'), DIA = 864e5; // lunes 9:00 en Buenos Aires
const mundo = (o = {}) => { const m = { t: LUN }; m.j = crearJuego({ ahora: () => m.t, ...o }); m.j.iniciar(); return m; };
const curar = (m, menos = 0) => m.j.hacer("UPDATE gladiadores SET baja_hasta = '' WHERE id <> ?", menos), sinPeleas = (m, a) => m.j.hacer("UPDATE peleas SET estado = 'cancelada' WHERE estado = 'pendiente' AND fecha = ? AND (a = ? OR b = ?)", m.j.hoy(), a, a); // para probar algo sin que lo tuerza una herida
const pasar = (m, dias) => { for (let i = 0; i < dias; i++) { m.t += DIA; m.j.latido(); } };

test('una semana completa: liga, Coliseo y semana nueva', () => {
  const m = mundo(), a = m.j.registrar('Los Leones', 'x', 'agua'), b = m.j.registrar('Los Osos', 'x', 'tierra');
  assert.equal(m.j.estado(a).liga.length, 30); assert.equal(m.j.estado(a).gladiadores.length, 2);
  assert.ok(new Set(m.j.estado(a).liga.map(p => p.inicio)).size === 30, 'las peleas de la división no se pisan');
  assert.equal(new Date(m.j.estado(a).liga[0].inicio).toISOString(), '2027-01-04T15:00:00.000Z', 'lunes a las 12'); assert.equal(m.j.estado(a).liga[0].formato, 'uno');
  assert.equal(m.j.estado(a).liga.filter(p => p.formato === 'duelos').length, 15, 'y a las 19, duelos con final');
  pasar(m, 4); // viernes
  const inv = m.j.estado(a).coliseo.filter(p => p.a === a || p.b === a); assert.equal(m.j.estado(a).coliseo.length, 12); assert.ok(inv.length); m.j.acciones.invitacion(a, { id: inv[0].id, acepta: true });
  pasar(m, 3);
  assert.equal(m.j.hoy(), '2027-01-11'); assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE estado = 'terminada' AND serie IS NULL").n, 30 * 2 + 12);
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE serie IS NOT NULL AND estado <> 'terminada'").n, 0, 'ningún duelo quedó colgado');
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE semana = '2027-01-11'").n, 60);
  for (const d of [1, 2]) assert.equal(m.j.uno('SELECT COUNT(*) n FROM ludus WHERE division = ?', d).n, 6);
  assert.ok(m.j.estado(b).novedades.length > 5); m.j.cerrar();
});

test('si el servidor estuvo apagado, se pone al día', () => {
  const m = mundo(); m.t += 20 * DIA; m.j.latido(); assert.equal(m.j.hoy(), '2027-01-24');
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE estado <> 'terminada' AND fecha < '2027-01-24'").n, 0); m.j.cerrar();
});

test('entran más jugadores que lugares', () => {
  const m = mundo(); for (let i = 0; i < 14; i++) m.j.registrar('Ludus nuevo ' + i, 'x', 'aire');
  assert.equal(m.j.uno('SELECT MAX(division) d FROM ludus').d, 4); pasar(m, 8); m.j.cerrar();
});

const NOV = () => ({ clase: 'novatoAire', fuerza: 0, agilidad: 0, resistencia: 0, maestria: 0, maestrias: {}, energia: 100, moral: 50, entrena: 'agilidad' }), UNO = { fuerza: 1, agilidad: 1, resistencia: 1, maestria: 1 };
test('entrenar suma los puntos del espacio, y con entrenador más', () => {
  const a = NOV(), b = NOV(), c = NOV(); entrenarUnDia(a, [], true, UNO); assert.equal(a.agilidad, 6); assert.equal(a.fuerza, 0); entrenarUnDia(b, [], true, { ...UNO, agilidad: 5 }); assert.equal(b.agilidad, 12);
  entrenarUnDia(c, [{ area: 'agilidad', nivel: 2 }], true, UNO); assert.ok(c.agilidad > a.agilidad); entrenarUnDia(a, [], true, UNO); assert.equal(nivelDe(a.agilidad), 2, 'el nivel 2 cuesta 10 puntos');
});

test('la maestría sube más peleando que entrenando, más en el Coliseo, y también enseña el animal rival', () => {
  const g = () => ({ ...NOV(), entrena: 'maestria' }), a = g(), b = g(), c = g(), d = { ...g(), entrena: 'maestria:tatu' };
  entrenarUnDia(a, [], true, UNO); aprenderPeleando(b, 'liga', false, 'tatu'); aprenderPeleando(c, 'coliseo', false, 'novatoAgua'); entrenarUnDia(d, [], true, UNO);
  assert.ok(b.maestria > a.maestria && c.maestria > b.maestria); assert.ok(b.maestrias.tatu > 0); assert.deepEqual(c.maestrias, {}); assert.ok(d.maestrias.tatu === 6 && d.maestria === 0);
});

test('los voluntarios nacen todos iguales: 1 en todo y un punto más en lo de su elemento', () => {
  const esperado = { tierra: [2, 1, 1, 1], aire: [1, 2, 1, 1], agua: [1, 1, 2, 2] };
  for (const [el, st] of Object.entries(esperado)) for (let p = 1; p <= 5; p++) for (let i = 0; i < 40; i++) {
    const g = nuevoNovato(el, p), n = niveles(g); assert.deepEqual([n.fuerza, n.agilidad, n.resistencia, n.maestria], st, `${el}, puerta ${p}`); assert.equal(g.clase, novatoDe(el));
    assert.ok(!/ (de|el) /.test(g.nombre) && g.nombre.length <= 10, `nombre corto y sin título: ${g.nombre}`); if (p < REGLAS.puerta.arma) assert.equal(g.arma, null); if (g.arma) assert.ok(bestiasDe(el).includes(g.arma));
  }
});

test('el nombre se elige o se deja, y el mote se gana venciendo a un jefe', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'tierra'), [g, h] = m.j.estado(a).gladiadores; assert.ok(!g.bautizado && !h.bautizado, 'se pregunta al llegar');
  m.j.acciones.nombrar(a, { id: g.id, nombre: '  Espartaco ' }); m.j.acciones.nombrar(a, { id: h.id });
  const [g2, h2] = m.j.estado(a).gladiadores; assert.deepEqual([g2.nombre, g2.bautizado, h2.nombre, h2.bautizado], ['Espartaco', 1, h.nombre, 1]);
  assert.throws(() => m.j.acciones.nombrar(a, { id: g.id, nombre: 'x' }), /2 a 14/); assert.throws(() => m.j.acciones.nombrar(a, { id: g.id, nombre: '<b>hola</b>' }), /2 a 14/);
  m.j.hacer('UPDATE gladiadores SET mote = ?, nombre = ? WHERE id = ?', 'el Rayo', 'Espartaco el Rayo', g.id); m.j.acciones.nombrar(a, { id: g.id, nombre: 'Crixo' }); assert.equal(m.j.estado(a).gladiadores[0].nombre, 'Crixo el Rayo', 'el mote se queda');
  assert.equal(moteDe({ redes: 3 }, { puntos: 0, aguante: 4 }, 'oso').mote, 'el Inmovilizador'); assert.equal(moteDe({ bloqueos: 12 }, { puntos: 1, aguante: 4 }, 'oso').mote, 'el Inamovible');
  assert.equal(moteDe({ esquives: 1 }, { puntos: 0, aguante: 4 }, 'tiburon').mote, 'el Cazatiburones', 'si nada se despega, lleva el nombre del jefe'); assert.equal(moteDe({}, { puntos: 3, aguante: 4 }, 'oso').mote, 'el Indomable');
  m.j.cerrar();
});

test('graduarse: maestría 4, animal del elemento y equipo pago; después elige habilidades', () => {
  const m = mundo(), a = m.j.registrar('Los Firmes', 'x', 'agua'), b = m.j.registrar('Otros', 'x', 'aire'), id = m.j.estado(a).gladiadores[0].id, A = m.j.acciones, g = () => m.j.estado(a).gladiadores.find(x => x.id === id), pone = (k, n) => m.j.hacer(`UPDATE gladiadores SET ${k} = ? WHERE id = ?`, puntosDe(n), id);
  assert.throws(() => A.graduar(a, { id, clase: 'pulpo' }), /maestría 4/); pone('maestria', 4); assert.throws(() => A.graduar(a, { id, clase: 'toro' }), /no es de su elemento/); assert.throws(() => A.graduar(a, { id, clase: 'constructor' }), /no es de su elemento/); assert.throws(() => A.graduar(b, { id, clase: 'pulpo' }), /no es de tu ludus/);
  assert.throws(() => A.elegir(a, { id, nivel: 4, op: 'a' }), /Todavía/); assert.deepEqual([g().costoClase.pulpo, g().costoClase.cangrejo, Object.keys(g().costoClase).length], [550, 500, 6]); assert.deepEqual(g().animales, ['pulpo', 'cangrejo']); A.graduar(a, { id, clase: 'pulpo' }); assert.equal(g().clase, 'pulpo'); assert.equal(m.j.estado(a).ludus.dinero, 650); assert.throws(() => A.graduar(a, { id, clase: 'cangrejo' }), /Ya se graduó/);
  A.elegir(a, { id, nivel: 4, op: 'b' }); assert.deepEqual(g().elige, { 4: 'b' }); assert.throws(() => A.elegir(a, { id, nivel: 5, op: 'a' }), /no cumple/); assert.throws(() => A.elegir(a, { id, nivel: 4, op: 'c' }), /no existe/); assert.equal(m.j.estado(a).ludus.dinero, 650, 'elegir por primera vez es gratis');
  A.elegir(a, { id, nivel: 4, op: 'a' }); assert.equal(m.j.estado(a).ludus.dinero, 450); assert.ok(g().estudiando); assert.throws(() => A.elegir(a, { id, nivel: 4, op: 'b' }), /aprendiendo otra/); pasar(m, 3); assert.ok(!g().estudiando);
  m.j.hacer('UPDATE ludus SET dinero = 10 WHERE id = ?', a); const otro = m.j.estado(a).gladiadores.find(x => x.id !== id); m.j.hacer('UPDATE gladiadores SET maestria = 60 WHERE id = ?', otro.id); assert.throws(() => A.graduar(a, { id: otro.id, clase: 'pulpo' }), /No te alcanza/); m.j.cerrar();
});

test('obras y mejoras: cuestan, tardan y rinden', () => {
  const m = mundo(), a = m.j.registrar('Los Ricos', 'x', 'tierra'), A = m.j.acciones, L = () => m.j.estado(a).ludus; assert.throws(() => A.obra(a, { espacio: 'constructor' }), /no existe/); assert.throws(() => A.mejorar(a, { mejora: 'constructor' }), /no existe/); assert.throws(() => A.mejorar(a, { mejora: 'arena' }), /No te alcanza/);
  m.j.hacer('UPDATE ludus SET dinero = 90000 WHERE id = ?', a); A.obra(a, { espacio: 'fuerza' }); assert.equal(L().dinero, 89400); assert.deepEqual([L().espacios.fuerza.n, L().espacios.fuerza.anda], [2, 1]); assert.throws(() => A.obra(a, { espacio: 'fuerza' }), /Ya hay una obra/);
  const id = m.j.estado(a).gladiadores[0].id, F = () => m.j.uno('SELECT fuerza f FROM gladiadores WHERE id = ?', id).f; const otro = m.j.estado(a).gladiadores[1].id; A.gladiador(a, { id, entrena: 'fuerza' }); A.gladiador(a, { id: otro, titular: true }); let x = F(); sinPeleas(m, a); pasar(m, 1); assert.equal(F() - x, 6, 'durante la obra se entrena al nivel anterior'); x = F(); sinPeleas(m, a); pasar(m, 1); assert.equal(F() - x, 7.5);
  assert.throws(() => A.mejorar(a, { mejora: 'toldo' }), /Primero hace falta arena/); A.mejorar(a, { mejora: 'arena' }); A.mejorar(a, { mejora: 'puestos' }); A.mejorar(a, { mejora: 'cama' }); assert.throws(() => A.mejorar(a, { mejora: 'cama' }), /máximo/); assert.equal(L().camas, 3); assert.ok(L().ingresos.arena >= 54); pasar(m, 1); assert.ok(m.j.estado(a).novedades.some(n => /Exhibición/.test(n.texto) && n.monto > 0));
  A.mejorar(a, { mejora: 'puerta' }); pasar(m, 5); assert.equal(m.j.estado(a).voluntarios.length, 3, 'el lunes llega la tanda de la Puerta nueva');
  const M = mejorasNuevas(); assert.deepEqual([[1, 0], [1, 200], [2, 200], [3, 0]].map(([n, f]) => ingresos({ ...M, arena: n }, f, 0).arena), [36, 114, 285, 180]); assert.equal(ingresos({ ...M, taller: 1 }, 0, 500).taller, 150); m.j.cerrar();
});

test('con la arena en nivel 3 se organiza un evento por semana', () => {
  const m = mundo(), a = m.j.registrar('Los Dueños', 'x', 'tierra'), b = m.j.registrar('Los Invitados', 'x', 'aire'), A = m.j.acciones; assert.throws(() => A.evento(a, { rival: b }), /nivel 3/); m.j.hacer('UPDATE ludus SET mejoras = ? WHERE id = ?', JSON.stringify({ ...mejorasNuevas(), arena: 3 }), a);
  assert.throws(() => A.evento(a, { rival: a }), /no existe/); A.evento(a, { rival: b }); assert.throws(() => A.evento(a, { rival: b }), /por semana/); const p = m.j.estado(b).eventos[0]; assert.deepEqual(p.acepta, [1, 0]); A.invitacion(b, { id: p.id, acepta: true }); pasar(m, 1); m.j.hacer("UPDATE gladiadores SET baja_hasta = ''"); pasar(m, 1);
  assert.equal(m.j.uno('SELECT estado e FROM peleas WHERE id = ?', p.id).e, 'terminada'); assert.ok(m.j.estado(a).novedades.some(n => /Taquilla/.test(n.texto))); assert.equal(m.j.uno('SELECT SUM(muerto) n FROM gladiadores').n, 0, 'en los eventos nadie muere'); m.j.cerrar();
  const o = mundo(), c = o.j.registrar('Los Dueños', 'x', 'tierra'), d = o.j.registrar('Los Callados', 'x', 'aire'); o.j.hacer('UPDATE ludus SET mejoras = ? WHERE id = ?', JSON.stringify({ ...mejorasNuevas(), arena: 3 }), c); o.j.acciones.evento(c, { rival: d }); pasar(o, 2); assert.equal(o.j.estado(c).eventos.length, 0, 'sin respuesta, se cancela'); o.j.cerrar();
});

test('la última división es de novatos, y las de arriba ya se graduaron', () => {
  const m = mundo(); for (let i = 0; i < 12; i++) { for (const g of m.j.todos('SELECT g.clase, g.maestria, l.division FROM gladiadores g JOIN ludus l ON l.id = g.ludus_id')) { if (g.division === 2) assert.ok(CLASES[g.clase].novato); else assert.ok(!CLASES[g.clase].novato || nivelDe(g.maestria) < 4); } pasar(m, 1); }
  for (const l of m.j.todos('SELECT id, elemento FROM ludus')) for (const g of m.j.todos('SELECT clase, especie FROM gladiadores WHERE ludus_id = ?', l.id)) assert.equal(ESPECIES[g.especie ?? g.clase].ambiente, l.elemento, 'la especie es del elemento del ludus; el arma puede ser cualquiera'); m.j.cerrar();
});

test('solo el dueño maneja a su gladiador, y la repetición guarda lo que hizo', () => {
  const m = mundo({ previa: 1000 }), a = m.j.registrar('Los Firmes', 'x', 'tierra'), ajeno = m.j.registrar('Los Mirones', 'x', 'aire'), p = m.j.estado(a).liga.find(x => (x.a === a || x.b === a) && x.a !== ajeno && x.b !== ajeno), lado = p.a === a ? 0 : 1;
const rv = m.j.estado(a).rival; assert.ok(rv.gladiadores.length >= 2); assert.ok(!/titular|tactica|elegido|"id"/.test(JSON.stringify(rv)), 'no se sabe a quién manda ni con qué táctica');
  for (const x of m.j.estado(a).gladiadores) m.j.hacer("UPDATE gladiadores SET clase = 'tatu', maestria = 60, elige = ? WHERE id = ?", JSON.stringify({ 4: 'a' }), x.id);
  m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea';
  assert.throws(() => m.j.acciones.manual(ajeno, { id: p.id, valor: true }), /no es tuyo/); assert.throws(() => m.j.acciones.habilidad(ajeno, { id: p.id, hab: 'contra' }), /no es tuyo/); assert.throws(() => m.j.acciones.habilidad(a, { id: p.id, hab: 'constructor' }), /No tiene/);
  m.j.acciones.manual(a, { id: p.id, valor: true }); for (let i = 0; i < 20; i++) avanzar(v.s); m.j.acciones.habilidad(a, { id: p.id, hab: 'contra' }); assert.throws(() => m.j.acciones.habilidad(a, { id: p.id, hab: 'contra' }), /no está lista/);
  assert.deepEqual(JSON.parse(m.j.uno('SELECT acciones FROM peleas WHERE id = ?', p.id).acciones), [{ tick: 0, bando: lado, tipo: 'manual', valor: true }, { tick: 20, bando: lado, tipo: 'habilidad', hab: 'contra' }]); m.j.cerrar();
});

test('contratar cobra, hace falta una cama, y nadie toca lo ajeno', () => {
  const m = mundo(), a = m.j.registrar('Uno', 'x', 'aire'), b = m.j.registrar('Dos', 'x', 'aire'), c = m.j.estado(a).voluntarios[0]; assert.equal(m.j.estado(a).voluntarios.length, 2); assert.equal(c.clase, 'novatoAire');
  assert.throws(() => m.j.acciones.contratar(a, { id: c.id }), /camas/); m.j.acciones.despedir(a, { id: m.j.estado(a).gladiadores[0].id }); assert.throws(() => m.j.acciones.contratar(b, { id: c.id }), /no está en tu puerta/); m.j.acciones.contratar(a, { id: c.id }); assert.equal(m.j.estado(a).ludus.dinero, 1200 - c.prima);
  assert.throws(() => m.j.acciones.gladiador(b, { id: c.id, entrena: 'fuerza' }), /no es de tu ludus/);
  assert.throws(() => m.j.acciones.gladiador(a, { id: c.id, tactica: 'constructor' }), /no existe/); m.j.acciones.gladiador(a, { id: c.id, clase: 'toro' }); assert.equal(m.j.uno('SELECT clase FROM gladiadores WHERE id = ?', c.id).clase, c.clase, 'nadie cambia de animal'); m.j.cerrar();
});

test('por HTTP: registro, pelea en vivo, acción del público y repetición idéntica', { timeout: 30000 }, async cx => {
  const m = mundo({ previa: 0.2, voto: 0.2, ritmo: 15 }), srv = crearServidor(m.j); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}`;
  const post = (r, o, c) => fetch(U + '/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', cookie: c ?? '' }, body: JSON.stringify(o) });
  assert.equal((await fetch(U + '/api/estado')).status, 401); assert.equal((await post('registro', { nombre: '<b>', clave: 'clave-larga', elemento: 'aire' })).status, 400); assert.equal((await post('registro', { nombre: 'Bien', clave: 'clave-larga', elemento: 'constructor' })).status, 400);
  const r = await post('registro', { nombre: 'Ludus Real', clave: 'clave-larga', elemento: 'tierra' }), ck = r.headers.get('set-cookie').split(';')[0]; assert.equal(r.status, 200);
  assert.equal((await post('entrar', { nombre: 'Ludus Real', clave: 'otra-clave' })).status, 401); assert.equal((await post('entrar', { nombre: 'ludus real', clave: 'clave-larga' })).status, 200);
  assert.equal((await fetch(U + '/web/..%2fpackage.json')).status, 404); assert.equal((await fetch(U + '/')).status, 200);
  const e = await (await fetch(U + '/api/estado', { headers: { cookie: ck } })).json(), p = e.liga.find(x => x.a === e.ludus.id || x.b === e.ludus.id), lado = p.a === e.ludus.id ? 0 : 1;
  m.t = p.inicio + 100; m.j.latido(); assert.ok(m.j.vivas.has(p.id));
  assert.equal((await fetch(U + '/api/repeticion/' + p.id, { headers: { cookie: ck } })).status, 400, 'no se puede espiar el final');
  const s = await fetch(U + '/api/envivo/' + p.id, { headers: { cookie: ck } }); let buf = '', ult, fin, tocó = false, vio = false;
  for await (const t of s.body.pipeThrough(new TextDecoderStream())) { buf += t; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const d = JSON.parse(buf.slice(6, i)); buf = buf.slice(i + 2); assert.ok(!JSON.stringify(d).includes('semilla'));
    if (d.k === 'foto') { ult = d.f; if (d.f.ev.some(x => x.t === 'publico')) vio = true; if (!tocó && d.f.t > 1) { tocó = true; assert.equal((await post('publico', { id: p.id, tipo: 'alentar', bando: 1 - lado }, ck)).status, 400); assert.equal((await post('publico', { id: p.id, tipo: 'alentar', bando: lado }, ck)).status, 200); } } if (d.k === 'fin') fin = d.r; } }
  assert.ok(vio && fin); assert.equal(fin.ganador, ult.fin.ganador);
  const re = await (await fetch(U + '/api/repeticion/' + p.id, { headers: { cookie: ck } })).json(), x = simular(re.a, re.b, re.semilla, re.acciones, re.juez);
  assert.equal(x.fin.ganador, fin.ganador); assert.equal(Math.round(x.real * 100), Math.round(ult.real * 100)); assert.equal(re.acciones.length, 1);
});

test('la tabla suma bien', () => {
  const m = mundo(); for (let i = 0; i < 5; i++) { pasar(m, 1); curar(m); } for (const d of [1, 2]) { const t = m.j.tabla('2027-01-04', d), ps = m.j.todos("SELECT ganador FROM peleas WHERE tipo = 'liga' AND serie IS NULL AND semana = '2027-01-04' AND division = ? AND estado = 'terminada'", d), con = ps.filter(p => p.ganador !== null).length; // si ninguno tenía a nadie sano, no hubo pelea
    assert.equal(ps.length, 30); assert.ok(con > 20); assert.equal(t.reduce((n, x) => n + x.g, 0), con); assert.equal(t.reduce((n, x) => n + x.pj, 0), con * 2); assert.equal(t.reduce((n, x) => n + x.dif, 0), 0); assert.ok(t.some(x => x.dif > 0)); assert.ok(t.every(x => x.pj <= 10)); } m.j.cerrar();
});

test('si se cae en plena pelea, cuenta lo que hizo el público', () => {
  const dir = mkdtempSync(tmpdir() + '/glad-'), o = { ruta: dir + '/j.db', previa: 1000 }, m = mundo(o), a = m.j.registrar('Los Firmes', 'x', 'aire'), p = m.j.estado(a).liga.find(x => x.a === a || x.b === a), lado = p.a === a ? 0 : 1;
  m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea'; for (let i = 0; i < 50; i++) avanzar(v.s);
  m.j.acciones.publico(a, { id: p.id, tipo: 'silla', bando: lado }); m.j.cerrar();
  const t = m.t, j = crearJuego({ ahora: () => t, ...o }); j.iniciar(); const r = j.repeticion(p.id); assert.deepEqual(r.acciones, [{ tick: 50, bando: lado, tipo: 'silla' }]);
  assert.equal(simular(r.a, r.b, r.semilla, r.acciones, r.juez).fin.ganador, r.pelea.ganador); j.cerrar(); rmSync(dir, { recursive: true });
});

test('mirar sin cuenta: el enlace sirve antes, durante y después, y no adelanta el final', { timeout: 30000 }, async cx => {
  const m = mundo({ previa: 0.2, voto: 0.2, ritmo: 30 }), srv = crearServidor(m.j); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}`, ver = async r => { const x = await fetch(U + r); return [x.status, await x.json()]; };
  const yo = m.j.registrar("L'Escuela", 'x', 'aire'), p = m.j.estado(yo).liga.find(x => x.a === yo || x.b === yo);
  let [, o] = await ver('/api/pelea/' + p.id); assert.equal(o.pelea.estado, 'pendiente'); assert.deepEqual(o.pelea.glad, [null, null]); assert.equal((await ver('/api/repeticion/' + p.id))[0], 400); assert.equal((await ver('/api/envivo/' + p.id))[0], 404);
  const pag = await (await fetch(U + '/pelea/' + p.id)).text(); assert.match(pag, /og:title" content="[^"]*L&#39;Escuela/); assert.match(pag, /og:image" content="http:\/\/localhost:\d+\/web\/tapa\.jpg"/); assert.equal((await fetch(U + '/web/tapa.jpg')).headers.get('content-type'), 'image/jpeg');
  assert.equal((await fetch(U + '/web/juego.webmanifest')).headers.get('content-type'), 'application/manifest+json; charset=utf-8'); assert.equal((await fetch(U + '/web/icono-app-192.png')).headers.get('content-type'), 'image/png');
  assert.equal((await ver('/api/pelea/999999'))[0], 400); assert.equal((await ver('/api/estado'))[0], 401);
  m.t = p.inicio + 100; m.j.latido(); const vivo = await fetch(U + '/api/envivo/' + p.id), [, c] = await ver('/api/cartelera'); assert.equal(vivo.status, 200); assert.ok(c.vivo.some(x => x.id === p.id));
  const sinCuenta = await fetch(U + '/api/publico', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: p.id, tipo: 'alentar', bando: 0 }) }); assert.equal(sinCuenta.status, 401, 'para actuar hace falta cuenta');
  const t = await vivo.text(); assert.ok(!t.includes('semilla')); assert.match(t, /"k":"fin"/);
  [, o] = await ver('/api/pelea/' + p.id); assert.ok(o.pelea.repetible); for (const x of [o, (await ver('/api/cartelera'))[1]]) assert.ok(!/ganador|resumen|semilla/.test(JSON.stringify(x)), 'sin adelantar el final');
  assert.equal((await ver('/api/repeticion/' + p.id))[0], 200);
});

test('se empieza con dos novatos del elemento, y esquivar a mano queda guardado', () => {
  const m = mundo({ previa: 1000 }), a = m.j.registrar('Los Firmes', 'x', 'tierra'), ajeno = m.j.registrar('Los Mirones', 'x', 'agua'), gs = m.j.estado(a).gladiadores; assert.deepEqual(gs.map(g => g.clase), ['novatoTierra', 'novatoTierra']); m.j.hacer('UPDATE gladiadores SET maestria = ? WHERE ludus_id = ?', puntosDe(3), a);
  const p = m.j.estado(a).liga.find(x => (x.a === a || x.b === a) && x.a !== ajeno && x.b !== ajeno), lado = p.a === a ? 0 : 1; m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea'; for (let i = 0; i < 10; i++) avanzar(v.s);
  assert.throws(() => m.j.acciones.esquivar(ajeno, { id: p.id, lado: 1 }), /no es tuyo/); assert.throws(() => m.j.acciones.esquivar(a, { id: p.id, lado: 5 }), /costado/);
  m.j.acciones.esquivar(a, { id: p.id, lado: -1 }); assert.throws(() => m.j.acciones.esquivar(a, { id: p.id, lado: 1 }), /Todavía/);
  assert.deepEqual(JSON.parse(m.j.uno('SELECT acciones FROM peleas WHERE id = ?', p.id).acciones), [{ tick: 10, bando: lado, tipo: 'esquivar', valor: -1 }]); m.j.cerrar();
});

test('un ludus que se queda sin nadie recibe un voluntario', () => {
  const m = mundo(), a = m.j.registrar('Los Solos', 'x', 'agua'); m.j.hacer('UPDATE gladiadores SET muerto = 1 WHERE ludus_id = ?', a); assert.equal(m.j.estado(a).elegido, null); pasar(m, 1); assert.equal(m.j.estado(a).gladiadores.length, 1); m.j.cerrar();
});

test('entrar con Google: pide solo openid, un ludus por cuenta y nada de datos personales guardados', async cx => {
  const m = mundo(); let sub = '1122334455', cambia = {}, pedido, nonce; const U = 'http://localhost';
  const pedir = async (u, o) => { pedido = o.body; const t = { iss: 'https://accounts.google.com', aud: 'cliente', exp: Date.now() / 1000 + 600, sub, nonce, email: 'alguien@ejemplo.com', name: 'Alguien', ...cambia }; return { ok: true, json: async () => ({ id_token: `x.${Buffer.from(JSON.stringify(t)).toString('base64url')}.x` }) }; };
  const srv = crearServidor(m.j, { google: crearGoogle({ cliente: 'cliente', secreto: 'secreto', direccion: U, pedir }) }); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const B = `${U}:${srv.address().port}`;
  const ver = (r, h = {}) => fetch(B + r, { redirect: 'manual', headers: h }), post = (r, o, ck = '') => fetch(B + '/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', cookie: ck }, body: JSON.stringify(o) });
  const galletas = r => Object.fromEntries(r.headers.getSetCookie().map(c => c.split(';')[0].split(/=(.*)/s))), ck = o => Object.entries(o).map(([k, v]) => `${k}=${v}`).join('; ');
  const ida = async () => { const r = await ver('/entrar/google'), q = new URL(r.headers.get('location')).searchParams; nonce = q.get('nonce'); return { q, ida: galletas(r).ida }; };
  const entrar = async () => { const i = await ida(), r = await ver(`/entrar/google/vuelta?code=abc&state=${i.q.get('state')}`, { cookie: `ida=${i.ida}` }); return { a: r.headers.get('location'), g: galletas(r) }; };

  const i = await ida(); assert.equal(i.q.get('scope'), 'openid'); assert.equal(i.q.get('redirect_uri'), U + '/entrar/google/vuelta');
  assert.equal((await ver('/entrar/google/vuelta?code=abc&state=otro', { cookie: `ida=${i.ida}` })).headers.get('location'), '/#ingreso-fallo'); assert.equal((await ver(`/entrar/google/vuelta?code=abc&state=${i.q.get('state')}`)).headers.get('location'), '/#ingreso-fallo'); // otro navegador
  assert.equal((await ver('/entrar/google/vuelta?error=access_denied')).headers.get('location'), '/#ingreso-cancelado');
  for (const c of [{ aud: 'otra-app' }, { iss: 'https://malo.com' }, { exp: 1 }, { nonce: 'x' }, { sub: '' }]) { cambia = c; const r = await entrar(); assert.equal(r.a, '/#ingreso-fallo', JSON.stringify(c)); assert.ok(!r.g.sesion && !r.g.alta); } cambia = {};

  assert.equal((await post('registro', { nombre: 'Sin Google', clave: 'clave-larga', elemento: 'agua' })).status, 401); assert.equal((await post('entrar', { nombre: 'x', clave: 'clave-larga' })).status, 400);
  const uno = await entrar(); assert.equal(uno.a, '/'); assert.ok(uno.g.alta && !uno.g.sesion); assert.ok(pedido.get('code_verifier')); assert.deepEqual(await (await ver('/api/ingreso', { cookie: ck({ alta: uno.g.alta }) })).json(), { google: true, alta: true });
  const r = await post('registro', { nombre: 'Los Nuevos', elemento: 'aire' }, ck({ alta: uno.g.alta })); assert.equal(r.status, 200); assert.equal((await ver('/api/estado', { cookie: ck(galletas(r)) })).status, 200);
  assert.equal((await post('registro', { nombre: 'Otro Mas', elemento: 'aire' }, ck({ alta: uno.g.alta }))).status, 401); // el alta sirve una sola vez
  const dos = await entrar(); assert.ok(dos.g.sesion && !dos.g.alta); const e = await (await ver('/api/estado', { cookie: ck({ sesion: dos.g.sesion }) })).json(); assert.equal(e.ludus.nombre, 'Los Nuevos'); assert.ok(!JSON.stringify(e).includes('google:'));
  sub = '999'; assert.ok((await entrar()).g.alta); // otra cuenta, otro ludus
  const base = JSON.stringify(m.j.todos('SELECT * FROM ludus')); assert.ok(!base.includes('1122334455') && !base.includes('ejemplo.com') && !base.includes('Alguien'));
});

test('invitado: juega sin cuenta, al salir pierde todo y la liga sigue; con Google conserva su ludus', async cx => {
  const m = mundo(); let sub = 'uno', nonce; const pedir = async () => ({ ok: true, json: async () => ({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'accounts.google.com', aud: 'c', exp: Date.now() / 1000 + 600, sub, nonce })).toString('base64url')}.x` }) });
  const srv = crearServidor(m.j, { ipReal: 'x-ip', google: crearGoogle({ cliente: 'c', secreto: 's', direccion: 'http://localhost', pedir }) }); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}`;
  const post = (r, o, cookie = '', ip = '1') => fetch(B + '/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'x-ip': ip }, body: JSON.stringify(o) }), ver = (r, cookie = '') => fetch(B + r, { redirect: 'manual', headers: { cookie } });
  const alta = async nombre => { const r = await post('registro', { nombre, elemento: 'agua', invitado: true }); assert.equal(r.status, 200); return r.headers.get('set-cookie').split(';')[0]; }, estado = async c => (await ver('/api/estado', c)).json();
  const google = async c => { const i = await ver('/entrar/google', c), q = new URL(i.headers.get('location')).searchParams; nonce = q.get('nonce'); const r = await ver(`/entrar/google/vuelta?code=x&state=${q.get('state')}`, `${c}; ${i.headers.getSetCookie()[0].split(';')[0]}`); return r.headers.get('location'); };

  const a = await alta('Los Pasajeros'), e = await estado(a); assert.equal(e.ludus.invitado, true); assert.equal(e.gladiadores.length, 2); const id = e.ludus.id;
  pasar(m, 1); assert.equal((await post('salir', {}, a)).status, 200); assert.equal((await ver('/api/estado', a)).status, 401);
  const l = m.j.uno('SELECT * FROM ludus WHERE id = ?', id); assert.equal(l.clave, null); assert.notEqual(l.nombre, 'Los Pasajeros'); assert.equal(m.j.uno('SELECT COUNT(*) n FROM novedades WHERE ludus_id = ?', id).n, 0); assert.ok(m.j.uno('SELECT COUNT(*) n FROM gladiadores WHERE ludus_id = ?', id).n >= 2);
  assert.equal(m.j.uno('SELECT COUNT(*) n FROM ludus').n, 12); pasar(m, 8); // la liga sigue entera y el nombre queda libre

  const b = await alta('Los Pasajeros'); assert.equal(await google(b), '/#progreso-guardado'); const f = await estado(b); assert.equal(f.ludus.nombre, 'Los Pasajeros'); assert.equal(f.ludus.invitado, false);
  await post('salir', {}, b); assert.equal(m.j.uno('SELECT nombre FROM ludus WHERE id = ?', f.ludus.id).nombre, 'Los Pasajeros'); // ya no se pierde
  const c = await alta('Otro Pasajero'); assert.equal(await google(c), '/#cuenta-ocupada'); assert.equal((await estado(c)).ludus.nombre, 'Otro Pasajero');

  m.j.hacer('UPDATE sesiones SET vence = 0'); pasar(m, 1); assert.equal(m.j.uno("SELECT COUNT(*) n FROM ludus WHERE clave LIKE 'invitado:%'").n, 0); // el que no vuelve también libera el lugar
  let ult; for (let i = 0; i < 21; i++) ult = await post('registro', { nombre: '<', elemento: 'agua', invitado: true }, '', '2'); assert.equal(ult.status, 429); assert.equal((await post('registro', { nombre: '<', elemento: 'agua', invitado: true }, '', '3')).status, 400); // el tope es por persona
  for (let i = 0; i < 3; i++) assert.equal((await post('registro', { nombre: 'Rápido ' + i, elemento: 'agua', invitado: true }, '', '4')).status, 200); assert.equal((await post('registro', { nombre: 'Rápido 3', elemento: 'agua', invitado: true }, '', '4')).status, 429, 'tres invitados por hora y por IP');
  const s = m.j.uno("SELECT vence FROM sesiones s JOIN ludus l ON l.id = s.ludus_id WHERE l.nombre = 'Rápido 0'").vence; assert.ok(s - m.t < 2.1 * 864e5, 'la sesión de invitado dura dos días');
});

test('nadie pelea en el Coliseo sin aceptar: ni quien recién llega ni cuando no hay suplentes', () => {
  const m = mundo(); m.t += 5 * DIA; for (let i = 0; i < 6; i++) m.j.latido(); // sábado
  const ids = []; for (let i = 0; i < 6; i++) ids.push(m.j.registrar('Tarde ' + i, 'x', 'agua'));
  for (const p of m.j.todos("SELECT * FROM peleas WHERE tipo = 'coliseo' AND estado = 'pendiente'")) for (const k of ['a', 'b']) if (ids.includes(p[k])) assert.equal(p['acepta_' + k], 0);
  const n = mundo(); n.j.hacer("UPDATE ludus SET clave = 'x'"); pasar(n, 7); // todos personas, nadie acepta
  const c = n.j.todos("SELECT estado FROM peleas WHERE tipo = 'coliseo'"); assert.ok(c.length); assert.ok(c.every(p => p.estado === 'cancelada')); assert.equal(n.j.uno('SELECT COUNT(*) n FROM gladiadores WHERE muerto = 1').n, 0);
  m.j.cerrar(); n.j.cerrar();
});

test('el servidor apagado un lunes no pierde fechas de liga', () => {
  const m = mundo(), id = m.j.registrar('Los Dormidos', 'x', 'agua'); pasar(m, 6); m.t += 4 * DIA; m.j.latido(); // domingo 10 a jueves 14
  const ps = m.j.todos("SELECT estado, fecha FROM peleas WHERE tipo = 'liga' AND serie IS NULL AND semana = '2027-01-11' AND (a = ? OR b = ?) ORDER BY fecha", id, id);
  assert.deepEqual(ps.map(p => p.estado), [...Array(6).fill('terminada'), ...Array(4).fill('pendiente')]); m.j.cerrar();
});

test('los novatos nunca arrancan en primera: si la división se llena, se abre otra', () => {
  const m = mundo(), ds = []; for (let i = 0; i < 14; i++) { const id = m.j.registrar('Nuevo ' + i, 'x', 'agua'); ds.push(m.j.uno('SELECT division d FROM ludus WHERE id = ?', id).d); }
  assert.deepEqual(ds, [2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4]);
  const id = m.j.uno("SELECT id FROM ludus WHERE nombre = 'Nuevo 0'").id; m.j.liberar(id); assert.ok(m.j.todos('SELECT clase FROM gladiadores WHERE ludus_id = ?', id).every(g => g.clase.startsWith('novato')), 'el reemplazo está a la altura');
  pasar(m, 9); m.j.cerrar();
});

test('cada uno recibe solo lo que le dejó su pelea, y al volver ve qué pasó y qué cambió', () => {
  // Un mundo donde a alguno lo lastimaron poco: el herido no entrena esa noche.
  let m, a, sano; for (let i = 0; i < 40 && !sano; i++) {
    m?.j.cerrar(); m = mundo(); a = m.j.registrar('Los Unos', 'x', 'agua'); m.j.registrar('Los Otros', 'x', 'aire'); assert.equal(m.j.estado(a).anoche, null);
    for (const g of m.j.estado(a).gladiadores) m.j.hacer('UPDATE gladiadores SET agilidad = 9, entrena = ? WHERE id = ?', 'agilidad', g.id);
    pasar(m, 1); const e = m.j.estado(a); sano = e.gladiadores.some(g => !g.baja_hasta) && e.anoche.duelos.length && e.liga.some(q => q.formato === 'uno' && q.mio && !q.resumen?.ausente);
  } assert.ok(sano, 'alguno llega sano a la noche');
  const e = m.j.estado(a), p = e.anoche; assert.equal(p.fecha, '2027-01-04'); assert.equal([p.a, p.b][p.mio.lado], a); assert.equal(e.novedades.find(n => / en la liga/.test(n.texto)).monto, p.mio.plata, 'cuenta lo que cobró'); assert.ok(p.mio.puntos > 0);
  assert.ok(p.cambios.some(t => /subió a agilidad 2/.test(t)), 'avisa lo que subió de noche'); assert.ok(!p.cambios.some(t => /Abriste/.test(t)));
  assert.ok(!JSON.stringify(e).includes('saldo')); for (const q of e.liga) assert.equal(!!q.mio, q.estado === 'terminada' && [q.a, q.b].includes(a));
  assert.equal(p.formato, 'duelos', 'lo último fue la tarde'); const u = e.liga.find(q => q.formato === 'uno' && q.mio && !q.resumen?.ausente); assert.ok(!JSON.stringify(m.j.repeticion(u.id)).includes('"mio"')); assert.equal(m.j.repeticion(u.id, a).pelea.mio.plata, u.mio.plata);
  assert.equal(m.j.repeticion(u.id).pelea.resumen.consejos.length, 2);
  m.j.liberar(a); let c, i = 0; do c = m.j.registrar('Heredero ' + i++, 'x', 'agua'); while (c !== a && i < 20); assert.equal(c, a); assert.equal(m.j.estado(a).anoche, null, 'quien llega no hereda la pelea de otro'); m.j.cerrar();
});

test('la práctica es pareja, usa las reglas de siempre y no cambia nada', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), b = m.j.registrar('Los Otros', 'x', 'aire'), g = m.j.estado(a).gladiadores[0], foto = () => JSON.stringify(['gladiadores', 'ludus', 'novedades', 'peleas'].map(t => m.j.todos('SELECT * FROM ' + t))); let antes;
  const total = f => f.n.fuerza + f.n.agilidad + f.n.resistencia; let gana = 0;
  for (let i = 0; i < 300; i++) { if (i % 10 === 0) { const v = nuevoNovato('agua'); m.j.hacer('UPDATE gladiadores SET fuerza = ?, agilidad = ?, resistencia = ? WHERE id = ?', v.fuerza, v.agilidad, v.resistencia, g.id); antes = foto(); } /* otro perfil: si no, mide el que tocó */ const [x, y] = m.j.practica(a, g.id); assert.equal(x.nombre, g.nombre); assert.equal(total(x), total(y)); assert.equal(x.n.maestria, y.n.maestria); gana += simular(x, y, i * 7919 + 1).fin.ganador === 0; }
  assert.ok(gana > 100 && gana < 200, `gana ${gana} de 300`); assert.equal(foto(), antes); assert.throws(() => m.j.practica(b, g.id));
  m.j.hacer("UPDATE gladiadores SET clase = 'pulpo', maestria = ?, fuerza = ?, agilidad = ? WHERE id = ?", puntosDe(6), puntosDe(5), puntosDe(6), g.id); const [x, y] = m.j.practica(a, g.id); assert.equal(total(x), total(y)); assert.ok(!CLASES[y.clase].novato && Object.keys(y.elige).length);
  m.j.cerrar();
});

test('si ninguno tiene gladiador, nadie gana ni cobra; si están todos heridos, sale el menos lastimado con la herida encima', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), p0 = m.j.estado(a).liga.find(x => x.formato === 'uno' && (x.a === a || x.b === a)); m.j.hacer('UPDATE gladiadores SET muerto = 1 WHERE ludus_id IN (?, ?)', p0.a, p0.b); m.t = p0.inicio + 61000; m.j.latido();
  const p = m.j.estado(a).liga.find(x => x.id === p0.id); assert.equal(p.ganador, null); assert.equal(p.mio.plata, 0); assert.ok(m.j.estado(a).novedades.some(n => /no se hizo/.test(n.texto))); m.j.cerrar();
  const n = mundo(), b = n.j.registrar('Los Rotos', 'x', 'aire'), q0 = n.j.estado(b).liga.find(x => x.formato === 'uno' && (x.a === b || x.b === b)), lado = q0.a === b ? 'ficha_a' : 'ficha_b';
  n.j.hacer("UPDATE gladiadores SET baja_hasta = '2027-01-05' WHERE ludus_id = ?", b); const leve = n.j.estado(b).gladiadores[0].id; n.j.hacer("UPDATE gladiadores SET baja_hasta = '2027-01-04' WHERE id = ?", leve);
  n.t = q0.inicio + 61000; n.j.latido(); const q = n.j.uno('SELECT * FROM peleas WHERE id = ?', q0.id), f = JSON.parse(q[lado]);
  assert.equal(q.estado, 'terminada'); assert.notEqual(q.ganador, null, 'la pelea se hizo'); assert.equal(f.id, leve, 'salió el menos lastimado'); assert.deepEqual(f.arrastra.puntos, 1, 'con su herida encima'); n.j.cerrar();
});

test('los minijuegos premian al que juega bien y se ponen más difíciles', () => {
  const agil = (R, k = 1) => R.cosas.flatMap((c, i) => c.piedra || i % k ? [] : [[c.t + R.vuelo / 2, i]]), toques = (n, d) => Array.from({ length: n }, (_, i) => i * d / n);
  for (const n of [1, 4, 7, 10]) {
    let R = reto('agilidad', n, 9); assert.equal(nota(R, agil(R)), 100); assert.ok(nota(R, R.cosas.map((c, i) => [c.t + 0.5, i])) < 100 || n < 4, 'las piedras restan'); assert.equal(nota(R, R.cosas.map((_, i) => [0, i])), 0, 'antes de tiempo no vale');
    R = reto('maestria', n, 9); assert.equal(nota(R, R.golpes), 100); assert.ok(nota(R, toques(120, R.dura)) < 30, 'tocar sin parar no sirve'); assert.equal(nota(R, []), 0);
    R = reto('fuerza', n, 9); assert.equal(nota(R, toques(R.meta, 6)), 100); assert.ok(nota(R, toques(12, 6)) < 60); assert.ok(nota(R, Array(200).fill(1)) < 10, 'un toque por vez');
    R = reto('resistencia', n, 9); const e = { y: 0.45, v: 0 }, M = []; let u = -1; for (let i = 0; i < 600; i++) { const t = i / 60, q = e.y < franjaEn(R, t) - 0.03 && t - u > 0.13; if (q) { u = t; M.push(t); } pasoRoca(R, e, q); } assert.ok(nota(R, M) > 90); assert.ok(nota(R, []) < 40);
  }
  assert.ok(reto('fuerza', 10, 1).meta > reto('fuerza', 1, 1).meta); assert.ok(reto('maestria', 10, 1).margen < reto('maestria', 1, 1).margen); const T = reto('agilidad', 10, 1, true); assert.equal(nota(T, agil(T)), 70);
  for (const mal of [[null], ['x'], [NaN, Infinity, -5], [[1, 99], [1, '__proto__']], [{}]]) for (const a of ['fuerza', 'agilidad', 'resistencia', 'maestria']) assert.ok(nota(reto(a, 3, 1), mal) >= 0);
});

test('el ejercicio lo puntúa el servidor, una vez por día, y mejora el entrenamiento de la noche', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), b = m.j.registrar('Los Otros', 'x', 'aire'), A = m.j.acciones, [g, h] = m.j.estado(a).gladiadores, ver = id => m.j.estado(a).gladiadores.find(x => x.id === id), real = Date.now; let ya = 5e12; Date.now = () => ya;
  try {
    for (const x of [g, h]) A.gladiador(a, { id: x.id, entrena: 'fuerza' }); assert.throws(() => m.j.pedirReto(b, g.id)); assert.throws(() => A.entreno(a, { id: g.id, marcas: [] }), /venció/);
    const { area, nivel, semilla } = m.j.pedirReto(a, g.id), R = reto(area, nivel, semilla), marcas = Array.from({ length: R.meta }, (_, i) => i * 6 / R.meta); assert.equal(m.j.pedirReto(a, g.id).semilla, semilla, 'salir y volver no lo cambia');
    assert.throws(() => A.entreno(a, { id: g.id, marcas }), /Todavía no/); ya += 7000; assert.throws(() => A.entreno(b, { id: g.id, marcas })); assert.throws(() => A.entreno(a, { id: g.id, marcas: 'x' })); A.entreno(a, { id: g.id, marcas });
    assert.equal(ver(g.id).marcaHoy, 100); assert.ok(Math.abs(ver(g.id).suma / ver(h.id).suma - 1.3) < 1e-9); assert.throws(() => m.j.pedirReto(a, g.id), /ya hizo/);
    const f0 = [g, h].map(x => ver(x.id).fuerza); pasar(m, 1); const s = [g, h].map((x, i) => ver(x.id).fuerza - f0[i]); if (s[0] && s[1]) assert.ok(Math.abs(s[0] / s[1] - 1.3) < 1e-9);
    A.gladiador(a, { id: g.id, entrena: 'agilidad' }); assert.equal(ver(g.id).marcaHoy, 0, 'vale solo para lo que se practicó'); A.gladiador(a, { id: g.id, entrena: 'fuerza' }); assert.equal(ver(g.id).marcaHoy, 100); pasar(m, 2); assert.equal(ver(g.id).marcaHoy, 0, 'vence');
  } finally { Date.now = real; } m.j.cerrar();
});

test('entrenar fuerte rinde más y a veces lastima; no hay energía que gastar', () => {
  const base = () => ({ ...nuevoNovato('agua'), entrena: 'fuerza', energia: 90, moral: 50, maestrias: {} }), va = (o, dado) => { const g = { ...base(), fuerza: 0, ...o }, mal = entrenarUnDia(g, [], true, { fuerza: 1 }, false, '', dado); return [g.fuerza, g.energia, mal]; };
  const [n, f] = ['normal', 'fuerte'].map(ritmo => va({ ritmo }, 0.5)); assert.ok(n[0] < f[0]); assert.equal(n[1], 100); assert.equal(f[1], 100, 'siempre llega entero'); assert.ok(!n[2] && !f[2]);
  const mal = va({ ritmo: 'fuerte' }, REGLAS.entrenar.riesgo / 2); assert.ok(mal[2]); assert.equal(mal[0], 0); assert.ok(!va({ ritmo: 'normal' }, 0)[2], 'el normal nunca lastima');
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), g = m.j.estado(a).gladiadores[0]; assert.throws(() => m.j.acciones.gladiador(a, { id: g.id, ritmo: 'constructor' })); assert.throws(() => m.j.acciones.gladiador(a, { id: g.id, entrena: 'descanso' }), /no existe/); m.j.acciones.gladiador(a, { id: g.id, ritmo: 'fuerte' }); assert.equal(m.j.estado(a).gladiadores[0].ritmo, 'fuerte'); m.j.cerrar();
});

test('el juez: la trampa vista no cuenta, la primera es amarilla y la segunda saca del estadio a quien la hizo', () => {
  const m = mundo({ previa: 1000 }), a = m.j.registrar('Los Tramposos', 'x', 'aire'), c = m.j.registrar('Los de Afuera', 'x', 'agua'), p = m.j.estado(a).liga.find(x => (x.a === a || x.b === a) && x.a !== c && x.b !== c), lado = p.a === a ? 0 : 1;
  assert.equal(p.juez, 'caracol', 'el juez se ve antes de la pelea'); assert.equal(m.j.estado(a).liga.find(x => x.id === p.id).juez, p.juez, 'y no cambia');
  m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea'; for (let i = 0; i < 40; i++) avanzar(v.s);
  const mira = () => { v.s.ojo.est = 'mira'; v.s.ojo.t = 5; };
  {
    m.j.acciones.manual(a, { id: p.id, valor: true }); assert.equal(v.s.g[lado].manual, true);
    v.s.ojo.est = 'espalda'; v.s.ojo.t = 5; assert.deepEqual(m.j.acciones.publico(c, { id: p.id, tipo: 'silla', bando: lado }), {}, 'de espaldas no ve'); v.ultima.clear(); v.s.g[lado].listo.silla = 0;
    mira(); assert.deepEqual(m.j.acciones.publico(a, { id: p.id, tipo: 'silla', bando: lado }), { tarjeta: 'amarilla' }); assert.equal(v.s.proy.at(-1).acierto, false, 'la silla vista no pega');
    assert.deepEqual(m.j.acciones.publico(c, { id: p.id, tipo: 'silla', bando: 1 - lado }), { tarjeta: 'amarilla' }, 'cada uno con sus tarjetas');
    v.ultima.clear(); v.s.g[lado].listo.silla = 0; mira();
    assert.deepEqual(m.j.acciones.publico(a, { id: p.id, tipo: 'silla', bando: lado }), { tarjeta: 'roja' });
    assert.equal(v.s.g[lado].manual, false, 'su gladiador sigue solo'); assert.ok(v.publico.some(e => e.t === 'tarjeta' && e.tarjeta === 'roja'));
    assert.throws(() => m.j.acciones.publico(a, { id: p.id, tipo: 'alentar', bando: lado }), /estadio/); assert.throws(() => m.j.acciones.manual(a, { id: p.id, valor: true }), /estadio/); assert.throws(() => m.j.acciones.habilidad(a, { id: p.id, hab: 'x' }), /estadio/);
    v.ultima.clear(); assert.deepEqual(m.j.acciones.publico(c, { id: p.id, tipo: 'alentar', bando: 1 - lado }), {}, 'alentar no es trampa');
  }
  m.j.cerrar();
});

const siguiente = m => { m.t += DIA; m.j.latido(); }, pone = (m, a, tipo, ids, bestia = null) => { m.j.hacer('DELETE FROM sucesos WHERE ludus_id = ?', a); m.j.hacer('INSERT INTO sucesos (ludus_id, fecha, tipo, quienes, bestia) VALUES (?,?,?,?,?)', a, m.j.hoy(), tipo, JSON.stringify(ids), bestia); };
test('lo que pasa en la pelea le queda al gladiador: récord, maestría y, en el Coliseo, la muerte (sin cansancio)', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), g0 = m.j.estado(a).gladiadores, p = m.j.estado(a).liga.find(x => x.a === a || x.b === a); m.t = p.inicio + 61000; m.j.latido();
  const g1 = m.j.estado(a).gladiadores, i = g1.findIndex(g => g.victorias + g.derrotas === 1); assert.ok(i >= 0, 'quedó en el récord'); assert.equal(g1[i].energia, 100, 'pelear no cansa'); assert.ok(g1[i].maestria > g0[i].maestria); m.j.cerrar();
  const n = mundo(); let murio = 0; for (let k = 0; k < 12 && !murio; k++) { for (let d = 0; d < 7; d++) { curar(n); pasar(n, 1); } for (const x of n.j.todos("SELECT * FROM peleas WHERE tipo = 'coliseo' AND estado = 'terminada' AND ficha_a IS NOT NULL")) JSON.parse(x.resumen).saldo.forEach((y, i) => { if (y.murio) { murio++; const gs = [].concat(JSON.parse(i ? x.ficha_b : x.ficha_a)).map(f => n.j.uno('SELECT muerto FROM gladiadores WHERE id = ?', f.id)); assert.ok(gs.some(g => !g || g.muerto === 1), 'quedó muerto'); /* con los cuatro a la vez, la ficha es de dos */ } }); } assert.ok(murio > 0, 'en el Coliseo se puede morir'); n.j.cerrar();
});
test('al volver después de los duelos, la serie trae todo lo que muestra la pantalla', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'); const q = m.j.estado(a).liga.find(x => x.formato === 'duelos' && (x.a === a || x.b === a)); m.t = q.inicio - 1000; m.j.latido(); curar(m); m.t = LUN + DIA; m.j.latido(); const p = m.j.estado(a).anoche; assert.equal(p.formato, 'duelos'); assert.deepEqual(p.glad, [null, null]); assert.ok(p.duelos.length >= 2); assert.ok(p.duelos[0].glad[p.mio.lado].nombre); m.j.cerrar();
});
test('el suceso del día: uno por día, distinto, y sin castigo por no elegir', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'); assert.equal(m.j.estado(a).suceso, null, 'el primer día no hay'); assert.throws(() => m.j.acciones.suceso(a, { opcion: 0 }));
  const vistos = []; for (let i = 0; i < 14; i++) { siguiente(m); curar(m); const e = m.j.estado(a), s = e.suceso; if (!s) continue; assert.deepEqual(m.j.estado(a).suceso, s, 'recargar no lo cambia'); assert.equal(s.opciones.length, 2); vistos.push(s.titulo); }
  assert.ok(vistos.length >= 12); for (let i = 0; i < vistos.length; i++) assert.ok(!vistos.slice(i + 1, i + 6).includes(vistos[i]), 'no se repite seguido');
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM sucesos s JOIN ludus l ON l.id = s.ludus_id WHERE l.clave IS NULL").n, 0); m.j.cerrar();
});
test('elegir en un suceso cobra lo que dice, una sola vez, y no deja si no alcanza', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), A = m.j.acciones; siguiente(m); const [g, h] = m.j.estado(a).gladiadores, ver = id => m.j.estado(a).gladiadores.find(x => x.id === id), plata = () => m.j.estado(a).ludus.dinero;
  const sano = o => m.j.hacer("UPDATE gladiadores SET energia = ?, moral = 50, baja_hasta = '' WHERE ludus_id = ?", o ?? 90, a);
  sano(); pone(m, a, 'campeon', [g.id]); const d0 = plata(), m0 = ver(g.id).maestria; for (const opcion of [2, -1, '0', null, undefined, '__proto__']) assert.throws(() => A.suceso(a, { opcion })); A.suceso(a, { opcion: 0 });
  assert.equal(ver(g.id).maestria - m0, 12); assert.equal(ver(g.id).moral, 35, 'lo exige: baja la moral'); assert.equal(plata(), d0); assert.throws(() => A.suceso(a, { opcion: 1 }), /Ya lo decidiste/); assert.equal(m.j.estado(a).suceso.elegida, 0);
  sano(); pone(m, a, 'campeon', [g.id]); assert.equal(m.j.estado(a).suceso.opciones[0].traba, '', 'nadie está cansado: no hay energía'); m.j.hacer('UPDATE ludus SET dinero = 10 WHERE id = ?', a); assert.throws(() => A.suceso(a, { opcion: 1 }), /faltan 70/);
  m.j.hacer('UPDATE ludus SET dinero = 500 WHERE id = ?', a); const hoy = m.j.hoy(); m.j.hacer('UPDATE gladiadores SET baja_hasta = ? WHERE id = ?', hoy, g.id); pone(m, a, 'curandera', [g.id]); A.suceso(a, { opcion: 0 }); assert.ok(ver(g.id).sano); assert.equal(plata(), 350);
  sano(); pone(m, a, 'visita', [g.id], 'toro'); const t0 = ver(g.id).maestrias.toro ?? 0; A.suceso(a, { opcion: 0 }); assert.equal(ver(g.id).maestrias.toro - t0, 15);
  pone(m, a, 'campeon', [g.id]); m.j.hacer('UPDATE gladiadores SET baja_hasta = ? WHERE id = ?', hoy, g.id); assert.equal(m.j.estado(a).suceso, null, 'si se lastimó, ya no corre'); assert.throws(() => A.suceso(a, { opcion: 0 }));
  sano(); pone(m, a, 'campeon', [g.id]); const se = m.j.estado(a).liga.find(p => p.formato === 'duelos' && p.estado === 'pendiente' && (p.a === a || p.b === a)).id; m.j.hacer("UPDATE peleas SET estado = 'serie' WHERE id = ?", se); assert.throws(() => A.suceso(a, { opcion: 0 }), /peleando/, 'en medio de los duelos no se decide'); m.j.hacer("UPDATE peleas SET estado = 'pendiente' WHERE id = ?", se);
  let bien = 0, mal = 0; for (let i = 0; i < 200; i++) { sano(); pone(m, a, 'acrobatas', [g.id]); A.suceso(a, { opcion: 0 }); ver(g.id).sano ? bien++ : mal++; assert.ok(ver(h.id).sano); } assert.ok(bien > 135 && mal > 15, `${bien} y ${mal}`); m.j.cerrar();
});

test('duelos con final: titulares, suplentes y, si quedan uno a uno, final con lo que arrastran', () => {
  const m = mundo(); for (let i = 0; i < 12; i++) { m.t = LUN + i * DIA + 9 * 36e5; m.j.latido(); curar(m); m.t = LUN + (i + 1) * DIA; m.j.latido(); curar(m); } let finales = 0, conDano = 0, directas = 0;
  for (const s of m.j.todos("SELECT * FROM peleas WHERE formato = 'duelos' AND estado = 'terminada' AND ganador IS NOT NULL")) {
    const ds = m.j.todos('SELECT * FROM peleas WHERE serie = ? ORDER BY orden', s.id); assert.ok(ds.length >= 1 && ds.length <= 3); assert.ok(ds.every(d => d.estado === 'terminada' && d.formato === 'duelo'));
    if (ds.length === 3) {
      finales++; assert.notEqual(ds[0].ganador, ds[1].ganador, 'hay final solo si ganó uno cada uno'); assert.equal(s.ganador, ds[2].ganador);
      const [fa, fb] = [ds[2].ficha_a, ds[2].ficha_b].map(JSON.parse), gan = d => d.ganador ? d.gl_b : d.gl_a; assert.deepEqual([fa.id, fb.id].sort(), [gan(ds[0]), gan(ds[1])].sort(), 'la final es entre los ganadores');
      if (fa.arrastra?.puntos || fb.arrastra?.puntos) conDano++;
    } else if (ds.length === 2 && !ds.some(d => JSON.parse(d.resumen).ausente)) { directas++; assert.equal(ds[0].ganador, ds[1].ganador); assert.equal(s.ganador, ds[0].ganador); }
    assert.notEqual(ds[0].gl_a, ds[1]?.gl_a, 'pelean los dos de cada ludus');
  }
  assert.ok(finales > 3 && directas > 3, `finales ${finales}, directas ${directas}`); assert.ok(conDano > 0, 'alguno llega lastimado a la final'); m.j.cerrar();
});

test('la final arranca con las heridas que trae, y la repetición sale igual', () => {
  const a = { nombre: 'A', clase: 'toro', tactica: 'mover', fuerza: 50, agilidad: 50, resistencia: 50, maestria: 60, maestrias: {}, elige: {}, n: { fuerza: 5, agilidad: 5, resistencia: 5, maestria: 6 } }, b = { ...a, nombre: 'B', clase: 'halcon' };
  const s = simular({ ...a, arrastra: { puntos: 2, heridas: [{ zona: 'pierna', grave: true }] } }, b, 7); assert.ok(s.g[0].puntos >= 2); assert.equal(s.g[0].heridas[0].zona, 'pierna');
  assert.deepEqual(simular({ ...a, arrastra: { puntos: 2, heridas: [{ zona: 'pierna', grave: true }] } }, b, 7).fin, s.fin);
  assert.ok(simular({ ...a, arrastra: { puntos: 99, heridas: [] } }, b, 7).historia.length >= 0, 'nunca arranca vencido');
});

test('con un solo gladiador, el segundo duelo es del rival y el que queda tiene que ganar la final', () => {
  const m = mundo(), a = m.j.registrar('Los Solos', 'x', 'agua'), [g1, g2] = m.j.estado(a).gladiadores; m.j.hacer('UPDATE gladiadores SET muerto = 1 WHERE id = ?', g2.id);
  const s = m.j.estado(a).liga.find(p => p.formato === 'duelos' && (p.a === a || p.b === a)), lado = s.a === a ? 0 : 1; m.t = s.inicio - 1000; m.j.latido(); curar(m, g2.id); m.t = s.inicio + 61000; m.j.latido(); m.t = s.inicio + 10 * 60000; m.j.latido(); // la final, si hay, es a los 5 minutos
  const ds = m.j.todos('SELECT * FROM peleas WHERE serie = ? ORDER BY orden', s.id); assert.equal(JSON.parse(ds[1].resumen).ausente, true); assert.equal(ds[1].ganador, 1 - lado);
  assert.equal(ds[0][lado ? 'gl_b' : 'gl_a'], g1.id); if (ds[0].ganador === lado) { assert.equal(ds.length, 3); assert.equal(JSON.parse(ds[2][lado ? 'ficha_b' : 'ficha_a']).id, g1.id); } else assert.equal(ds.length, 2);
  m.j.cerrar();
});

test('la serie en vivo: los duelos salen de a uno, y el Coliseo se acepta para todo el día', () => {
  const m = mundo({ previa: 0 }), a = m.j.registrar('Los Vivos', 'x', 'tierra'), s = m.j.estado(a).liga.find(p => p.formato === 'duelos');
  m.t = s.inicio - 1000; m.j.latido(); curar(m); m.t = s.inicio + 500; m.j.latido(); assert.equal(m.j.uno('SELECT estado FROM peleas WHERE id = ?', s.id).estado, 'serie'); m.j.latido();
  const d1 = m.j.uno('SELECT * FROM peleas WHERE serie = ? AND orden = 1', s.id); assert.ok(m.j.vivas.has(d1.id), 'el primer duelo está en vivo'); assert.equal(m.j.uno('SELECT estado FROM peleas WHERE serie = ? AND orden = 2', s.id).estado, 'pendiente');
  assert.ok(m.j.cartelera().vivo.some(p => p.id === d1.id && p.formato === 'duelo')); m.j.cerrar();
  const n = mundo(); pasar(n, 4); const c = n.j.todos("SELECT * FROM peleas WHERE tipo = 'coliseo' AND serie IS NULL"); assert.equal(c.length, 12); assert.equal(c.filter(p => p.formato === 'duelos').length, 4, 'sábado a la tarde'); assert.equal(c.filter(p => p.formato === 'cuatro').length, 2, 'domingo a la tarde');
  n.j.hacer("UPDATE ludus SET clave = 'x' WHERE id = ?", c[0].a); n.j.hacer("UPDATE peleas SET acepta_a = 0 WHERE tipo = 'coliseo' AND a = ?", c[0].a);
  n.j.acciones.invitacion(c[0].a, { id: c[0].id, acepta: true }); assert.ok(n.j.todos("SELECT acepta_a FROM peleas WHERE tipo = 'coliseo' AND a = ? AND fecha = ?", c[0].a, c[0].fecha).every(p => p.acepta_a === 1), 'aceptar una acepta las dos'); n.j.cerrar();
});

test('el monitor cuenta bots y jugadores, y no muestra nada privado', () => {
  const m = mundo(), a = m.j.registrar('Los Mirados', 'secreta', 'aire'); pasar(m, 1); const x = m.j.monitor();
  assert.equal(x.jugadores, 1); assert.equal(x.bots, 11); assert.equal(x.divisiones.length, 2); assert.ok(x.peleas.length > 0); assert.ok(Object.keys(x.clases).length > 0);
  const t = JSON.stringify(x); assert.ok(!t.includes('secreta')); assert.ok(!/"dinero"|"clave"|"semilla"/.test(t)); m.j.cerrar();
});

test('la página del monitor pide la clave y muestra bots, jugadores y duelos', async cx => {
  const m = mundo(), srv = crearServidor(m.j, { monitor: 'una-clave-bien-larga' }), sin = crearServidor(m.j); cx.after(() => { for (const s of [srv, sin]) { s.closeAllConnections(); s.close(); } m.j.cerrar(); });
  m.j.registrar('Los Vistos', 'otra-clave', 'agua'); pasar(m, 1); await new Promise(r => srv.listen(0, r)); await new Promise(r => sin.listen(0, r));
  const U = `http://localhost:${srv.address().port}`; assert.equal((await fetch(U + '/monitor')).status, 404); assert.equal((await fetch(U + '/monitor?clave=mal')).status, 404);
  assert.equal((await fetch(`http://localhost:${sin.address().port}/monitor?clave=`)).status, 404, 'sin clave configurada no existe');
  const e = await fetch(U + '/monitor?clave=una-clave-bien-larga', { redirect: 'manual' }); assert.equal(e.status, 303, 'la clave sale de la dirección'); assert.equal(e.headers.get('location'), '/monitor');
  assert.equal((await fetch(U + '/monitor', { headers: { cookie: 'monitor=' + 'a'.repeat(64) } })).status, 404, 'una galleta inventada no entra');
  const r = await fetch(U + '/monitor', { headers: { cookie: e.headers.get('set-cookie').split(';')[0] } }), t = await r.text(); assert.equal(r.status, 200); assert.match(t, /Los Vistos/); assert.match(t, /jugador/); assert.match(t, /liga, duelos/); assert.ok(!t.includes('otra-clave'));
});

test('los cuatro a la vez: dos duelos en la arena, el que gana ayuda, y si queda uno de cada lado se cruzan', () => {
  const g = (clase, id, t) => ({ id, nombre: clase + id, clase, tactica: t, fuerza: 50, agilidad: 50, resistencia: 50, maestria: 50, maestrias: {}, elige: {}, n: { fuerza: 5, agilidad: 5, resistencia: 5, maestria: 5 } });
  let finales = 0, ayudas = 0; const gana = [0, 0];
  for (let i = 0; i < 300; i++) {
    const T = ['mover', 'atacar', 'contra'].filter(t => t in TACTICAS), a = [g('toro', 1, T[i % 3]), g('halcon', 2, T[(i >> 1) % 3])], b = [g('pulpo', 3, T[(i >> 2) % 3]), g('tatu', 4, T[(i >> 3) % 3])], s = simular(a, b, i * 31 + 7);
    gana[s.fin.ganador]++; if (s.peleas[2]) finales++; if (Object.keys(s.ayudo).length) ayudas++;
    assert.ok(s.real <= CONFIG.cuatroMax + 1); const f = foto(s); assert.equal(f.g.length, 4); assert.ok(f.g.every(x => Math.sqrt(x.x * x.x + x.y * x.y) < 6.8), 'todos adentro de la arena');
    assert.ok(f.g.filter(x => x.bando === s.fin.ganador).some(x => !x.fuera), 'el que gana tiene a alguien en pie');
    if (i < 20) assert.equal(JSON.stringify(simular(a, b, i * 31 + 7).fin), JSON.stringify(s.fin), 'misma semilla, misma pelea');
  }
  assert.ok(ayudas > 250, 'casi siempre alguien termina ayudando'); assert.ok(finales > 20 && finales < 200, `finales ${finales}`); assert.ok(gana[0] > 60 && gana[1] > 60, `ganan ${gana}`);
});

test('el domingo a la tarde el Coliseo pelea con los cuatro a la vez, y se repite igual', () => {
  const m = mundo(); for (let d = 0; d < 7; d++) { curar(m); pasar(m, 1); } const ps = m.j.todos("SELECT * FROM peleas WHERE formato = 'cuatro' AND estado = 'terminada'"); assert.ok(ps.length >= 1, 'sanos al empezar el día: el domingo a la tarde va con los cuatro, salvo que la pelea de las 12 deje a alguno herido');
  for (const p of ps) { const [a, b] = [p.ficha_a, p.ficha_b].map(JSON.parse); assert.equal(a.length, 2); assert.equal(b.length, 2); const r = m.j.repeticion(p.id); assert.equal(simular(r.a, r.b, r.semilla, r.acciones, r.juez).fin.ganador, p.ganador); assert.match(r.pelea.glad[0].nombre, / y /); }
  const v = m.j.todos("SELECT * FROM peleas WHERE tipo = 'coliseo' AND formato = 'duelos' AND fecha = '2027-01-10'"); for (const p of v) assert.ok(m.j.uno('SELECT COUNT(*) n FROM peleas WHERE serie = ?', p.id).n >= 1, 'si a alguno le faltaba un sano, fue con duelos');
  m.j.cerrar();
});

test('heridas por golpes: con uno no pasa nada; desde el segundo, baja y un nivel menos por golpe hasta curarse', () => {
  assert.equal(diasDeHerida(0), 0); assert.equal(diasDeHerida(1), 0); assert.equal(diasDeHerida(3), 2); assert.equal(diasDeHerida(4), 3);
  const g = { ...nuevoNovato('agua'), id: 1, nombre: 'x', fuerza: 60, maestrias: {}, elige: {}, secuela: { fuerza: 2 }, baja_hasta: '2027-01-05' }, sano = niveles(g).fuerza;
  assert.equal(ficha(g, '2027-01-05').n.fuerza, Math.max(1, sano - 2), 'herido: pelea con menos fuerza'); assert.equal(ficha(g, '2027-01-06').n.fuerza, sano, 'curado: vuelve lo que perdió');
  const m = mundo(), a = m.j.registrar('Los Golpeados', 'x', 'agua'); pasar(m, 6); const gs = m.j.todos('SELECT secuela, baja_hasta FROM gladiadores WHERE muerto = 0 AND ludus_id IS NOT NULL');
  for (const x of gs) { const s = Object.values(JSON.parse(x.secuela)).reduce((p, q) => p + q, 0); if (s) assert.ok(x.baja_hasta, 'el que pierde niveles queda herido'); }
  assert.ok(gs.some(x => x.secuela !== '{}'), 'en seis días alguno perdió niveles');
  assert.ok(m.j.todos("SELECT resumen FROM peleas WHERE estado = 'terminada' AND resumen IS NOT NULL").some(p => JSON.parse(p.resumen).saldo?.some(x => x.herido && x.pierde)), 'el resumen de la pelea avisa quién quedó herido y qué pierde'); m.j.cerrar();
});

test('jefe por la web, IP detrás del proxy y el invitado que se va no deja anotaciones', async cx => {
  const m = mundo(), srv = crearServidor(m.j, { ipReal: 'x-ip' }); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}`;
  const post = (r, o, cookie = '', ip = '1') => fetch(B + '/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'x-ip': ip }, body: JSON.stringify(o) });
  const r = await post('registro', { nombre: 'Los Jefeados', elemento: 'agua', invitado: true }), c = r.headers.get('set-cookie').split(';')[0], id = m.j.uno("SELECT id FROM ludus WHERE nombre = 'Los Jefeados'").id;
  for (const g of m.j.todos('SELECT id FROM gladiadores WHERE ludus_id = ?', id)) m.j.hacer('UPDATE gladiadores SET clase = ?, especie = ?, maestria = ? WHERE id = ?', 'pulpo', 'pulpo', puntosDe(9), g.id);
  assert.equal((await post('jefe', { entra: true }, c)).status, 200, 'anotarse al jefe no pide id');
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE tipo = 'jefe' AND estado = 'pendiente' AND a = ?", id).n, 1);
  assert.equal((await post('salir', {}, c)).status, 200); assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE tipo = 'jefe' AND a = ?", id).n, 0, 'al irse el invitado se borra su anotación');
  let ultimo; for (let i = 0; i < 21; i++) ultimo = await post('entrar', { nombre: 'x', clave: 'y' }, '', `inventada-${i}, 9.9.9.9`);
  assert.equal(ultimo.status, 429, 'cuenta la IP que pone el proxy, no las que manda el navegador');
});

test('la enfermería viene con el ludus: cura primero la leve y cada nivel suma una cama y va más rápido', () => {
  const M = ENFERMERIA.minutos; assert.deepEqual(ENFERMERIA.camas, [1, 2, 3]); assert.equal(M.leve[0], 30); assert.equal(M.grave[0], 60);
  for (const k of ['leve', 'grave']) assert.ok(M[k].every((x, i) => !i || x < M[k][i - 1]), `cada nivel cura más rápido la ${k}`);
  const t = turnosEnfermeria([{ id: 1, herida: 'grave', cura_desde: 0 }, { id: 2, herida: 'leve', cura_desde: 0 }], 1, 0);
  assert.deepEqual(t[2], { desde: 0, hasta: 30 * 60000 }, 'una cama: entra primero la leve'); assert.deepEqual(t[1], { desde: 30 * 60000, hasta: 90 * 60000 }, 'y la grave cuando se libera');
  assert.equal(turnosEnfermeria([{ id: 1, herida: 'grave', cura_desde: 0 }, { id: 2, herida: 'leve', cura_desde: 0 }], 2, 0)[1].hasta, 40 * 60000, 'nivel 2: dos camas a la vez');
  const m = mundo(), a = m.j.registrar('Los Vendados', 'x', 'aire'), e0 = m.j.estado(a), [g1, g2] = e0.gladiadores; assert.equal(e0.ludus.mejoras.enfermeria, 1); assert.equal(e0.ludus.enfermeria.camas, 1);
  m.j.hacer("UPDATE peleas SET estado = 'cancelada' WHERE estado = 'pendiente'"); const f = m.j.hoy(), mañana = new Date(Date.parse(f) + DIA).toISOString().slice(0, 10);
  m.j.hacer("UPDATE gladiadores SET baja_hasta = ?, herida = 'grave', secuela = ? WHERE id = ?", mañana, JSON.stringify({ fuerza: 1 }), g1.id); m.j.hacer("UPDATE gladiadores SET baja_hasta = ?, herida = 'leve' WHERE id = ?", f, g2.id);
  m.j.latido(); const sano = () => Object.fromEntries(m.j.estado(a).gladiadores.map(g => [g.id, g.sano])), e1 = m.j.estado(a).gladiadores.find(g => g.id === g1.id);
  assert.deepEqual(sano(), { [g1.id]: false, [g2.id]: false }); assert.equal(e1.cura.hasta - m.t, 90 * 60000, 'la grave sale en una hora y media: espera a la leve');
  m.t += 31 * 60000; m.j.latido(); assert.deepEqual(sano(), { [g1.id]: false, [g2.id]: true }, 'a la media hora sale la leve');
  assert.ok(m.j.estado(a).novedades.some(n => /salió curado/.test(n.texto)));
  m.t += 60 * 60000; m.j.latido(); assert.deepEqual(sano(), { [g1.id]: true, [g2.id]: true }, 'y después la grave');
  assert.deepEqual(JSON.parse(m.j.uno('SELECT secuela FROM gladiadores WHERE id = ?', g1.id).secuela), {}, 'curado, recupera lo que perdió');
  m.j.hacer('UPDATE ludus SET dinero = 9000 WHERE id = ?', a); m.j.acciones.mejorar(a, { mejora: 'enfermeria' }); assert.equal(m.j.estado(a).ludus.dinero, 4000, 'el nivel 2 cuesta 5000');
  m.j.hacer("UPDATE gladiadores SET baja_hasta = ?, herida = 'grave' WHERE ludus_id = ?", mañana, a); m.j.latido(); m.t += 41 * 60000; m.j.latido(); assert.deepEqual(sano(), { [g1.id]: true, [g2.id]: true }, 'nivel 2: dos graves a la vez, en 40 minutos');
  m.j.cerrar();
});

test('una herida de antes de la enfermería nueva, con un día de baja, se cura como leve', () => {
  const m = mundo(), a = m.j.registrar('Los Viejos', 'x', 'tierra'), [g] = m.j.estado(a).gladiadores; m.j.hacer("UPDATE peleas SET estado = 'cancelada' WHERE estado = 'pendiente'");
  const mañana = new Date(Date.parse(m.j.hoy()) + DIA).toISOString().slice(0, 10); m.j.hacer("UPDATE gladiadores SET baja_hasta = ?, herida = '' WHERE id = ?", mañana, g.id);
  m.j.latido(); const e = m.j.estado(a).gladiadores.find(x => x.id === g.id); assert.equal(e.herida, 'leve'); assert.equal(e.cura.hasta - m.t, 30 * 60000); m.j.cerrar();
});

test('la secuela de una herida vieja no vuelve con una lesión nueva', () => {
  const m = mundo(), a = m.j.registrar('Los Rengos', 'x', 'agua'), [g] = m.j.todos('SELECT * FROM gladiadores WHERE ludus_id = ?', a);
  m.j.hacer("UPDATE gladiadores SET secuela = ?, baja_hasta = '2027-01-01' WHERE id = ?", JSON.stringify({ fuerza: 2 }), g.id); m.j.hacer("UPDATE peleas SET estado = 'cancelada'"); pasar(m, 1); // sin peleas: que no se lastime de nuevo
  assert.deepEqual(JSON.parse(m.j.uno('SELECT secuela FROM gladiadores WHERE id = ?', g.id).secuela), {}, 'curado, al cerrar el día ya no debe nada');
});

test('equipo: todos arrancan con espada de hierro, comprar cambia la pieza y vende la anterior por la mitad', () => {
  const m = mundo(), a = m.j.registrar('Los Leones', 'x', 'agua'), g = m.j.estado(a).gladiadores[0], plata = () => m.j.estado(a).ludus.dinero, eq = () => m.j.estado(a).gladiadores[0].equipo; m.j.hacer('UPDATE ludus SET dinero = 3000 WHERE id = ?', a);
  assert.deepEqual(g.equipo, { arma: 'espadaHierro' });
  const sin = ficha({ ...g, equipo: {} }), con = ficha(g); assert.ok(con.fuerza > sin.fuerza, 'la espada suma fuerza en la pelea'); assert.deepEqual(con.n, sin.n, 'pero no a lo entrenado');
  const antes = plata(); m.j.acciones.equipar(a, { id: g.id, pieza: 'espadaBronce' }); assert.equal(plata(), antes - 600, 'la de hierro no costó nada');
  m.j.acciones.equipar(a, { id: g.id, pieza: 'espadaNorico' }); assert.equal(plata(), antes - 600 - 1800 + 300, 'la de bronce vuelve por la mitad');
  m.j.acciones.equipar(a, { id: g.id, pieza: 'parmaMadera' }); assert.deepEqual(eq(), { arma: 'espadaNorico', escudo: 'parmaMadera' });
  assert.ok(ficha({ ...g, equipo: eq() }).mods.parry > 0, 'el escudo chico ayuda a desviar');
  assert.throws(() => m.j.acciones.equipar(a, { id: g.id, pieza: 'parmaMadera' }), /Ya la tiene/); assert.throws(() => m.j.acciones.equipar(a, { id: g.id, pieza: 'cascoCuero' }), /no existe/);
  assert.throws(() => m.j.acciones.equipar(a, { id: g.id, pieza: 'mandobleBronce' }), /Hasta graduarse/, 'el novato usa espada'); assert.throws(() => m.j.acciones.equipar(a, { id: g.id, pieza: 'redCanamo' }), /No es para su arma/, 'la red va con tridente');
  assert.throws(() => m.j.acciones.sacarEquipo(a, { id: g.id, lugar: 'arma' }), /Sin arma/);
  const x = plata(); m.j.acciones.sacarEquipo(a, { id: g.id, lugar: 'escudo' }); assert.equal(plata(), x + 125); assert.ok(!eq().escudo);
  for (const lugar of ['__proto__', 'toString', 'constructor', 'casco', undefined]) assert.throws(() => m.j.acciones.sacarEquipo(a, { id: g.id, lugar }), /no existe/, 'un lugar raro se rechaza, no rompe');
  m.j.hacer('UPDATE ludus SET dinero = 100 WHERE id = ?', a); assert.throws(() => m.j.acciones.equipar(a, { id: g.id, pieza: 'corazaTierra' }), /No te alcanza/); m.j.cerrar();
});

test('equipo: al graduarse recibe el arma de su clase; puede usar otra; con dos manos no hay escudo', () => {
  const m = mundo(), a = m.j.registrar('Los Toros', 'x', 'tierra'), id = m.j.estado(a).gladiadores[0].id, A = m.j.acciones, g = () => m.j.estado(a).gladiadores.find(x => x.id === id); m.j.hacer('UPDATE ludus SET dinero = 5000 WHERE id = ?', a);
  A.equipar(a, { id, pieza: 'scutumMadera' }); m.j.hacer('UPDATE gladiadores SET maestria = ? WHERE id = ?', puntosDe(4), id);
  const x = m.j.estado(a).ludus.dinero; A.graduar(a, { id, clase: 'toro' }); assert.deepEqual(g().equipo, { arma: 'mandobleHierro' }, 'el toro recibe su mandoble, a dos manos');
  assert.equal(m.j.estado(a).ludus.dinero, x - CLASES.toro.equipo + 150, 'el escudo no entra y se vende por la mitad');
  assert.throws(() => A.equipar(a, { id, pieza: 'parmaMadera' }), /dos manos/);
  A.equipar(a, { id, pieza: 'espadaBronce' }); A.equipar(a, { id, pieza: 'parmaMadera' }); assert.deepEqual(g().equipo, { arma: 'espadaBronce', escudo: 'parmaMadera' }, 'puede usar otra arma, y con una mano vuelve el escudo');
  const y = m.j.estado(a).ludus.dinero; A.equipar(a, { id, pieza: 'mandobleBronce' }); assert.equal(m.j.estado(a).ludus.dinero, y - 800 + 300 + 125, 'el mandoble vende la espada y el escudo');
  A.equipar(a, { id, pieza: 'tunicaAire' }); assert.deepEqual(g().equipo, { arma: 'mandobleBronce', armadura: 'tunicaAire' }, 'la armadura la elige cualquiera'); m.j.cerrar();
});

test('equipo: los cascos y lo que ya no sirve se devuelven enteros al arrancar', () => {
  const dir = mkdtempSync(tmpdir() + '/glad-'), o = { ruta: dir + '/j.db' }, m = mundo(o), a = m.j.registrar('Los Viejos', 'x', 'aire'), [g, h] = m.j.estado(a).gladiadores;
  m.j.hacer('UPDATE gladiadores SET clase = ?, especie = ?, equipo = ? WHERE id = ?', 'halcon', 'halcon', JSON.stringify({ arma: 'espadaNorico', casco: 'galea', armadura: 'hombrerasAgua' }), g.id);
  m.j.hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify({ arma: 'espadaLiviana', casco: 'cascoCuero' }), h.id);
  const x = m.j.estado(a).ludus.dinero; m.j.cerrar();
  const n = mundo(o), e = n.j.estado(a), por = id => e.gladiadores.find(y => y.id === id).equipo;
  assert.deepEqual(por(g.id), { arma: 'espadaNorico', armadura: 'hombrerasAgua' }, 'el halcón conserva su espada y su armadura'); assert.deepEqual(por(h.id), { arma: 'espadaHierro' });
  assert.equal(e.ludus.dinero, x + 1700 + 900 + 200, 'se devuelve lo que se pagó'); assert.ok(e.novedades.some(v => /casco/.test(v.texto)));
  n.j.cerrar(); const o2 = mundo(o); assert.equal(o2.j.estado(a).ludus.dinero, x + 2800, 'una sola vez'); o2.j.cerrar(); rmSync(dir, { recursive: true, force: true });
});

test('equipo: suma hasta 3 por stat, resta hasta 2, y ninguna pasa de 10 ni baja de 1', async () => {
  const { conEquipo, sumaEquipo, modEquipo, equipoPara, leSirve, EQUIPO, LINEAS } = await import('../comun/equipo.js');
  assert.deepEqual(sumaEquipo({ arma: 'espadaNorico', escudo: 'scutumNorico', armadura: 'corazaTierra' }), { fuerza: 3, resistencia: 3 }, 'la agilidad que da la espada y la que quita el escudo se anulan');
  assert.deepEqual(conEquipo({ fuerza: 9, agilidad: 1, resistencia: 4, maestria: 3 }, { arma: 'espadaBronce', escudo: 'scutumNorico', armadura: 'hombrerasTierra' }), { fuerza: 10, agilidad: 1, resistencia: 7, maestria: 3 }, 'ninguna pasa de 10 ni baja de 1');
  assert.deepEqual(sumaEquipo({ arma: 'tridenteNorico', escudo: 'redGanchos' }), { fuerza: 2, maestria: 2, agilidad: 2, resistencia: 1 }, 'las armas de agua suman maestría');
  assert.deepEqual(modEquipo({ arma: 'mandobleNorico', escudo: 'scutumMadera', armadura: 'corazaTierra' }), { rompe: 0.22, bloqueo: 0.12, dash: 0.1 });
  for (const id of ['tunicaTierra', 'tunicaAgua', 'tunicaAire']) assert.deepEqual(EQUIPO[id].suma, { resistencia: 1 }, 'toda armadura arranca dando resistencia');
  for (const c of [...Object.keys(CLASES)]) { const e = equipoPara(9, c); for (const id of Object.values(e)) assert.ok(leSirve(c, id, e), `${c} con ${id}`); }
  for (const [k, e] of Object.entries(EQUIPO)) { assert.ok(LINEAS[e.linea], k); assert.ok(!Object.keys(e.suma).some(s => !['fuerza', 'agilidad', 'resistencia', 'maestria'].includes(s)), k); }
  for (const l of Object.keys(LINEAS)) assert.deepEqual(Object.values(EQUIPO).filter(e => e.linea === l).map(e => e.nivel), [1, 2, 3], `${l}: tres niveles`);
});

// Deja una pelea de liga terminada, sin mandar a nadie de `a`. Los dos ludus son de personas.
const faltar = (formato, prep = () => {}) => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'), b = m.j.registrar('Los Otros', 'x', 'aire'); let p; for (let i = 0; i < 6 && !p; i++) { p = m.j.estado(a).liga.find(q => q.formato === formato && q.estado === 'pendiente' && [q.a, q.b].includes(a) && [q.a, q.b].includes(b)); if (p) break; pasar(m, 1); }
  while (m.j.hoy() < p.fecha) pasar(m, 1); m.t = p.inicio - 1000; m.j.latido(); curar(m); prep(m, a, b, p); const antes = [a, b].map(x => m.j.estado(x)); m.j.acciones.presentarse(a, { id: p.id, va: false }); return { m, a, b, p, antes, lado: p.a === a ? 0 : 1 };
};
test('no mandar a nadie: cuesta fama, el rival pelea igual contra un suplente y la tabla no se la da al que faltó', () => {
  for (const formato of ['uno', 'duelos']) {
    const { m, a, b, p, antes, lado } = faltar(formato), de = (x, id) => m.j.estado(x).liga.find(q => q.id === id); assert.equal(de(a, p.id).noVoy, true); assert.equal(de(b, p.id).noVoy, false, 'el rival no se entera antes'); assert.ok(!JSON.stringify(m.j.estado(b).liga.find(q => q.id === p.id)).includes('falta'));
    assert.throws(() => m.j.acciones.presentarse(m.j.registrar('Terceros', 'x', 'tierra'), { id: p.id, va: false })); m.t = p.inicio + 61000; m.j.latido(); m.t = p.inicio + 10 * 60000; m.j.latido();
    const [x, y] = [a, b].map(k => m.j.estado(k)), q = de(b, p.id); assert.equal(q.estado, 'terminada'); assert.ok(q.falta[lado] && !q.falta[1 - lado]); assert.equal(q.ludus[lado], 'Suplente'); assert.ok(!q.resumen.ausente);
    assert.equal(x.ludus.fama, Math.max(0, antes[0].ludus.fama - REGLAS.falta.liga)); assert.equal(x.ludus.dinero, antes[0].ludus.dinero, 'no cobra'); assert.deepEqual(x.gladiadores.map(g => [g.energia, g.victorias, g.derrotas]), antes[0].gladiadores.map(g => [g.energia, g.victorias, g.derrotas]), 'los suyos no pelearon');
    assert.ok(y.gladiadores.some((g, i) => g.victorias + g.derrotas > antes[1].gladiadores[i].victorias + antes[1].gladiadores[i].derrotas)); assert.ok(y.ludus.dinero > antes[1].ludus.dinero); assert.ok(y.novedades.some(n => /tuvo un inconveniente/.test(n.texto)));
    const t = m.j.tabla('2027-01-04', x.ludus.division), ta = t.find(l => l.id === a), t0 = antes[0].tabla.find(l => l.id === a); assert.equal(ta.g, t0.g); assert.equal(ta.pj, t0.pj + 1); assert.equal(x.anoche.mio.falta, REGLAS.falta.liga); assert.equal(m.j.uno('SELECT COUNT(*) n FROM gladiadores WHERE id < 0').n, 0); assert.throws(() => m.j.acciones.presentarse(a, { id: p.id, va: true }), /ya empezó/);
    if (formato === 'uno') { const r = m.j.repeticion(p.id); assert.equal(simular(r.a, r.b, r.semilla, r.acciones, r.juez).fin.ganador, q.ganador); } m.j.cerrar();
  }
});
test('no mandar a nadie: se puede volver atrás, y si faltan los dos no hay pelea', () => {
  let { m, a, p } = faltar('uno'); m.j.acciones.presentarse(a, { id: p.id, va: true }); m.t = p.inicio + 61000; m.j.latido(); assert.equal(m.j.estado(a).liga.find(q => q.id === p.id).falta, undefined); m.j.cerrar();
  const f = faltar('uno', (m, a, b, p) => m.j.acciones.presentarse(b, { id: p.id, va: false })); f.m.t = f.p.inicio + 61000; f.m.j.latido(); for (const [i, k] of [f.a, f.b].entries()) { const e = f.m.j.estado(k); assert.equal(e.liga.find(q => q.id === f.p.id).ganador, null); assert.equal(e.ludus.fama, Math.max(0, f.antes[i].ludus.fama - REGLAS.falta.liga)); } f.m.j.cerrar();
});
test('el domingo, los cuatro a la vez, también entran suplentes', () => {
  const m = mundo(), a = m.j.registrar('Los Unos', 'x', 'agua'); m.j.hacer('UPDATE ludus SET fama = 90 WHERE id = ?', a); for (let i = 0; i < 6; i++) { pasar(m, 1); curar(m); }
  const c = m.j.estado(a).coliseo.filter(p => (p.a === a || p.b === a) && p.fecha === m.j.hoy()), p = c.find(x => x.formato === 'cuatro'); assert.ok(p); m.j.acciones.invitacion(a, { id: p.id, acepta: true }); m.j.acciones.presentarse(a, { id: p.id, va: false });
  m.t = p.inicio - 1000; m.j.latido(); curar(m); const f = m.j.estado(a).ludus.fama; m.t = p.inicio + 61000; m.j.latido(); const q = m.j.estado(a).coliseo.find(x => x.id === p.id); assert.equal(q.estado, 'terminada'); assert.equal(q.formato, 'cuatro'); assert.notEqual(q.ganador, null); assert.equal(m.j.estado(a).ludus.fama, f - REGLAS.falta.coliseo); m.j.cerrar();
});

test('despedir vende el equipo por la mitad, y los de la computadora llevan el equipo de su maestría', async () => {
  const { equipoPara } = await import('../comun/equipo.js');
  const m = mundo(), a = m.j.registrar('Los Que Se Van', 'x', 'agua'), [g] = m.j.estado(a).gladiadores, plata = () => m.j.estado(a).ludus.dinero; m.j.hacer('UPDATE ludus SET dinero = 5000 WHERE id = ?', a);
  m.j.acciones.equipar(a, { id: g.id, pieza: 'espadaBronce' }); const antes = plata(); m.j.acciones.despedir(a, { id: g.id }); assert.equal(plata(), antes + 300, 'la espada de bronce vuelve por la mitad');
  const b = m.j.todos('SELECT g.id, g.clase FROM gladiadores g JOIN ludus l ON l.id = g.ludus_id WHERE l.clave IS NULL AND g.muerto = 0').find(x => !CLASES[x.clase].novato);
  m.j.hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify({ arma: 'espadaHierro' }), b.id); m.j.hacer("UPDATE peleas SET estado = 'cancelada'"); pasar(m, 1);
  const x = m.j.uno('SELECT * FROM gladiadores WHERE id = ?', b.id); assert.deepEqual(JSON.parse(x.equipo), equipoPara(nivelDe(x.maestria), x.clase), 'al cerrar el día se pone el equipo de su maestría'); m.j.cerrar();
});

test('el ejercicio de fuerza no cuenta más de 12 toques por segundo', () => {
  const m = mundo(), a = m.j.registrar('Los Rápidos', 'x', 'agua'), [g] = m.j.estado(a).gladiadores, real = Date.now; let ya = 5e12; Date.now = () => ya;
  try {
    m.j.acciones.gladiador(a, { id: g.id, entrena: 'fuerza' }); const { area, nivel, semilla } = m.j.pedirReto(a, g.id), R = reto(area, nivel, semilla);
    ya += 7000; m.j.acciones.entreno(a, { id: g.id, marcas: Array.from({ length: 300 }, (_, i) => i * 0.02) }); // 50 por segundo: una máquina
    assert.equal(m.j.estado(a).gladiadores[0].ultima, nota(R, Array.from({ length: 73 }, (_, i) => i / 12)), 'cuenta como si tocara 12 por segundo');
  } finally { Date.now = real; } m.j.cerrar();
});
