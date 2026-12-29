import test from 'node:test';
import assert from 'node:assert/strict';
import { crearJuego } from '../servidor/juego.js';
import { crearServidor } from '../servidor/web.js';
import { entrenarUnDia, aprenderPeleando } from '../servidor/reglas.js';
import { simular, avanzar } from '../comun/combate.js';
import { CLASES } from '../comun/clases.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const LUN = Date.parse('2027-01-04T12:00:00Z'), DIA = 864e5; // lunes 9:00 en Buenos Aires
const mundo = (o = {}) => { const m = { t: LUN }; m.j = crearJuego({ ahora: () => m.t, ...o }); m.j.iniciar(); return m; };
const pasar = (m, dias) => { for (let i = 0; i < dias; i++) { m.t += DIA; m.j.latido(); } };

test('una semana completa: liga, Coliseo y semana nueva', () => {
  const m = mundo(), a = m.j.registrar('Los Leones', 'x', 'pulpo'), b = m.j.registrar('Los Osos', 'x', 'tatu');
  assert.equal(m.j.estado(a).liga.length, 15); assert.equal(m.j.estado(a).gladiadores.length, 3);
  assert.ok(new Set(m.j.estado(a).liga.map(p => p.inicio)).size === 15, 'las peleas de la división no se pisan');
  assert.equal(new Date(m.j.estado(a).liga[0].inicio).toISOString(), '2027-01-05T00:00:00.000Z');
  pasar(m, 4); // viernes
  const inv = m.j.estado(a).coliseo.filter(p => p.a === a || p.b === a); assert.equal(m.j.estado(a).coliseo.length, 6); assert.ok(inv.length); m.j.acciones.invitacion(a, { id: inv[0].id, acepta: true });
  pasar(m, 3);
  assert.equal(m.j.hoy(), '2027-01-11'); assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE estado = 'terminada'").n, 15 * 2 + 6);
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE semana = '2027-01-11'").n, 30);
  for (const d of [1, 2]) assert.equal(m.j.uno('SELECT COUNT(*) n FROM ludus WHERE division = ?', d).n, 6);
  assert.ok(m.j.estado(b).novedades.length > 5); m.j.cerrar();
});

test('si el servidor estuvo apagado, se pone al día', () => {
  const m = mundo(); m.t += 20 * DIA; m.j.latido(); assert.equal(m.j.hoy(), '2027-01-24');
  assert.equal(m.j.uno("SELECT COUNT(*) n FROM peleas WHERE estado <> 'terminada' AND fecha < '2027-01-24'").n, 0); m.j.cerrar();
});

test('entran más jugadores que lugares', () => {
  const m = mundo(); for (let i = 0; i < 14; i++) m.j.registrar('Ludus nuevo ' + i, 'x', 'halcon');
  assert.equal(m.j.uno('SELECT MAX(division) d FROM ludus').d, 3); pasar(m, 8); m.j.cerrar();
});

test('entrenar sube la stat elegida, y con entrenador sube más', () => {
  const g = () => ({ clase: 'halcon', fuerza: 40, agilidad: 40, resistencia: 40, maestrias: { halcon: 20 }, energia: 100, moral: 50, entrena: 'agilidad' }), a = g(), b = g();
  for (let i = 0; i < 7; i++) { entrenarUnDia(a, [], true); entrenarUnDia(b, [{ area: 'agilidad', nivel: 3 }], true); }
  assert.ok(a.agilidad > 43 && b.agilidad > a.agilidad + 2); assert.equal(a.fuerza, 40);
});

test('la maestría sube más peleando que entrenando, más en el Coliseo, y también enseña la clase rival', () => {
  const g = () => ({ clase: 'halcon', maestrias: { halcon: 20 }, energia: 100, moral: 50, entrena: 'maestria' }), a = g(), b = g(), c = g(), d = { ...g(), entrena: 'maestria:tatu' };
  entrenarUnDia(a, [], true); aprenderPeleando(b, 'liga', false, 'tatu'); aprenderPeleando(c, 'coliseo', false, 'tatu'); entrenarUnDia(d, [], true);
  assert.ok(a.maestrias.halcon > 20 && b.maestrias.halcon - 20 > (a.maestrias.halcon - 20) * 3 && c.maestrias.halcon > b.maestrias.halcon + 1); assert.ok(b.maestrias.tatu > 5); assert.ok(d.maestrias.tatu > 5 && d.maestrias.halcon === 20);
});

