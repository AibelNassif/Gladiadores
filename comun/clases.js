// Clases de gladiador: datos puros. Para rebalancear se toca SOLO este archivo
// y después se corre `npm run balance`.
//
// Cada clase es un ARMA con su escuela: golpes, defensa y habilidades. El cuerpo (velocidad, heridas que aguanta y
// elemento) lo pone la ESPECIE (ver ESPECIES, más abajo). Cualquier especie puede usar cualquier arma.
// ambiente: el elemento de las especies que suelen usarla. aguante: cruces que soporta antes de caer, con resistencia normal:
// lo pone la escuela (armadura, escudo, forma de pelear) y no el cuerpo, así ninguna mezcla de especie y arma se dispara. dist: distancia a la que le gusta pelear. escudo: qué parte del impacto absorbe al bloquear.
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
// la clase y op 'b' la secundaria (ver PIDE). Son las que da su arma (comun/equipo.js): conviene usar la de su clase. Las que tienen `activa` se usan en la pelea (las toca el jugador o las
// decide el gladiador); las otras son pasivas y suman un mod. activa.espera: segundos entre usos.
//   contra: durante `ventana` segundos frena cualquier golpe y lo devuelve; si no viene nada, queda expuesto.
//     efecto: empuja (abre a escudazos), testarudo (se come una herida leve y contesta seguro), paso (cruza de costado;
//     pierde contra lo que barre), espalda (queda atrás del rival), retira (el rival pasa de largo), pica (contesta en el acto).
//   golpe: tira su golpe especial. estado: algo que dura (ver ESTADOS en combate.js). red: la tira el que tiene una red puesta (combate.js: otraManoDe).
//   d: qué hace. c: cómo se contrarresta. Van en el cuadrito de ayuda, así que tienen que entrar en una línea.
//   deja: el estado que le queda al rival (ver ESTADOS). Cuándo lo aplica cada una está en docs/estados.md.
//   r2 y r3: lo que cambia en los rangos 2 y 3. Si no está, vale la regla general de `conRango`.

// Tres ambientes, dos bestias en cada uno. Agua le gana a tierra, tierra a aire y aire a agua.
export const AMBIENTES = {
  agua: { nombre: 'Agua', vence: 'tierra', d: 'Estrategas con mucho aguante: cansan, atrapan y esperan el momento.' },
  tierra: { nombre: 'Tierra', vence: 'aire', d: 'Pesados y lentos: aguantan o parten al medio.' },
  aire: { nombre: 'Aire', vence: 'agua', d: 'Ágiles y livianos: esquivan, entran y salen. Aguantan poco.' },
};

