// Sucesos del día: algo pasa en el ludus y el dueño elige entre dos salidas. No elegir no cuesta nada.
// Los efectos se aplican al momento. Los puntos van en "noches": lo que suma una noche normal en ese espacio, para que valgan igual al principio y al final.
import { BESTIAS, CLASES, STATS, TOPE, GRADUA, nivelDe } from '../comun/clases.js';
import { REGLAS, lim, nivelEspacio, niveles, puedeGraduarse } from './reglas.js';

// quien: 'uno' (alguien sano), 'herido', 'dos' (sanos) o 'todos' (los sanos). otro: pide que quede otro sano, porque puede lastimarse. si: condición extra.
// ef: lo que pasa seguro. azar: { p, bien, mal }, con p de 0 a 1 o según el gladiador. noches: { stat: cuántas }. conoce: noches sobre la bestia de visita. herida: días.
export const SUCESOS = {
  campeon: { quien: 'uno', n: 'Un campeón retirado', d: g => `Para una noche en tu ludus y se ofrece a entrenar a ${g}.`, ops: [
    { n: 'Que lo exija', ef: { noches: { maestria: 2 }, energia: -40 } }, { n: 'Invitarlo a cenar y escucharlo', ef: { noches: { maestria: 0.8 }, plata: -80 } }] },
  festejo: { quien: 'uno', n: 'Fiesta en el barrio', d: g => `Los vecinos quieren brindar con ${g}.`, ops: [
    { n: 'Que vaya', ef: { fama: 2, moral: 20, energia: -25 } }, { n: 'Que se acueste temprano', ef: { energia: 20, moral: -5 } }] },
  carro: { quien: 'uno', n: 'La apuesta del mercader', d: g => `Apuesta 150 a que ${g} no puede levantar su carro.`, ops: [
    { n: 'Aceptar la apuesta', azar: { p: g => lim(0.3 + g.n.fuerza * 0.07, 0, 0.9), bien: { plata: 150, moral: 8 }, mal: { plata: -150, moral: -8 } } }, { n: 'Usar el carro para entrenar', ef: { noches: { fuerza: 1 }, energia: -20 } }] },
  curandera: { quien: 'herido', n: 'Una curandera en la puerta', d: g => `Dice que puede curar a ${g} antes de tiempo.`, ops: [
    { n: 'Pagarle el tratamiento', ef: { herida: -1, plata: -150 } }, { n: 'Probar el remedio gratis', azar: { p: 0.6, bien: { herida: -1 }, mal: { herida: 1 } } }] },
  panadero: { quien: 'uno', n: 'El panadero quiere publicidad', d: g => `Ofrece pagar si ${g} sale a la arena con su nombre en el escudo.`, ops: [
    { n: 'Cobrar en sestercios', ef: { plata: 180, moral: -15 } }, { n: 'Cobrar en comida', ef: { energia: 30 } }] },
  mercado: { quien: 'uno', otro: true, n: 'Lío en el mercado', d: g => `Gente de otro ludus le corta el paso a ${g}.`, ops: [
    { n: 'Que les haga frente', ef: { fama: 2, moral: 10 }, azar: { p: 0.75, mal: { herida: 1 } } }, { n: 'Que vuelva corriendo', ef: { noches: { resistencia: 1 }, moral: -8 } }] },
  visita: { quien: 'uno', n: 'Un viejo rival de visita', bestia: true, d: (g, _, b) => `Un ${b} que ya no pelea quiere medirse con ${g}, sin filo.`, ops: [
    { n: 'Que practiquen toda la tarde', ef: { conoce: 2.5, energia: -30 } }, { n: 'Cobrar entrada para verlos posar', ef: { plata: 100, fama: 1 } }] },
  barro: { quien: 'todos', n: 'Llovió toda la noche', d: () => 'El patio es puro barro.', ops: [
    { n: 'Entrenar en el barro', ef: { noches: { resistencia: 1 }, energia: -25 } }, { n: 'Día libre para todos', ef: { energia: 15, moral: 8 } }] },
  pelea: { quien: 'dos', otro: true, n: 'Se pelearon por la comida', d: (g, h) => `${g} y ${h} no se hablan desde el almuerzo.`, ops: [
    { n: 'Que lo arreglen en el patio', ef: { noches: { fuerza: 1 }, energia: -15 }, azar: { p: 0.8, mal: { herida: 1 } } }, { n: 'Servir doble ración', ef: { plata: -90, moral: 15 } }] },
  chico: { quien: 'uno', n: 'Un chico lo sigue a todos lados', d: g => `Quiere ser como ${g} y no se va de la puerta.`, ops: [
    { n: 'Que lo lleve a pasear por la ciudad', ef: { fama: 2, energia: -15 } }, { n: 'Que le enseñe lo básico', ef: { noches: { maestria: 1 }, energia: -20 } }] },
  acrobatas: { quien: 'uno', otro: true, n: 'Llegaron los acróbatas', d: g => `Invitan a ${g} a subirse a la cuerda.`, ops: [
    { n: 'Que se anime', ef: { noches: { agilidad: 2 }, energia: -20 }, azar: { p: 0.8, mal: { herida: 1 } } }, { n: 'Prestarles el patio para la función', ef: { plata: 100, moral: 5 } }] },
  herrero: { quien: 'uno', n: 'El herrero se quedó sin ayudante', d: g => `Pide prestado a ${g} por un día.`, ops: [
    { n: 'Que vaya a darle al martillo', ef: { noches: { fuerza: 1 }, plata: 70, energia: -35 } }, { n: 'Encargarle un escudo pintado', ef: { plata: -100, moral: 20 } }] },
  carta: { quien: 'uno', n: 'Carta de su pueblo', d: g => `${g} extraña a su familia.`, ops: [
    { n: 'Que vaya y vuelva en el día', ef: { moral: 25, energia: -35 } }, { n: 'Mandarles un regalo', ef: { moral: 12, plata: -60 } }] },
  exhibicion: { quien: 'uno', n: 'Piden una exhibición', d: g => `La liga quiere que ${g} muestre sus golpes en la plaza.`, ops: [
    { n: 'Hacerla gratis', ef: { fama: 3, energia: -30 } }, { n: 'Pedir que paguen', ef: { plata: 130, fama: -2, energia: -30 } }] },
};
const MEMORIA = 7; // no se repite ninguno de los últimos siete
const NOMBRE = { ...Object.fromEntries(Object.entries(STATS).map(([k, s]) => [k, s.nombre.toLowerCase()])), maestria: 'maestría' };
const lista = xs => xs.join(', ').replace(/, ([^,]*)$/, ' y $1');

