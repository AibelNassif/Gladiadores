// Clases de gladiador: datos puros. Para rebalancear se toca SOLO este archivo
// y después se corre `npm run balance`.
//
// vel: metros/seg. dist: distancia a la que le gusta pelear. escudo: qué parte del impacto absorbe al bloquear.
// aguante: cruces que soporta antes de caer, con resistencia normal.
// def: con qué se defiende (pesos relativos). mod: ajustes propios de la clase (ver MOD en combate.js).
// Golpes:
//   prep: aviso antes del golpe (lo que el público alcanza a ver). rec: lo que queda expuesto después.
//   alcance / avance: metros. postura: guardia que le saca al rival. filo: chance base de que la herida sea grave.
//   cerca: distancia mínima para usarlo (las armas largas estorban de cerca).
//   rodea: cuánto ignora el escudo. peso: qué tan seguido lo elige. sigue: golpe que puede encadenar.
//   tira: chance de voltear al rival si lo agarra vendido. engancha: abre la guardia si se la bloquean.
//   pesado: no se puede desviar con parry, hay que esquivarlo o cubrirse.
// conviene / evitar: tácticas del rival que lo complican o le hacen el juego.
// Habilidades: se destraban con la maestría en la clase. Las que tienen `activa` se usan en la pelea (las toca el
// jugador o las decide el gladiador); las otras son pasivas y suman un mod. activa.espera: segundos entre usos.
//   contra: durante `ventana` segundos frena cualquier golpe y lo devuelve; si no viene nada, queda expuesto.
//   golpe: tira su golpe especial. red: solo el retiarius.