export const CLASES = {
  tatu: {
    nombre: 'Tatú', ambiente: 'tierra', arma: 'Escudo enorme y espada corta',
    ventaja: 'El que más aguanta: caparazón y escudo frenan casi todo.',
    contra: 'Es el más lento y pega poco. Sufre a quien lo rodea.',
    conviene: 'mover', evitar: 'frente',
    principal: 'fuerza', secundaria: 'resistencia', equipo: 600, etapa: [-0.07, -0.03, 0.025],
    aguante: 5, dist: 1.6, escudo: 0.78, def: { bloqueo: 7.5, parry: 0.8, esquive: 0.2 }, mod: { bloqueo: 0.3, leer: 0.03 },
    golpes: {
      estocada: { nombre: 'una estocada corta', tipo: 'estocada', alcance: 1.45, avance: 0.8, prep: 0.44, rec: 0.45, postura: 27, filo: 0.23, peso: 5 },
      tajo: { nombre: 'un tajo corto', tipo: 'tajo', alcance: 1.4, avance: 0.4, prep: 0.54, rec: 0.52, postura: 28, filo: 0.2, peso: 2 },
      empujon: { nombre: 'un empujón con el escudo', tipo: 'escudo', alcance: 1.3, avance: 1.5, prep: 0.5, rec: 0.6, postura: 36, filo: 0, peso: 2.4, tira: 0.6, pesado: true },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Hacerse bolita', d: 'Se cierra, frena cualquier golpe y contesta.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.9, espera: 12 } },
      { id: 'coraza', nv: 5, op: 'a', nombre: 'Coraza dura', d: 'Bloquea gastando mucha menos guardia.', c: 'rodearlo', mod: { bloqueo: 0.35 } },
      { id: 'rodada', nv: 7, op: 'a', nombre: 'Rodada', d: 'Se tira rodando y voltea al que agarra mal parado.', c: 'esquivar al costado', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una rodada', tipo: 'escudo', alcance: 1.4, avance: 2.8, prep: 0.65, rec: 0.75, postura: 52, filo: 0, peso: 1.5, tira: 1, pesado: true } },
      { id: 'cascara', nv: 9, op: 'a', nombre: 'Caparazón', d: 'La primera herida leve no le entra.', c: 'un golpe grave', mod: { armadura: 1 }, r2: { mod: { armadura: 1, temple: 0.1 } }, r3: { mod: { armadura: 1, temple: 0.25 } } },
      { id: 'escudazo', nv: 4, op: 'b', nombre: 'Escudazo', d: 'Empuja con el escudo y le abre la guardia.', c: 'una finta', deja: 'debilitado', activa: { tipo: 'contra', ventana: 0.65, espera: 11, efecto: 'empuja' }, mod: { castigo: 0.2 } },
      { id: 'espadaCorta', nv: 5, op: 'b', nombre: 'Espada corta', d: 'Después de bloquear, su espada sale antes.', c: 'no pegarle al escudo', deja: 'sangrando', mod: { apuraBloqueo: 0.3, contra: 0.15 } },
      { id: 'muralla', nv: 7, op: 'b', nombre: 'Muralla', d: 'Avanza cubierto: de frente no le entra nada.', c: 'rodearlo', activa: { tipo: 'estado', dura: 2, espera: 12 }, mod: { bloqueo: 0.15 }, r2: { activa: { espera: 10 }, mod: { bloqueo: 0.22 } }, r3: { activa: { espera: 9, dura: 2.6 }, mod: { bloqueo: 0.3 } } },
      { id: 'terremoto', nv: 9, op: 'b', nombre: 'Terremoto', d: 'Golpea el suelo y el que está cerca trastabilla.', c: 'alejarse', deja: 'atontado', activa: { tipo: 'golpe', espera: 8 }, golpe: { nombre: 'un golpe de escudo al suelo', tipo: 'escudo', alcance: 2.1, avance: 0.5, prep: 0.46, rec: 0.6, postura: 60, filo: 0, peso: 1.2, tira: 0.9, pesado: true, tiembla: 1 } },
    ],
  },
  toro: {
    nombre: 'Toro', ambiente: 'tierra', arma: 'Espadón a dos manos',
    ventaja: 'Cada golpe pesa el doble. Si entra, casi siempre define.',
    contra: 'Avisa mucho y queda regalado si erra. No tiene escudo.',
    conviene: 'contra', evitar: 'frente',
    principal: 'fuerza', secundaria: 'resistencia', equipo: 500, etapa: [0.02, -0.05, -0.07],
    aguante: 3, dist: 2.05, escudo: 0.42, def: { bloqueo: 5.5, parry: 1.6, esquive: 0.7 }, mod: { rompe: 0.14, leer: 0.05 },
    golpes: {
      hachazo: { nombre: 'un espadazo desde arriba', tipo: 'tajo', alcance: 2.0, avance: 0.8, prep: 0.6, rec: 0.62, postura: 42, filo: 0.5, peso: 4 },
      barrida: { nombre: 'una barrida con el espadón', tipo: 'giro', alcance: 2.05, avance: 0.6, prep: 0.7, rec: 0.78, postura: 46, filo: 0.45, peso: 2, rodea: 0.35, pesado: true },
      cornada: { nombre: 'una cornada', tipo: 'escudo', alcance: 1.3, avance: 1.8, prep: 0.46, rec: 0.6, postura: 32, filo: 0, peso: 1.6, tira: 0.5 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Aguantar y partir', d: 'Recibe el golpe en la hoja y contesta con todo.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.85, espera: 12 } },
      { id: 'bravura', nv: 5, op: 'a', nombre: 'Bravura', d: 'Sus golpes sacan más guardia.', c: 'esquivar en vez de cubrirse', mod: { rompe: 0.22 } },
      { id: 'embestida', nv: 7, op: 'a', nombre: 'Embestida', d: 'Cruza media arena con los cuernos por delante.', c: 'esquivar al costado', activa: { tipo: 'golpe', espera: 16 }, golpe: { nombre: 'una embestida', tipo: 'escudo', alcance: 1.4, avance: 3.2, prep: 0.62, rec: 0.8, postura: 50, filo: 0, peso: 1.5, tira: 0.9, pesado: true } },
      { id: 'partir', nv: 9, op: 'a', nombre: 'Partir al medio', d: 'El golpe más fuerte del juego. Se ve venir.', c: 'esquivar o alejarse', activa: { tipo: 'golpe', espera: 22 }, golpe: { nombre: 'un golpe para partir al medio', tipo: 'salto', alcance: 2.0, avance: 1.8, prep: 0.8, rec: 0.95, postura: 62, filo: 0.8, peso: 1.4, pesado: true } },
      { id: 'testarudo', nv: 4, op: 'b', nombre: 'Testarudo', d: 'Se come una herida leve y contesta seguro.', c: 'una finta', deja: 'atontado', activa: { tipo: 'contra', ventana: 0.6, espera: 12, efecto: 'testarudo' }, mod: { temple: 0.2 } },
      { id: 'cuero', nv: 5, op: 'b', nombre: 'Cuero duro', d: 'La primera herida leve no le entra.', c: 'un golpe grave', mod: { armadura: 1 }, r2: { mod: { armadura: 1, temple: 0.1 } }, r3: { mod: { armadura: 1, temple: 0.25 } } },
      { id: 'bramido', nv: 7, op: 'b', nombre: 'Bramido', d: 'Le saca aguante al rival y lo recupera él.', c: 'pegarle mientras brama', deja: 'debilitado', activa: { tipo: 'estado', dura: 0.9, espera: 14 }, fuerza: 18, r2: { activa: { espera: 13 }, fuerza: 20 }, r3: { activa: { espera: 13, dura: 0.8 }, fuerza: 22 } },
      { id: 'furia', nv: 9, op: 'b', nombre: 'Furia', d: 'Nada interrumpe sus golpes. Después queda sin aguante.', c: 'alejarse hasta que pase', activa: { tipo: 'estado', dura: 4, espera: 26 }, r2: { activa: { dura: 4.5 } }, r3: { activa: { dura: 5 } } },
    ],
  },
  halcon: {
    nombre: 'Halcón', ambiente: 'aire', arma: 'Dos espadas',
    ventaja: 'El más rápido de cerca: encadena golpes y desvía con las dos hojas.',
    contra: 'No tiene escudo y aguanta poco.',
    conviene: 'contra', evitar: 'mover',
    principal: 'agilidad', secundaria: 'fuerza', equipo: 450, etapa: [0.03, 0.005, -0.06],
    aguante: 3, dist: 1.65, escudo: 0.16, def: { bloqueo: 0.7, parry: 3, esquive: 3 }, mod: {},
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.36, rec: 0.36, postura: 17, filo: 0.14, peso: 5, sigue: 'reves' },
      reves: { nombre: 'un revés con la otra espada', tipo: 'reves', alcance: 1.45, avance: 0.5, prep: 0.26, rec: 0.4, postura: 17, filo: 0.16, peso: 1, sigue: 'giro' },
      giro: { nombre: 'un giro con las dos espadas', tipo: 'giro', alcance: 1.65, avance: 0.7, prep: 0.48, rec: 0.65, postura: 28, filo: 0.26, peso: 1.2, rodea: 0.25 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Cruce de garras', d: 'Atrapa el golpe entre las dos hojas y contesta.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.55, espera: 12 } },
      { id: 'tormenta', nv: 5, op: 'a', nombre: 'Tormenta', d: 'Encadena golpes más seguido.', c: 'desviarle el primero', mod: { cadena: 0.08 } },
      { id: 'picada', nv: 7, op: 'a', nombre: 'Picada', d: 'Salta y cae encima con las dos espadas.', c: 'esquivar', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picada', tipo: 'salto', alcance: 1.55, avance: 2.8, prep: 0.56, rec: 0.6, postura: 40, filo: 0.5, peso: 1.6, rodea: 0.4, pesado: true } },
      { id: 'vista', nv: 9, op: 'a', nombre: 'Vista de halcón', d: 'Lee mejor los ataques del rival.', c: 'variar los golpes', mod: { leer: 0.15 } },
      { id: 'garra', nv: 4, op: 'b', nombre: 'Garra al paso', d: 'Se corre a un costado y corta al pasar.', c: 'un golpe que barra', deja: 'sangrando', activa: { tipo: 'contra', ventana: 0.7, espera: 12, efecto: 'paso' }, mod: { esquive: 0.1 } },
      { id: 'dobleFilo', nv: 5, op: 'b', nombre: 'Doble filo', d: 'El segundo golpe de cada cadena saca más guardia.', c: 'desviarle el primero', mod: { filoCadena: 0.35 } },
      { id: 'remolino', nv: 7, op: 'b', nombre: 'Remolino', d: 'Pega para todos lados. Queda mareado un instante.', c: 'castigarlo mareado', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un remolino', tipo: 'giro', alcance: 1.8, avance: 0.5, prep: 0.5, rec: 0.6, postura: 34, filo: 0.3, peso: 1.4, rodea: 0.5, marea: 0.3 } },
      { id: 'desplumar', nv: 9, op: 'b', nombre: 'Desplumar', d: 'Tres cortes rápidos. Si entran los tres, desarma.', c: 'frenar uno solo', deja: 'desarmado', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'tres cortes seguidos', tipo: 'tajo', alcance: 1.5, avance: 0.8, prep: 0.3, rec: 0.35, postura: 30, filo: 0.36, peso: 2, serie: 3, floja: 1 } },
    ],
  },
  avispa: {
    nombre: 'Avispa', ambiente: 'aire', arma: 'Lanza aguijón y escudo chico',
    ventaja: 'Pica de lejos y se va antes de que le contesten.',
    contra: 'Un solo golpe firme la deja mal. De cerca, la lanza le estorba.',
    conviene: 'mover', evitar: 'contra',
    principal: 'agilidad', secundaria: 'fuerza', equipo: 500, etapa: [-0.025, 0.065, 0.095],
    aguante: 2, dist: 2.6, escudo: 0.32, def: { bloqueo: 1.4, parry: 1, esquive: 5 }, mod: { frena: 0.25 },
    golpes: {
      picadura: { nombre: 'una picadura', tipo: 'estocada', alcance: 2.35, cerca: 1.2, avance: 0.8, prep: 0.36, rec: 0.38, postura: 24, filo: 0.34, peso: 5 },
      pasada: { nombre: 'una pasada con la lanza', tipo: 'estocada', alcance: 2.2, cerca: 1.4, avance: 2.2, prep: 0.58, rec: 0.6, postura: 36, filo: 0.42, peso: 1.4, pesado: true },
      latigazo: { nombre: 'un golpe con el asta', tipo: 'tajo', alcance: 1.6, avance: 0.3, prep: 0.34, rec: 0.42, postura: 18, filo: 0.08, peso: 1.6 },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Quiebre', d: 'Se corre en el último instante y pica.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.6, espera: 12 } },
      { id: 'zumbido', nv: 5, op: 'a', nombre: 'Zumbido', d: 'Hace más fintas, y más creíbles.', c: 'no apurarse a defender', mod: { finta: 0.05, creible: 0.1 } },
      { id: 'enjambre', nv: 7, op: 'a', nombre: 'Enjambre', d: 'Dos picaduras seguidas, sin pausa.', c: 'cubrirse', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una picadura doble', tipo: 'estocada', alcance: 2.4, cerca: 1.2, avance: 0.8, prep: 0.42, rec: 0.3, postura: 30, filo: 0.42, peso: 2, serie: 2, floja: 0.7 }, r2: { activa: { espera: 10 }, golpe: { floja: 1 } }, r3: { activa: { espera: 10 }, golpe: { floja: 1, serie: 3 } } },
      { id: 'vuelo', nv: 9, op: 'a', nombre: 'Vuelo', d: 'Esquiva más y gasta menos aguante.', c: 'golpes que barren', mod: { esquive: 0.4, dash: -0.2 } },
      { id: 'escudito', nv: 4, op: 'b', nombre: 'Escudito', d: 'Frena con el escudo chico y pica en el acto.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.6, espera: 10, efecto: 'pica' } },
      { id: 'veneno', nv: 5, op: 'b', nombre: 'Veneno', d: 'Cada picadura que entra envenena.', c: 'cubrirse o esquivar', deja: 'envenenado' },
      { id: 'aguijon', nv: 7, op: 'b', nombre: 'Aguijón clavado', d: 'Una estocada larga que clava la pierna.', c: 'entrarle de cerca', deja: 'lento', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un aguijón clavado', tipo: 'estocada', alcance: 2.6, cerca: 1.2, avance: 1, prep: 0.55, rec: 0.5, postura: 44, filo: 0.55, peso: 1.5, zona: 'pierna' } },
      { id: 'incansable', nv: 9, op: 'b', nombre: 'Incansable', d: 'No gasta aguante al esquivar si tiene más de la mitad.', c: 'bajarle el aguante primero', mod: { incansable: 1, aire: 0.25 }, r2: { mod: { incansable: 1, aire: 0.22 } }, r3: { mod: { incansable: 1, aire: 0.3 } } },
    ],
  },
  pulpo: {
    nombre: 'Pulpo', ambiente: 'agua', arma: 'Red y tridente',
    ventaja: 'Pelea de lejos. Si la red atrapa, el golpe que sigue es decisivo.',
    contra: 'Sin escudo: si le entran de cerca, sufre.',
    conviene: 'frente', evitar: 'contra',
    principal: 'fuerza', secundaria: 'agilidad', equipo: 550, etapa: [0.035, 0.02, -0.005],
    aguante: 3, dist: 2.7, escudo: 0.2, def: { bloqueo: 1.6, parry: 1.8, esquive: 2.2 }, mod: {},
    red: { espera: 21, enreda: 1.35 },
    golpes: {
      estocada: { nombre: 'una estocada de tridente', tipo: 'estocada', alcance: 2.45, cerca: 1.35, avance: 0.4, prep: 0.52, rec: 0.55, postura: 23, filo: 0.34, peso: 5 },
      barrido: { nombre: 'un barrido a las piernas', tipo: 'tajo', alcance: 2.2, cerca: 1.2, avance: 0.3, prep: 0.55, rec: 0.55, postura: 26, filo: 0.25, peso: 2, rodea: 0.2, tira: 0.25, zona: 'pierna' },
    },
    habilidades: [
      { id: 'red', nv: 0, op: 'a', nombre: 'Red', d: 'Si lo atrapa, el rival queda vendido.', c: 'moverse de costado', activa: { tipo: 'red' } },
      { id: 'contra', nv: 4, op: 'a', nombre: 'Traba de tridente', d: 'Traba el arma rival entre las puntas y contesta.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.95, espera: 12 } },
      { id: 'ventosa', nv: 5, op: 'a', nombre: 'Ventosa', d: 'Engancha la defensa y tira: abre la guardia.', c: 'esquivar en vez de cubrirse', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un tirón de tridente', tipo: 'gancho', alcance: 2.5, cerca: 1.35, avance: 0.4, prep: 0.55, rec: 0.6, postura: 20, filo: 0.35, peso: 2, engancha: 0.45 } },
      { id: 'tinta', nv: 7, op: 'a', nombre: 'Tinta', d: 'Ensucia la vista: sus fintas engañan más.', c: 'no apurarse a defender', mod: { finta: 0.03, creible: 0.06 } },
      { id: 'redRapida', nv: 9, op: 'a', nombre: 'Ocho brazos', d: 'Recupera la red mucho antes.', c: 'entrarle de cerca', mod: { red: 0.1 } },
      { id: 'soltar', nv: 4, op: 'b', nombre: 'Soltar el brazo', d: 'El golpe pega en un tentáculo y le gana la espalda.', c: 'una finta', deja: 'lento', activa: { tipo: 'contra', ventana: 0.9, espera: 12, efecto: 'espalda' } },
      { id: 'chorro', nv: 5, op: 'b', nombre: 'Chorro', d: 'Se impulsa para atrás y sale del encierro.', c: 'cansarlo', mod: { chorro: 0.1, zafa: 0.1 } },
      { id: 'camuflaje', nv: 7, op: 'b', nombre: 'Camuflaje', d: 'El rival le pega a donde estaba.', c: 'la táctica de esperar', deja: 'expuesto', activa: { tipo: 'estado', dura: 2, espera: 15 }, fuerza: 0.42, r2: { activa: { espera: 13 } }, r3: { activa: { espera: 13, dura: 2.2 }, fuerza: 0.46 } },
      { id: 'abrazo', nv: 9, op: 'b', nombre: 'Abrazo', d: 'Si la red atrapó, el golpe que sigue es grave.', c: 'que la red no agarre', mod: { abrazo: 0.5 } },
    ],
  },
  cangrejo: {
    nombre: 'Cangrejo', ambiente: 'agua', arma: 'Pinza y espada',
    ventaja: 'La pinza atrapa el arma rival: es el que mejor castiga un ataque.',
    contra: 'Vive de que lo ataquen. Si lo esperan, tiene que ir él y se regala.',
    conviene: 'contra', evitar: 'frente',
    principal: 'fuerza', secundaria: 'agilidad', equipo: 500, etapa: [0.02, -0.01, 0.025],
    aguante: 3, dist: 1.6, escudo: 0.42, def: { bloqueo: 3, parry: 4.6, esquive: 1 }, mod: { castigo: 0.45, contra: 0.1 },
    golpes: {
      tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.8, prep: 0.42, rec: 0.44, postura: 23, filo: 0.21, peso: 4 },
      pinza: { nombre: 'un pinzazo', tipo: 'reves', alcance: 1.45, avance: 0.9, prep: 0.44, rec: 0.55, postura: 25, filo: 0.12, peso: 3, engancha: 0.33, sigue: 'tajo' },
    },
    habilidades: [
      { id: 'contra', nv: 4, op: 'a', nombre: 'Cerrar la pinza', d: 'Agarra el arma rival en el aire y contesta.', c: 'una finta', activa: { tipo: 'contra', ventana: 0.85, espera: 10 } },
      { id: 'costado', nv: 5, op: 'a', nombre: 'Andar de costado', d: 'Esquiva mejor y queda bien parado para contestar.', c: 'una finta', mod: { esquive: 0.2, contra: 0.2 } },
      { id: 'tenaza', nv: 7, op: 'a', nombre: 'Tenaza', d: 'Desvía mejor y castiga más.', c: 'golpes pesados', mod: { parry: 0.1, castigo: 0.2 } },
      { id: 'triturar', nv: 9, op: 'a', nombre: 'Triturar', d: 'La pinza cierra con toda la fuerza.', c: 'esquivar', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'un apretón de pinza', tipo: 'reves', alcance: 1.45, avance: 1.1, prep: 0.5, rec: 0.6, postura: 36, filo: 0.75, peso: 2 } },
      { id: 'retroceso', nv: 4, op: 'b', nombre: 'Retroceso', d: 'Se corre y el rival pasa de largo.', c: 'una finta', deja: 'expuesto', activa: { tipo: 'contra', ventana: 0.8, espera: 10, efecto: 'retira' }, mod: { esquive: 0.1 } },
      { id: 'pinzaRapida', nv: 5, op: 'b', nombre: 'Pinza rápida', d: 'Después de frenar un golpe, su espada sale antes.', c: 'no regalarle ataques', deja: 'sangrando', mod: { apuraContra: 0.3, contra: 0.1 } },
      { id: 'mudanza', nv: 7, op: 'b', nombre: 'Mudanza', d: 'Dos pasos de costado y queda a la espalda.', c: 'alejarse', activa: { tipo: 'estado', dura: 0.4, espera: 7 }, mod: { esquive: 0.45, contra: 0.5, parry: 0.06 }, r2: { activa: { espera: 6 } }, r3: { activa: { espera: 5 } } },
      { id: 'pinzaHierro', nv: 9, op: 'b', nombre: 'Pinza de hierro', d: 'Agarra el arma del rival y no la suelta.', c: 'esquivar', deja: 'desarmado', activa: { tipo: 'golpe', espera: 12 }, golpe: { nombre: 'una pinza de hierro', tipo: 'reves', alcance: 1.45, avance: 1, prep: 0.5, rec: 0.55, postura: 46, filo: 0.6, peso: 2, retiene: 1.3 } },
    ],
  },
};
export const BESTIAS = Object.keys(CLASES); // las seis que se eligen al graduarse

