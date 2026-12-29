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
// Habilidades: en cada nivel de maestría (nv 4, 5, 7 y 9) el dueño elige una de dos: op 'a' pide la stat principal de
// la clase y op 'b' la secundaria (ver PIDE). Las que tienen `activa` se usan en la pelea (las toca el jugador o las
// decide el gladiador); las otras son pasivas y suman un mod. activa.espera: segundos entre usos.
//   contra: durante `ventana` segundos frena cualquier golpe y lo devuelve; si no viene nada, queda expuesto.
//     efecto: empuja (abre a escudazos), testarudo (se come una herida leve y contesta seguro), paso (cruza de costado;
//     pierde contra lo que barre), espalda (queda atrás del rival), retira (el rival pasa de largo), pica (contesta en el acto).
//   golpe: tira su golpe especial. estado: algo que dura (ver ESTADOS en combate.js). red: solo el pulpo.
//   r2 y r3: lo que cambia en los rangos 2 y 3. Si no está, vale la regla general de `conRango`.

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
    principal: 'resistencia', secundaria: 'fuerza', equipo: 600, etapa: [-0.07, -0.03, 0.025],
    vel: 2.75, aguante: 5, dist: 1.6, escudo: 0.78, def: { bloqueo: 7.5, parry: 0.8, esquive: 0.2 }, mod: { bloqueo: 0.3, temple: 0.4, zafa: 0.6, leer: 0.03 },
    golpes: {
      estocada: { nombre: 'una estocada corta', tipo: 'estocada', alcance: 1.45, avance: 0.8, prep: 0.44, rec: 0.45, postura: 27, filo: 0.23, peso: 5 },
      tajo: { nombre: 'un tajo corto', tipo: 'tajo', alcance: 1.4, avance: 0.4, prep: 0.54, rec: 0.52, postura: 28, filo: 0.2, peso: 2 },
      empujon: { nombre: 'un empujón con el escudo', tipo: 'escudo', alcance: 1.3, avance: 1.5, prep: 0.5, rec: 0.6, postura: 36, filo: 0, peso: 2.4, tira: 0.6, pesado: true },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Hacerse bolita', d: 'Se cierra en el caparazón, frena cualquier golpe y contesta.', activa: { tipo: 'contra', ventana: 0.9, espera: 12 } },
      { id: 'coraza', nv: 5, op: 'a', nombre: 'Coraza dura', d: 'Bloquea gastando mucha menos guardia.', mod: { bloqueo: 0.35 } },
      { id: 'rodada', nv: 7, op: 'a', nombre: 'Rodada', d: 'Se tira rodando y se lleva puesto al rival.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una rodada', tipo: 'escudo', alcance: 1.4, avance: 2.8, prep: 0.65, rec: 0.75, postura: 52, filo: 0, peso: 1.5, tira: 1, pesado: true } },
      { id: 'cascara', nv: 9, op: 'a', nombre: 'Caparazón', d: 'La primera herida leve no le entra.', mod: { armadura: 1 }, r2: { mod: { armadura: 1, temple: 0.1 } }, r3: { mod: { armadura: 1, temple: 0.25 } } },
      { id: 'escudazo', nv: 4, op: 'b', nombre: 'Escudazo', d: 'En vez de frenar, empuja con el escudo y le abre la guardia. Una finta lo deja pagando.', activa: { tipo: 'contra', ventana: 0.7, espera: 10, efecto: 'empuja' }, mod: { castigo: 0.25 } },
      { id: 'espadaCorta', nv: 5, op: 'b', nombre: 'Espada corta', d: 'Después de bloquear, su estocada sale más rápido.', mod: { apuraBloqueo: 0.3, contra: 0.15 } },
      { id: 'muralla', nv: 7, op: 'b', nombre: 'Muralla', d: 'Avanza dos segundos detrás del escudo y de frente no le entra nada. Pierde contra quien lo rodea.', activa: { tipo: 'estado', dura: 2, espera: 12 }, mod: { bloqueo: 0.1 }, r2: { activa: { espera: 10 }, mod: { bloqueo: 0.15 } }, r3: { activa: { espera: 10, dura: 2.6 }, mod: { bloqueo: 0.2 } } },
      { id: 'terremoto', nv: 9, op: 'b', nombre: 'Terremoto', d: 'Golpea el suelo con el escudo y el que esté cerca trastabilla. Se ve venir.', activa: { tipo: 'golpe', espera: 8 }, golpe: { nombre: 'un golpe de escudo al suelo', tipo: 'escudo', alcance: 2.1, avance: 0.5, prep: 0.46, rec: 0.6, postura: 60, filo: 0, peso: 1.2, tira: 0.9, pesado: true, tiembla: 1 } },
    ],
  },
  toro: {
    nombre: 'Toro', ambiente: 'tierra', arma: 'Espadón a dos manos',
    ventaja: 'Cada golpe pesa el doble. Si entra, casi siempre define.',
    contra: 'Avisa mucho y queda regalado si erra. No tiene escudo.',
    conviene: 'contra', evitar: 'frente',
    principal: 'fuerza', secundaria: 'resistencia', equipo: 500, etapa: [0.02, -0.05, -0.07],
    vel: 2.65, aguante: 3, dist: 2.05, escudo: 0.42, def: { bloqueo: 5.5, parry: 1.6, esquive: 0.7 }, mod: { rompe: 0.14, temple: 0.05, zafa: 0.4, leer: 0.05 },
    golpes: {
      hachazo: { nombre: 'un espadazo desde arriba', tipo: 'tajo', alcance: 2.0, avance: 0.8, prep: 0.6, rec: 0.62, postura: 42, filo: 0.5, peso: 4 },
      barrida: { nombre: 'una barrida con el espadón', tipo: 'giro', alcance: 2.05, avance: 0.6, prep: 0.7, rec: 0.78, postura: 46, filo: 0.45, peso: 2, rodea: 0.35, pesado: true },
      cornada: { nombre: 'una cornada', tipo: 'escudo', alcance: 1.3, avance: 1.8, prep: 0.46, rec: 0.6, postura: 32, filo: 0, peso: 1.6, tira: 0.5 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Aguantar y partir', d: 'Recibe el golpe en la hoja y contesta con todo.', activa: { tipo: 'contra', ventana: 0.85, espera: 12 } },
      { id: 'bravura', nv: 5, op: 'a', nombre: 'Bravura', d: 'Sus golpes sacan todavía más guardia.', mod: { rompe: 0.22 } },
      { id: 'embestida', nv: 7, op: 'a', nombre: 'Embestida', d: 'Cruza media arena con los cuernos por delante.', activa: { tipo: 'golpe', espera: 16 }, golpe: { nombre: 'una embestida', tipo: 'escudo', alcance: 1.4, avance: 3.2, prep: 0.62, rec: 0.8, postura: 50, filo: 0, peso: 1.5, tira: 0.9, pesado: true } },
      { id: 'partir', nv: 9, op: 'a', nombre: 'Partir al medio', d: 'El golpe más fuerte del juego. Se ve venir de lejos.', activa: { tipo: 'golpe', espera: 22 }, golpe: { nombre: 'un golpe para partir al medio', tipo: 'salto', alcance: 2.0, avance: 1.8, prep: 0.8, rec: 0.95, postura: 62, filo: 0.8, peso: 1.4, pesado: true } },
      { id: 'testarudo', nv: 4, op: 'b', nombre: 'Testarudo', d: 'Se come el golpe con una herida leve y contesta con uno que no se puede desviar.', activa: { tipo: 'contra', ventana: 0.6, espera: 12, efecto: 'testarudo' }, mod: { temple: 0.2 } },
      { id: 'cuero', nv: 5, op: 'b', nombre: 'Cuero duro', d: 'La primera herida leve no le entra.', mod: { armadura: 1 }, r2: { mod: { armadura: 1, temple: 0.1 } }, r3: { mod: { armadura: 1, temple: 0.25 } } },
      { id: 'bramido', nv: 7, op: 'b', nombre: 'Bramido', d: 'Se planta y brama: el rival pierde aire y él lo recupera. Si le pegan mientras tanto, se corta.', activa: { tipo: 'estado', dura: 0.9, espera: 14 }, fuerza: 22, r2: { activa: { espera: 12 }, fuerza: 26 }, r3: { activa: { espera: 12, dura: 0.7 }, fuerza: 30 } },
      { id: 'furia', nv: 9, op: 'b', nombre: 'Furia', d: 'Durante cuatro segundos nada interrumpe sus golpes. Al terminar queda sin aire.', activa: { tipo: 'estado', dura: 4, espera: 26 }, r2: { activa: { dura: 4.5 } }, r3: { activa: { dura: 5 } } },
    ],
  },
  halcon: {
    nombre: 'Halcón', ambiente: 'aire', arma: 'Dos espadas',
    ventaja: 'El más rápido de cerca: encadena golpes y desvía con las dos hojas.',
    contra: 'No tiene escudo y aguanta poco.',
    conviene: 'contra', evitar: 'mover',
    principal: 'agilidad', secundaria: 'fuerza', equipo: 450, etapa: [0.03, 0.005, -0.06],
    vel: 3.35, aguante: 3, dist: 1.65, escudo: 0.16, def: { bloqueo: 0.7, parry: 3, esquive: 3 }, mod: { dash: -0.15, zafa: 0.2 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.36, rec: 0.36, postura: 17, filo: 0.14, peso: 5, sigue: 'reves' },
      reves: { nombre: 'un revés con la otra espada', tipo: 'reves', alcance: 1.45, avance: 0.5, prep: 0.26, rec: 0.4, postura: 17, filo: 0.16, peso: 1, sigue: 'giro' },
      giro: { nombre: 'un giro con las dos espadas', tipo: 'giro', alcance: 1.65, avance: 0.7, prep: 0.48, rec: 0.65, postura: 28, filo: 0.26, peso: 1.2, rodea: 0.25 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Cruce de garras', d: 'Atrapa el golpe entre las dos hojas y contesta.', activa: { tipo: 'contra', ventana: 0.55, espera: 12 } },
      { id: 'tormenta', nv: 5, op: 'a', nombre: 'Tormenta', d: 'Encadena golpes más seguido.', mod: { cadena: 0.08 } },
      { id: 'picada', nv: 7, op: 'a', nombre: 'Picada', d: 'Salta y cae encima con las dos espadas.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picada', tipo: 'salto', alcance: 1.55, avance: 2.8, prep: 0.56, rec: 0.6, postura: 40, filo: 0.5, peso: 1.6, rodea: 0.4, pesado: true } },
      { id: 'vista', nv: 9, op: 'a', nombre: 'Vista de halcón', d: 'Lee mejor los ataques del rival.', mod: { leer: 0.15 } },
      { id: 'garra', nv: 4, op: 'b', nombre: 'Garra al paso', d: 'Se corre hacia un costado y corta al pasar. Pierde contra golpes que barren.', activa: { tipo: 'contra', ventana: 0.7, espera: 12, efecto: 'paso' }, mod: { esquive: 0.1 } },
      { id: 'dobleFilo', nv: 5, op: 'b', nombre: 'Doble filo', d: 'El segundo golpe de cada cadena saca más guardia.', mod: { filoCadena: 0.35 } },
      { id: 'remolino', nv: 7, op: 'b', nombre: 'Remolino', d: 'Gira y pega para todos lados, aunque lo rodeen. Queda mareado un instante.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un remolino', tipo: 'giro', alcance: 1.8, avance: 0.5, prep: 0.5, rec: 0.6, postura: 34, filo: 0.3, peso: 1.4, rodea: 0.5, marea: 0.3 } },
      { id: 'desplumar', nv: 9, op: 'b', nombre: 'Desplumar', d: 'Tres cortes rápidos. Si entran los tres, desarma.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'tres cortes seguidos', tipo: 'tajo', alcance: 1.5, avance: 0.8, prep: 0.3, rec: 0.35, postura: 30, filo: 0.36, peso: 2, serie: 3, floja: 1, desarma: 1.4 } },
    ],
  },
  avispa: {
    nombre: 'Avispa', ambiente: 'aire', arma: 'Lanza aguijón y escudo chico',
    ventaja: 'Pica de lejos y se va antes de que le contesten.',
    contra: 'Un solo golpe firme la deja mal. De cerca, la lanza le estorba.',
    conviene: 'mover', evitar: 'contra',
    principal: 'agilidad', secundaria: 'resistencia', equipo: 500, etapa: [-0.025, 0.065, 0.095],
    vel: 3.45, aguante: 2, dist: 2.6, escudo: 0.32, def: { bloqueo: 1.4, parry: 1, esquive: 5 }, mod: { dash: -0.3, frena: 0.25, esquive: 0.26, zafa: 0.4 },
    golpes: {
      picadura: { nombre: 'una picadura', tipo: 'estocada', alcance: 2.35, cerca: 1.2, avance: 0.8, prep: 0.36, rec: 0.38, postura: 24, filo: 0.34, peso: 5 },
      pasada: { nombre: 'una pasada con la lanza', tipo: 'estocada', alcance: 2.2, cerca: 1.4, avance: 2.2, prep: 0.58, rec: 0.6, postura: 36, filo: 0.42, peso: 1.4, pesado: true },
      latigazo: { nombre: 'un golpe con el asta', tipo: 'tajo', alcance: 1.6, avance: 0.3, prep: 0.34, rec: 0.42, postura: 18, filo: 0.08, peso: 1.6 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Quiebre', d: 'Se corre en el último instante y pica.', activa: { tipo: 'contra', ventana: 0.6, espera: 12 } },
      { id: 'zumbido', nv: 5, op: 'a', nombre: 'Zumbido', d: 'Hace más fintas y son más creíbles.', mod: { finta: 0.05, creible: 0.1 } },
      { id: 'enjambre', nv: 7, op: 'a', nombre: 'Enjambre', d: 'Dos picaduras seguidas, sin pausa.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picadura doble', tipo: 'estocada', alcance: 2.4, cerca: 1.2, avance: 0.8, prep: 0.42, rec: 0.3, postura: 30, filo: 0.42, peso: 2, serie: 2, floja: 0.7 }, r2: { activa: { espera: 10 }, golpe: { floja: 1 } }, r3: { activa: { espera: 10 }, golpe: { floja: 1, serie: 3 } } },
      { id: 'vuelo', nv: 9, op: 'a', nombre: 'Vuelo', d: 'Esquiva más y gasta menos aire al moverse.', mod: { esquive: 0.4, dash: -0.2 } },
      { id: 'escudito', nv: 4, op: 'b', nombre: 'Escudito', d: 'Frena con el escudo chico y pica en la misma acción. Hay que clavarla.', activa: { tipo: 'contra', ventana: 0.6, espera: 10, efecto: 'pica' } },
      { id: 'veneno', nv: 5, op: 'b', nombre: 'Veneno', d: 'Cada picadura que entra le saca aire al rival.', mod: { veneno: 7 } },
      { id: 'aguijon', nv: 7, op: 'b', nombre: 'Aguijón clavado', d: 'Una estocada larga. Si entra, el rival queda más lento tres segundos.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un aguijón clavado', tipo: 'estocada', alcance: 2.6, cerca: 1.2, avance: 1, prep: 0.55, rec: 0.5, postura: 44, filo: 0.55, peso: 1.5, zona: 'pierna', frena: 3 } },
      { id: 'incansable', nv: 9, op: 'b', nombre: 'Incansable', d: 'No gasta aire al esquivar mientras tenga más de la mitad.', mod: { incansable: 1, aire: 0.25 }, r2: { mod: { incansable: 1, aire: 0.22 } }, r3: { mod: { incansable: 1, aire: 0.3 } } },
    ],
  },
  pulpo: {
    nombre: 'Pulpo', ambiente: 'agua', arma: 'Red y tridente',
    ventaja: 'Pelea de lejos. Si la red atrapa, el golpe que sigue es decisivo.',
    contra: 'Sin escudo: si le entran de cerca, sufre.',
    conviene: 'frente', evitar: 'contra',
    principal: 'resistencia', secundaria: 'agilidad', equipo: 550, etapa: [0.035, 0.02, -0.005],
    vel: 3, aguante: 3, dist: 2.7, escudo: 0.2, def: { bloqueo: 1.6, parry: 1.8, esquive: 2.2 }, mod: {},
    red: { espera: 21, enreda: 1.35 },
    golpes: {
      estocada: { nombre: 'una estocada de tridente', tipo: 'estocada', alcance: 2.45, cerca: 1.35, avance: 0.4, prep: 0.52, rec: 0.55, postura: 23, filo: 0.34, peso: 5 },
      barrido: { nombre: 'un barrido a las piernas', tipo: 'tajo', alcance: 2.2, cerca: 1.2, avance: 0.3, prep: 0.55, rec: 0.55, postura: 26, filo: 0.25, peso: 2, rodea: 0.2, tira: 0.25, zona: 'pierna' },
    },
    habilidades: [
      { id: 'red', nv: 0, op: 'a', nombre: 'Red', d: 'La tira al rival. Si lo atrapa, queda vendido.', activa: { tipo: 'red' } },
      { id: 'contra', nv: 4, op: 'a', nombre: 'Traba de tridente', d: 'Atrapa el arma rival entre las puntas y contesta.', activa: { tipo: 'contra', ventana: 0.95, espera: 12 } },
      { id: 'ventosa', nv: 5, op: 'a', nombre: 'Ventosa', d: 'Engancha la defensa del rival y tira: abre la guardia.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un tirón de tridente', tipo: 'gancho', alcance: 2.5, cerca: 1.35, avance: 0.4, prep: 0.55, rec: 0.6, postura: 20, filo: 0.35, peso: 2, engancha: 0.45 } },
      { id: 'tinta', nv: 7, op: 'a', nombre: 'Tinta', d: 'Ensucia la vista: sus fintas engañan mucho más.', mod: { finta: 0.03, creible: 0.06 } },
      { id: 'redRapida', nv: 9, op: 'a', nombre: 'Ocho brazos', d: 'Recupera la red mucho antes.', mod: { red: 0.1 } },
      { id: 'soltar', nv: 4, op: 'b', nombre: 'Soltar el brazo', d: 'El golpe pega en un tentáculo, se escurre y queda a la espalda del rival.', activa: { tipo: 'contra', ventana: 0.9, espera: 12, efecto: 'espalda' } },
      { id: 'chorro', nv: 5, op: 'b', nombre: 'Chorro', d: 'Se impulsa para atrás de golpe y sale de cualquier encierro.', mod: { chorro: 0.1, zafa: 0.1 } },
      { id: 'camuflaje', nv: 7, op: 'b', nombre: 'Camuflaje', d: 'Dos segundos en que el rival le pega a donde estaba. Pierde contra quien espera.', activa: { tipo: 'estado', dura: 2, espera: 15 }, fuerza: 0.5, r2: { activa: { espera: 12 } }, r3: { activa: { espera: 12, dura: 2.5 }, fuerza: 0.6 } },
      { id: 'abrazo', nv: 9, op: 'b', nombre: 'Abrazo', d: 'Si la red atrapó, lo envuelve y le entra un golpe seguro.', mod: { abrazo: 0.5 } },
    ],
  },
  cangrejo: {
    nombre: 'Cangrejo', ambiente: 'agua', arma: 'Pinza y espada',
    ventaja: 'La pinza atrapa el arma rival: es el que mejor castiga un ataque.',
    contra: 'Vive de que lo ataquen. Si lo esperan, tiene que ir él y se regala.',
    conviene: 'contra', evitar: 'frente',
    principal: 'fuerza', secundaria: 'agilidad', equipo: 500, etapa: [0.02, -0.01, 0.025],
    vel: 2.8, aguante: 3, dist: 1.6, escudo: 0.42, def: { bloqueo: 3, parry: 4.6, esquive: 1 }, mod: { aire: 0.35, zafa: 0.2, castigo: 0.45, contra: 0.1 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.8, prep: 0.42, rec: 0.44, postura: 23, filo: 0.21, peso: 4 },
      pinza: { nombre: 'un pinzazo', tipo: 'reves', alcance: 1.45, avance: 0.9, prep: 0.44, rec: 0.55, postura: 25, filo: 0.12, peso: 3, engancha: 0.33, sigue: 'tajo' },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Cerrar la pinza', d: 'Agarra el arma rival en el aire y contesta.', activa: { tipo: 'contra', ventana: 0.85, espera: 10 } },
      { id: 'costado', nv: 5, op: 'a', nombre: 'Andar de costado', d: 'Se corre mejor y queda bien parado para contestar.', mod: { esquive: 0.2, contra: 0.2 } },
      { id: 'tenaza', nv: 7, op: 'a', nombre: 'Tenaza', d: 'Desvía mejor y castiga más.', mod: { parry: 0.1, castigo: 0.2 } },
      { id: 'triturar', nv: 9, op: 'a', nombre: 'Triturar', d: 'La pinza cierra con toda la fuerza.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un apretón de pinza', tipo: 'reves', alcance: 1.45, avance: 1.1, prep: 0.5, rec: 0.6, postura: 36, filo: 0.75, peso: 2 } },
      { id: 'retroceso', nv: 4, op: 'b', nombre: 'Retroceso', d: 'Se corre de costado y el rival pasa de largo, de espaldas un instante.', activa: { tipo: 'contra', ventana: 0.8, espera: 10, efecto: 'retira' }, mod: { esquive: 0.1 } },
      { id: 'pinzaRapida', nv: 5, op: 'b', nombre: 'Pinza rápida', d: 'La espada sale más rápido justo después de un contraataque o un desvío.', mod: { apuraContra: 0.3, contra: 0.1 } },
      { id: 'mudanza', nv: 7, op: 'b', nombre: 'Mudanza', d: 'Dos pasos de costado que lo dejan a la espalda del rival.', activa: { tipo: 'estado', dura: 0.4, espera: 8 }, mod: { esquive: 0.35, contra: 0.4 }, r2: { activa: { espera: 7 } }, r3: { activa: { espera: 6 } } },
      { id: 'pinzaHierro', nv: 9, op: 'b', nombre: 'Pinza de hierro', d: 'Retiene el arma del rival y mientras tanto le pega con la espada.', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una pinza de hierro', tipo: 'reves', alcance: 1.45, avance: 1, prep: 0.5, rec: 0.55, postura: 36, filo: 0.5, peso: 2, retiene: 0.65 } },
    ],
  },
};
export const BESTIAS = Object.keys(CLASES); // las seis que se eligen al graduarse