// Lo que hace una salida, ya en números. l: el ludus. f: hoy.
export const enPuntos = (ef = {}, l, f) => { const { noches, conoce, ...x } = ef, por = a => REGLAS.espacios.puntos[nivelEspacio(l.espacios[a], f) - 1]; return { ...x, ...(noches && { puntos: Object.fromEntries(Object.entries(noches).map(([a, n]) => [a, Math.round(n * por(a))])) }), ...(conoce && { conoce: Math.round(conoce * por('maestria')) }) }; };
// Los mismos efectos, para leer. [texto, si es bueno]
export function contar(ef, bestia, herido) {
  const s = n => (n > 0 ? '+' : '−') + Math.abs(n), T = [];
  for (const [a, n] of Object.entries(ef.puntos ?? {})) T.push([`+${n} puntos de ${NOMBRE[a]}`, true]);
  if (ef.conoce) T.push([`+${ef.conoce} puntos para enfrentar a un ${CLASES[bestia].nombre.toLowerCase()}`, true]);
  for (const [k, t] of [['plata', 'sestercios'], ['fama', 'de fama'], ['energia', 'de energía'], ['moral', 'de moral']]) if (ef[k]) T.push([`${s(ef[k])} ${t}`, ef[k] > 0]);
  if (ef.herida) T.push(ef.herida < 0 ? ['se cura un día antes', true] : [herido ? 'descansa un día más' : 'se lastima: hoy no pelea ni entrena', false]);
  return T;
}