test('solo el dueño maneja a su gladiador, y la repetición guarda lo que hizo', () => {
  const m = mundo({ previa: 1000 }), a = m.j.registrar('Los Firmes', 'x', 'tatu'), ajeno = m.j.registrar('Los Mirones', 'x', 'halcon'), p = m.j.estado(a).liga.find(x => (x.a === a || x.b === a) && x.a !== ajeno && x.b !== ajeno), lado = p.a === a ? 0 : 1;
const rv = m.j.estado(a).rival; assert.equal(rv.gladiadores.length, 3); assert.ok(!/titular|tactica|elegido|"id"/.test(JSON.stringify(rv)), 'no se sabe a quién manda ni con qué táctica');
  for (const x of m.j.estado(a).gladiadores) m.j.hacer('UPDATE gladiadores SET maestrias = ? WHERE id = ?', JSON.stringify({ [x.clase]: 30 }), x.id);
  m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea';
  assert.throws(() => m.j.acciones.manual(ajeno, { id: p.id, valor: true }), /no es tuyo/); assert.throws(() => m.j.acciones.habilidad(ajeno, { id: p.id, hab: 'contra' }), /no es tuyo/); assert.throws(() => m.j.acciones.habilidad(a, { id: p.id, hab: 'constructor' }), /No tiene/);
  m.j.acciones.manual(a, { id: p.id, valor: true }); for (let i = 0; i < 20; i++) avanzar(v.s); m.j.acciones.habilidad(a, { id: p.id, hab: 'contra' }); assert.throws(() => m.j.acciones.habilidad(a, { id: p.id, hab: 'contra' }), /no está lista/);
  assert.deepEqual(JSON.parse(m.j.uno('SELECT acciones FROM peleas WHERE id = ?', p.id).acciones), [{ tick: 0, bando: lado, tipo: 'manual', valor: true }, { tick: 20, bando: lado, tipo: 'habilidad', hab: 'contra' }]); m.j.cerrar();
});

test('contratar cobra, y nadie toca gladiadores ajenos', () => {
  const m = mundo(), a = m.j.registrar('Uno', 'x', 'halcon'), b = m.j.registrar('Dos', 'x', 'halcon'), c = m.j.estado(a).mercado.gladiadores.sort((x, y) => x.prima - y.prima)[0];
  assert.throws(() => m.j.acciones.contratar(a, { id: c.id }), /tres gladiadores/); m.j.acciones.despedir(a, { id: m.j.estado(a).gladiadores[0].id }); m.j.acciones.contratar(a, { id: c.id }); assert.equal(m.j.estado(a).ludus.dinero, 1200 - c.prima);
  assert.throws(() => m.j.acciones.contratar(b, { id: c.id }), /otro ludus/); assert.throws(() => m.j.acciones.gladiador(b, { id: c.id, entrena: 'fuerza' }), /no es de tu ludus/);
  assert.throws(() => m.j.acciones.gladiador(a, { id: c.id, tactica: 'constructor' }), /no existe/); m.j.acciones.gladiador(a, { id: c.id, clase: 'toro' }); assert.equal(m.j.uno('SELECT clase FROM gladiadores WHERE id = ?', c.id).clase, c.clase, 'nadie cambia de animal'); m.j.cerrar();
});

