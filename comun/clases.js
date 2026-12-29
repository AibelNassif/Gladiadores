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
//   golpe: tira su golpe especial. red: solo el pulpo.

// Tres ambientes, dos bestias en cada uno. Agua le gana a tierra, tierra a aire y aire a agua.
export const AMBIENTES = {
  agua: { nombre: 'Agua', vence: 'tierra', d: 'Estrategas con mucho aire: cansan, atrapan y esperan el momento.' },
  tierra: { nombre: 'Tierra', vence: 'aire', d: 'Pesados y lentos: aguantan o parten al medio.' },
  aire: { nombre: 'Aire', vence: 'agua', d: 'Ágiles y livianos: esquivan, entran y salen. Aguantan poco.' },
};

export const CLASES = {
  tatu: {
    nombre: 'Tatú', ambiente: 'tierra', arma: 'Escudo enorme y espada corta',
    ventaja: 'El que más aguanta: caparazón y escudo frenan casi todo.',
    contra: 'Es el más lento y pega poco. Sufre a quien lo rodea.',
    conviene: 'mover', evitar: 'frente',
    vel: 2.6, aguante: 5, dist: 1.6, escudo: 0.78, def: { bloqueo: 7.5, parry: 0.8, esquive: 0.2 }, mod: { bloqueo: 0.3, temple: 0.25, zafa: 0.6, leer: 0.03 },
    golpes: {
      estocada: { nombre: 'una estocada corta', tipo: 'estocada', alcance: 1.45, avance: 0.8, prep: 0.44, rec: 0.45, postura: 27, filo: 0.23, peso: 5 },
      tajo: { nombre: 'un tajo corto', tipo: 'tajo', alcance: 1.4, avance: 0.4, prep: 0.54, rec: 0.52, postura: 28, filo: 0.2, peso: 2 },
      empujon: { nombre: 'un empujón con el escudo', tipo: 'escudo', alcance: 1.3, avance: 1.5, prep: 0.5, rec: 0.6, postura: 36, filo: 0, peso: 2.4, tira: 0.6, pesado: true },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Hacerse bolita', d: 'Se cierra en el caparazón, frena cualquier golpe y contesta.', activa: { tipo: 'contra', ventana: 0.9, espera: 12 } },
      { id: 'coraza', nivel: 25, nombre: 'Coraza dura', d: 'Bloquea gastando mucha menos guardia.', mod: { bloqueo: 0.25 } },
      { id: 'rodada', nivel: 50, nombre: 'Rodada', d: 'Se tira rodando y se lleva puesto al rival.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una rodada', tipo: 'escudo', alcance: 1.4, avance: 2.8, prep: 0.65, rec: 0.75, postura: 46, filo: 0, peso: 1.5, tira: 0.9, pesado: true } },
      { id: 'cascara', nivel: 75, nombre: 'Caparazón', d: 'La primera herida leve no le entra.', mod: { armadura: 1 } },
    ],
  },
  toro: {
    nombre: 'Toro', ambiente: 'tierra', arma: 'Espadón a dos manos',
    ventaja: 'Cada golpe pesa el doble. Si entra, casi siempre define.',
    contra: 'Avisa mucho y queda regalado si erra. No tiene escudo.',
    conviene: 'contra', evitar: 'frente',
    vel: 2.65, aguante: 3, dist: 2.05, escudo: 0.42, def: { bloqueo: 5.5, parry: 1.6, esquive: 0.7 }, mod: { rompe: 0.14, temple: 0.15, zafa: 0.4, leer: 0.05 },
    golpes: {
      hachazo: { nombre: 'un espadazo desde arriba', tipo: 'tajo', alcance: 2.0, avance: 0.8, prep: 0.6, rec: 0.62, postura: 42, filo: 0.5, peso: 4 },
      barrida: { nombre: 'una barrida con el espadón', tipo: 'giro', alcance: 2.05, avance: 0.6, prep: 0.7, rec: 0.78, postura: 46, filo: 0.45, peso: 2, rodea: 0.35, pesado: true },
      cornada: { nombre: 'una cornada', tipo: 'escudo', alcance: 1.3, avance: 1.8, prep: 0.46, rec: 0.6, postura: 32, filo: 0, peso: 1.6, tira: 0.5 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Aguantar y partir', d: 'Recibe el golpe en la hoja y contesta con todo.', activa: { tipo: 'contra', ventana: 0.75, espera: 12 } },
      { id: 'bravura', nivel: 25, nombre: 'Bravura', d: 'Sus golpes sacan todavía más guardia.', mod: { rompe: 0.15 } },
      { id: 'embestida', nivel: 50, nombre: 'Embestida', d: 'Cruza media arena con los cuernos por delante.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una embestida', tipo: 'escudo', alcance: 1.4, avance: 3.2, prep: 0.62, rec: 0.8, postura: 50, filo: 0, peso: 1.5, tira: 0.9, pesado: true } },
      { id: 'partir', nivel: 75, nombre: 'Partir al medio', d: 'El golpe más fuerte del juego. Se ve venir de lejos.', activa: { tipo: 'golpe', espera: 14 }, golpe: { nombre: 'un golpe para partir al medio', tipo: 'salto', alcance: 2.0, avance: 1.8, prep: 0.8, rec: 0.95, postura: 62, filo: 0.8, peso: 1.4, pesado: true } },
    ],
  },
  halcon: {
    nombre: 'Halcón', ambiente: 'aire', arma: 'Dos espadas',
    ventaja: 'El más rápido de cerca: encadena golpes y desvía con las dos hojas.',
    contra: 'No tiene escudo y aguanta poco.',
    conviene: 'contra', evitar: 'mover',
    vel: 3.35, aguante: 3, dist: 1.65, escudo: 0.16, def: { bloqueo: 0.7, parry: 3, esquive: 3 }, mod: { parry: 0.04, dash: -0.15, zafa: 0.2 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.36, rec: 0.36, postura: 17, filo: 0.14, peso: 5, sigue: 'reves' },
      reves: { nombre: 'un revés con la otra espada', tipo: 'reves', alcance: 1.45, avance: 0.5, prep: 0.26, rec: 0.4, postura: 17, filo: 0.16, peso: 1, sigue: 'giro' },
      giro: { nombre: 'un giro con las dos espadas', tipo: 'giro', alcance: 1.65, avance: 0.7, prep: 0.48, rec: 0.65, postura: 28, filo: 0.26, peso: 1.2, rodea: 0.25 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Cruce de garras', d: 'Atrapa el golpe entre las dos hojas y contesta.', activa: { tipo: 'contra', ventana: 0.7, espera: 12 } },
      { id: 'tormenta', nivel: 25, nombre: 'Tormenta', d: 'Encadena golpes más seguido.', mod: { cadena: 0.25 } },
      { id: 'picada', nivel: 50, nombre: 'Picada', d: 'Salta y cae encima con las dos espadas.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picada', tipo: 'salto', alcance: 1.55, avance: 2.8, prep: 0.56, rec: 0.6, postura: 40, filo: 0.5, peso: 1.6, rodea: 0.4, pesado: true } },
      { id: 'vista', nivel: 75, nombre: 'Vista de halcón', d: 'Lee mejor los ataques del rival.', mod: { leer: 0.08 } },
    ],
  },
  avispa: {
    nombre: 'Avispa', ambiente: 'aire', arma: 'Lanza aguijón y escudo chico',
    ventaja: 'Pica de lejos y se va antes de que le contesten.',
    contra: 'Un solo golpe firme la deja mal. De cerca, la lanza le estorba.',
    conviene: 'mover', evitar: 'contra',
    vel: 3.45, aguante: 2, dist: 2.6, escudo: 0.32, def: { bloqueo: 1.4, parry: 1, esquive: 5 }, mod: { dash: -0.3, frena: 0.25, esquive: 0.1, zafa: 0.4 },
    golpes: {
      picadura: { nombre: 'una picadura', tipo: 'estocada', alcance: 2.35, cerca: 1.2, avance: 0.8, prep: 0.36, rec: 0.38, postura: 22, filo: 0.32, peso: 5 },
      pasada: { nombre: 'una pasada con la lanza', tipo: 'estocada', alcance: 2.2, cerca: 1.4, avance: 2.2, prep: 0.58, rec: 0.6, postura: 36, filo: 0.42, peso: 1.4, pesado: true },
      latigazo: { nombre: 'un golpe con el asta', tipo: 'tajo', alcance: 1.6, avance: 0.3, prep: 0.34, rec: 0.42, postura: 18, filo: 0.08, peso: 1.6 },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Quiebre', d: 'Se corre en el último instante y pica.', activa: { tipo: 'contra', ventana: 0.7, espera: 12 } },
      { id: 'zumbido', nivel: 25, nombre: 'Zumbido', d: 'Hace más fintas y son más creíbles.', mod: { finta: 0.1, creible: 0.1 } },
      { id: 'enjambre', nivel: 50, nombre: 'Enjambre', d: 'Dos picaduras seguidas, sin pausa.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picadura doble', tipo: 'estocada', alcance: 2.4, cerca: 1.2, avance: 0.8, prep: 0.42, rec: 0.3, postura: 24, filo: 0.35, peso: 2, sigue: 'picadura' } },
      { id: 'vuelo', nivel: 75, nombre: 'Vuelo', d: 'Esquiva más y gasta menos aire al moverse.', mod: { esquive: 0.3, dash: -0.2 } },
    ],
  },
  pulpo: {
    nombre: 'Pulpo', ambiente: 'agua', arma: 'Red y tridente',
    ventaja: 'Pelea de lejos. Si la red atrapa, el golpe que sigue es decisivo.',
    contra: 'Sin escudo: si le entran de cerca, sufre.',
    conviene: 'frente', evitar: 'contra',
    vel: 3, aguante: 3, dist: 2.7, escudo: 0.2, def: { bloqueo: 1.6, parry: 1.8, esquive: 3 }, mod: { aire: 0.35 },
    red: { espera: 21, enreda: 1.35 },
    golpes: {
      estocada: { nombre: 'una estocada de tridente', tipo: 'estocada', alcance: 2.45, cerca: 1.35, avance: 0.4, prep: 0.52, rec: 0.55, postura: 23, filo: 0.34, peso: 5 },
      barrido: { nombre: 'un barrido a las piernas', tipo: 'tajo', alcance: 2.2, cerca: 1.2, avance: 0.3, prep: 0.55, rec: 0.55, postura: 26, filo: 0.25, peso: 2, rodea: 0.2, tira: 0.25, zona: 'pierna' },
    },
    habilidades: [
      { id: 'red', nivel: 0, nombre: 'Red', d: 'La tira al rival. Si lo atrapa, queda vendido.', activa: { tipo: 'red' } },
      { id: 'contra', nivel: 10, nombre: 'Traba de tridente', d: 'Atrapa el arma rival entre las puntas y contesta.', activa: { tipo: 'contra', ventana: 0.7, espera: 12 } },
      { id: 'ventosa', nivel: 25, nombre: 'Ventosa', d: 'Engancha la defensa del rival y tira: abre la guardia.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un tirón de tridente', tipo: 'gancho', alcance: 2.5, cerca: 1.35, avance: 0.4, prep: 0.55, rec: 0.6, postura: 20, filo: 0.1, peso: 2, engancha: 0.38 } },
      { id: 'tinta', nivel: 50, nombre: 'Tinta', d: 'Ensucia la vista: sus fintas engañan mucho más.', mod: { finta: 0.06, creible: 0.2 } },
      { id: 'redRapida', nivel: 75, nombre: 'Ocho brazos', d: 'Recupera la red mucho antes.', mod: { red: 0.35 } },
    ],
  },
  cangrejo: {
    nombre: 'Cangrejo', ambiente: 'agua', arma: 'Pinza y espada',
    ventaja: 'La pinza atrapa el arma rival: es el que mejor castiga un ataque.',
    contra: 'Vive de que lo ataquen. Si lo esperan, tiene que ir él y se regala.',
    conviene: 'contra', evitar: 'frente',
    vel: 2.8, aguante: 3, dist: 1.6, escudo: 0.42, def: { bloqueo: 3, parry: 3.6, esquive: 1 }, mod: { aire: 0.35, zafa: 0.2, castigo: 0.05 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.8, prep: 0.42, rec: 0.44, postura: 23, filo: 0.21, peso: 4 },
      pinza: { nombre: 'un pinzazo', tipo: 'reves', alcance: 1.45, avance: 0.9, prep: 0.44, rec: 0.55, postura: 25, filo: 0.12, peso: 3, engancha: 0.33, sigue: 'tajo' },
    },
    habilidades: [
      { id: 'contra', nivel: 10, nombre: 'Cerrar la pinza', d: 'Agarra el arma rival en el aire y contesta.', activa: { tipo: 'contra', ventana: 0.85, espera: 10 } },
      { id: 'costado', nivel: 25, nombre: 'Andar de costado', d: 'Se corre mejor y queda bien parado para contestar.', mod: { esquive: 0.2, contra: 0.2 } },
      { id: 'tenaza', nivel: 50, nombre: 'Tenaza', d: 'Desvía mejor y castiga más.', mod: { parry: 0.08, castigo: 0.2 } },
      { id: 'triturar', nivel: 75, nombre: 'Triturar', d: 'La pinza cierra con toda la fuerza.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un apretón de pinza', tipo: 'reves', alcance: 1.45, avance: 1.1, prep: 0.5, rec: 0.6, postura: 36, filo: 0.6, peso: 2 } },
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
export const VENTAJA = { tactica: 0.11, clase: 0.18, ambiente: 0.06 };
export const ambienteDe = (mia, suya) => { const a = CLASES[mia].ambiente, b = CLASES[suya].ambiente; return AMBIENTES[a].vence === b ? 1 : AMBIENTES[b].vence === a ? -1 : 0; };
// Lo que suma o resta: el ambiente, la táctica contra la del rival y la táctica contra su clase. Con buena táctica se da vuelta un mal cruce.
export const ventajaDe = (mia, suya, clase, propia) => ambienteDe(propia, clase) * VENTAJA.ambiente + (TACTICAS[mia].vence === suya ? 1 : TACTICAS[suya].vence === mia ? -1 : 0) * VENTAJA.tactica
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
  roca: { stat: 'resistencia', nombre: 'Roca', d: 'No retrocede cuando lo rozan: contesta en el mismo cruce.', recibe: 1, contesta: 0.17 },
  tecnico: { stat: 'maestria', nombre: 'Técnico', d: 'Cuerpo parejo y mucho oficio: su parry puede desarmar al rival.', desarma: 0.45 },
};
export function estiloDe(g) {
  const v = CUERPO.map(k => [k, g[ESTILOS[k].stat]]).sort((a, b) => b[1] - a[1]);
  return v[0][1] - (v[1][1] + v[2][1]) / 2 >= MARGEN ? v[0][0] : g.maestria >= 40 ? 'tecnico' : null;
}
export const aguanteDe = g => Math.max(2, Math.min(6, CLASES[g.clase].aguante + (g.resistencia >= 85 ? 2 : g.resistencia >= 65 ? 1 : g.resistencia < 30 ? -1 : 0)));

export const habilidadesDe = (clase, maestria) => CLASES[clase].habilidades.filter(h => maestria >= h.nivel);