// Estados: lo que una habilidad le deja al rival. dura: segundos con resistencia 5. c: qué conviene hacer mientras dura.
//   freno: limita lo que puede hacer. fuerte: además, al terminar quedan INMUNE segundos sin recibir otro freno.
export const INMUNE = 3, ESTADOS = {
  sangrando: { nombre: 'Sangrando', dura: 4, guardia: 6, d: 'Pierde guardia de a poco. Si esquiva, el doble.', c: 'cubrirse en vez de esquivar' },
  envenenado: { nombre: 'Envenenado', dura: 5, aire: 4, d: 'Pierde aguante de a poco.', c: 'pegar menos y tomar distancia' },
  lento: { nombre: 'Lento', dura: 3, freno: true, menos: 0.3, d: 'Se mueve y esquiva 30% menos.', c: 'cubrirse y no salir a buscar' },
  atontado: { nombre: 'Atontado', dura: 3, freno: true, d: 'No puede usar habilidades.', c: 'tomar distancia hasta que pase' },
  expuesto: { nombre: 'Expuesto', dura: 4, d: 'La próxima herida le entra más grave.', c: 'cubrirse: sin herida no pasa nada' },
  debilitado: { nombre: 'Debilitado', dura: 4, menos: 0.25, d: 'Sus golpes sacan 25% menos de guardia.', c: 'esperar y defenderse' },
  desarmado: { nombre: 'Desarmado', dura: 1.5, freno: true, fuerte: true, d: 'Solo puede cubrirse y esquivar.', c: 'saltar a un costado' },
};
// Con más resistencia dura menos: de 1,2 veces con nivel 1 a 0,8 con nivel 10. k: cuánto suma el rango de la habilidad.
// Un freno fuerte nunca pasa de 1,5 segundos.
export const duraEstado = (id, resistencia, k = 1) => { const e = ESTADOS[id], t = e.dura * k * (1.2 - (resistencia - 1) * 0.4 / 9); return e.fuerte ? Math.min(1.5, t) : t; };