export const CLASES = {
  murmillo: {
    nombre: 'Murmillo', arma: 'Gladius y escudo grande',
    ventaja: 'El escudo grande frena casi todo de frente y el empujón voltea.',
    contra: 'Es lento: sufre a quien lo rodea.',
    conviene: 'mover', evitar: 'frente',
    vel: 2.65, aguante: 4, dist: 1.6, escudo: 0.78, def: { bloqueo: 7, parry: 1.2, esquive: 0.3 }, mod: { bloqueo: 0.2, rompe: 0.1, temple: 0.15 },
    golpes: {
      estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 0.8, prep: 0.42, rec: 0.45, postura: 24, filo: 0.2, peso: 5 },
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.4, prep: 0.55, rec: 0.55, postura: 29, filo: 0.25, peso: 2 },
      empujon: { nombre: 'un empujón con el escudo', tipo: 'escudo', alcance: 1.3, avance: 1.5, prep: 0.5, rec: 0.6, postura: 38, filo: 0, peso: 2, tira: 0.7, pesado: true },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Muro y respuesta', d: 'Planta el escudo, frena cualquier golpe y contesta.', activa: { tipo: 'contra', ventana: 0.85, espera: 12 } },
      { id: 'muralla', nivel: 25, nombre: 'Muralla', d: 'Bloquea gastando mucha menos guardia.', mod: { bloqueo: 0.25 } },
      { id: 'embestida', nivel: 50, nombre: 'Embestida', d: 'Carga larga con el escudo por delante.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una embestida', tipo: 'escudo', alcance: 1.4, avance: 2.8, prep: 0.65, rec: 0.75, postura: 46, filo: 0, peso: 1.5, tira: 0.9, pesado: true } },
      { id: 'respuesta', nivel: 75, nombre: 'Respuesta corta', d: 'Después de bloquear, contesta más rápido.', mod: { contra: 0.4 } },
    ],
  },
  secutor: {
    nombre: 'Secutor', arma: 'Gladius, escudo grande y casco liso',
    ventaja: 'La red le resbala en el casco liso. Persigue sin soltar.',
    contra: 'Ve y respira mal por el casco: se cansa antes.',
    conviene: 'contra', evitar: 'mover',
    vel: 3, aguante: 4, dist: 1.6, escudo: 0.68, def: { bloqueo: 5, parry: 1.6, esquive: 1.2 }, mod: { zafa: 0.5, aire: -0.1, entra: 0.2, bloqueo: 0.15, rompe: 0.12 },
    golpes: {
      estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 1, prep: 0.4, rec: 0.42, postura: 24, filo: 0.27, peso: 5 },
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.6, prep: 0.48, rec: 0.5, postura: 27, filo: 0.3, peso: 3, sigue: 'estocada' },
      cabezazo: { nombre: 'un cabezazo con el casco', tipo: 'escudo', alcance: 1.15, avance: 0.7, prep: 0.34, rec: 0.5, postura: 34, filo: 0, peso: 1.2, tira: 0.4 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Casco al frente', d: 'Recibe el golpe con el casco y contesta de cerca.', activa: { tipo: 'contra', ventana: 0.75, espera: 12 } },
      { id: 'perseguir', nivel: 25, nombre: 'Perseguidor', d: 'Entra con dash más seguido y le cuesta menos aire.', mod: { entra: 0.3, dash: -0.3, aire: 0.2 } },
      { id: 'arremetida', nivel: 50, nombre: 'Arremetida', d: 'Se tira encima con escudo y espada.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una arremetida', tipo: 'estocada', alcance: 1.5, avance: 2.4, prep: 0.58, rec: 0.6, postura: 40, filo: 0.4, peso: 0, pesado: true } },
      { id: 'acorralar', nivel: 75, nombre: 'Acorralar', d: 'Presiona mejor: saca más guardia.', mod: { rompe: 0.18 } },
    ],
  },
  retiarius: {
    nombre: 'Retiarius', arma: 'Red y tridente',
    ventaja: 'Pelea de lejos. Si la red atrapa, el golpe que sigue es decisivo.',
    contra: 'Sin escudo ni casco: si le entran de cerca, sufre.',
    conviene: 'frente', evitar: 'contra',
    vel: 3.15, aguante: 2, dist: 2.7, escudo: 0.15, def: { bloqueo: 1, parry: 1.4, esquive: 5 }, mod: { rompe: 0.05 },
    red: { espera: 21, enreda: 1.35 },
    golpes: {
      estocada: { nombre: 'una estocada de tridente', tipo: 'estocada', alcance: 2.45, cerca: 1.35, avance: 0.4, prep: 0.52, rec: 0.55, postura: 27, filo: 0.5, peso: 5 },
      barrido: { nombre: 'un barrido a las piernas', tipo: 'tajo', alcance: 2.2, cerca: 1.2, avance: 0.3, prep: 0.55, rec: 0.55, postura: 26, filo: 0.25, peso: 2, rodea: 0.35, tira: 0.35, zona: 'pierna' },
    },
    habilidades: [
      { id: 'red', nivel: 0, nombre: 'Red', d: 'La tira al rival. Si lo atrapa, queda vendido.', activa: { tipo: 'red' } },
      { id: 'contra', nivel: 10, nombre: 'Traba de tridente', d: 'Atrapa el arma rival entre las puntas y contesta.', activa: { tipo: 'contra', ventana: 0.7, espera: 12 } },
      { id: 'gancho', nivel: 25, nombre: 'Gancho', d: 'Engancha el escudo con el tridente y tira: abre la guardia.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un gancho de tridente', tipo: 'gancho', alcance: 2.5, cerca: 1.35, avance: 0.4, prep: 0.55, rec: 0.6, postura: 20, filo: 0.1, peso: 2, engancha: 0.38 } },
      { id: 'redRapida', nivel: 50, nombre: 'Red de vuelta', d: 'Recupera la red con la cuerda mucho antes.', mod: { red: 0.35 } },
      { id: 'rebote', nivel: 75, nombre: 'Paso de arena', d: 'Esquiva más y queda mejor parado.', mod: { esquive: 0.3, contra: 0.2 } },
    ],
  },
  thraex: {
    nombre: 'Thraex', arma: 'Espada curva y escudo chico',
    ventaja: 'La sica curva pasa por el costado del escudo.',
    contra: 'Su escudo chico no aguanta golpes pesados.',
    conviene: 'frente', evitar: 'contra',
    vel: 3, aguante: 3, dist: 1.8, escudo: 0.4, def: { bloqueo: 2.4, parry: 2, esquive: 3.6 }, mod: { finta: 0.05 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.5, avance: 0.7, prep: 0.4, rec: 0.42, postura: 22, filo: 0.21, peso: 4, sigue: 'curvo' },
      curvo: { nombre: 'un tajo curvo por el costado', tipo: 'tajo', alcance: 1.5, avance: 0.6, prep: 0.42, rec: 0.48, postura: 26, filo: 0.3, peso: 3, rodea: 0.65 },
      salto: { nombre: 'un golpe en salto', tipo: 'salto', alcance: 1.55, avance: 2.2, prep: 0.62, rec: 0.7, postura: 38, filo: 0.45, peso: 1.4, rodea: 0.3, pesado: true },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Vuelta de sica', d: 'Desvía con la hoja curva y contesta por el costado.', activa: { tipo: 'contra', ventana: 0.75, espera: 12 } },
      { id: 'engano', nivel: 25, nombre: 'Engaño', d: 'Hace más fintas y son más creíbles.', mod: { finta: 0.12, creible: 0.12 } },
      { id: 'corva', nivel: 50, nombre: 'Corte a la corva', d: 'Tajo bajo que casi ignora el escudo.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un corte a la corva', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.42, rec: 0.5, postura: 28, filo: 0.25, peso: 2, rodea: 0.9, zona: 'pierna' } },
      { id: 'halcon', nivel: 75, nombre: 'Ojo de halcón', d: 'Lee mejor los ataques del rival.', mod: { leer: 0.1 } },
    ],
  },
  hoplomachus: {
    nombre: 'Hoplomachus', arma: 'Lanza y escudo redondo',
    ventaja: 'Lanza larga: frena en seco a quien entra corriendo.',
    contra: 'Con el rival pegado, la lanza le estorba.',
    conviene: 'mover', evitar: 'frente',
    vel: 3, aguante: 3, dist: 2.5, escudo: 0.5, def: { bloqueo: 4.6, parry: 1.8, esquive: 2.4 }, mod: { frena: 0.4, rompe: 0.05 },
    golpes: {
      estocada: { nombre: 'una estocada de lanza', tipo: 'estocada', alcance: 2.35, cerca: 1.3, avance: 0.6, prep: 0.46, rec: 0.5, postura: 24, filo: 0.3, peso: 5 },
      carga: { nombre: 'una carga con la lanza', tipo: 'estocada', alcance: 2.2, cerca: 1.5, avance: 2.2, prep: 0.68, rec: 0.75, postura: 40, filo: 0.45, peso: 1.3, pesado: true },
      empujon: { nombre: 'un golpe de escudo', tipo: 'escudo', alcance: 1.25, avance: 0.8, prep: 0.36, rec: 0.48, postura: 28, filo: 0, peso: 1.6, tira: 0.45 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Cambio de punta', d: 'Desvía con el escudo redondo y contesta con la lanza.', activa: { tipo: 'contra', ventana: 0.75, espera: 12 } },
      { id: 'muroPuntas', nivel: 25, nombre: 'Muro de puntas', d: 'Frena mucho más seguido a quien entra con dash.', mod: { frena: 0.3 } },
      { id: 'doble', nivel: 50, nombre: 'Doble estocada', d: 'Una arriba y otra abajo, sin pausa.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una doble estocada', tipo: 'estocada', alcance: 2.35, cerca: 1.3, avance: 0.5, prep: 0.44, rec: 0.35, postura: 20, filo: 0.25, peso: 2, sigue: 'estocada' } },
      { id: 'pivote', nivel: 75, nombre: 'Pivote', d: 'Sale de cerca con menos aire y esquiva mejor.', mod: { esquive: 0.25, dash: -0.3 } },
    ],
  },
  dimachaerus: {
    nombre: 'Dimachaerus', arma: 'Dos espadas',
    ventaja: 'Encadena golpes y es el que mejor desvía con parry.',
    contra: 'No tiene escudo: cubrirse le cuesta mucha guardia.',
    conviene: 'contra', evitar: 'frente',
    vel: 3.2, aguante: 3, dist: 1.65, escudo: 0.16, def: { bloqueo: 0.8, parry: 4.2, esquive: 2.4 }, mod: { parry: 0.04 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.36, rec: 0.36, postura: 17, filo: 0.12, peso: 5, sigue: 'reves' },
      reves: { nombre: 'un revés con la otra espada', tipo: 'reves', alcance: 1.45, avance: 0.5, prep: 0.26, rec: 0.4, postura: 17, filo: 0.14, peso: 1, sigue: 'giro' },
      giro: { nombre: 'un giro con las dos espadas', tipo: 'giro', alcance: 1.65, avance: 0.7, prep: 0.48, rec: 0.65, postura: 30, filo: 0.28, peso: 1.2, rodea: 0.25 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Cruce de espadas', d: 'Atrapa el golpe entre las dos hojas y contesta.', activa: { tipo: 'contra', ventana: 0.7, espera: 12 } },
      { id: 'tijera', nivel: 25, nombre: 'Tijera', d: 'Un parry perfecto castiga más la guardia rival.', mod: { castigo: 0.35 } },
      { id: 'tormenta', nivel: 50, nombre: 'Tormenta', d: 'Encadena golpes más seguido.', mod: { cadena: 0.25 } },
      { id: 'cruz', nivel: 75, nombre: 'Cruz', d: 'Las dos espadas a la vez.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un corte en cruz', tipo: 'giro', alcance: 1.55, avance: 1, prep: 0.5, rec: 0.6, postura: 40, filo: 0.5, peso: 1.6, rodea: 0.3 } },
    ],
  },
  provocator: {
    nombre: 'Provocator', arma: 'Gladius, escudo mediano y pectoral',
    ventaja: 'El pectoral de bronce absorbe la primera herida leve.',
    contra: 'No destaca en nada: depende de cómo lo entrenes.',
    conviene: 'mover', evitar: 'contra',
    vel: 2.7, aguante: 3, dist: 1.7, escudo: 0.42, def: { bloqueo: 4, parry: 2.4, esquive: 1.4 }, mod: { armadura: 1, rompe: 0.12, temple: 0.1 },
    golpes: {
      estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 0.9, prep: 0.42, rec: 0.45, postura: 23, filo: 0.25, peso: 5 },
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.5, prep: 0.5, rec: 0.5, postura: 27, filo: 0.3, peso: 3 },
      empujon: { nombre: 'un empujón con el escudo', tipo: 'escudo', alcance: 1.3, avance: 1, prep: 0.45, rec: 0.55, postura: 30, filo: 0, peso: 1.4, tira: 0.5, pesado: true },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Pecho de bronce', d: 'Se deja pegar en el pectoral y contesta.', activa: { tipo: 'contra', ventana: 0.8, espera: 12 } },
      { id: 'provocar', nivel: 25, nombre: 'Provocar', d: 'Hace más fintas para sacar al rival de lugar.', mod: { finta: 0.12, creible: 0.06 } },
      { id: 'afondo', nivel: 50, nombre: 'A fondo', d: 'Estocada larga con todo el cuerpo.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una estocada a fondo', tipo: 'estocada', alcance: 1.6, avance: 2, prep: 0.55, rec: 0.65, postura: 38, filo: 0.5, peso: 0, pesado: true } },
      { id: 'temple', nivel: 75, nombre: 'Temple', d: 'Recupera la guardia más rápido.', mod: { temple: 0.35 } },
    ],
  },
  scissor: {
    nombre: 'Scissor', arma: 'Espada y manga con garfio',
    ventaja: 'El garfio engancha escudos y corta redes.',
    contra: 'Tiene que pegarse al rival para usarlo.',
    conviene: 'contra', evitar: 'mover',
    vel: 2.9, aguante: 3, dist: 1.5, escudo: 0.32, def: { bloqueo: 1.8, parry: 4.4, esquive: 1.6 }, mod: { zafa: 0.3, rompe: 0.08 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.8, prep: 0.42, rec: 0.44, postura: 24, filo: 0.28, peso: 4 },
      garfio: { nombre: 'un enganche con el garfio', tipo: 'reves', alcance: 1.35, avance: 0.9, prep: 0.44, rec: 0.55, postura: 22, filo: 0.12, peso: 3, engancha: 0.33, sigue: 'tajo' },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Trampa de garfio', d: 'Engancha el arma rival en el aire y contesta.', activa: { tipo: 'contra', ventana: 0.75, espera: 12 } },
      { id: 'cortaRed', nivel: 25, nombre: 'Cortarredes', d: 'Zafa de la red y de los enganches casi siempre.', mod: { zafa: 0.35 } },
      { id: 'traba', nivel: 50, nombre: 'Traba', d: 'Desvía con el garfio: mejor parry y más castigo.', mod: { parry: 0.08, castigo: 0.2 } },
      { id: 'destripar', nivel: 75, nombre: 'Desgarro', d: 'Golpe corto y muy dañino.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un desgarro con el garfio', tipo: 'reves', alcance: 1.35, avance: 0.9, prep: 0.46, rec: 0.6, postura: 32, filo: 0.6, peso: 2 } },
    ],
  },
};

