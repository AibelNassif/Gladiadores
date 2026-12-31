// Íconos del juego: ilustraciones pintadas (web/icono-*.webp, 96 px). Ver DESIGN.md.
// 30 salen del paquete "Ancient Rome Icons" (su licencia deja usarlos y modificarlos en juegos, sin atribución; no se pueden
// revender ni repartir sueltos); el equipo es el mismo dibujo con el metal recoloreado. Los otros 16 los generó Aibel en Gemini
// con la hoja del paquete como modelo. ic(id) devuelve la imagen; el nombre y la ayuda van en I[id], para el cuadrito (pista.js).
export const I = {
  pelea: ["Pelea", "Elegí a quién mandás y con qué táctica."],
  entrenar: ["Entrenar", "Qué practica cada gladiador esta noche."],
  ludus: ["Ludus", "Tu escuela: obras, puerta, entrenadores y cuentas."],
  liga: ["Liga", "La tabla, las fechas y el Coliseo."],
  bestias: ["Bestias", "Las seis clases y cómo pelea cada una."],
  obras: ["Obras", "Lo que construís en el ludus."],
  puerta: ["Puerta", "Los voluntarios que vienen a pedir lugar."],
  entrenadores: ["Entrenadores", "Aceleran a todos los que practican su especialidad."],
  cuentas: ["Cuentas", "Lo que entra y lo que sale cada día."],
  tabla: ["Tabla", "Las posiciones de la liga."],
  fechas: ["Fechas", "Contra quién peleás y cuándo."],
  coliseo: ["Coliseo", "Las peleas grandes del fin de semana."],
  entrenamiento: ["Entrenamiento", "Qué stat practica y con cuánta fuerza."],
  habilidades: ["Oficio", "Lo que sabe hacer y lo que puede aprender."],
  ficha: ["Ficha", "Todo sobre este gladiador."],
  fuerza: ["Fuerza", "Pega más fuerte y rompe guardias."],
  agilidad: ["Agilidad", "Se mueve más rápido y esquiva mejor."],
  resistencia: ["Resistencia", "Aguanta más y los estados le duran menos."],
  maestria: ["Maestría", "La stat definitiva. Se gana sobre todo peleando."],
  moneda: ["Sestercios", "La plata del ludus."],
  fama: ["Fama", "Con más fama te invitan a más eventos."],
  energia: ["Energía", "Entrenar cansa; con poca, entrenar fuerte puede lastimar."],
  salir: ["Salir", "Cerrar sesión."],
  descansar: ["Descansar", "Recupera 40 de energía."],
  mirar: ["Invitar a mirar", "Mandale el link a alguien para que vea la pelea."],
  avisar: ["Recordármelo", "Te avisa un rato antes de la pelea."],
  gota: ["Cuánto cansa", "Cada gota es más esfuerzo esta noche."],
  tambor: ["Minijuego", "Uno por gladiador y por día."],
  herido: ["Herido", "No puede pelear hasta que se cure."],
  frente: ["Ir al frente", "Presiona y no deja respirar."],
  esperar: ["Esperar el error", "Deja venir y castiga."],
  enganar: ["Moverse y engañar", "Gira y amaga."],
  montana: ["Tierra", "Ludus de tierra: lento y pesado."],
  espadaHierro: ["Espada de hierro", "La que trae todo gladiador."],
  espadaBronce: ["Espada de bronce", "Mejor filo."],
  espadaNorico: ["Espada de Nórico", "El mejor acero del imperio."],
  acolchada: ["Túnica acolchada", "Barata y liviana."],
  malla: ["Cota de malla", "Anillos de hierro."],
  segmentada: ["Lorica segmentada", "Placas de Nórico. La mejor."],
  cueroGlad: ["Cuero de gladiador", "Correas y cuero duro: aguanta sin pesar."],
  armeria: ["Armería", "Armas, escudos y armaduras."],
};
// Equipo que todavía no tiene su dibujo: usa el de otra pieza hasta que lleguen los nuevos (ver CAMBIOS.md).
const T = ['Hierro', 'Bronce', 'Norico'], PROVISORIO = { correas: 'cueroGlad', tachonado: 'cueroGlad',
  ...Object.fromEntries(['livianas', 'mandoble', 'lanza', 'tridente', 'pinza'].flatMap(l => T.map(t => [l + t, l === 'livianas' ? 'espadaLiviana' : 'espada' + t]))),
  ...Object.fromEntries(['parma', 'scutum'].flatMap(l => ['Madera', 'Bronce', 'Norico'].map(t => [l + t, 'armeria']))), redCanamo: 'armeria', redPlomos: 'armeria', redGanchos: 'armeria' };
export const ic = (id, { t = 24, clase = 'ic2' } = {}) => `<img class="${clase}" src="/web/icono-${PROVISORIO[id] ?? id}.webp" width="${t}" height="${t}" alt="" aria-hidden="true" draggable="false">`;
export const pistaIc = id => `${I[id][0]}|${I[id][1]}`;