// Novatos: todavía no eligieron animal. Uno por ambiente, iguales salvo el elemento. Bloquean, desvían y esquivan desde el
// primer día (las defensas de siempre); lo que los distingue son las tres habilidades básicas (BASICAS, abajo).
export const GRADUA = 4, APRENDE = { parry: 0, esquive: 0 };
for (const [a, n] of [['agua', 'novatoAgua'], ['tierra', 'novatoTierra'], ['aire', 'novatoAire']]) CLASES[n] = {
  nombre: 'Novato', ambiente: a, novato: true, arma: 'Espada corta y escudo chico',
  ventaja: 'Ataca, se cubre, desvía y esquiva. Arranca con la habilidad básica de su elemento.', contra: 'Las otras dos básicas las aprende con maestría 2 y 3.',
  aguante: 3, dist: 1.6, escudo: 0.3, def: { bloqueo: 4, parry: 2.6, esquive: 1.2 }, mod: a === 'aire' ? { esquive: 1, dash: -0.5 } : { esquive: 0.4, dash: -0.4 }, // el de aire esquiva mejor: es lo suyo (medido con herramientas/simulacion/novatos.mjs)
  golpes: {
    tajo: { nombre: 'un tajo', tipo: 'tajo', alcance: 1.45, avance: 0.7, prep: 0.46, rec: 0.48, postura: 23, filo: 0.2, peso: 4 },
    estocada: { nombre: 'una estocada', tipo: 'estocada', alcance: 1.5, avance: 0.8, prep: 0.48, rec: 0.5, postura: 23, filo: 0.24, peso: 3 },
  }, habilidades: [],
};
export const novatoDe = a => Object.keys(CLASES).find(c => CLASES[c].novato && CLASES[c].ambiente === a);