// juego: lo que presta servidor/juego.js.
export function crearSucesos({ uno, todos, hacer, tx, hoy, sumarDias, plantel, guardar, ludusDe, pagar, ocupado, falla, desde, azar }) {
  hacer('CREATE TABLE IF NOT EXISTS sucesos (ludus_id INTEGER NOT NULL REFERENCES ludus(id), fecha TEXT NOT NULL, tipo TEXT NOT NULL, quienes TEXT NOT NULL, bestia TEXT, elegida INTEGER, resultado TEXT, PRIMARY KEY (ludus_id, fecha))');
  const al = a => a[azar(a.length)], fila = yo => uno('SELECT * FROM sucesos WHERE ludus_id = ? AND fecha = ?', yo, hoy());

  function sortear(yo) {
    const f = hoy(), gs = plantel(yo), sanos = gs.filter(g => g.baja_hasta < f), heridos = gs.filter(g => g.baja_hasta >= f), ya = todos('SELECT tipo FROM sucesos WHERE ludus_id = ? ORDER BY fecha DESC LIMIT ?', yo, MEMORIA).map(x => x.tipo);
    const cabe = S => S.quien === 'herido' ? heridos.length : S.quien === 'dos' ? sanos.length > (S.otro ? 2 : 1) : sanos.length > (S.otro ? 1 : 0);
    const posibles = Object.keys(SUCESOS).filter(k => !ya.includes(k) && cabe(SUCESOS[k])); if (!posibles.length) return null;
    const tipo = al(posibles), S = SUCESOS[tipo], a = S.quien === 'herido' ? al(heridos) : al(sanos.length ? sanos : gs), b = S.quien === 'dos' && al(sanos.filter(g => g !== a));
    const quienes = S.quien === 'todos' ? sanos : b ? [a, b] : [a], bestia = S.bestia ? al(BESTIAS.filter(k => k !== a.clase)) : null;
    hacer('INSERT INTO sucesos (ludus_id, fecha, tipo, quienes, bestia) VALUES (?,?,?,?,?)', yo, f, tipo, JSON.stringify(quienes.map(g => g.id)), bestia); return fila(yo);
  }
  // Los que siguen en el ludus. Si falta alguno, o cambió su salud, el suceso ya no corre.
  function quienes(r, yo) { const S = SUCESOS[r.tipo], ids = JSON.parse(r.quienes), gs = plantel(yo).filter(g => ids.includes(g.id)); return S && gs.length === ids.length && gs.every(g => (g.baja_hasta >= hoy()) === (S.quien === 'herido')) ? gs : null; }
  const salida = (o, l, g) => ({ n: o.n, ef: enPuntos(o.ef, l, hoy()), azar: o.azar && { p: typeof o.azar.p === 'function' ? o.azar.p(g) : o.azar.p, bien: enPuntos(o.azar.bien, l, hoy()), mal: enPuntos(o.azar.mal, l, hoy()) } });
  // Por qué no se puede elegir, o ''.
  function traba(o, l, gs) { const falta = -Math.min(o.ef.plata ?? 0, o.azar?.mal.plata ?? 0) - l.dinero, cansa = -(o.ef.energia ?? 0); if (falta > 0) return `Te faltan ${Math.ceil(falta)} sestercios`; const c = gs.find(g => Math.round(g.energia) < cansa); return c ? `${c.nombre} está muy cansado` : ''; }

  // El de hoy, para la pantalla. El primer día no pasa nada: ya hay bastante para aprender.
  function ver(yo) {
    if (desde(yo) >= hoy()) return null; const r = fila(yo) ?? tx(() => sortear(yo)), S = r && SUCESOS[r.tipo]; if (!S) return null;
    if (r.elegida !== null) return { titulo: S.n, elegida: r.elegida, ...JSON.parse(r.resultado) };
    const gs = quienes(r, yo), l = ludusDe(yo); if (!gs) return null;
    return { titulo: S.n, texto: S.d(gs[0].nombre, gs[1]?.nombre, r.bestia && CLASES[r.bestia].nombre.toLowerCase()), quienes: gs.map(g => ({ nombre: g.nombre, clase: g.clase, aspecto: g.aspecto })), bestia: r.bestia, elegida: null, opciones: S.ops.map(x => { const o = salida(x, l, gs[0]), A = o.azar; return { n: o.n, seguro: contar(o.ef, r.bestia, S.quien === 'herido'), azar: A ? [[A.p, A.bien], [1 - A.p, A.mal]].map(([p, e]) => ({ p: Math.round(p * 100), que: contar(e, r.bestia, S.quien === 'herido') })).filter(x => x.que.length) : [], traba: traba(o, l, gs) }; }) };
  }
  function elegir(yo, { opcion }) {
    const r = desde(yo) < hoy() && fila(yo) || falla('Hoy no hay nada que decidir.'); if (r.elegida !== null) falla('Ya lo decidiste.'); const gs = quienes(r, yo) ?? falla('Ya pasó la oportunidad.'), S = SUCESOS[r.tipo], l = ludusDe(yo);
    const x = (opcion === 0 || opcion === 1) && S.ops[opcion] || falla('Elegí una de las dos.'); if (gs.some(g => ocupado(g.id))) falla('Está peleando: esperá a que termine.');
    const o = salida(x, l, gs[0]), no = traba(o, l, gs); if (no) falla(`${no}.`);
    const bien = !o.azar || azar(1000) < o.azar.p * 1000, partes = [o.ef, o.azar ? bien ? o.azar.bien : o.azar.mal : {}], suma = k => partes.reduce((n, e) => n + (e[k] ?? 0), 0), plata = suma('plata'), fama = suma('fama'), notas = [];
    // La herida del azar es para uno solo; lo demás, para todos los del suceso.
    const lesion = partes[1].herida > 0 && S.quien !== 'herido' ? al(gs) : null;
    for (const g of gs) {
      const antes = niveles(g); for (const e of partes) for (const [a, n] of Object.entries(e.puntos ?? {})) g[a] = Math.min(TOPE, g[a] + n);
      if (o.ef.conoce) { const n0 = nivelDe(g.maestrias[r.bestia] ?? 0); g.maestrias[r.bestia] = Math.min(TOPE, (g.maestrias[r.bestia] ?? 0) + o.ef.conoce); const n1 = nivelDe(g.maestrias[r.bestia]); if (n1 > n0) notas.push(`${g.nombre} ya enfrenta mejor al ${CLASES[r.bestia].nombre.toLowerCase()}: nivel ${n1}.`); }
      g.energia = lim(g.energia + suma('energia'), 0, 100); g.moral = lim(g.moral + suma('moral'), 0, 100);
      if (g === lesion) { g.baja_hasta = hoy(); notas.push(`${g.nombre} se lastimó y hoy descansa.`); } else if (S.quien === 'herido' && suma('herida')) { g.baja_hasta = sumarDias(g.baja_hasta, suma('herida')); notas.push(g.baja_hasta < hoy() ? `${g.nombre} ya está sano.` : `${g.nombre} descansa hasta el ${g.baja_hasta.slice(8).replace(/^0/, '')}.`); }
      for (const [k, n] of Object.entries(niveles(g))) if (n > antes[k]) notas.push(`${g.nombre} subió a ${NOMBRE[k]} ${n}.${k === 'maestria' && antes[k] < GRADUA && puedeGraduarse(g) ? ' Ya puede graduarse.' : ''}`);
      guardar(g);
    }
    if (fama) hacer('UPDATE ludus SET fama = MAX(0, fama + ?) WHERE id = ?', fama, yo);
    const que = [...contar(o.ef, r.bestia), ...contar({ ...partes[1], herida: 0 }, r.bestia)];
    pagar(yo, plata, `${S.n}: ${lista([o.n.toLowerCase(), ...que.filter(([t]) => !/sestercios/.test(t)).map(([t]) => t)])}.`); for (const n of notas) pagar(yo, 0, n);
    hacer('UPDATE sucesos SET elegida = ?, resultado = ? WHERE ludus_id = ? AND fecha = ?', opcion, JSON.stringify({ opcion: o.n, quienes: gs.map(g => ({ nombre: g.nombre, clase: g.clase, aspecto: g.aspecto })), bien: o.azar ? bien : null, que, notas }), yo, r.fecha);
  }
  return { ver, elegir, olvidar: id => hacer('DELETE FROM sucesos WHERE ludus_id = ?', id) };
}