// Novatos: todavía no eligieron animal. Uno por ambiente, iguales salvo el elemento. Aprenden a desviar con maestría 2 y a esquivar con 3.
export const GRADUA = 4, APRENDE = { parry: 2, esquive: 3 };
for (const [a, n] of [['agua', 'novatoAgua'], ['tierra', 'novatoTierra'], ['aire', 'novatoAire']]) CLASES[n] = {
  nombre: 'Novato', ambiente: a, novato: true, arma: 'Espada corta y escudo chico',
  ventaja: 'Ataca y se cubre. Todo lo demás está por aprenderse.', contra: 'No desvía hasta maestría 2 ni esquiva hasta maestría 3.',
  vel: 3, aguante: 3, dist: 1.6, escudo: 0.3, def: { bloqueo: 4, parry: 2.6, esquive: 1.2 }, mod: { esquive: 0.4, dash: -0.4 },
  golpes: {
    tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.46, rec: 0.48, postura: 23, filo: 0.2, peso: 4 },
    estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 0.8, prep: 0.48, rec: 0.5, postura: 23, filo: 0.24, peso: 3 },
  }, habilidades: [],
};
export const novatoDe = a => Object.keys(CLASES).find(c => CLASES[c].novato && CLASES[c].ambiente === a);
export const bestiasDe = a => BESTIAS.filter(c => CLASES[c].ambiente === a);