// ---------- Habilidades básicas: el piedra, papel o tijera de la pelea (pedido de Aibel, 31/12) ----------
// Una por elemento. Agua le gana a tierra, aire a agua y tierra a aire. Mientras se prepara, sobre la cabeza aparece un
// círculo del color de su elemento: el rival sabe de qué tipo es lo que viene, no cuándo sale (como las intenciones de Slay the Spire).
//   cargar (tierra): un segundo de carga y un golpe que pega doble. No lo frena un roce. Si le entra una estocada mientras carga, sale primero.
//   contragolpe (agua): un segundo quieto; el próximo golpe sin habilidad, o uno cargado, lo para y lo devuelve entero, sin bloqueo ni esquive.
//   estocadaAire (aire): medio segundo y un dash hacia adelante con un golpe que pega una vez y media; pasa cualquier bloqueo, esquive o contragolpe.
// Cada uno arranca con la de su elemento; con el primer nivel de maestría que gana suma la del elemento al que le gana, y con el
// siguiente, la del que le gana a él (ORDEN). Tierra y aire arrancan en maestría 1 (la segunda con 2, la tercera con 3); agua, que
// nace con maestría 2, con 3 y 4. Así todos empiezan con una sola.
export const BASICAS = {
  cargar: { elemento: 'tierra', nombre: 'Cargar', d: 'Carga un segundo y pega doble. No lo frena un roce.', c: 'el contragolpe', activa: { tipo: 'golpe', espera: 6 } },
  contragolpe: { elemento: 'agua', nombre: 'Contragolpe', d: 'Un segundo quieto: para el próximo golpe y lo devuelve entero.', c: 'la estocada', activa: { tipo: 'contragolpe', espera: 6, dura: 1 } },
  estocadaAire: { elemento: 'aire', nombre: 'Estocada', d: 'Medio segundo y entra con un dash: pega una vez y media y pasa cualquier defensa.', c: 'cargar', activa: { tipo: 'golpe', espera: 6 } },
};
export const ORDEN_BASICAS = { tierra: ['cargar', 'estocadaAire', 'contragolpe'], agua: ['contragolpe', 'cargar', 'estocadaAire'], aire: ['estocadaAire', 'contragolpe', 'cargar'] };
export const MAESTRIA_INICIAL = { tierra: 1, aire: 1, agua: 2 }; // con la que nace cada elemento (servidor/reglas.js: NACE)
const llega = (el, i) => (MAESTRIA_INICIAL[el] ?? 1) + i; // maestría con la que llega la básica número i
export const basicaDe = id => Object.hasOwn(BASICAS, id ?? '') ? { id, ...BASICAS[id] } : null;
// El golpe de cada básica sale del arma: el cargado, del golpe más pesado; la estocada, del más rápido.
function golpeBasico(clase, id) {
  const gs = Object.values(CLASES[clase].golpes).filter(a => a.tipo !== 'escudo'), b = BASICAS[id];
  if (id === 'cargar') { const a = gs.sort((x, y) => y.postura - x.postura)[0]; return { ...a, nombre: 'un golpe cargado', prep: 1, rec: a.rec * 1.2, postura: a.postura * 2, filo: Math.min(0.9, a.filo * 2), pesado: true, sigue: undefined, serie: undefined, basica: b.elemento }; }
  const a = gs.sort((x, y) => x.prep - y.prep)[0]; return { ...a, nombre: 'una estocada al vuelo', tipo: 'estocada', prep: 0.5, avance: 3, postura: a.postura * 1.5, filo: Math.min(0.9, a.filo * 1.5), sigue: undefined, serie: undefined, cerca: 0, atraviesa: true, basica: b.elemento };
}
// Las básicas que ya tiene, en el orden en que llegan. g: { clase, especie?, maestria? , n? }.
export function basicasDe(g) {
  const el = ESPECIES[especieDe(g)]?.ambiente ?? CLASES[g.clase].ambiente, m = g.todas ? 10 : nivelesDe(g).maestria;
  return (ORDEN_BASICAS[el] ?? []).filter((id, i) => m >= llega(el, i)).map(id => ({ ...basicaDe(id), golpe: BASICAS[id].activa.tipo === 'golpe' ? golpeBasico(g.clase, id) : null }));
}
// Las que le faltan y con qué maestría llegan, para mostrarlas.
export const basicasPorVenir = g => { const el = ESPECIES[especieDe(g)]?.ambiente ?? CLASES[g.clase].ambiente; return (ORDEN_BASICAS[el] ?? []).map((id, i) => ({ ...basicaDe(id), maestria: llega(el, i) })); };
export const bestiasDe = a => BESTIAS.filter(c => CLASES[c].ambiente === a);