test('por HTTP: registro, pelea en vivo, acción del público y repetición idéntica', { timeout: 30000 }, async cx => {
  const m = mundo({ previa: 0.2, voto: 0.2, ritmo: 15 }), srv = crearServidor(m.j); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}`;
  const post = (r, o, c) => fetch(U + '/api/' + r, { method: 'POST', headers: { 'content-type': 'application/json', cookie: c ?? '' }, body: JSON.stringify(o) });
  assert.equal((await fetch(U + '/api/estado')).status, 401); assert.equal((await post('registro', { nombre: '<b>', clave: 'clave-larga', clase: 'halcon' })).status, 400);
  const r = await post('registro', { nombre: 'Ludus Real', clave: 'clave-larga', clase: 'toro' }), ck = r.headers.get('set-cookie').split(';')[0]; assert.equal(r.status, 200);
  assert.equal((await post('entrar', { nombre: 'Ludus Real', clave: 'otra-clave' })).status, 401); assert.equal((await post('entrar', { nombre: 'ludus real', clave: 'clave-larga' })).status, 200);
  assert.equal((await fetch(U + '/web/..%2fpackage.json')).status, 404); assert.equal((await fetch(U + '/')).status, 200);
  const e = await (await fetch(U + '/api/estado', { headers: { cookie: ck } })).json(), p = e.liga.find(x => x.a === e.ludus.id || x.b === e.ludus.id), lado = p.a === e.ludus.id ? 0 : 1;
  m.t = p.inicio + 100; m.j.latido(); assert.ok(m.j.vivas.has(p.id));
  assert.equal((await fetch(U + '/api/repeticion/' + p.id, { headers: { cookie: ck } })).status, 400, 'no se puede espiar el final');
  const s = await fetch(U + '/api/envivo/' + p.id, { headers: { cookie: ck } }); let buf = '', ult, fin, tocó = false, vio = false;
  for await (const t of s.body.pipeThrough(new TextDecoderStream())) { buf += t; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const d = JSON.parse(buf.slice(6, i)); buf = buf.slice(i + 2); assert.ok(!JSON.stringify(d).includes('semilla'));
    if (d.k === 'foto') { ult = d.f; if (d.f.ev.some(x => x.t === 'publico')) vio = true; if (!tocó && d.f.t > 1) { tocó = true; assert.equal((await post('publico', { id: p.id, tipo: 'alentar', bando: 1 - lado }, ck)).status, 400); assert.equal((await post('publico', { id: p.id, tipo: 'alentar', bando: lado }, ck)).status, 200); } } if (d.k === 'fin') fin = d.r; } }
  assert.ok(vio && fin); assert.equal(fin.ganador, ult.fin.ganador);
  const re = await (await fetch(U + '/api/repeticion/' + p.id, { headers: { cookie: ck } })).json(), x = simular(re.a, re.b, re.semilla, re.acciones);
  assert.equal(x.fin.ganador, fin.ganador); assert.equal(Math.round(x.real * 100), Math.round(ult.real * 100)); assert.equal(re.acciones.length, 1);
});

test('la tabla suma bien', () => {
  const m = mundo(); pasar(m, 5); for (const d of [1, 2]) { const t = m.j.tabla('2027-01-04', d); assert.equal(t.reduce((n, x) => n + x.g, 0), 15); assert.equal(t.reduce((n, x) => n + x.dif, 0), 0); assert.ok(t.some(x => x.dif > 0)); assert.ok(t.every(x => x.pj === 5)); } m.j.cerrar();
});

test('si se cae en plena pelea, cuenta lo que hizo el público', () => {
  const dir = mkdtempSync(tmpdir() + '/glad-'), o = { ruta: dir + '/j.db', previa: 1000 }, m = mundo(o), a = m.j.registrar('Los Firmes', 'x', 'halcon'), p = m.j.estado(a).liga.find(x => x.a === a || x.b === a), lado = p.a === a ? 0 : 1;
  m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea'; for (let i = 0; i < 50; i++) avanzar(v.s);
  m.j.acciones.publico(a, { id: p.id, tipo: 'silla', bando: lado }); m.j.cerrar();
  const t = m.t, j = crearJuego({ ahora: () => t, ...o }); j.iniciar(); const r = j.repeticion(p.id); assert.deepEqual(r.acciones, [{ tick: 50, bando: lado, tipo: 'silla' }]);
  assert.equal(simular(r.a, r.b, r.semilla, r.acciones).fin.ganador, r.pelea.ganador); j.cerrar(); rmSync(dir, { recursive: true });
});

test('mirar sin cuenta: el enlace sirve antes, durante y después, y no adelanta el final', { timeout: 30000 }, async cx => {
  const m = mundo({ previa: 0.2, voto: 0.2, ritmo: 30 }), srv = crearServidor(m.j); cx.after(() => { srv.closeAllConnections(); srv.close(); m.j.cerrar(); }); await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}`, ver = async r => { const x = await fetch(U + r); return [x.status, await x.json()]; };
  const yo = m.j.registrar("L'Escuela", 'x', 'halcon'), p = m.j.estado(yo).liga.find(x => x.a === yo || x.b === yo);
  let [, o] = await ver('/api/pelea/' + p.id); assert.equal(o.pelea.estado, 'pendiente'); assert.deepEqual(o.pelea.glad, [null, null]); assert.equal((await ver('/api/repeticion/' + p.id))[0], 400); assert.equal((await ver('/api/envivo/' + p.id))[0], 404);
  const pag = await (await fetch(U + '/pelea/' + p.id)).text(); assert.match(pag, /og:title" content="[^"]*L&#39;Escuela/); assert.match(pag, /og:image" content="http:\/\/localhost:\d+\/web\/tapa\.jpg"/); assert.equal((await fetch(U + '/web/tapa.jpg')).headers.get('content-type'), 'image/jpeg');
  assert.equal((await ver('/api/pelea/999999'))[0], 400); assert.equal((await ver('/api/estado'))[0], 401);
  m.t = p.inicio + 100; m.j.latido(); const vivo = await fetch(U + '/api/envivo/' + p.id), [, c] = await ver('/api/cartelera'); assert.equal(vivo.status, 200); assert.ok(c.vivo.some(x => x.id === p.id));
  const sinCuenta = await fetch(U + '/api/publico', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: p.id, tipo: 'alentar', bando: 0 }) }); assert.equal(sinCuenta.status, 401, 'para actuar hace falta cuenta');
  const t = await vivo.text(); assert.ok(!t.includes('semilla')); assert.match(t, /"k":"fin"/);
  [, o] = await ver('/api/pelea/' + p.id); assert.ok(o.pelea.repetible); for (const x of [o, (await ver('/api/cartelera'))[1]]) assert.ok(!/ganador|resumen|semilla/.test(JSON.stringify(x)), 'sin adelantar el final');
  assert.equal((await ver('/api/repeticion/' + p.id))[0], 200);
});