// ---------- Niveles del 1 al 10 ----------
// El motor trabaja con valores de 15 (nivel 1) a 90 (nivel 10). Subir cada nivel cuesta un 70% más que el anterior.
export const SUBE = [10, 17, 29, 49, 84, 142, 241, 410, 698], TOPE = SUBE.reduce((a, b) => a + b);
export const interno = n => 15 + (n - 1) * 75 / 9;
export const nivelDe = p => { let n = 1; for (const c of SUBE) { if (p < c) break; p -= c; n++; } return n; }; // de puntos ganados a nivel
export const puntosDe = n => SUBE.slice(0, n - 1).reduce((a, b) => a + b, 0);
const nivelInterno = v => Math.max(1, Math.min(10, Math.round(1 + (v - 15) * 9 / 75)));
export const nivelesDe = g => g.n ?? { fuerza: nivelInterno(g.fuerza), agilidad: nivelInterno(g.agilidad), resistencia: nivelInterno(g.resistencia), maestria: nivelInterno(g.maestria) };

// Qué pide cada nivel de habilidad: [la stat de esa opción, la otra].
export const NIVELES_HAB = [4, 5, 7, 9], PIDE = { 4: [0, 0], 5: [3, 0], 7: [5, 3], 9: [7, 5] };
// Rango 2: una más de maestría y de la primera stat. Rango 3: dos más de las dos y una más de la otra. Nada pasa de 10.
export function requisitos(clase, h, rango = 1) {
  const c = CLASES[clase], [x, y] = PIDE[h.nv] ?? [0, 0], [p, q] = h.op === 'b' ? [c.secundaria, c.principal] : [c.principal, c.secundaria], t = n => Math.min(10, n);
  return { maestria: t(h.nv + rango - 1), ...(x ? { [p]: t(x + rango - 1) } : {}), ...(y ? { [q]: t(y + (rango === 3 ? 1 : 0)) } : {}) };
}
export const cumple = (n, pide) => Object.entries(pide).every(([k, v]) => n[k] >= v);
export const rangoDe = (clase, h, n) => !h.nv ? 1 : [3, 2, 1].find(r => cumple(n, requisitos(clase, h, r))) ?? 0;
// La habilidad con los números de su rango.
const junta = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' ? junta(a[k] ?? {}, b[k]) : b[k]; return o; };
export function conRango(h, rango) {
  if (rango < 2 || !h.nv) return { ...h, rango }; const propio = h['r' + rango]; if (propio) return { ...junta(h, propio), rango };
  const k = rango - 1, o = { ...h, rango };
  if (h.mod) o.mod = Object.fromEntries(Object.entries(h.mod).map(([q, v]) => [q, v * (1 + 0.2 * k)]));
  if (h.activa) o.activa = { ...h.activa, espera: h.activa.espera * (1 - 0.1 * k) };
  if (h.golpe) o.golpe = { ...h.golpe, postura: h.golpe.postura * (1 + 0.06 * k), filo: h.golpe.filo * (1 + 0.08 * k) };
  if (h.activa?.tipo === 'contra') o.activa.ventana = h.activa.ventana * (1 + 0.06 * k);
  return o;
}
// Las que tiene un gladiador. g.elige: { 4: 'a', 5: 'b' }. Sin `elige` (laboratorio y tests) usa la que le dé.
export const opcionesDe = (clase, nv) => CLASES[clase].habilidades.filter(h => h.nv === nv);
export function habilidadesDe(g) {
  const n = nivelesDe(g), sale = CLASES[g.clase].habilidades.filter(h => !h.nv);
  for (const nv of NIVELES_HAB) { const ops = opcionesDe(g.clase, nv).filter(h => rangoDe(g.clase, h, n)), h = g.elige ? ops.find(h => h.op === g.elige[nv]) : ops[0]; if (h) sale.push(conRango(h, rangoDe(g.clase, h, n))); }
  return sale;
}