// ---------- Especies: el cuerpo ----------
// La especie pone el cuerpo: velocidad (vel, metros/seg), el elemento y unos rasgos (mod, se suman a los del arma).
// stat: la que trae de nacimiento, que entrena más rápido. arma: la que suele usar; con ella la maestría sube más rápido
// (servidor/reglas.js: AFINIDAD). Con su arma de siempre, especie + arma da exactamente la bestia de antes.
// Los jefes (jefe: true) no se eligen: son del Coliseo, y son los únicos con aguante propio (tope: el máximo con mucha resistencia).
export const ESPECIES = {
  tatu: { nombre: 'Tatú', ambiente: 'tierra', vel: 2.75, mod: { temple: 0.4, zafa: 0.6 }, stat: 'resistencia', arma: 'tatu', d: 'Caparazón duro: no lo tumban fácil, pero es el más lento.' },
  toro: { nombre: 'Toro', ambiente: 'tierra', vel: 2.65, mod: { temple: 0.05, zafa: 0.4 }, stat: 'fuerza', arma: 'toro', d: 'Pesado y fuerte. Lento para moverse.' },
  halcon: { nombre: 'Halcón', ambiente: 'aire', vel: 3.35, mod: { dash: -0.15, zafa: 0.2, aire: 0.3 }, stat: 'agilidad', arma: 'halcon', d: 'Rápido y liviano. Sale de un salto.' },
  avispa: { nombre: 'Avispa', ambiente: 'aire', vel: 3.45, mod: { dash: -0.3, esquive: 0.26, zafa: 0.4, aire: 0.3, gasta: -0.35 }, stat: 'agilidad', arma: 'avispa', d: 'La más rápida y la que mejor esquiva. Aguanta muy poco.' },
  pulpo: { nombre: 'Pulpo', ambiente: 'agua', vel: 3, mod: {}, stat: 'resistencia', arma: 'pulpo', d: 'Blando y escurridizo. Resiste.' },
  cangrejo: { nombre: 'Cangrejo', ambiente: 'agua', vel: 2.8, mod: { aire: 0.35, zafa: 0.2 }, stat: 'fuerza', arma: 'cangrejo', d: 'Tiene aire de sobra y se zafa bien.' },
  // Jefes del Coliseo (comun/jefe.js). armas: las dos escuelas de su elemento; cada semana pelea con una.
  tiburon: { nombre: 'Tiburón', ambiente: 'agua', jefe: true, vel: 3.25, aguante: 6, tope: 7, mod: { aire: 0.35, zafa: 0.4, temple: 0.25 }, stat: 'fuerza', armas: ['pulpo', 'cangrejo'], d: 'El jefe del agua. Huele la sangre y no se cansa.' },
  oso: { nombre: 'Oso', ambiente: 'tierra', jefe: true, vel: 2.85, aguante: 7, tope: 8, mod: { temple: 0.45, zafa: 0.6 }, stat: 'fuerza', armas: ['toro', 'tatu'], d: 'El jefe de la tierra. Lento, enorme, casi no se lo puede tumbar.' },
  aguila: { nombre: 'Águila', ambiente: 'aire', jefe: true, vel: 3.5, aguante: 5, tope: 6, mod: { dash: -0.25, esquive: 0.2, zafa: 0.4 }, stat: 'agilidad', armas: ['halcon', 'avispa'], d: 'El jefe del aire. Ve todo desde arriba y cae en picada.' },
};
for (const k of Object.keys(CLASES)) if (CLASES[k].novato) ESPECIES[k] = { nombre: 'Novato', ambiente: CLASES[k].ambiente, novato: true, vel: 3, mod: {}, arma: k };
export const ANIMALES = Object.keys(ESPECIES).filter(k => !ESPECIES[k].jefe && !ESPECIES[k].novato); // las seis que se eligen al graduarse
export const animalesDe = a => ANIMALES.filter(k => ESPECIES[k].ambiente === a);
// La especie de un gladiador. Sin `especie` (lo de antes), es la de su clase.
export const especieDe = g => Object.hasOwn(ESPECIES, g.especie ?? '') ? g.especie : g.clase;
// Cómo se nombra: "Toro" si usa su arma de siempre; "Pulpo con espadón a dos manos" si no.
export const nombreDe = g => { const e = ESPECIES[especieDe(g)]; return e.novato || e.arma === g.clase ? e.nombre : `${e.nombre} con ${CLASES[g.clase].arma.toLowerCase()}`; };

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
// g.todas (los jefes): todas las del arma, sin elegir. g.dominio: { id: nivel de 0 a 5 } (ver conDominio).
export function habilidadesDe(g) {
  const n = nivelesDe(g), sale = CLASES[g.clase].habilidades.filter(h => !h.nv);
  for (const nv of NIVELES_HAB) { const ops = opcionesDe(g.clase, nv).filter(h => rangoDe(g.clase, h, n)); for (const h of g.todas ? ops : [g.elige ? ops.find(h => h.op === g.elige[nv]) : ops[0]]) if (h) sale.push(conRango(h, rangoDe(g.clase, h, n))); }
  return g.dominio ? sale.map(h => conDominio(h, g.dominio[h.id] ?? 0)) : sale;
}