// Piedra, papel o tijera: cada táctica le gana a otra (vence). Además, cada clase tiene una táctica que la complica
// (conviene) y otra que le hace el juego (evitar). VENTAJA dice cuánto pesa cada cosa: ver ventajaDe.
export const TACTICAS = {
  frente: { nombre: 'Ir al frente', d: 'Presiona y no deja respirar. Le gana a moverse y pierde contra esperar.', vence: 'mover', inicia: 1.7, ataca: 0.52, contra: 0.42, dist: -0.2, orbita: 0.35, finta: 0.03, defensa: 0.02 },
  contra: { nombre: 'Esperar el error', d: 'Deja venir y castiga. Le gana a ir al frente y pierde contra moverse.', vence: 'frente', inicia: 0.6, ataca: 0.38, contra: 0.52, dist: 0.15, orbita: 0.5, finta: 0, defensa: 0.015 },
  mover: { nombre: 'Moverse y engañar', d: 'Gira y amaga. Le gana a esperar y pierde contra ir al frente.', vence: 'contra', inicia: 1, ataca: 0.42, contra: 0.45, dist: 0.5, orbita: 1, finta: 0.08 },
};
export const VENTAJA = { tactica: 0.1, clase: 0.15 };
export const ventajaDe = (mia, suya, clase) => (TACTICAS[mia].vence === suya ? 1 : TACTICAS[suya].vence === mia ? -1 : 0) * VENTAJA.tactica
  + (CLASES[clase].conviene === mia ? 1 : CLASES[clase].evitar === mia ? -1 : 0) * VENTAJA.clase;