// Piedra, papel o tijera: cada táctica le gana a otra (vence). Además, cada clase tiene una táctica que la complica
// (conviene) y otra que le hace el juego (evitar). VENTAJA dice cuánto pesa cada cosa: ver ventajaDe.
export const TACTICAS = {
  frente: { nombre: 'Ir al frente', d: 'Presiona y no deja respirar. Le gana a moverse y pierde contra esperar.', vence: 'mover', inicia: 1.7, ataca: 0.52, contra: 0.42, dist: -0.2, orbita: 0.35, finta: 0.03, defensa: 0.075 },
  contra: { nombre: 'Esperar el error', d: 'Deja venir y castiga. Le gana a ir al frente y pierde contra moverse.', vence: 'frente', inicia: 0.6, ataca: 0.38, contra: 0.52, dist: 0.15, orbita: 0.5, finta: 0, defensa: 0.015 },
  mover: { nombre: 'Moverse y engañar', d: 'Gira y amaga. Le gana a esperar y pierde contra ir al frente.', vence: 'contra', inicia: 1, ataca: 0.42, contra: 0.45, dist: 0.5, orbita: 1, finta: 0.08 },
};
export const VENTAJA = { tactica: 0.11, clase: 0.18, ambiente: [0.06, 0.1, 0.15] };
// Etapas de la carrera según la maestría: 0 novato, 1 graduado, 2 avanzado, 3 experto. El elemento pesa más con los años.
export const etapaDe = m => m < 4 ? 0 : m < 6 ? 1 : m < 8 ? 2 : 3;
const pesoAmbiente = m => VENTAJA.ambiente[m < 4 ? 0 : m < 8 ? 1 : 2];
export const ambienteDe = (mia, suya) => { const a = CLASES[mia].ambiente, b = CLASES[suya].ambiente; return AMBIENTES[a].vence === b ? 1 : AMBIENTES[b].vence === a ? -1 : 0; };
// Lo que suma o resta: el elemento, la táctica contra la del rival, la táctica contra su clase, y la `etapa` de la clase
// (cuánto rinde esa bestia recién graduada, avanzada y experta: empareja a las que arrancan mejor o terminan mejor).
export const ventajaDe = (mia, suya, clase, propia, m = 5) => ambienteDe(propia, clase) * pesoAmbiente(m) + (TACTICAS[mia].vence === suya ? 1 : TACTICAS[suya].vence === mia ? -1 : 0) * VENTAJA.tactica
  + (CLASES[clase].conviene === mia ? 1 : CLASES[clase].evitar === mia ? -1 : 0) * VENTAJA.clase + (CLASES[propia].etapa?.[etapaDe(m) - 1] ?? 0);

export const STATS = {
  fuerza: { nombre: 'Fuerza', d: 'Rompe la guardia rival y sus golpes lastiman más.' },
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
export const aguanteDe = g => Math.max(2, Math.min(6, CLASES[g.clase].aguante + (g.resistencia >= 75 ? 1 : g.resistencia < 30 ? -1 : 0)));