test('se empieza con uno de cada ambiente, y esquivar a mano queda guardado', () => {
  const m = mundo({ previa: 1000 }), a = m.j.registrar('Los Firmes', 'x', 'toro'), ajeno = m.j.registrar('Los Mirones', 'x', 'pulpo'), gs = m.j.estado(a).gladiadores; assert.equal(gs[0].clase, 'toro'); assert.equal(new Set(gs.map(g => CLASES[g.clase].ambiente)).size, 3);
  const p = m.j.estado(a).liga.find(x => (x.a === a || x.b === a) && x.a !== ajeno && x.b !== ajeno), lado = p.a === a ? 0 : 1; m.t = p.inicio + 100; m.j.latido(); const v = m.j.vivas.get(p.id); v.etapa = 'pelea'; for (let i = 0; i < 10; i++) avanzar(v.s);
  assert.throws(() => m.j.acciones.esquivar(ajeno, { id: p.id, lado: 1 }), /no es tuyo/); assert.throws(() => m.j.acciones.esquivar(a, { id: p.id, lado: 5 }), /costado/);
  m.j.acciones.esquivar(a, { id: p.id, lado: -1 }); assert.throws(() => m.j.acciones.esquivar(a, { id: p.id, lado: 1 }), /Todavía/);
  assert.deepEqual(JSON.parse(m.j.uno('SELECT acciones FROM peleas WHERE id = ?', p.id).acciones), [{ tick: 10, bando: lado, tipo: 'esquivar', valor: -1 }]); m.j.cerrar();
});

test('un ludus que se queda sin nadie recibe un voluntario', () => {
  const m = mundo(), a = m.j.registrar('Los Solos', 'x', 'pulpo'); m.j.hacer('UPDATE gladiadores SET muerto = 1 WHERE ludus_id = ?', a); assert.equal(m.j.estado(a).elegido, null); pasar(m, 1); assert.equal(m.j.estado(a).gladiadores.length, 1); m.j.cerrar();
});
