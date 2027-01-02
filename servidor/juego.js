// El mundo: ludus, liga, Coliseo, mercado, cierre de cada día y peleas en vivo.
import { DatabaseSync } from 'node:sqlite';
import { randomInt } from 'node:crypto';
import { CLASES, ESPECIES, AMBIENTES, TACTICAS, STATS, GRADUA, NIVELES_HAB, BESTIAS, bestiasDe, animalesDe, opcionesDe, cumple, requisitos, nombreDe } from '../comun/clases.js';
import { VERSION, CONFIG, juezDe, crearCombate, avanzar, accionPublico, accionJugador, simular, explicar, foto } from '../comun/combate.js';
import { comoQuedo } from '../comun/cuatro.js';
import { JEFES, jefeDeSemana, fichaJefe, comoQuedoJefe } from '../comun/jefe.js';
import { reloj, sumarDias, diaSemana, lunesDe } from './tiempo.js';
import { JUEGOS, areaDe, nota, reto } from '../comun/entreno.js';
import { EQUIPO, EQUIPO_INICIAL, VUELVE, LUGARES, VIEJO, leSirve, armaInicial, otraMano, equipoPara } from '../comun/equipo.js';
import { REGLAS, diasDeHerida, turnosEnfermeria, camasEnfermeria, ENFERMERIA, marcaDe, riesgoDe, rinde, MEJORAS, AREAS, LUDUS, lim, mejorasNuevas, espaciosNuevos, nivelEspacio, ingresos, publicoArena, niveles, sueldoDe, nuevoNovato, moteDe, nuevoGraduado, eleccionSola, costoEquipo, puedeGraduarse, nuevoEntrenador, entrenarUnDia, entrenable, aprenderPeleando, usarHabilidades, ficha } from './reglas.js';
import { crearSucesos } from './sucesos.js';

export class ErrorJuego extends Error {}
const falla = t => { throw new ErrorJuego(t); };
const TURNO = 3 * 60000; // cada pelea ocupa 3 minutos de la grilla y dura menos de 2
const TRAMO = 2.5 * 60000, SERIE = 3 * TRAMO; // duelos con final: un duelo cada 2 minutos y medio; la serie entera ocupa 7 y medio