// ---------- Dominio: las habilidades mejoran con el uso ----------
// Además del rango (que piden maestría y stats), cada habilidad tiene un dominio de 0 a 5 que sube usándola en peleas de
// verdad (servidor/reglas.js: usarHabilidades). Cada nivel mejora un poco: espera 3% menos, golpe 2% más de guardia y 3% más
// de filo, contra 2% más de ventana, pasiva 3% más, estado 3% más largo. Con dominio 5 rinde cerca de medio rango más.
// DOMINIO: puntos para llegar a cada nivel. Cada pelea de verdad suma 1 a cada habilidad que tiene, más 1 por cada vez
// que la usó (hasta 3). Con dos peleas por día, el dominio 5 lleva unos dos o tres meses.
export const DOMINIO = [10, 40, 100, 200, 350], MAX_DOMINIO = DOMINIO.length, DOM = { espera: 0.03, postura: 0.02, filo: 0.03, ventana: 0.02, mod: 0.03, deja: 0.03 };
export const dominioDe = p => DOMINIO.filter(x => p >= x).length;
export function conDominio(h, d) {
  if (!d) return h; const o = { ...h, dominio: d };
  if (h.mod) o.mod = Object.fromEntries(Object.entries(h.mod).map(([q, v]) => [q, v * (1 + DOM.mod * d)]));
  if (h.activa) o.activa = { ...h.activa, ...(h.activa.espera && { espera: h.activa.espera * (1 - DOM.espera * d) }), ...(h.activa.ventana && { ventana: h.activa.ventana * (1 + DOM.ventana * d) }) };
  if (h.golpe) o.golpe = { ...h.golpe, postura: h.golpe.postura * (1 + DOM.postura * d), filo: h.golpe.filo * (1 + DOM.filo * d) };
  return o;
}