export const STATS = {
  fuerza: { nombre: 'Fuerza', d: 'Rompe la guardia rival y sus heridas valen más cruces.' },
  agilidad: { nombre: 'Agilidad', d: 'Se mueve, ataca y esquiva más rápido.' },
  resistencia: { nombre: 'Resistencia', d: 'Aguanta más heridas, tiene más aire y recupera antes la guardia.' },
};

// Formas de pelear. Mandan las stats del cuerpo: una tiene que sacarle MARGEN al promedio de las otras dos.
// Si el cuerpo es parejo, la maestría hace al técnico.
const MARGEN = 7, CUERPO = ['demoledor', 'veloz', 'roca'];
export const ESTILOS = {
  demoledor: { stat: 'fuerza', nombre: 'Demoledor', d: 'Sus golpes atraviesan el escudo, sacuden y pueden definir de una.', atraviesa: 0.5, sacude: 0.35, brutal: 0.35 },
  veloz: { stat: 'agilidad', nombre: 'Veloz', d: 'Entra con dash por el costado y pega antes de que se cubran.', rodea: 0.8, esquiva: 1.8 },
  roca: { stat: 'resistencia', nombre: 'Roca', d: 'No retrocede cuando lo rozan: contesta en el mismo cruce.', recibe: 1, contesta: 0.15 },
  tecnico: { stat: 'maestria', nombre: 'Técnico', d: 'Cuerpo parejo y mucho oficio: su parry puede desarmar al rival.', desarma: 0.45 },
};
export function estiloDe(g) {
  const v = CUERPO.map(k => [k, g[ESTILOS[k].stat]]).sort((a, b) => b[1] - a[1]);
  return v[0][1] - (v[1][1] + v[2][1]) / 2 >= MARGEN ? v[0][0] : g.maestria >= 40 ? 'tecnico' : null;
}
export const aguanteDe = g => Math.max(2, Math.min(6, CLASES[g.clase].aguante + (g.resistencia >= 85 ? 2 : g.resistencia >= 65 ? 1 : g.resistencia < 30 ? -1 : 0)));

export const habilidadesDe = (clase, maestria) => CLASES[clase].habilidades.filter(h => maestria >= h.nivel);
