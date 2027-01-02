// Íconos del juego: ilustraciones pintadas (web/icono-*.webp, 96 px). Ver DESIGN.md.
// Enero 2027: los de todos los días (moneda, fama, liga, pelea, entrenar, ludus, bestias, armería, stats, herido, gota y montaña)
// se repintaron en Gemini con la tinta del ludus y salen de herramientas/hojas-interfaz.py.
// El 2 de enero, una segunda hoja repintó los de solapas y tácticas (obras, puerta, entrenadores, cuentas, tabla, fechas, coliseo,
// entrenamiento, habilidades, ficha, mirar, salir, tambor, frente, esperar y engañar). Del estilo viejo queda solo el equipo.
// 30 salen del paquete "Ancient Rome Icons" (su licencia deja usarlos y modificarlos en juegos, sin atribución; no se pueden
// revender ni repartir sueltos); el equipo es el mismo dibujo con el metal recoloreado. Los otros 16, y los 12 del equipo nuevo
// (armas, escudos, red y las tres túnicas), los generó Aibel en Gemini con la hoja del paquete como modelo. Los niveles salen de
// recolorear el metal (bronce, Nórico) y las túnicas, de teñir la tela del color de su rama. ic(id) devuelve la imagen; el nombre y la ayuda van en I[id], para el cuadrito (pista.js).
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
  armeria: ["Armería", "Armas, escudos y armaduras."],
};
export const ic = (id, { t = 24, clase = 'ic2' } = {}) => `<img class="${clase}" src="/web/icono-${id}.webp" width="${t}" height="${t}" alt="" aria-hidden="true" draggable="false">`;
export const pistaIc = id => `${I[id][0]}|${I[id][1]}`;