// ritmo: acelera las peleas en vivo (lo usan los tests).
// jefe: hora del jefe del Coliseo, el sábado (entre la pelea de la mañana y la de la tarde).
export function crearJuego({ ruta = ':memory:', ahora = Date.now, zona = 'America/Argentina/Buenos_Aires', hora = '12:00', tarde = '19:00', jefe: horaJefe = '16:00', previa = 10, voto = 8, ritmo = 1 } = {}) {
  const db = new DatabaseSync(ruta), R = reloj(zona), vivas = new Map();
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS ludus (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL UNIQUE COLLATE NOCASE, clave TEXT, dinero REAL NOT NULL, fama REAL NOT NULL, division INTEGER NOT NULL, titular INTEGER, elemento TEXT NOT NULL, mejoras TEXT NOT NULL, espacios TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, ludus_id INTEGER NOT NULL REFERENCES ludus(id), vence INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gladiadores (id INTEGER PRIMARY KEY AUTOINCREMENT, ludus_id INTEGER REFERENCES ludus(id), espera_en INTEGER REFERENCES ludus(id), nombre TEXT, clase TEXT, fuerza REAL, agilidad REAL, resistencia REAL, maestria REAL, maestrias TEXT, elige TEXT, estudia INTEGER, estudia_hasta TEXT DEFAULT '', orientado TEXT, arma TEXT,
      energia REAL DEFAULT 100, moral REAL DEFAULT 50, entrena TEXT DEFAULT 'maestria', tactica TEXT DEFAULT 'mover', baja_hasta TEXT DEFAULT '', muerto INTEGER DEFAULT 0, prima REAL, victorias INTEGER DEFAULT 0, derrotas INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS entrenadores (id INTEGER PRIMARY KEY AUTOINCREMENT, ludus_id INTEGER REFERENCES ludus(id), nombre TEXT, area TEXT, nivel INTEGER, prima REAL, sueldo REAL);
    CREATE TABLE IF NOT EXISTS peleas (id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, semana TEXT NOT NULL, fecha TEXT NOT NULL, inicio INTEGER NOT NULL, division INTEGER, a INTEGER NOT NULL REFERENCES ludus(id), b INTEGER NOT NULL REFERENCES ludus(id),
      acepta_a INTEGER DEFAULT 1, acepta_b INTEGER DEFAULT 1, estado TEXT DEFAULT 'pendiente', version INTEGER, semilla INTEGER, ficha_a TEXT, ficha_b TEXT, acciones TEXT, ganador INTEGER, heridas_a INTEGER DEFAULT 0, heridas_b INTEGER DEFAULT 0, resumen TEXT);
    CREATE INDEX IF NOT EXISTS i_peleas ON peleas (estado, inicio); CREATE INDEX IF NOT EXISTS i_semana ON peleas (semana, division);
    CREATE TABLE IF NOT EXISTS novedades (id INTEGER PRIMARY KEY, ludus_id INTEGER REFERENCES ludus(id), fecha TEXT, texto TEXT, monto REAL);`);
  // Columnas que llegaron después: se agregan a las bases que ya existen.
  const tiene = new Set(db.prepare('PRAGMA table_info(gladiadores)').all().map(c => c.name));
  for (const [c, t] of Object.entries({ ritmo: "TEXT DEFAULT 'normal'", marca: 'INTEGER DEFAULT 0', marca_area: "TEXT DEFAULT ''", marca_hasta: "TEXT DEFAULT ''", jugo: "TEXT DEFAULT ''", ultima: 'INTEGER DEFAULT 0', aspecto: 'INTEGER', especie: 'TEXT', dominio: "TEXT DEFAULT '{}'", secuela: "TEXT DEFAULT '{}'", herida: "TEXT DEFAULT ''", cura_desde: 'INTEGER DEFAULT 0', equipo: `TEXT DEFAULT '${JSON.stringify(EQUIPO_INICIAL)}'` })) if (!tiene.has(c)) db.exec(`ALTER TABLE gladiadores ADD COLUMN ${c} ${t}`);
  // Nombres cortos y sin títulos (31/12): el mote se gana venciendo a un jefe. bautizado: el dueño ya eligió (o aceptó) el nombre.
  if (!tiene.has('mote')) { db.exec('ALTER TABLE gladiadores ADD COLUMN mote TEXT'); db.exec('ALTER TABLE gladiadores ADD COLUMN bautizado INTEGER DEFAULT 0'); for (const g of db.prepare('SELECT id, nombre FROM gladiadores').all()) { const corto = g.nombre.replace(/ (de|el) .+$/, ''); if (corto !== g.nombre) db.prepare('UPDATE gladiadores SET nombre = ? WHERE id = ?').run(corto, g.id); } }
  // Sin energía fuera de la pelea (31/12): todos enteros, nadie descansando y nadie en ritmo suave.
  db.exec("UPDATE gladiadores SET energia = 100 WHERE energia <> 100"); db.exec("UPDATE gladiadores SET entrena = 'maestria' WHERE entrena = 'descanso'"); db.exec("UPDATE gladiadores SET ritmo = 'normal' WHERE ritmo NOT IN ('normal', 'fuerte')");
  // El aspecto (web/aspecto.js) se sortea una vez. Los que ya estaban reciben el suyo ahora.
  db.exec('UPDATE gladiadores SET aspecto = abs(random() % 2147483647) WHERE aspecto IS NULL');
  if (!db.prepare('PRAGMA table_info(peleas)').all().some(c => c.name === 'juez')) db.exec('ALTER TABLE peleas ADD COLUMN juez TEXT');
  // formato: 'uno' (1 contra 1), 'duelos' (la serie de la tarde, sin gladiadores propios), 'duelo' (cada pelea de la serie: serie, orden 1 a 3, gl_a y gl_b ya elegidos),
  // 'cuatro' (los cuatro a la vez) o 'jefe' (tipo 'jefe': dos del ludus a contra el jefe; b es el mismo ludus y la columna jefe dice 'especie:arma').
  { const ya = new Set(db.prepare('PRAGMA table_info(peleas)').all().map(c => c.name)); for (const [c, t] of Object.entries({ formato: "TEXT DEFAULT 'uno'", serie: 'INTEGER', orden: 'INTEGER', gl_a: 'INTEGER', gl_b: 'INTEGER', jefe: 'TEXT', falta_a: 'INTEGER DEFAULT 0', falta_b: 'INTEGER DEFAULT 0', suplentes: 'TEXT' })) if (!ya.has(c)) db.exec(`ALTER TABLE peleas ADD COLUMN ${c} ${t}`); db.exec('CREATE INDEX IF NOT EXISTS i_serie ON peleas (serie)'); }
  const cache = new Map(), q = t => { let s = cache.get(t); if (!s) cache.set(t, s = db.prepare(t)); return s; };
  const uno = (t, ...a) => q(t).get(...a), todos = (t, ...a) => q(t).all(...a), hacer = (t, ...a) => q(t).run(...a);
  let nivelTx = 0; const tx = f => { if (nivelTx) return f(); db.exec('BEGIN IMMEDIATE'); nivelTx++; try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { nivelTx--; } };
  const meta = (k, v) => v === undefined ? uno('SELECT v FROM meta WHERE k = ?', k)?.v : hacer('INSERT INTO meta VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v);
  const hoy = () => R.fecha(ahora());

  // Los puntos van en la base; n son los niveles del 1 al 10 y sueldo sale de ellos.
  const glad = f => { if (!f) return f; const g = { ...f, maestrias: JSON.parse(f.maestrias), elige: JSON.parse(f.elige), dominio: JSON.parse(f.dominio ?? '{}'), secuela: JSON.parse(f.secuela ?? '{}'), equipo: JSON.parse(f.equipo ?? JSON.stringify(EQUIPO_INICIAL)) }; return { ...g, n: menos(niveles(g), g), sueldo: sueldoDe(g) }; };
  // Mientras está herido le faltan los niveles que perdió por los golpes (secuela): pelea con menos y pierde las habilidades que ya no le dan.
  const menos = (n, g) => { if (!(g.baja_hasta >= hoy())) return n; for (const [k, v] of Object.entries(g.secuela)) n[k] = Math.max(1, n[k] - v); return n; };
  const casa = l => l && { ...l, mejoras: JSON.parse(l.mejoras), espacios: JSON.parse(l.espacios) }, ludusDe = id => casa(uno('SELECT * FROM ludus WHERE id = ?', id));
  const camas = l => REGLAS.camas + l.mejoras.cama;
  // Los heridos de antes de la enfermería nueva no tienen herida anotada: grave si le faltaba más de un día.
  const gravedad = (g, f) => g.herida || (g.baja_hasta > sumarDias(f, 1) ? 'grave' : 'leve'); // un día de baja (hasta mañana) es leve, como en lastimar
  // golpes: puntos de aguante que perdió en esta pelea. sd: el saldo de la pelea, para contarle al dueño.
  const lastimar = (g, golpes, fecha, ludus, sd) => { const dias = diasDeHerida(golpes); if (!dias) return; if (!(g.baja_hasta >= fecha)) { g.secuela = {}; g.herida = ''; g.cura_desde = 0; }
    const h = sumarDias(fecha, dias); g.baja_hasta = g.baja_hasta > h ? g.baja_hasta : h; g.herida = g.baja_hasta > sumarDias(fecha, 1) ? 'grave' : 'leve'; if (!(sd.herido > h)) sd.herido = h; if (g.cura_desde > 0) g.cura_desde = ahora(); // si ya estaba en una cama, sigue ahí, pero la cura de la herida nueva empieza ahora
    for (let k = 0; k < golpes - 1; k++) { const s = ['fuerza', 'agilidad', 'resistencia'][randomInt(3)]; g.secuela[s] = (g.secuela[s] ?? 0) + 1; (sd.pierde ??= {})[s] = (sd.pierde[s] ?? 0) + 1; } };
  const plantel = id => todos('SELECT * FROM gladiadores WHERE ludus_id = ? AND muerto = 0 ORDER BY id', id).map(glad);
  const guardar = g => hacer('UPDATE gladiadores SET clase=?, especie=?, dominio=?, fuerza=?, agilidad=?, resistencia=?, maestria=?, maestrias=?, elige=?, estudia=?, estudia_hasta=?, energia=?, moral=?, baja_hasta=?, secuela=?, herida=?, cura_desde=?, muerto=?, victorias=?, derrotas=? WHERE id=?', g.clase, g.especie ?? null, JSON.stringify(g.dominio ?? {}), g.fuerza, g.agilidad, g.resistencia, g.maestria, JSON.stringify(g.maestrias), JSON.stringify(g.elige), g.estudia, g.estudia_hasta, g.energia, g.moral, g.baja_hasta, JSON.stringify(g.secuela ?? {}), g.herida ?? '', g.cura_desde ?? 0, g.muerto, g.victorias, g.derrotas, g.id);
  const agregarGlad = (ludus, g, extra = {}) => Number(hacer('INSERT INTO gladiadores (ludus_id, espera_en, nombre, clase, especie, fuerza, agilidad, resistencia, maestria, maestrias, elige, orientado, arma, prima, entrena, tactica, aspecto, equipo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', ludus, extra.espera ?? null, g.nombre, g.clase, g.especie ?? null, g.fuerza, g.agilidad, g.resistencia, g.maestria, JSON.stringify(g.maestrias), JSON.stringify(g.elige), g.orientado, g.arma, g.prima, extra.entrena ?? 'maestria', extra.tactica ?? 'mover', randomInt(2 ** 31), JSON.stringify(g.equipo ?? EQUIPO_INICIAL)).lastInsertRowid);
  const pagar = (id, monto, texto, fecha = hoy()) => { if (monto) hacer('UPDATE ludus SET dinero = dinero + ? WHERE id = ?', monto, id); hacer('INSERT INTO novedades (ludus_id, fecha, texto, monto) VALUES (?,?,?,?)', id, fecha, texto, monto || null); };
  // Lo que no le sirve a su clase sale del equipo: se paga parte de lo que costó (vuelve) y el arma, si falta, pasa a ser la de su clase.
  const acomodar = (g, vuelve) => { const nuevo = {}, fuera = []; let plata = 0;
    for (const [l, id] of Object.entries(g.equipo ?? {}).sort(([x], [y]) => (y === 'arma') - (x === 'arma'))) if (Object.hasOwn(LUGARES, l) && leSirve(g.clase, id, nuevo) && (l !== 'arma' || !nuevo.arma)) nuevo[l] = id; else { fuera.push(EQUIPO[id]?.nombre ?? (id.startsWith('casco') || id === 'galea' ? 'casco' : 'pieza vieja')); plata += Math.round((EQUIPO[id]?.precio ?? VIEJO[id] ?? 0) * vuelve); }
    if (!nuevo.arma) { nuevo.arma = armaInicial(g.clase); if (nuevo.escudo && !leSirve(g.clase, nuevo.escudo, nuevo)) { fuera.push(EQUIPO[nuevo.escudo].nombre); plata += Math.round(EQUIPO[nuevo.escudo].precio * vuelve); delete nuevo.escudo; } } const cambio = JSON.stringify(nuevo) !== JSON.stringify(g.equipo); g.equipo = nuevo; return { cambio, fuera, plata }; };
  // Ya no hay cascos y cada clase tiene su arma: lo que quedó guardado de antes se devuelve entero, una sola vez.
  for (const f of todos('SELECT id, ludus_id, nombre, clase, equipo FROM gladiadores WHERE muerto = 0')) {
    const g = { ...f, equipo: JSON.parse(f.equipo ?? '{}') }, { cambio, fuera, plata } = acomodar(g, 1); if (!cambio) continue;
    hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify(g.equipo), g.id);
    if (f.ludus_id && fuera.length) pagar(f.ludus_id, plata, `Cambió la armería: ${g.nombre} devuelve ${fuera.map(x => x.toLowerCase()).join(' y ')}${plata ? ' y te reintegran lo que pagaste' : ''}.`);
  }
  const azarDe = o => { const k = Object.keys(o); return k[randomInt(k.length)]; };
  // El juez depende de la pelea (CONFIG.jueces: pelea). Se anota la primera vez que alguien la mira o cuando empieza, y ya no cambia.
  const juezPara = tipo => Object.keys(CONFIG.jueces).find(k => CONFIG.jueces[k].pelea.includes(tipo)) ?? Object.keys(CONFIG.jueces)[0];
  const juezPelea = p => { if (!juezDe(p.juez)) { p.juez = juezPara(p.tipo); hacer('UPDATE peleas SET juez = ? WHERE id = ?', p.juez, p.id); } return p.juez; };

  // ---------- Ludus de la computadora: completan la liga hasta que haya gente ----------
  // La última división es la de novatos: ahí empiezan todos, y los de la computadora no pasan de maestría 3.
  const ultima = () => uno('SELECT MAX(division) m FROM ludus').m ?? 0;
  function nombreBot() {
    let n = LUDUS.find(x => !uno('SELECT 1 FROM ludus WHERE nombre = ?', x)); for (let i = 2; !n; i++) { const x = `${LUDUS[randomInt(LUDUS.length)]} ${i}`; if (!uno('SELECT 1 FROM ludus WHERE nombre = ?', x)) n = x; }
    return n;
  }
  const famaBot = division => Math.max(5, 30 - division * 6 + randomInt(10));
  function nuevoBot(division, novatos) {
    const id = Number(hacer('INSERT INTO ludus (nombre, dinero, fama, division, elemento, mejoras, espacios) VALUES (?, 0, ?, ?, ?, ?, ?)', nombreBot(), famaBot(division), division, azarDe(AMBIENTES), JSON.stringify(mejorasNuevas()), JSON.stringify(espaciosNuevos())).lastInsertRowid); completarBot(id, division, novatos); return id;
  }
  // Si se llena la de novatos se abre otra debajo. La que quedó arriba sigue siendo pareja hasta que alguien se gradúe.
  const deNovatos = d => d === ultima() || d > 1 && !uno("SELECT 1 FROM gladiadores g JOIN ludus l ON l.id = g.ludus_id WHERE l.division = ? AND g.muerto = 0 AND g.clase NOT LIKE 'novato%'", d);
  function completarBot(id, division, novatos = deNovatos(division)) {
    const { elemento } = uno('SELECT elemento FROM ludus WHERE id = ?', id); let hay = plantel(id);
    if (novatos) for (const g of hay) if (g.n.maestria > 3) { hacer('DELETE FROM gladiadores WHERE id = ?', g.id); hay = hay.filter(x => x !== g); } // se fue a buscar algo mejor
    if (!novatos) for (const g of hay) { if (puedeGraduarse(g)) { g.especie = azarDe(Object.fromEntries(animalesDe(elemento).map(c => [c, 1]))); g.clase = randomInt(10) < 8 ? ESPECIES[g.especie].arma : BESTIAS[randomInt(BESTIAS.length)]; } if (!CLASES[g.clase].novato) { g.elige = eleccionSola(g); guardar(g); } }
    for (let n = hay.length; n < REGLAS.camas + (novatos ? 0 : 1); n++) agregarGlad(id, novatos ? nuevoNovato(elemento, 1 + randomInt(2)) : nuevoGraduado(elemento, 4 + randomInt(2) + Math.max(0, ultima() - division - 1)), { tactica: azarDe(TACTICAS) });
  }
  function nuevaDivision(novatos = true) { const d = ultima() + 1; for (let i = 0; i < REGLAS.porDivision; i++) nuevoBot(d, novatos); return d; }

  // ---------- Calendario ----------
  // Semana: lunes a viernes, liga todos contra todos. Sábado y domingo, Coliseo por fama.
  // Cada fecha, el mismo cruce dos veces: 1 contra 1 a la mañana y duelos con final a la tarde.
  const TURNOS = () => [[hora, 'uno', TURNO], [tarde, 'duelos', SERIE]];
  function fixture(lunes, d, entera = false) { // entera: también las fechas que pasaron con el servidor apagado, que se resuelven al ponerse al día
    const ids = todos('SELECT id FROM ludus WHERE division = ? ORDER BY id', d).map(x => x.id), n = ids.length;
    for (let r = 0; r < n - 1; r++) {
      const rueda = [ids[0], ...ids.slice(1).map((_, i, a) => a[(i + r) % a.length])], fecha = sumarDias(lunes, r);
      for (const [hh, formato, paso] of TURNOS()) {
        const t0 = R.instante(fecha, hh); if (!entera && t0 <= ahora()) continue; // liga creada a mitad de semana
        for (let k = 0; k < n / 2; k++) hacer("INSERT INTO peleas (tipo, semana, fecha, inicio, division, a, b, formato) VALUES ('liga',?,?,?,?,?,?,?)", lunes, fecha, t0 + k * paso, d, rueda[k], rueda[n - 1 - k], formato);
      }
    }
  }
  const divisiones = () => todos('SELECT DISTINCT division d FROM ludus ORDER BY d').map(x => x.d);
  function tabla(semana, d) {
    const t = new Map(todos('SELECT id, nombre, fama, clave IS NULL bot FROM ludus WHERE division = ?', d).map(l => [l.id, { ...l, pj: 0, g: 0, dif: 0 }]));
    for (const p of todos("SELECT a, b, ganador, heridas_a, heridas_b, falta_a, falta_b FROM peleas WHERE tipo = 'liga' AND serie IS NULL AND semana = ? AND division = ? AND estado = 'terminada' AND ganador IS NOT NULL", semana, d)) for (const [l, m, s] of [[p.a, 0, 1], [p.b, 1, -1]]) { const x = t.get(l); if (x) { const falto = m ? p.falta_b : p.falta_a, dif = s * (p.heridas_b - p.heridas_a); x.pj++; x.g += p.ganador === m && !falto; x.dif += falto ? Math.min(0, dif) : dif; } }
    return [...t.values()].sort((x, y) => y.g - x.g || y.dif - x.dif || y.fama - x.fama || x.id - y.id);
  }
  function armarSemana(lunes, entera) {
    if (uno("SELECT 1 FROM peleas WHERE tipo = 'liga' AND semana = ?", lunes)) return;
    const previa = sumarDias(lunes, -7);
    if (uno("SELECT 1 FROM peleas WHERE tipo = 'liga' AND semana = ?", previa)) { // sube el primero, baja el último
      const ds = divisiones();
      const T = ds.map(d => tabla(previa, d)); for (const [i, t] of T.entries()) { if (i > 0) { hacer('UPDATE ludus SET division = ? WHERE id = ?', ds[i - 1], t[0].id); pagar(t[0].id, 0, `Ganaste la división ${ds[i]}: subís de categoría.`, lunes); } if (i < T.length - 1) { hacer('UPDATE ludus SET division = ? WHERE id = ?', ds[i + 1], t.at(-1).id); pagar(t.at(-1).id, 0, `Último en la división ${ds[i]}: bajás de categoría.`, lunes); } }
      pagar(T[0][0].id, 1000, 'Campeón de la primera división.', lunes);
      // Los de la computadora que cambiaron de categoría renuevan el plantel para estar a la altura.
      for (const [i, t] of T.entries()) for (const l of [i > 0 && t[0], i < T.length - 1 && t.at(-1)]) if (l && l.bot) { hacer('DELETE FROM gladiadores WHERE ludus_id = ?', l.id); completarBot(l.id, uno('SELECT division d FROM ludus WHERE id = ?', l.id).d); }
    }
    for (const d of divisiones()) fixture(lunes, d, entera);
  }
  function invitarColiseo(viernes) {
    const semana = lunesDe(viernes), sab = sumarDias(semana, 5); if (uno("SELECT 1 FROM peleas WHERE tipo = 'coliseo' AND semana = ?", semana)) return;
    const f = todos('SELECT id, nombre, clave IS NOT NULL humano FROM ludus ORDER BY fama DESC, id LIMIT 12');
    // El domingo a la tarde, en vez de duelos con final, los cuatro a la vez.
    const crear = (lista, fecha) => { for (let k = 0; k + 1 < lista.length; k += 2) { const [a, b] = [lista[k], lista[k + 1]], j = lista.length / 2 - 1 - k / 2; for (const [hh, formato, paso] of TURNOS()) hacer("INSERT INTO peleas (tipo, semana, fecha, inicio, a, b, acepta_a, acepta_b, formato) VALUES ('coliseo',?,?,?,?,?,?,?,?)", semana, fecha, R.instante(fecha, hh) + j * paso, a.id, b.id, a.humano ? 0 : 1, b.humano ? 0 : 1, formato === 'duelos' && fecha !== sab ? 'cuatro' : formato); for (const x of [a, b]) if (x.humano) pagar(x.id, 0, `Te invitan al Coliseo el ${fecha === sab ? 'sábado' : 'domingo'}, a las ${hora} y a las ${tarde}. Hay que aceptar antes de la pelea.`, viernes); } };
    crear(f.slice(4), sab); crear(f.slice(0, 4), sumarDias(sab, 1)); // domingo: los cuatro más famosos, la mejor al final
  }
  function mercado() {
    hacer('DELETE FROM entrenadores WHERE ludus_id IS NULL');
    for (let i = 0; i < REGLAS.mercado.entrenadores; i++) { const e = nuevoEntrenador(); hacer('INSERT INTO entrenadores (nombre, area, nivel, prima, sueldo) VALUES (?,?,?,?,?)', e.nombre, e.area, e.nivel, e.prima, e.sueldo); }
  }
  // Cada lunes llega a cada ludus su tanda de voluntarios, siempre de su elemento. Los que nadie tomó se van.
  function tanda(l) { hacer('DELETE FROM gladiadores WHERE espera_en = ?', l.id); for (let i = 0; i < REGLAS.puerta.cuantos[l.mejoras.puerta - 1]; i++) agregarGlad(null, nuevoNovato(l.elemento, l.mejoras.puerta), { espera: l.id }); }
  function abrirDia(f) { mercado(); if (diaSemana(f) === 1) { for (const l of todos('SELECT * FROM ludus WHERE clave IS NOT NULL')) tanda(casa(l)); armarSemana(f, true); } if (diaSemana(f) === 5) invitarColiseo(f); }
  function cerrarDia(f) {
    for (const l of todos('SELECT * FROM ludus').map(casa)) {
      const gs = plantel(l.id), es = todos('SELECT * FROM entrenadores WHERE ludus_id = ?', l.id);
      const sueldos = l.clave ? [...gs, ...es].reduce((n, x) => n + x.sueldo, 0) : 0, debe = l.clave && l.dinero < sueldos;
      const lugar = Object.fromEntries(AREAS.map(a => [a, nivelEspacio(l.espacios[a], f)]));
      for (const g of gs) { if (g.baja_hasta < f) { g.secuela = {}; g.herida = ''; g.cura_desde = 0; } const antes = niveles(g); if (!l.clave) { const c = CLASES[g.clase]; g.entrena = ['maestria', c.principal ?? 'fuerza', c.secundaria ?? 'agilidad', 'resistencia'][randomInt(4)]; } const mal = entrenarUnDia(g, es, g.baja_hasta < f, lugar, g.estudia_hasta > f, f, Math.random()); if (mal) { g.baja_hasta = sumarDias(f, 1); g.herida = 'leve'; if (l.clave) pagar(l.id, 0, `${g.nombre} entrenó fuerte y se lastimó: descansa un día.`, f); } if (debe) g.moral = Math.max(0, g.moral - 10); guardar(g); if (!l.clave && !CLASES[g.clase].novato) { const e = JSON.stringify(equipoPara(niveles(g).maestria, g.clase)); if (e !== JSON.stringify(g.equipo)) hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', e, g.id); } // los de la computadora no compran: llevan lo de su maestría
        if (l.clave) for (const [k, n] of Object.entries(niveles(g))) if (n > antes[k]) pagar(l.id, 0, `${g.nombre} entrenó y subió a ${k === 'maestria' ? 'maestría' : k} ${n}.${k === 'maestria' && antes[k] < GRADUA && puedeGraduarse(g) ? ' Ya puede graduarse.' : ''}`, f); }
      if (l.clave) { const e = ingresos(l.mejoras, l.fama, gs.reduce((n, g) => n + g.victorias, 0)); if (e.arena) pagar(l.id, e.arena, `Exhibición en tu arena: ${publicoArena(l.mejoras, l.fama)} espectadores.`, f); if (e.taller) pagar(l.id, e.taller, 'Ventas del taller de recuerdos.', f); }
      if (sueldos) pagar(l.id, -sueldos, debe ? 'Sueldos: no alcanzó la plata y baja la moral.' : 'Sueldos del día.', f);
      if (!l.clave) completarBot(l.id, l.division);
      else if (!gs.length) pagar(l.id, 0, `${agregarGlad(l.id, nuevoNovato(l.elemento)) && plantel(l.id)[0].nombre} se ofreció a pelear por tu ludus, que se había quedado sin nadie.`, f);
    }
    hacer('DELETE FROM sesiones WHERE vence < ?', ahora());
    for (const l of todos("SELECT id FROM ludus WHERE clave LIKE 'invitado:%' AND NOT EXISTS (SELECT 1 FROM sesiones WHERE ludus_id = ludus.id)")) liberar(l.id);
  }
  function iniciar() {
    tx(() => {
      // La enfermería pasó a venir con el ludus (1/1/2027): todos quedan en nivel 1 como mínimo, y al que la había pagado se le devuelve.
      if (!meta('enfermeria1')) { for (const l of todos('SELECT id, clave, mejoras FROM ludus')) { const m = JSON.parse(l.mejoras); if (m.enfermeria >= 1 && l.clave) pagar(l.id, 2000, 'Te devolvimos lo que pagaste por la enfermería: ahora viene con el ludus.'); m.enfermeria = Math.max(1, m.enfermeria ?? 0); hacer('UPDATE ludus SET mejoras = ? WHERE id = ?', JSON.stringify(m), l.id); } meta('enfermeria1', 1); }
      if (!meta('dia')) { nuevaDivision(false); nuevaDivision(); const f = hoy(); mercado(); armarSemana(lunesDe(f)); if ([5, 6, 0].includes(diaSemana(f))) invitarColiseo(sumarDias(lunesDe(f), 4)); meta('dia', f); }
    });
    // Si el servidor se cayó en medio de una pelea, se resuelve con la misma semilla y lo que hizo el público.
    for (const p of todos("SELECT * FROM peleas WHERE estado = 'envivo'")) tx(() => { const ac = JSON.parse(p.acciones ?? '[]'); cerrarPelea(p, simular(JSON.parse(p.ficha_a), JSON.parse(p.ficha_b), p.semilla, ac, p.juez), ac, 0); });
  }

  // ---------- Peleas ----------
  // Quién sale: el titular si está sano; si no, el mejor. Los de la computadora sortean, para que no se los pueda adivinar.
  const apto = g => g.n.fuerza + g.n.agilidad + g.n.resistencia + g.n.maestria * 1.5;
  // Si no queda nadie sano, sale el menos lastimado, con la herida encima (fichaDe): la pelea se hace igual.
  // El dueño puede no mandar a nadie (falta_a, falta_b en 1): pierde la fecha y fama, y pelea un suplente parejo que no es de ningún ludus (id negativo).
  // Si a un ludus no le queda ningún gladiador vale 2: también entra un suplente, pero no pierde fama.
  const faltaDe = (p, i) => i ? p.falta_b : p.falta_a, nombreEn = (p, i) => faltaDe(p, i) && p.estado !== 'pendiente' ? 'Suplente' : uno('SELECT nombre FROM ludus WHERE id = ?', i ? p.b : p.a).nombre;
  const suplente = (g, k) => ficha({ ...parejo(g), id: -k, energia: g.energia, moral: 50 });
  const avisarFalta = p => { for (const i of [0, 1]) if (faltaDe(p, i)) { const id = i ? p.a : p.b; if (ludusDe(id).clave) pagar(id, 0, `${uno('SELECT nombre FROM ludus WHERE id = ?', i ? p.b : p.a).nombre} tuvo un inconveniente: en su lugar peleó un suplente.`, p.fecha); } };
  const porHerida = id => plantel(id).sort((x, y) => (x.baja_hasta > y.baja_hasta) - (x.baja_hasta < y.baja_hasta) || apto(y) - apto(x));
  const fichaDe = (g, fecha) => { const f = ficha(g, fecha); if (g.baja_hasta >= fecha) { const grave = gravedad(g, fecha) === 'grave' && (ludusDe(g.ludus_id)?.mejoras.enfermeria ?? 1) < 2; f.arrastra = { puntos: grave ? 2 : 1, heridas: [{ zona: 'torso', grave }] }; } return f; };
  const disponible = (id, fecha, sortea) => { const l = uno('SELECT * FROM ludus WHERE id = ?', id), ap = apto, gs = plantel(id).filter(g => g.baja_hasta < fecha); if (!gs.length) { const hs = porHerida(id); return hs.find(g => g.id === l.titular) ?? hs[0]; } if (sortea && !l.clave && gs.length) return gs[randomInt(gs.length)]; return gs.find(g => g.id === l.titular) ?? gs.sort((x, y) => ap(y) - ap(x))[0]; };
  function presentar(p) { // invitaciones: devuelve null si la pelea no se hace
    if (p.tipo === 'evento' && !p.acepta_b) { hacer("UPDATE peleas SET estado = 'cancelada' WHERE id = ?", p.id); pagar(p.a, 0, 'El ludus que invitaste a tu arena no contestó.', p.fecha); return null; }
    for (const m of ['a', 'b']) if (!p['acepta_' + m]) { // invitación sin aceptar: entra el bot más famoso libre
      const r = todos('SELECT id FROM ludus WHERE clave IS NULL AND id NOT IN (?, ?) ORDER BY fama DESC', p.a, p.b).find(x => disponible(x.id, p.fecha) && !uno("SELECT 1 FROM peleas WHERE tipo = 'coliseo' AND fecha = ? AND (a = ? OR b = ?)", p.fecha, x.id, x.id)) ?? uno('SELECT id FROM ludus WHERE clave IS NULL AND id NOT IN (?, ?) LIMIT 1', p.a, p.b);
      if (!r) { // nadie pelea en el Coliseo sin haber aceptado
        hacer("UPDATE peleas SET estado = 'cancelada' WHERE id = ?", p.id); for (const n of ['a', 'b']) if (p['acepta_' + n]) pagar(p[n], 0, 'Tu rival no aceptó y no hubo suplente: la pelea del Coliseo se suspendió.', p.fecha); return null;
      }
      p[m] = r.id; p['acepta_' + m] = 1; p['falta_' + m] = 0; hacer(`UPDATE peleas SET ${m} = ?, acepta_${m} = 1, falta_${m} = 0 WHERE id = ?`, r.id, p.id);
    }
    for (const m of ['a', 'b']) if (!p['falta_' + m] && !plantel(p[m]).length) { p['falta_' + m] = 2; hacer(`UPDATE peleas SET falta_${m} = 2 WHERE id = ?`, p.id); }
    return p.falta_a && p.falta_b ? ausencia(p) : p;
  }
  // No se presentó ninguno de los dos: no se hace, y nadie gana ni cobra.
  function ausencia(p) {
    hacer("UPDATE peleas SET estado = 'terminada', ganador = NULL, resumen = ? WHERE id = ?", JSON.stringify({ lineas: ['Ningún ludus pudo presentar gladiador.'], ausente: true }), p.id); for (const id of [p.a, p.b]) if (ludusDe(id).clave) pagar(id, 0, 'La pelea no se hizo: ninguno de los dos presentó gladiador.', p.fecha); anotar(p, [0, 1].map(i => ({ plata: 0, ...multar(p, i) }))); return null;
  }
  const multar = (p, i) => { const n = faltaDe(p, i) === 1 ? REGLAS.falta[p.tipo] : 0, id = i ? p.b : p.a; if (n) { hacer('UPDATE ludus SET fama = MAX(0, fama - ?) WHERE id = ?', n, id); pagar(id, 0, `No mandaste a nadie a pelear: perdiste ${n} de fama.`, p.fecha); } return { falta: n }; };
  function alistar(p) { // elige gladiadores; devuelve null si alguien no se presenta
    if (p.serie) return alistarDuelo(p); if (p.formato === 'cuatro') return alistarCuatro(p); if (p.formato === 'jefe') return alistarJefe(p);
    p = presentar(p); if (!p) return null;
    const ga = !p.falta_a && disponible(p.a, p.fecha, true), gb = !p.falta_b && disponible(p.b, p.fecha, true); avisarFalta(p);
    juezPelea(p); p.semilla = randomInt(2 ** 31); p.ficha_a = JSON.stringify(ga ? fichaDe(ga, p.fecha) : suplente(gb, 1)); p.ficha_b = JSON.stringify(gb ? fichaDe(gb, p.fecha) : suplente(ga, 1));
    hacer("UPDATE peleas SET estado = 'envivo', version = ?, semilla = ?, ficha_a = ?, ficha_b = ? WHERE id = ?", VERSION, p.semilla, p.ficha_a, p.ficha_b, p.id); return p;
  }
  function premios(p, w) {
    const pr = REGLAS[p.tipo], plata = [0, 0], q = { ...p, estado: 'terminada' };
    for (const [i, id] of [p.a, p.b].entries()) { if (faltaDe(p, i)) { multar(p, i); continue; } const [d, f] = i === w ? pr.gana : pr.pierde; hacer('UPDATE ludus SET fama = MAX(0, fama + ?) WHERE id = ?', f, id); plata[i] = d; pagar(id, d, `${i === w ? 'Ganaste' : 'Perdiste'} contra ${faltaDe(p, 1 - i) ? 'un suplente' : nombreEn(q, 1 - i)} ${{ liga: 'en la liga', coliseo: 'en el Coliseo', evento: i ? 'en su arena' : 'en tu arena' }[p.tipo]}${p.formato === 'duelos' ? ', en los duelos de la tarde' : ''}.`, p.fecha); }
    if (p.tipo === 'evento' && !faltaDe(p, 0)) { const l = ludusDe(p.a), n = publicoArena(l.mejoras, l.fama), t = ingresos(l.mejoras, l.fama, 0).arena; plata[0] += t; pagar(p.a, t, `Taquilla del evento: ${n} espectadores.`, p.fecha); } // si el organizador no mandó a nadie, no hay taquilla
    return plata;
  }
  // Lo que le dejó la pelea a cada ludus. Va en el resumen, pero cada uno recibe solo lo suyo (verPelea). desde: cuántas novedades tenía, para contarle las que vinieron después.
  const anotar = (p, saldo) => { saldo = saldo.map((x, i) => faltaDe(p, i) && !p.serie ? { ...x, falta: faltaDe(p, i) === 1 ? REGLAS.falta[p.tipo] : 0 } : x); const r = JSON.parse(uno('SELECT resumen FROM peleas WHERE id = ?', p.id).resumen); r.saldo = saldo.map((x, i) => ({ ...x, desde: uno('SELECT COUNT(*) n FROM novedades WHERE ludus_id = ?', i ? p.b : p.a).n })); hacer('UPDATE peleas SET resumen = ? WHERE id = ?', JSON.stringify(r), p.id); };
  // voto: promedio de pulgares, de -1 a 1. Solo en el Coliseo se puede morir.
  const sobre3 = g => Math.round(3 * g.puntos / g.aguante); // daño de 0 a 3, para comparar a los que aguantan distinto
  function cerrarPelea(p, s, acciones, voto) {
    if (p.formato === 'cuatro') return cerrarCuatro(p, s, acciones, voto); if (p.formato === 'jefe') return cerrarJefe(p, s, acciones);
    const w = s.fin.ganador, ex = explicar(s), fs = [p.ficha_a, p.ficha_b].map(JSON.parse), saldo = [{}, {}]; let vive = true;
    if (p.tipo === 'coliseo' && s.fin.motivo !== 'tiempo') vive = randomInt(1000) / 1000 < lim(0.88 + uno('SELECT fama FROM ludus WHERE id = ?', w ? p.a : p.b).fama * 0.001 + voto * 0.07, 0.75, 0.99);
    for (const i of [0, 1]) {
      const g = glad(uno('SELECT * FROM gladiadores WHERE id = ?', fs[i].id)); if (!g) continue; const gana = i === w, dano = sobre3({ puntos: s.g[i].puntos - (fs[i].arrastra?.puntos ?? 0), aguante: s.g[i].aguante }); // lo que ya traía no vuelve a contar
      g.moral = lim(g.moral + (gana ? 8 : -8), 0, 100); gana ? g.victorias++ : g.derrotas++;
      const m = g.maestria, nm = niveles(g).maestria; aprenderPeleando(g, p.tipo, gana, fs[1 - i].clase, p.serie ? REGLAS.duelos.oficio : 1); saldo[i] = { puntos: Math.round(g.maestria - m), sube: niveles(g).maestria > nm ? niveles(g).maestria : 0, gradua: nm < GRADUA && puedeGraduarse(g) }; dominar(g, s.g[i].usos, i ? p.b : p.a, p.fecha);
      lastimar(g, s.g[i].puntos - (fs[i].arrastra?.puntos ?? 0), p.fecha, i ? p.b : p.a, saldo[i]); /* en la final puede venir herido del duelo */ if (!gana && !vive) saldo[i].murio = g.muerto = 1; guardar(g);
      if (g.muerto) pagar(i ? p.b : p.a, REGLAS.coliseo.muerte, `${g.nombre} murió en el Coliseo. El organizador compensa.`, p.fecha);
    }
    hacer("UPDATE peleas SET estado = 'terminada', ganador = ?, heridas_a = ?, heridas_b = ?, acciones = ?, resumen = ? WHERE id = ?", w, sobre3(s.g[0]), sobre3(s.g[1]), JSON.stringify(acciones), JSON.stringify({ ...ex, motivo: s.fin.motivo, vive, ...(p.serie && { arrastra: [0, 1].map(i => ({ id: fs[i].id, puntos: s.g[i].puntos, heridas: s.g[i].heridas })) }) }), p.id);
    anotar(p, (p.serie ? [0, 0] : premios(p, w)).map((plata, i) => ({ ...saldo[i], plata: plata + (saldo[i].murio ? REGLAS.coliseo.muerte : 0) }))); if (p.serie) avanzarSerie(p.serie); return { ganador: w, vive, ...ex };
  }
  // Cada habilidad sube su dominio con el uso. Si una sube de nivel, se avisa al dueño.
  const dominar = (g, usos, ludus, fecha) => { const sube = usarHabilidades(g, usos); if (ludusDe(ludus)?.clave) for (const h of sube) pagar(ludus, 0, `${g.nombre} domina mejor ${h.nombre}: nivel ${h.nivel} de 5.`, fecha); };
  const resolver = p => tx(() => { p = uno('SELECT * FROM peleas WHERE id = ?', p.id); if (p?.estado !== 'pendiente') return; if (p.formato === 'duelos') return abrirSerie(p); p = alistar(p); if (p) cerrarPelea(p, simular(JSON.parse(p.ficha_a), JSON.parse(p.ficha_b), p.semilla, [], p.juez), [], 0); });

  // ---------- Los cuatro a la vez (domingo a la tarde, en el Coliseo) ----------
  // Hacen falta dos sanos de cada lado. Si alguno no los tiene, esa tarde va con duelos con final.
  function alistarCuatro(p) {
    p = presentar(p); if (!p) return null;
    const [A, B] = parejas(p);
    if (A.length < 2 || B.length < 2) { hacer("UPDATE peleas SET formato = 'duelos' WHERE id = ?", p.id); abrirSerie({ id: p.id }); return null; }
    avisarFalta(p); const f = g => g.id < 0 ? g : fichaDe(g, p.fecha); juezPelea(p); p.semilla = randomInt(2 ** 31); p.ficha_a = JSON.stringify(A.map(f)); p.ficha_b = JSON.stringify(B.map(f));
    hacer("UPDATE peleas SET estado = 'envivo', version = ?, semilla = ?, ficha_a = ?, ficha_b = ? WHERE id = ?", VERSION, p.semilla, p.ficha_a, p.ficha_b, p.id); return p;
  }
  // Cada uno aprende, se cansa y se lastima por lo suyo. Los que cayeron del ludus que pierde pueden morir: la tribuna vota una vez por todos.
  function cerrarCuatro(p, s, acciones, voto) {
    const w = s.fin.ganador, ex = explicar(s), saldo = [0, 1].map(() => ({ puntos: 0, sube: 0, gradua: false })), heridas = [0, 0], fama = uno('SELECT fama FROM ludus WHERE id = ?', w ? p.a : p.b).fama; let muertos = [0, 0], vive = true;
    for (const x of comoQuedo(s)) {
      const g = glad(uno('SELECT * FROM gladiadores WHERE id = ?', x.id)); if (!g) continue; const gana = x.bando === w, dano = Math.round(3 * x.puntos / x.aguante), sd = saldo[x.bando]; heridas[x.bando] += dano;
      g.moral = lim(g.moral + (gana ? 8 : -8), 0, 100); gana ? g.victorias++ : g.derrotas++;
      const m = g.maestria, nm = niveles(g).maestria; aprenderPeleando(g, p.tipo, gana, x.rival); dominar(g, x.usos, x.bando ? p.b : p.a, p.fecha); sd.puntos += Math.round(g.maestria - m); sd.sube = Math.max(sd.sube, niveles(g).maestria > nm ? niveles(g).maestria : 0); sd.gradua ||= nm < GRADUA && puedeGraduarse(g);
      lastimar(g, x.puntos, p.fecha, x.bando ? p.b : p.a, sd);
      if (!gana && x.cayo && x.cayo !== 'tiempo' && p.tipo === 'coliseo' && randomInt(1000) / 1000 >= lim(0.88 + fama * 0.001 + voto * 0.07, 0.75, 0.99)) { g.muerto = 1; sd.murio = 1; muertos[x.bando]++; vive = false; }
      guardar(g); if (g.muerto) pagar(x.bando ? p.b : p.a, REGLAS.coliseo.muerte, `${g.nombre} murió en el Coliseo. El organizador compensa.`, p.fecha);
    }
    hacer("UPDATE peleas SET estado = 'terminada', ganador = ?, heridas_a = ?, heridas_b = ?, acciones = ?, resumen = ? WHERE id = ?", w, heridas[0], heridas[1], JSON.stringify(acciones), JSON.stringify({ ...ex, motivo: s.fin.motivo, vive }), p.id);
    anotar(p, premios(p, w).map((plata, i) => ({ ...saldo[i], plata: plata + muertos[i] * REGLAS.coliseo.muerte }))); return { ganador: w, vive, ...ex };
  }
  // ---------- Jefe del Coliseo (sábado, horaJefe) ----------
  // Uno por semana, en orden: tiburón, oso, águila. Cada vez que vuelve trae la otra escuela de su elemento.
  const semanaNro = lunes => Math.round(Date.parse(lunes + 'T12:00:00Z') / (7 * 864e5));
  const jefeSemana = f => { const sem = lunesDe(f), sab = sumarDias(sem, 5), j = jefeDeSemana(semanaNro(sem)); return { ...j, nombre: JEFES[j.especie].nombre, titulo: JEFES[j.especie].titulo, semana: sem, fecha: sab, inicio: R.instante(sab, horaJefe) }; };
  const graduados = (id, fecha) => { const gs = plantel(id).filter(g => g.baja_hasta < fecha && !CLASES[g.clase].novato), t = uno('SELECT titular FROM ludus WHERE id = ?', id)?.titular; return gs.sort((x, y) => (y.id === t) - (x.id === t) || apto(y) - apto(x)).slice(0, 2); };
  function alistarJefe(p) {
    const A = graduados(p.a, p.fecha), [especie, clase] = (p.jefe ?? '').split(':');
    if (A.length < 2 || !ESPECIES[especie]?.jefe) { hacer("UPDATE peleas SET estado = 'terminada', ganador = NULL, resumen = ? WHERE id = ?", JSON.stringify({ lineas: ['No había dos graduados sanos para enfrentar al jefe.'], ausente: true }), p.id); pagar(p.a, 0, `No tenías dos gladiadores graduados y sanos: ${JEFES[especie]?.nombre ?? 'el jefe'} se quedó esperando.`, p.fecha); anotar(p, [{ plata: 0 }, { plata: 0 }]); return null; }
    juezPelea(p); p.semilla = randomInt(2 ** 31); p.ficha_a = JSON.stringify(A.map(g => ficha(g, p.fecha))); p.ficha_b = JSON.stringify(fichaJefe(especie, clase, Object.keys(TACTICAS)[randomInt(3)]));
    hacer("UPDATE peleas SET estado = 'envivo', version = ?, semilla = ?, ficha_a = ?, ficha_b = ? WHERE id = ?", VERSION, p.semilla, p.ficha_a, p.ficha_b, p.id); return p;
  }
  // Nadie muere contra un jefe: el que cae queda herido. Aprenden como en el Coliseo.
  function cerrarJefe(p, s, acciones) {
    const w = s.fin.ganador, ex = explicar(s), J = JSON.parse(p.ficha_b), saldo = { puntos: 0, sube: 0, gradua: false }; let heridas = 0;
    for (const x of comoQuedoJefe(s)) {
      const g = glad(uno('SELECT * FROM gladiadores WHERE id = ?', x.id)); if (!g) continue; const gana = w === 0, dano = Math.round(3 * x.puntos / x.aguante); heridas += dano;
      g.moral = lim(g.moral + (gana ? 10 : -6), 0, 100); gana ? g.victorias++ : g.derrotas++;
      const m = g.maestria, nm = niveles(g).maestria; aprenderPeleando(g, 'jefe', gana, J.clase); dominar(g, x.usos, p.a, p.fecha); saldo.puntos += Math.round(g.maestria - m); saldo.sube = Math.max(saldo.sube, niveles(g).maestria > nm ? niveles(g).maestria : 0);
      lastimar(g, x.puntos, p.fecha, p.a, saldo);
      guardar(g);
      if (gana && !g.mote) { const { mote, porque } = moteDe(x.datos, x, J.especie); hacer('UPDATE gladiadores SET mote = ?, nombre = ? WHERE id = ?', mote, `${g.nombre} ${mote}`, g.id); pagar(p.a, 0, `¡El Coliseo bautizó a ${g.nombre}! Contra ${J.nombre} ${porque}: desde hoy es ${g.nombre} ${mote}.`, p.fecha); }
    }
    const [plata, fama] = REGLAS.jefe[w === 0 ? 'gana' : 'pierde']; hacer('UPDATE ludus SET fama = MAX(0, fama + ?) WHERE id = ?', fama, p.a);
    pagar(p.a, plata, w === 0 ? `¡Le ganaron a ${J.nombre}! El Coliseo paga el premio del jefe.` : `${J.nombre} les ganó. El Coliseo paga por el espectáculo.`, p.fecha);
    hacer("UPDATE peleas SET estado = 'terminada', ganador = ?, heridas_a = ?, heridas_b = ?, acciones = ?, resumen = ? WHERE id = ?", w, heridas, Math.round(3 * s.g[1].puntos / s.g[1].aguante), JSON.stringify(acciones), JSON.stringify({ ...ex, motivo: s.fin.motivo, vive: true }), p.id);
    anotar(p, [{ ...saldo, plata }, { plata: 0 }]); return { ganador: w, vive: true, ...ex };
  }

  // ---------- Duelos con final (la pelea de la tarde) ----------
  // Primero pelean los titulares y después los otros dos. Si un ludus gana los dos duelos, gana la serie.
  // Si ganó uno cada uno, los dos ganadores pelean la final con las heridas y el cansancio que traen.
  const pareja = (id, fecha) => { const p1 = disponible(id, fecha, true); if (!p1) return []; const otro = plantel(id).filter(g => g.baja_hasta < fecha && g.id !== p1.id).sort((x, y) => apto(y) - apto(x))[0] ?? porHerida(id).find(g => g.id !== p1.id); return otro ? [p1, otro] : [p1]; };
  // Las dos parejas. Al que faltó le arma dos suplentes, parejos con los de enfrente.
  const parejas = p => { const [A, B] = [p.a, p.b].map((id, i) => faltaDe(p, i) ? null : pareja(id, p.fecha)), sup = xs => [xs[0], xs[1] ?? xs[0]].map((g, k) => suplente(g, k + 1)); return [A ?? sup(B), B ?? sup(A)]; };
  const nuevoDuelo = (p, orden, inicio, ga, gb, w) => Number(hacer("INSERT INTO peleas (tipo, semana, fecha, inicio, division, a, b, formato, serie, orden, gl_a, gl_b, falta_a, falta_b, estado, ganador, resumen) VALUES (?,?,?,?,?,?,?,'duelo',?,?,?,?,?,?,?,?,?)",
    p.tipo, p.semana, p.fecha, inicio, p.division, p.a, p.b, p.id, orden, ga ?? null, gb ?? null, p.falta_a, p.falta_b, w === undefined ? 'pendiente' : 'terminada', w ?? null, w === undefined ? null : JSON.stringify({ lineas: ['No tenía otro gladiador: el rival gana este duelo sin pelear.'], ausente: true })).lastInsertRowid);
  function abrirSerie(serie) {
    tx(() => {
      let p = uno('SELECT * FROM peleas WHERE id = ?', serie.id); if (p?.estado !== 'pendiente') return; p = presentar(p); if (!p) return;
      const [A, B] = parejas(p); avisarFalta(p);
      hacer("UPDATE peleas SET estado = 'serie', suplentes = ? WHERE id = ?", JSON.stringify([...A, ...B].filter(g => g.id < 0)), p.id);
      nuevoDuelo(p, 1, p.inicio, A[0].id, B[0].id);
      // Con un solo gladiador sano, ese duelo lo gana el rival sin pelear: el que quedó solo tiene que ganarle a los dos.
      if (A[1] && B[1]) nuevoDuelo(p, 2, p.inicio + TRAMO, A[1].id, B[1].id); else if (A[1] || B[1]) nuevoDuelo(p, 2, p.inicio + TRAMO, A[1]?.id, B[1]?.id, A[1] ? 0 : 1);
    });
    for (const d of todos("SELECT * FROM peleas WHERE serie = ? AND estado = 'pendiente' AND inicio <= ? ORDER BY orden", serie.id, ahora() - 60000)) resolver(d); // atrasada: se resuelve ya
  }
  // Un duelo de la serie: los gladiadores ya están elegidos. El de la final trae lo que le quedó de su duelo.
  function alistarDuelo(p) {
    const sup = JSON.parse(uno('SELECT suplentes FROM peleas WHERE id = ?', p.serie).suplentes ?? '[]'), g = [p.gl_a, p.gl_b].map((id, i) => id < 0 ? sup.find(x => x.id === id) : glad(uno('SELECT * FROM gladiadores WHERE id = ? AND ludus_id = ? AND muerto = 0', id, i ? p.b : p.a)));
    if (!g[0] || !g[1]) { // se fue del ludus (un invitado que cerró sesión)
      hacer("UPDATE peleas SET estado = 'terminada', ganador = ?, resumen = ? WHERE id = ?", g[0] ? 0 : g[1] ? 1 : null, JSON.stringify({ lineas: ['Un gladiador no se presentó.'], ausente: true }), p.id); anotar(p, [{ plata: 0 }, { plata: 0 }]); avanzarSerie(p.serie); return null;
    }
    const trae = {}; if (p.orden === 3) for (const d of todos("SELECT resumen FROM peleas WHERE serie = ? AND orden < 3 AND estado = 'terminada'", p.serie)) for (const x of JSON.parse(d.resumen).arrastra ?? []) trae[x.id] = { puntos: x.puntos, heridas: x.heridas };
    // El que viene lastimado del duelo trae sus heridas (arrastra) y nada más: si además peleara con los niveles que le sacaron esas heridas, las pagaría dos veces.
    const f = x => JSON.stringify({ ...(x.id < 0 ? x : trae[x.id] ? ficha(x) : fichaDe(x, p.fecha)), ...(trae[x.id] && { arrastra: trae[x.id] }) });
    juezPelea(p); p.semilla = randomInt(2 ** 31); p.ficha_a = f(g[0]); p.ficha_b = f(g[1]);
    hacer("UPDATE peleas SET estado = 'envivo', version = ?, semilla = ?, ficha_a = ?, ficha_b = ? WHERE id = ?", VERSION, p.semilla, p.ficha_a, p.ficha_b, p.id); return p;
  }
  // Después de cada duelo: arma la final o cierra la serie.
  function avanzarSerie(id) {
    const p = uno('SELECT * FROM peleas WHERE id = ?', id); if (p?.estado !== 'serie') return;
    const ds = todos('SELECT * FROM peleas WHERE serie = ? ORDER BY orden', id); if (ds.some(d => d.estado !== 'terminada')) return;
    const [d1, d2, d3] = ds; let w;
    if (d3 || !d2) w = (d3 ?? d1).ganador;
    else if (d1.ganador === d2.ganador || d1.ganador === null || d2.ganador === null) w = d1.ganador ?? d2.ganador;
    else { // uno y uno: final entre los ganadores
      const de = d => d.ganador ? d.gl_b : d.gl_a, [x, y] = d1.ganador === 0 ? [de(d1), de(d2)] : [de(d2), de(d1)], cuando = p.inicio + 2 * TRAMO;
      const f = nuevoDuelo(p, 3, Math.max(cuando, ahora()), x, y); if (cuando <= ahora() - 60000) resolver({ id: f }); return;
    }
    const L = i => faltaDe(p, i) ? 'El suplente' : nombreEn(p, i), suma = k => ds.reduce((n, d) => n + (d[k] ?? 0), 0);
    const lineas = w === null ? ['Ningún ludus pudo presentar gladiador.'] : [`${L(w)} ganó ${d3 ? 'la final' : d2 ? 'los dos duelos' : 'el único duelo'}.`];
    hacer("UPDATE peleas SET estado = 'terminada', ganador = ?, heridas_a = ?, heridas_b = ?, resumen = ? WHERE id = ?", w, suma('heridas_a'), suma('heridas_b'), JSON.stringify({ lineas, duelos: ds.map(d => d.id), ausente: w === null }), id);
    // Lo que le dejó la tarde a cada ludus: el premio más lo que aprendieron sus gladiadores en los duelos.
    const de = i => ds.map(d => JSON.parse(d.resumen ?? '{}').saldo?.[i] ?? {}), plata = w === null ? [0, 0] : premios(p, w);
    anotar(p, [0, 1].map(i => { const xs = de(i), herido = xs.map(x => x.herido).filter(Boolean).sort().at(-1); return { plata: plata[i] + xs.reduce((n, x) => n + (x.plata ?? 0), 0), puntos: xs.reduce((n, x) => n + (x.puntos ?? 0), 0), sube: Math.max(0, ...xs.map(x => x.sube ?? 0)), gradua: xs.some(x => x.gradua), ...(herido && { herido }), ...(xs.some(x => x.murio) && { murio: 1 }) }; }));
  }

  const emitir = (v, o) => { const t = `data: ${JSON.stringify(o)}\n\n`; for (const c of v.clientes) c.writableLength > 1e6 ? c.destroy() : c.write(t); };
  function enVivo(p) {
    p = tx(() => { const q = uno('SELECT * FROM peleas WHERE id = ?', p.id); return q?.estado === 'pendiente' ? alistar(q) : null; }); if (!p) return;
    const v = { p, s: crearCombate(JSON.parse(p.ficha_a), JSON.parse(p.ficha_b), p.semilla, p.juez), acciones: [], publico: [], clientes: new Set(), votos: new Map(), ultima: new Map(), tarjetas: new Map(), etapa: 'previa', ludus: [0, 1].map(i => nombreEn({ ...p, estado: 'envivo' }, i)) };
    vivas.set(p.id, v); let base = performance.now() + previa * 1000; v.empieza = Date.now() + previa * 1000;
    const paso = () => {
      try {
        v.etapa = 'pelea';
        // Se avanza lo que haga falta para quedar al día con el reloj real (cámara lenta incluida).
        while (!v.s.fin && base + v.s.real * 1000 / ritmo <= performance.now()) { avanzar(v.s); const f = foto(v.s); if (v.publico.length) f.ev = [...v.publico.splice(0), ...f.ev]; emitir(v, { k: 'foto', f }); }
        if (!v.s.fin) { v.timer = setTimeout(paso, Math.max(1, base + v.s.real * 1000 / ritmo - performance.now())); return; }
        const hayVoto = p.tipo === 'coliseo' && v.s.fin.motivo !== 'tiempo'; if (hayVoto) { v.etapa = 'voto'; emitir(v, { k: 'voto', segundos: voto }); }
        v.timer = setTimeout(() => { try { const n = [...v.votos.values()], r = tx(() => cerrarPelea(p, v.s, v.acciones, n.length ? n.reduce((x, y) => x + y) / n.length : 0)); emitir(v, { k: 'fin', r }); } catch (e) { console.error('No se pudo cerrar la pelea', p.id, e); } finally { for (const c of v.clientes) c.end(); vivas.delete(p.id); } }, hayVoto ? voto * 1000 : 1500);
      } catch (e) { console.error('Se cortó la pelea', p.id, e); for (const c of v.clientes) c.end(); vivas.delete(p.id); }
    };
    v.timer = setTimeout(paso, previa * 1000);
  }

  // Enfermería: cura sola, por orden (turnosEnfermeria en reglas.js). Corre en cada latido, después de las peleas.
  function curar() {
    const t = ahora(), f = hoy(), por = new Map();
    for (const g of todos('SELECT id, ludus_id, nombre, herida, cura_desde, baja_hasta FROM gladiadores WHERE muerto = 0 AND ludus_id IS NOT NULL AND (baja_hasta >= ? OR cura_desde > 0)', f)) {
      if (!(g.baja_hasta >= f)) { hacer("UPDATE gladiadores SET herida = '', cura_desde = 0 WHERE id = ?", g.id); continue; } // se le pasó la baja sola
      if (!por.has(g.ludus_id)) por.set(g.ludus_id, []); por.get(g.ludus_id).push({ ...g, herida: gravedad(g, f) });
    }
    for (const [id, hs] of por) { const l = ludusDe(id), tu = turnosEnfermeria(hs, l.mejoras.enfermeria, t);
      for (const g of hs) { const x = tu[g.id];
        if (x.hasta <= t) { hacer("UPDATE gladiadores SET baja_hasta = '', secuela = '{}', herida = '', cura_desde = 0 WHERE id = ?", g.id); if (l.clave) pagar(id, 0, `${g.nombre} salió curado de la enfermería.`, f); }
        else if (x.desde <= t && !(g.cura_desde > 0)) hacer('UPDATE gladiadores SET cura_desde = ? WHERE id = ?', x.desde, g.id); } }
  }

  // Se llama seguido. Pone al día el mundo aunque el servidor haya estado apagado.
  function latido() {
    const f = hoy();
    while (meta('dia') < f && !vivas.size) {
      const d = meta('dia'); for (const p of todos("SELECT * FROM peleas WHERE estado = 'pendiente' AND fecha <= ? ORDER BY inicio, id", d)) resolver(p);
      tx(() => { cerrarDia(d); const s = sumarDias(d, 1); abrirDia(s); meta('dia', s); });
    }
    for (const p of todos("SELECT * FROM peleas WHERE estado = 'pendiente' AND inicio <= ? ORDER BY inicio, id", ahora())) ahora() - p.inicio > 60000 ? resolver(p) : p.formato === 'duelos' ? abrirSerie(p) : enVivo(p);
    tx(curar);
  }

  // ---------- Lo que hace cada jugador ----------
  function registrar(nombre, clave, elemento) {
    return tx(() => {
      if (uno('SELECT 1 FROM ludus WHERE nombre = ?', nombre)) falla('Ya hay un ludus con ese nombre.');
      const libre = () => todos('SELECT id FROM ludus WHERE clave IS NULL ORDER BY division DESC, id').find(x => ![...vivas.values()].some(v => v.p.a === x.id || v.p.b === x.id) && !uno("SELECT 1 FROM peleas WHERE estado = 'serie' AND (a = ? OR b = ?)", x.id, x.id)), deAbajo = () => { const l = libre(); return l && uno('SELECT division d FROM ludus WHERE id = ?', l.id).d > 1 ? l : null; }; // a primera se llega subiendo
      let l = deAbajo(); if (!l) { const d = nuevaDivision(); fixture(lunesDe(hoy()), d); l = deAbajo(); }
      // Toma el lugar de un ludus de la computadora, con sus fechas de liga. El Coliseo lo tiene que aceptar.
      for (const m of ['a', 'b']) hacer(`UPDATE peleas SET acepta_${m} = 0 WHERE tipo = 'coliseo' AND estado = 'pendiente' AND ${m} = ?`, l.id);
      hacer('DELETE FROM gladiadores WHERE ludus_id = ?', l.id); hacer('DELETE FROM novedades WHERE ludus_id = ?', l.id); sucesos.olvidar(l.id);
      hacer('UPDATE ludus SET nombre = ?, clave = ?, dinero = ?, fama = ?, titular = NULL, elemento = ?, mejoras = ?, espacios = ? WHERE id = ?', nombre, clave, REGLAS.dineroInicial, REGLAS.famaInicial, elemento, JSON.stringify(mejorasNuevas()), JSON.stringify(espaciosNuevos()), l.id);
for (let i = 0; i < REGLAS.camas; i++) agregarGlad(l.id, nuevoNovato(elemento)); tanda(ludusDe(l.id));
      meta('alta' + l.id, ahora()); pagar(l.id, 0, `Abriste tu ludus de ${min(AMBIENTES[elemento].nombre)} con dos novatos.`); return l.id;
    });
  }
  // Un invitado no tiene cómo volver: al cerrar sesión, o cuando se le vence, su ludus pasa a la computadora y sigue la liga.
  const invitado = id => !!uno("SELECT 1 FROM ludus WHERE id = ? AND clave LIKE 'invitado:%'", id);
  const liberar = id => tx(() => {
    sucesos.olvidar(id);
    const { division } = ludusDe(id); hacer('DELETE FROM gladiadores WHERE ludus_id = ? OR espera_en = ?', id, id); for (const t of ['sesiones', 'entrenadores', 'novedades']) hacer(`DELETE FROM ${t} WHERE ludus_id = ?`, id);
    hacer('UPDATE ludus SET nombre = ?, clave = NULL, dinero = 0, fama = ?, titular = NULL, mejoras = ?, espacios = ? WHERE id = ?', nombreBot(), famaBot(division), JSON.stringify(mejorasNuevas()), JSON.stringify(espaciosNuevos()), id);
    hacer("UPDATE peleas SET estado = 'cancelada' WHERE tipo = 'evento' AND estado = 'pendiente' AND (a = ? OR b = ?)", id, id); hacer("DELETE FROM peleas WHERE tipo = 'jefe' AND estado = 'pendiente' AND a = ?", id); for (const m of ['a', 'b']) hacer(`UPDATE peleas SET acepta_${m} = 1 WHERE tipo = 'coliseo' AND estado = 'pendiente' AND ${m} = ?`, id);
    for (const m of ['a', 'b']) hacer(`UPDATE peleas SET falta_${m} = 0 WHERE estado = 'pendiente' AND ${m} = ?`, id);
    completarBot(id, division);
  });
  const min = t => t.toLowerCase();
  const ocupado = id => [...vivas.values()].some(v => [v.p.ficha_a, v.p.ficha_b].some(f => [].concat(JSON.parse(f)).some(x => x.id === id)));
  const mio = (yo, id) => glad(uno('SELECT * FROM gladiadores WHERE id = ? AND ludus_id = ? AND muerto = 0', id, yo)) ?? falla('Ese gladiador no es de tu ludus.');
  const cobrar = (yo, x) => { if (uno('SELECT dinero FROM ludus WHERE id = ?', yo).dinero < (x.prima ?? x)) falla('No te alcanza la plata.'); };
  const afuera = (v, yo) => { if ((v.tarjetas.get(yo) ?? 0) >= 2) falla(`${juezDe(v.s.juez)?.nombre ?? 'El juez'} te sacó del estadio. Tu gladiador sigue solo.`); };
  const duenio = (v, yo) => v.p.a === yo && !v.p.falta_a ? 0 : v.p.b === yo && !v.p.falta_b ? 1 : falla('Ese gladiador no es tuyo.');
  function mandar(v, bando, o) { const a = { tick: v.s.tick, bando, ...o }, r = accionJugador(v.s, bando, a); if (r.ok) { v.acciones.push(a); hacer('UPDATE peleas SET acciones = ? WHERE id = ?', JSON.stringify(v.acciones), v.p.id); } return r; }
  const sucesos = crearSucesos({ uno, todos, hacer, tx, hoy, sumarDias, plantel, guardar, ludusDe, pagar, ocupado: id => ocupado(id) || !!uno("SELECT 1 FROM peleas p JOIN gladiadores g ON g.ludus_id IN (p.a, p.b) WHERE p.estado = 'serie' AND g.id = ?", id), falla, azar: randomInt, desde: id => { const t = meta('alta' + id); return t ? R.fecha(+t) : ''; } });
  const acciones = {
    suceso: (yo, o) => sucesos.elegir(yo, o),
    // Ponerle nombre (o dejar el que trae): se pregunta al llegar. El mote, si lo ganó, se queda.
    nombrar(yo, { id, nombre }) {
      const g = mio(yo, id); let n = g.mote ? g.nombre.slice(0, -g.mote.length - 1) : g.nombre;
      if (nombre !== undefined) { n = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ') : ''; if (n.length < 2 || n.length > 14 || !/^\p{L}[\p{L} '.-]*$/u.test(n)) falla('El nombre va de 2 a 14 letras.'); }
      hacer('UPDATE gladiadores SET nombre = ?, bautizado = 1 WHERE id = ?', g.mote ? `${n} ${g.mote}` : n, id);
    },
    gladiador(yo, { id, entrena, tactica, titular, ritmo }) {
      mio(yo, id);
      if (entrena !== undefined) { if (typeof entrena !== 'string' || !entrenable(entrena)) falla('Ese entrenamiento no existe.'); hacer('UPDATE gladiadores SET entrena = ? WHERE id = ?', entrena, id); }
      if (tactica !== undefined) { if (!Object.hasOwn(TACTICAS, tactica)) falla('Esa táctica no existe.'); hacer('UPDATE gladiadores SET tactica = ? WHERE id = ?', tactica, id); }
      if (ritmo !== undefined) { if (!Object.hasOwn(REGLAS.entrenar.ritmos, ritmo)) falla('Ese ritmo no existe.'); hacer('UPDATE gladiadores SET ritmo = ? WHERE id = ?', ritmo, id); }
      if (titular) hacer('UPDATE ludus SET titular = ? WHERE id = ?', id, yo);
    },
    // La nota la pone el servidor con los toques, y no acepta más rápido de lo que dura el minijuego.
    entreno(yo, { id, marcas }) {
      const g = mio(yo, id), r = retos.get(id); if (!r || r.yo !== yo) falla('Ese entrenamiento venció. Empezalo de nuevo.');
      if (!Array.isArray(marcas) || marcas.length > 400) falla('No se entendió el entrenamiento.'); if (g.jugo === hoy()) falla(`${g.nombre} ya hizo su ejercicio de hoy.`);
      if (Date.now() - r.desde < (r.R.dura - 1) * 1000) falla('Todavía no terminó el ejercicio.'); retos.delete(id);
      const n = nota(r.R, deMano(r.R, marcas)), antes = g.marca_area === r.R.area && g.marca_hasta >= hoy() ? g.marca : 0; hacer('UPDATE gladiadores SET jugo = ?, ultima = ? WHERE id = ?', hoy(), n, id);
      if (n >= antes) hacer('UPDATE gladiadores SET marca = ?, marca_area = ?, marca_hasta = ? WHERE id = ?', n, r.R.area, sumarDias(hoy(), REGLAS.entrenar.noches - 1), id);
    },
    contratar(yo, { id }) {
      const g = uno('SELECT * FROM gladiadores WHERE id = ? AND espera_en = ?', id, yo) ?? falla('Ese voluntario ya no está en tu puerta.'), l = ludusDe(yo); cobrar(yo, g); if (plantel(yo).length >= camas(l)) falla(l.mejoras.cama ? 'No hay más camas. Para contratar hay que despedir a uno.' : 'No hay más camas. Despedí a uno o agregá la tercera cama.');
      hacer('UPDATE gladiadores SET ludus_id = ?, espera_en = NULL WHERE id = ?', yo, id); pagar(yo, -g.prima, `Firmó ${g.nombre}.`);
    },
    // Deja de ser novato: elige uno de los dos animales de su elemento y cualquier arma, y se le compra el equipo.
    // Sin especie (lo de antes), el animal es el de la clase.
    graduar(yo, { id, clase, especie = clase }) {
      const g = mio(yo, id); if (!CLASES[g.clase].novato) falla('Ya se graduó.'); if (!puedeGraduarse(g)) falla('Se gradúa con maestría 4.'); if (!animalesDe(CLASES[g.clase].ambiente).includes(especie)) falla('Ese animal no es de su elemento.'); if (!BESTIAS.includes(clase)) falla('Esa arma no existe.'); if (ocupado(id)) falla('Está peleando.');
      const c = costoEquipo(g, clase); cobrar(yo, c); g.clase = clase; g.especie = especie; guardar(g); pagar(yo, -c, `${g.nombre} se graduó: ahora es ${min(nombreDe(g))}.`);
      if (EQUIPO[g.equipo.arma]?.nivel === 1) g.equipo.arma = armaInicial(clase); // la de hierro se cambia por la de su clase; una mejorada se queda
      const { fuera, plata } = acomodar(g, VUELVE); hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify(g.equipo), id); // el arma de novato se cambia por la de su clase
      if (fuera.length) pagar(yo, plata, `${g.nombre} ya no usa ${fuera.map(x => x.toLowerCase()).join(' ni ')}: se vendió por la mitad.`);
    },
    // Anotarse (o bajarse) para el jefe de esta semana. Uno por ludus y por semana; hace falta tener dos graduados.
    jefe(yo, { entra }) {
      const J = jefeSemana(hoy()), ya = uno("SELECT * FROM peleas WHERE tipo = 'jefe' AND semana = ? AND a = ? AND estado <> 'cancelada'", J.semana, yo);
      if (!entra) { if (ya?.estado !== 'pendiente') falla('No estás anotado.'); hacer('DELETE FROM peleas WHERE id = ?', ya.id); return; }
      if (ya) falla(ya.estado === 'pendiente' ? 'Ya estás anotado.' : `Ya enfrentaste a ${J.nombre} esta semana.`); if (ahora() >= J.inicio - 60000) falla(`${J.nombre} ya está en la arena. Vuelve la semana que viene.`);
      if (plantel(yo).filter(g => !CLASES[g.clase].novato).length < 2) falla('Hacen falta dos gladiadores graduados.');
      const n = uno("SELECT COALESCE(MAX(inicio), ? - ?) n FROM peleas WHERE tipo = 'jefe' AND semana = ?", J.inicio, TURNO, J.semana).n;
      hacer("INSERT INTO peleas (tipo, semana, fecha, inicio, a, b, formato, jefe) VALUES ('jefe',?,?,?,?,?,'jefe',?)", J.semana, J.fecha, n + TURNO, yo, yo, `${J.especie}:${J.clase}`);
      pagar(yo, 0, `Te anotaste para enfrentar a ${J.nombre} el sábado.`);
    },
    // Una de dos habilidades por nivel. Cambiarla después cuesta plata y unos días sin ella.
    elegir(yo, { id, nivel, op }) {
      const g = mio(yo, id); if (CLASES[g.clase].novato || !NIVELES_HAB.includes(nivel)) falla('Todavía no puede elegir eso.'); const h = opcionesDe(g.clase, nivel).find(x => x.op === op) ?? falla('Esa habilidad no existe.');
      if (g.elige[nivel] === op) falla('Ya la tiene.'); if (!cumple(g.n, requisitos(g.clase, h))) falla('Todavía no cumple lo que pide.'); if (ocupado(id)) falla('Está peleando.');
      if (g.elige[nivel]) { if (g.estudia_hasta > hoy()) falla('Ya está aprendiendo otra.'); const c = REGLAS.cambio.costo[nivel]; cobrar(yo, c); g.estudia = nivel; g.estudia_hasta = sumarDias(hoy(), REGLAS.cambio.dias); pagar(yo, -c, `${g.nombre} cambia de habilidad y aprende ${h.nombre}.`); }
      g.elige[nivel] = op; guardar(g);
    },
    obra(yo, { espacio }) {
      const l = ludusDe(yo), E = REGLAS.espacios; if (!AREAS.includes(espacio)) falla('Ese espacio no existe.'); const e = l.espacios[espacio]; if (e.hasta > hoy()) falla('Ya hay una obra ahí.'); if (e.n >= E.costo.length) falla('Ya está al máximo.');
      const c = E.costo[e.n]; cobrar(yo, c); l.espacios[espacio] = { n: e.n + 1, hasta: sumarDias(hoy(), E.dias[e.n]) }; hacer('UPDATE ludus SET espacios = ? WHERE id = ?', JSON.stringify(l.espacios), yo); pagar(yo, -c, `Obra en el espacio de ${espacio === 'maestria' ? 'maestría' : espacio}, nivel ${e.n + 1}.`);
    },
    mejorar(yo, { mejora }) {
      const l = ludusDe(yo); if (!Object.hasOwn(MEJORAS, mejora ?? '')) falla('Esa mejora no existe.'); const M = MEJORAS[mejora], n = l.mejoras[mejora]; if (n >= M.costo.length) falla('Ya está al máximo.'); if (M.pide && !l.mejoras[M.pide]) falla(`Primero hace falta ${min(MEJORAS[M.pide].nombre)}.`);
      cobrar(yo, M.costo[n]); l.mejoras[mejora]++; hacer('UPDATE ludus SET mejoras = ? WHERE id = ?', JSON.stringify(l.mejoras), yo); pagar(yo, -M.costo[n], `${M.nombre}${M.costo.length > 1 ? `, nivel ${n + 1}` : ''}.`);
    },
    // Con la arena en nivel 3: una pelea por semana en casa, mañana, contra el ludus que se invite.
    evento(yo, { rival }) {
      const l = ludusDe(yo), f = sumarDias(hoy(), 1); if (l.mejoras.arena < 3) falla('Hace falta la arena propia en nivel 3.'); const r = Number.isInteger(rival) && rival !== yo && uno('SELECT * FROM ludus WHERE id = ?', rival) || falla('Ese ludus no existe.');
      if (uno("SELECT 1 FROM peleas WHERE tipo = 'evento' AND a = ? AND fecha > ? AND estado <> 'cancelada'", yo, sumarDias(hoy(), -7))) falla('Se puede organizar un evento por semana.'); const n = uno("SELECT COUNT(*) n FROM peleas WHERE tipo = 'evento' AND fecha = ?", f).n; if (n >= 6) falla('Mañana ya hay demasiados eventos. Probá otro día.');
      hacer("INSERT INTO peleas (tipo, semana, fecha, inicio, a, b, acepta_b) VALUES ('evento',?,?,?,?,?,?)", lunesDe(f), f, R.instante(f, hora) + (6 + n) * TURNO, yo, r.id, r.clave ? 0 : 1); if (r.clave) pagar(r.id, 0, `${l.nombre} te invita a pelear mañana en su arena.`);
    },
    despedir(yo, { id }) { const g = mio(yo, id); if (ocupado(id)) falla('Está peleando.'); if (plantel(yo).length <= 1) falla('Tiene que quedar al menos uno.'); hacer('DELETE FROM gladiadores WHERE id = ?', id); const vuelve = Math.round(Object.values(g.equipo ?? {}).reduce((n, x) => n + (EQUIPO[x]?.precio ?? 0), 0) * VUELVE); pagar(yo, vuelve, `${g.nombre} dejó el ludus.${vuelve ? ' Vendiste su equipo por la mitad.' : ''}`); }, // el equipo se vende, como al sacarlo
    contratarEntrenador(yo, { id }) {
      const e = uno('SELECT * FROM entrenadores WHERE id = ? AND ludus_id IS NULL', id) ?? falla('Ya firmó con otro ludus.'); cobrar(yo, e); if (uno('SELECT COUNT(*) n FROM entrenadores WHERE ludus_id = ?', yo).n >= REGLAS.maxEntrenadores + ludusDe(yo).mejoras.casa) falla('No hay lugar para otro entrenador.');
      hacer('UPDATE entrenadores SET ludus_id = ? WHERE id = ?', yo, id); pagar(yo, -e.prima, `Llegó el entrenador ${e.nombre}.`);
    },
    // Comprar una pieza y ponérsela. La que tenía en ese lugar se vende sola, por la mitad de lo que costó.
    equipar(yo, { id, pieza }) {
      const g = mio(yo, id), e = Object.hasOwn(EQUIPO, pieza ?? '') ? EQUIPO[pieza] : falla('Esa pieza no existe.'); if (ocupado(id)) falla('Está peleando.');
      if (!leSirve(g.clase, pieza, g.equipo)) falla(e.lugar === 'arma' ? 'Hasta graduarse pelea con espada.' : !otraMano(g.equipo.arma).length ? 'Su arma ocupa las dos manos.' : 'No es para su arma.');
      const antes = g.equipo[e.lugar]; if (antes === pieza) falla('Ya la tiene puesta.');
      const suelta = e.lugar === 'arma' && g.equipo.escudo && !leSirve(g.clase, g.equipo.escudo, { arma: pieza }) ? g.equipo.escudo : null; // un arma a dos manos deja sin lugar al escudo
      const vuelve = Math.round(((EQUIPO[antes]?.precio ?? 0) + (EQUIPO[suelta]?.precio ?? 0)) * VUELVE), vende = [antes, suelta].filter(x => EQUIPO[x]).map(x => EQUIPO[x].nombre.toLowerCase());
      cobrar(yo, e.precio - vuelve); g.equipo[e.lugar] = pieza; if (suelta) delete g.equipo.escudo; hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify(g.equipo), id);
      pagar(yo, vuelve - e.precio, `${g.nombre} estrena ${e.nombre.toLowerCase()}${vende.length ? `; vendiste ${vende.join(' y ')}` : ''}.`);
    },
    // Sacarse una pieza: se vende por la mitad. El arma no se saca, porque sin ella no pelea.
    sacarEquipo(yo, { id, lugar }) {
      const g = mio(yo, id); if (!Object.hasOwn(LUGARES, lugar ?? '')) falla('Ese lugar no existe.'); if (lugar === 'arma') falla('Sin arma no puede pelear. Comprale otra y se cambia sola.'); const antes = Object.hasOwn(g.equipo, lugar) ? g.equipo[lugar] : falla('No tiene nada ahí.'); if (ocupado(id)) falla('Está peleando.');
      delete g.equipo[lugar]; hacer('UPDATE gladiadores SET equipo = ? WHERE id = ?', JSON.stringify(g.equipo), id); const vuelve = Math.round((EQUIPO[antes]?.precio ?? 0) * VUELVE);
      pagar(yo, vuelve, `Vendiste ${(EQUIPO[antes]?.nombre ?? 'la pieza').toLowerCase()} de ${g.nombre}.`);
    },
    despedirEntrenador(yo, { id }) { if (!hacer('DELETE FROM entrenadores WHERE id = ? AND ludus_id = ?', id, yo).changes) falla('Ese entrenador no es tuyo.'); },
    // No mandar a nadie a una pelea propia, o arrepentirse. El rival se entera recién cuando empieza.
    presentarse(yo, { id, va }) {
      const p = uno("SELECT * FROM peleas WHERE id = ? AND tipo <> 'jefe' AND serie IS NULL AND estado = 'pendiente' AND (a = ? OR b = ?)", id, yo, yo) ?? falla('Esa pelea ya empezó.');
      hacer(`UPDATE peleas SET falta_${p.a === yo ? 'a' : 'b'} = ? WHERE id = ?`, va ? 0 : 1, id);
    },
    invitacion(yo, { id, acepta }) {
      const p = uno("SELECT * FROM peleas WHERE id = ? AND tipo IN ('coliseo', 'evento') AND estado = 'pendiente' AND (a = ? OR b = ?)", id, yo, yo) ?? falla('Esa invitación ya no está.');
      const m = p.a === yo ? 'a' : 'b'; // en el Coliseo se acepta el día entero: la pelea de las 12 y los duelos de las 19
      if (p.tipo === 'coliseo') hacer(`UPDATE peleas SET acepta_${m} = ? WHERE tipo = 'coliseo' AND estado = 'pendiente' AND serie IS NULL AND fecha = ? AND a = ? AND b = ?`, acepta ? 1 : 0, p.fecha, p.a, p.b); else hacer(`UPDATE peleas SET acepta_${m} = ? WHERE id = ?`, acepta ? 1 : 0, id);
    },
    publico(yo, { id, tipo, bando }) {
      const v = vivas.get(id); if (!v || v.etapa !== 'pelea') falla('La pelea no está en juego.');
      if (bando !== 0 && bando !== 1) falla('Elegí a quién apoyás.'); const propio = v.p.a === yo && !v.p.falta_a ? 0 : v.p.b === yo && !v.p.falta_b ? 1 : bando; if (propio !== bando) falla('No podés jugar contra tu gladiador.'); // el que no mandó a nadie mira como cualquiera
      if (v.p.tipo === 'jefe' && bando !== 0) falla('Al jefe no lo alienta nadie.'); // si no, un rival lo usaría contra el ludus
      const duenio = v.p.tipo === 'jefe' ? v.p.a : [v.p.falta_a ? null : v.p.a, v.p.falta_b ? null : v.p.b][bando]; if (duenio !== yo && [...v.clientes].some(c => c.duenio === duenio)) falla('Su dueño está mirando: esa tribuna la maneja él.'); // la tribuna es del ludus
      afuera(v, yo); if ((v.ultima.get(yo) ?? 0) > Date.now() - 4000) falla('Esperá unos segundos.');
      const tick = v.s.tick, r = accionPublico(v.s, bando, tipo); if (!r.ok) falla({ espera: 'Hay que esperar un poco para repetirlo.', fin: 'La pelea terminó.' }[r.motivo] ?? 'Ahora no puede.');
      const nombre = uno('SELECT nombre FROM ludus WHERE id = ?', yo).nombre;
      v.ultima.set(yo, Date.now()); v.acciones.push({ tick, bando, tipo }); hacer('UPDATE peleas SET acciones = ? WHERE id = ?', JSON.stringify(v.acciones), id); /* por si se cae el servidor */ v.publico.push({ t: 'publico', de: bando, tipo, quien: nombre });
      if (!r.visto) return {};
      // El juez vio la trampa: la tarjeta es para quien la hizo, nunca para el gladiador que apoya. La segunda lo saca del estadio.
      const n = (v.tarjetas.get(yo) ?? 0) + 1, tarjeta = n >= 2 ? 'roja' : 'amarilla'; v.tarjetas.set(yo, n);
      v.publico.push({ t: 'tarjeta', de: bando, tipo, quien: nombre, tarjeta, juez: v.s.juez });
      if (tarjeta === 'roja' && propio === bando && [v.p.a, v.p.b].includes(yo)) mandar(v, bando, { tipo: 'manual', valor: false }); // el dueño expulsado deja de manejarlo: sigue solo
      return { tarjeta };
    },
    // Solo el dueño maneja a su gladiador, y se guarda como lo de la tribuna para que la repetición sea igual.
    habilidad(yo, { id, hab }) {
      const v = vivas.get(id); if (!v || v.etapa !== 'pelea') falla('La pelea no está en juego.'); afuera(v, yo);
      if (typeof hab !== 'string') falla('No tiene esa habilidad.');
      const r = mandar(v, duenio(v, yo), { tipo: 'habilidad', hab }); if (!r.ok) falla({ 'no-tiene': 'No tiene esa habilidad.', espera: 'Todavía no está lista.', aire: 'No le da el aire.', vendido: 'Ahora no puede.', fin: 'La pelea terminó.' }[r.motivo] ?? 'Ahora no puede.');
    },
    // lado 1 o -1: hacia cuál costado salta.
    esquivar(yo, { id, lado }) {
      const v = vivas.get(id); if (!v || v.etapa !== 'pelea') falla('La pelea no está en juego.'); afuera(v, yo); if (lado !== 1 && lado !== -1) falla('Elegí un costado.');
      const r = mandar(v, duenio(v, yo), { tipo: 'esquivar', valor: lado }); if (!r.ok) falla({ espera: 'Todavía no puede saltar de nuevo.', aire: 'No le da el aire.', vendido: 'Ahora no puede.', 'no-sabe': 'Aprende a esquivar con maestría 3.', fin: 'La pelea terminó.' }[r.motivo] ?? 'Ahora no puede.');
    },
    manual(yo, { id, valor }) { const v = vivas.get(id); if (!v || v.s.fin) falla('La pelea no está en juego.'); afuera(v, yo); mandar(v, duenio(v, yo), { tipo: 'manual', valor: !!valor }); },
    voto(yo, { id, vive }) { const v = vivas.get(id); if (v?.etapa !== 'voto') falla('No es momento de votar.'); v.votos.set(yo, vive ? 1 : -1); },
  };
  const verPelea = (p, yo) => { const { saldo, ...x } = p.resumen ? JSON.parse(p.resumen) : {}, r = p.resumen && x, lado = [p.a, p.b].indexOf(yo), mio = saldo && lado >= 0 && p.inicio >= +(meta('alta' + yo) ?? 0) ? { mio: { lado, ...saldo[lado] } } : null, f = x => x && p.estado !== 'pendiente' ? (y => ({ nombre: y.map(z => z.nombre).join(' y '), clase: y[0].clase, especie: y[0].especie ?? y[0].clase, aspecto: y[0].aspecto }))([].concat(JSON.parse(x))) : null, J = p.tipo === 'jefe' && JEFES[(p.jefe ?? '').split(':')[0]]; return { id: p.id, ...(J && { jefe: p.jefe }), tipo: p.tipo, fecha: p.fecha, inicio: p.inicio, division: p.division, estado: p.estado, juez: p.estado === 'pendiente' ? juezPelea(p) : p.juez ?? null, a: p.a, b: p.b, ludus: [nombreEn(p, 0), J ? J.nombre : nombreEn(p, 1)], ...(p.estado === 'pendiente' ? lado >= 0 && { noVoy: !!faltaDe(p, lado) } : (p.falta_a || p.falta_b) && { falta: [!!p.falta_a, !!p.falta_b] }), glad: [f(p.ficha_a), f(p.ficha_b)], acepta: [p.acepta_a, p.acepta_b], ganador: p.ganador, resumen: r, repetible: p.estado === 'terminada' && p.version === VERSION && !r?.ausente, formato: p.formato, orden: p.orden, ...(p.formato === 'duelos' && { duelos: todos('SELECT * FROM peleas WHERE serie = ? ORDER BY orden', p.id).map(d => verPelea(d, yo)) }), ...mio }; };
  // La última pelea propia y lo que cambió desde entonces, para contarlo al volver.
  function anoche(yo) {
    const p = uno("SELECT * FROM peleas WHERE estado = 'terminada' AND serie IS NULL AND (a = ? OR b = ?) ORDER BY inicio DESC, id DESC", yo, yo), v = p && verPelea(p, yo); if (!v?.mio) return null;
    return { ...v, cambios: todos('SELECT texto, monto FROM novedades WHERE ludus_id = ? ORDER BY id LIMIT -1 OFFSET ?', yo, v.mio.desde).filter(n => !n.monto).map(n => n.texto).slice(-5) };
  }
  // Pelea de práctica: arma las dos fichas y nada más. Corre en el navegador y no cambia nada. El rival es parejo: las mismas stats, repartidas a su manera.
  function parejo(g) { // alguien de las mismas stats que g, repartidas a su manera
    const c0 = CLASES[g.clase], b = c0.novato ? nuevoNovato(azarDe(AMBIENTES)) : nuevoGraduado(azarDe(AMBIENTES), g.n.maestria), c = CLASES[b.clase], S = Object.keys(STATS), v = S.map(k => g[k]);
    const orden = c.principal ? [c.principal, c.secundaria, S.find(k => k !== c.principal && k !== c.secundaria)] : S; if (c.principal) v.sort((x, y) => y - x); else v.unshift(...v.splice(randomInt(3)));
    orden.forEach((k, i) => { b[k] = v[i]; }); Object.assign(b, { maestria: g.maestria, elige: {}, tactica: azarDe(TACTICAS) }); b.elige = eleccionSola(b); b.aspecto = randomInt(2 ** 31); return b;
  }
  function practica(yo, id) {
    const g = mio(yo, id); return [{ ...g, id: 0 }, parejo(g)].map(x => ficha({ ...x, energia: 100, moral: 50 }, hoy()));
  }
  // El minijuego de lo que está entrenando. Uno por día y por gladiador; hasta que lo termine es siempre el mismo.
  const retos = new Map();
  // El navegador manda los toques, así que se pueden inventar. Esto no lo cierra, pero saca lo que una mano no hace:
  // en fuerza, más de 12 toques por segundo; en el tambor, pegarle a todos con menos de 12 milésimas de error.
  function deMano(R, marcas) {
    if (R.area === 'fuerza') { let u = -1; return marcas.filter(Number.isFinite).sort((a, b) => a - b).filter(t => t - u >= 1 / 12 && (u = t, true)); }
    if (R.area === 'maestria') { const ts = marcas.filter(Number.isFinite), err = R.golpes.map(g => Math.min(...ts.map(t => Math.abs(t - g)))).filter(e => e <= R.margen); if (err.length >= 6 && err.reduce((a, b) => a + b, 0) / err.length < 0.012) return ts.map(t => { const g = R.golpes.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); return Math.abs(t - g) < 0.012 ? g + (t < g ? -0.012 : 0.012) : t; }); } // tan exacto no lo hace una mano: cuenta como 12 milésimas
    return marcas;
  }
  function pedirReto(yo, id, tranquilo) {
    const g = mio(yo, id), area = areaDe(g.entrena); if (!JUEGOS[area]) falla('Está descansando: elegí qué entrena.'); if (g.baja_hasta >= hoy()) falla(`${g.nombre} está herido.`); if (g.jugo === hoy()) falla(`${g.nombre} ya hizo su ejercicio de hoy.`);
    const v = retos.get(id), sem = v?.dia === hoy() ? v.R.semilla : randomInt(2 ** 31), R = reto(area, g.n[area], sem, tranquilo); retos.set(id, { yo, dia: hoy(), desde: Date.now(), R }); return { nombre: g.nombre, clase: g.clase, especie: g.especie ?? g.clase, aspecto: g.aspecto, area, nivel: g.n[area], semilla: sem, tranquilo };
  }
  // Los que tiene el próximo rival. A cuál manda no se dice: se sabe recién cuando empieza. Tampoco su táctica ni su titular.
  function rivalDe(yo) {
    const p = uno("SELECT * FROM peleas WHERE estado = 'pendiente' AND tipo <> 'jefe' AND (a = ? OR b = ?) ORDER BY inicio, id", yo, yo); if (!p) return null; const id = p.a === yo ? p.b : p.a;
    const l = uno('SELECT nombre, elemento FROM ludus WHERE id = ?', id);
    return { pelea: p.id, ludus: l.nombre, elemento: l.elemento, gladiadores: plantel(id).map(g => ({ nombre: g.nombre, clase: g.clase, especie: g.especie ?? g.clase, aspecto: g.aspecto, n: g.n, equipo: g.equipo, sano: g.baja_hasta < p.fecha })) };
  }
  function estado(yo) {
    const { clave, ...l } = ludusDe(yo), f = hoy(), sem = lunesDe(f), gs = plantel(yo), ents = todos('SELECT * FROM entrenadores WHERE ludus_id = ?', yo), lug = Object.fromEntries(AREAS.map(a => [a, nivelEspacio(l.espacios[a], f)])), esp = Object.fromEntries(AREAS.map(a => [a, { ...l.espacios[a], anda: nivelEspacio(l.espacios[a], f) }]));
    const enf = l.mejoras.enfermeria, tu = turnosEnfermeria(gs.filter(g => g.baja_hasta >= f).map(g => ({ ...g, herida: gravedad(g, f) })), enf, ahora()); // cuándo sale cada herido
    return { ahora: ahora(), hoy: f, hora, tarde, horaJefe, zona, ludus: { ...l, invitado: clave.startsWith('invitado:'), espacios: esp, camas: camas(l), enfermeria: { camas: camasEnfermeria(enf), minutos: Object.fromEntries(Object.entries(ENFERMERIA.minutos).map(([k, v]) => [k, v[enf - 1]])) }, lugaresEntrenador: REGLAS.maxEntrenadores + l.mejoras.casa, ingresos: ingresos(l.mejoras, l.fama, gs.reduce((n, g) => n + g.victorias, 0)) }, reglas: REGLAS, mejoras: MEJORAS, novatos: l.division === ultima(), gladiadores: gs.map(g => ({ ...g, sano: g.baja_hasta < f, ...(g.baja_hasta >= f && { herida: gravedad(g, f), cura: tu[g.id] }), riesgo: riesgoDe(g), marcaHoy: marcaDe(g, f), suma: JUEGOS[areaDe(g.entrena)] && g.baja_hasta < f && !(g.estudia_hasta > f) ? rinde(g, ents, lug, f) : 0, estudiando: g.estudia_hasta > f, costoClase: CLASES[g.clase].novato ? Object.fromEntries(BESTIAS.map(c => [c, costoEquipo(g, c)])) : null, animales: CLASES[g.clase].novato ? animalesDe(l.elemento) : null, dominio: g.dominio })), elegido: disponible(yo, f)?.id ?? null, rival: rivalDe(yo), anoche: anoche(yo), suceso: sucesos.ver(yo), entrenadores: ents,
      voluntarios: todos('SELECT * FROM gladiadores WHERE espera_en = ? ORDER BY id', yo).map(glad), mercado: { entrenadores: todos('SELECT * FROM entrenadores WHERE ludus_id IS NULL') },
      tabla: tabla(sem, l.division), divisiones: divisiones().length, liga: todos("SELECT * FROM peleas WHERE tipo = 'liga' AND serie IS NULL AND semana = ? AND division = ? ORDER BY inicio, id", sem, l.division).map(p => verPelea(p, yo)),
      eventos: todos("SELECT * FROM peleas WHERE tipo = 'evento' AND estado <> 'cancelada' AND semana >= ? AND (a = ? OR b = ?) ORDER BY inicio, id", sumarDias(sem, -7), yo, yo).map(p => verPelea(p, yo)), rivales: l.mejoras.arena > 2 ? todos('SELECT id, nombre FROM ludus WHERE id <> ? ORDER BY clave IS NULL, nombre', yo) : [],
      coliseo: todos("SELECT * FROM peleas WHERE tipo = 'coliseo' AND serie IS NULL AND estado <> 'cancelada' AND semana >= ? ORDER BY inicio, id", sumarDias(sem, -7)).map(p => verPelea(p, yo)),
      jefe: (J => ({ ...J, abierto: ahora() < J.inicio - 60000, puede: gs.filter(g => !CLASES[g.clase].novato).length >= 2, peleas: todos("SELECT * FROM peleas WHERE tipo = 'jefe' AND semana = ? ORDER BY inicio, id", J.semana).map(p => verPelea(p, yo)) }))(jefeSemana(f)), novedades: todos('SELECT fecha, texto, monto FROM novedades WHERE ludus_id = ? ORDER BY id DESC LIMIT 15', yo) };
  }
  // Lo que se ve sin cuenta. No lleva ganador: el enlace se comparte y no tiene que arruinar el final.
  const breve = p => { const { id, tipo, fecha, inicio, estado, ludus, glad, repetible, juez, formato, orden } = verPelea(p); return { id, tipo, fecha, inicio, estado, ludus, glad, repetible, juez, formato, orden, ...(formato === 'duelos' && { duelos: todos('SELECT * FROM peleas WHERE serie = ? ORDER BY orden', p.id).map(breve) }) }; };
  const horaServidor = () => ({ ahora: ahora(), hoy: hoy(), zona });
  const peleaPublica = id => ({ ...horaServidor(), pelea: breve(uno('SELECT * FROM peleas WHERE id = ?', id) ?? falla('Esa pelea no existe.')) });
  function cartelera() {
    const ps = (e, orden, n) => todos(`SELECT * FROM peleas WHERE estado = ? ORDER BY ${orden} LIMIT ${n}`, e).map(breve);
    return { ...horaServidor(), vivo: ps('envivo', 'inicio, id', 6), sigue: ps('pendiente', 'inicio, id', 1)[0] ?? null, ultimas: ps('terminada', 'inicio DESC, id DESC', 24).filter(p => p.repetible).slice(0, 12) };
  }
  // Los aspectos en el orden de la pelea: con los cuatro a la vez, primero los titulares y después los otros dos.
  const enOrden = (a, b, k) => (Array.isArray(a) ? (Array.isArray(b) ? [a[0], b[0], a[1], b[1]] : [a[0], b, a[1]]) : [a, b]).map(x => x[k] ?? null);
  const aspectosDe = (a, b) => enOrden(a, b, 'aspecto'), equiposDe = (a, b) => enOrden(a, b, 'equipo'); // el equipo se ve en la arena: arma, otra mano y armadura
  const MIRONES = 500; // por pelea: cada uno recibe 20 fotos por segundo
  function mirar(id, res, yo) {
    const v = vivas.get(id); if (!v) return false;
    v.clientes.add(res); const lado = yo === undefined ? -1 : [v.p.falta_a ? null : v.p.a, v.p.falta_b ? null : v.p.b].indexOf(yo); if (lado >= 0) res.duenio = yo;
    res.on('close', () => { v.clientes.delete(res); if (lado >= 0 && !v.s.fin && vivas.has(id) && v.s.g[lado].manual && ![...v.clientes].some(c => c.duenio === yo)) mandar(v, lado, { tipo: 'manual', valor: false }); }); // si el dueño se va, sigue solo
    res.write(`data: ${JSON.stringify({ k: 'hola', etapa: v.etapa, falta: Math.max(0, v.empieza - Date.now()) / 1000, tipo: v.p.tipo, a: v.p.falta_a ? null : v.p.a, b: v.p.falta_b ? null : v.p.b, ludus: v.ludus, suplente: !!(v.p.falta_a || v.p.falta_b), aspectos: v.p.ficha_a ? aspectosDe(JSON.parse(v.p.ficha_a), JSON.parse(v.p.ficha_b)) : [null, null], equipos: v.p.ficha_a ? equiposDe(JSON.parse(v.p.ficha_a), JSON.parse(v.p.ficha_b)) : [], fuera: yo !== undefined && (v.tarjetas.get(yo) ?? 0) >= 2, amarilla: yo !== undefined && v.tarjetas.get(yo) === 1, f: { ...foto(v.s), ev: [] } })}\n\n`); return true;
  }
  function repeticion(id, yo) { const p = uno("SELECT * FROM peleas WHERE id = ? AND estado = 'terminada'", id); if (!p || p.version !== VERSION || !p.semilla) falla('No hay repetición de esa pelea.'); return { a: JSON.parse(p.ficha_a), b: JSON.parse(p.ficha_b), semilla: p.semilla, juez: p.juez, acciones: JSON.parse(p.acciones), pelea: verPelea(p, yo) }; }

  // Para el dueño del servidor: cómo están los ludus de la computadora y los jugadores, y qué pasa hoy. No sale nada privado (ni claves ni plata).
  function monitor() {
    const f = hoy(), sem = lunesDe(f);
    const divs = divisiones().map(d => ({ division: d, ludus: tabla(sem, d).map(t => ({ ...t, gladiadores: plantel(t.id).map(g => ({ nombre: g.nombre, clase: g.clase, n: g.n, energia: Math.round(g.energia), herido: g.baja_hasta >= f, victorias: g.victorias, derrotas: g.derrotas })) })) }));
    const peleas = todos("SELECT * FROM peleas WHERE fecha = ? AND serie IS NULL ORDER BY inicio, id", f).map(p => { const v = verPelea(p); return { id: p.id, tipo: p.tipo, formato: p.formato, inicio: p.inicio, estado: p.estado, ludus: v.ludus, ganador: p.ganador === null ? null : v.ludus[p.ganador], duelos: (v.duelos ?? []).map(d => ({ id: d.id, orden: d.orden, estado: d.estado, glad: d.glad, ganador: d.ganador === null ? null : d.ludus[d.ganador], ausente: !!d.resumen?.ausente })) }; });
    const clases = {}; for (const p of todos("SELECT ficha_a, ficha_b, ganador FROM peleas WHERE semana = ? AND tipo <> 'jefe' AND estado = 'terminada' AND ganador IS NOT NULL AND ficha_a IS NOT NULL", sem)) [p.ficha_a, p.ficha_b].forEach((x, i) => { for (const { clase: c } of [].concat(JSON.parse(x))) { const k = clases[c] ??= { peleas: 0, ganadas: 0 }; k.peleas++; k.ganadas += p.ganador === i; } });
    const cuenta = uno('SELECT SUM(clave IS NULL) bots, SUM(clave IS NOT NULL) jugadores FROM ludus');
    return { ahora: ahora(), hoy: f, hora, tarde, zona, ...cuenta, enVivo: [...vivas.keys()], divisiones: divs, peleas, clases, terminadasSemana: uno("SELECT COUNT(*) n FROM peleas WHERE semana = ? AND estado = 'terminada' AND ficha_a IS NOT NULL", sem).n };
  }

  return { db, ahora, uno, todos, hacer, monitor, iniciar, latido, registrar, invitado, liberar, practica, pedirReto, acciones, tx, estado, mirar, lleno: (id, yo) => { const v = vivas.get(id); return v?.clientes.size >= MIRONES && ![v.p.a, v.p.b].includes(yo); }, repeticion, peleaPublica, cartelera, vivas, tabla, hoy, cerrar() { for (const v of vivas.values()) { clearTimeout(v.timer); for (const c of v.clientes) c.end(); } vivas.clear(); db.close(); } };
}