// Piedra, papel o tijera: cada táctica le gana a otra (vence). Además, cada clase tiene una táctica que la complica
// (conviene) y otra que le hace el juego (evitar). VENTAJA dice cuánto pesa cada cosa: ver ventajaDe.
export const TACTICAS = {
  frente: { nombre: 'Ir al frente', d: 'Presiona y no deja respirar. Le gana a moverse y pierde contra esperar.', vence: 'mover', gasta: 0.8, inicia: 1.7, ataca: 0.52, contra: 0.42, dist: -0.2, orbita: 0.35, finta: 0.03, defensa: 0.075 },
  contra: { nombre: 'Esperar el error', d: 'Deja venir y castiga. Le gana a ir al frente y pierde contra moverse.', vence: 'frente', inicia: 0.6, ataca: 0.38, contra: 0.52, dist: 0.15, orbita: 0.5, finta: 0, defensa: 0.015 },
  mover: { nombre: 'Moverse y engañar', d: 'Gira y amaga. Le gana a esperar y pierde contra ir al frente.', vence: 'contra', inicia: 1, ataca: 0.42, contra: 0.45, dist: 0.5, orbita: 1, finta: 0.08 },
};
export const VENTAJA = { tactica: 0.11, clase: 0.18, ambiente: [0.06, 0.1, 0.15] };
// Etapas de la carrera según la maestría: 0 novato, 1 graduado, 2 avanzado, 3 experto. El elemento pesa más con los años.
export const etapaDe = m => m < 4 ? 0 : m < 6 ? 1 : m < 8 ? 2 : 3;
const pesoAmbiente = m => VENTAJA.ambiente[m < 4 ? 0 : m < 8 ? 1 : 2];
// mia y suya: especies (o clases, que tienen el elemento de quien suele usarlas).
const elemento = k => (ESPECIES[k] ?? CLASES[k]).ambiente;
export const ambienteDe = (mia, suya) => { const a = elemento(mia), b = elemento(suya); return AMBIENTES[a].vence === b ? 1 : AMBIENTES[b].vence === a ? -1 : 0; };
// Lo que suma o resta: el elemento, la táctica contra la del rival, la táctica contra su clase, y la `etapa` de la clase
// (cuánto rinde esa bestia recién graduada, avanzada y experta: empareja a las que arrancan mejor o terminan mejor).
// eMia y eSuya: las especies, que son las que tienen el elemento. Sin ellas, el de las clases.
export const ventajaDe = (mia, suya, clase, propia, m = 5, eMia = propia, eSuya = clase) => ambienteDe(eMia, eSuya) * pesoAmbiente(m) + (TACTICAS[mia].vence === suya ? 1 : TACTICAS[suya].vence === mia ? -1 : 0) * VENTAJA.tactica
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
  veloz: { stat: 'agilidad', nombre: 'Veloz', d: 'Entra con dash por el costado y pega antes de que se cubran.', rodea: 0.8, esquiva: 2.7 },
  roca: { stat: 'resistencia', nombre: 'Roca', d: 'No retrocede cuando lo rozan: contesta en el mismo cruce.', recibe: 1, contesta: 0.3 },
  tecnico: { stat: 'maestria', nombre: 'Técnico', d: 'Cuerpo parejo y mucho oficio: su parry puede dejar desarmado al rival.', desarma: 0.5 },
};
export function estiloDe(g) {
  const v = CUERPO.map(k => [k, g[ESTILOS[k].stat]]).sort((a, b) => b[1] - a[1]);
  return v[0][1] - (v[1][1] + v[2][1]) / 2 >= MARGEN ? v[0][0] : g.maestria >= 40 ? 'tecnico' : null;
}
// Lo pone el arma. Los jefes tienen el suyo, más extra según el arma que traen (comun/jefe.js).
export const aguanteDe = g => { const e = ESPECIES[especieDe(g)], x = g.extra ?? 0, base = (e.aguante ?? CLASES[g.clase].aguante) + x; return Math.max(2, Math.min((e.tope ?? 6) + x, base + (g.resistencia >= 75 ? 1 : g.resistencia < 30 ? -1 : 0))); };

