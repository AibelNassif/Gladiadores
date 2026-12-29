# Diseño v2: novatos, stats del 1 al 10, ludus de un elemento y 48 habilidades

Especificación para implementar en el juego, decidida por Aibel el 29/12/2026. Los números salen de 80.000 peleas simuladas con el motor de `comun/` (commit 47a43b1). Son un primer tiro: después de implementarlo hay que volver a medir con `npm run balance` y con el simulador de `herramientas/simulacion/`.

**Ya está en el juego.** Lo que cambió al implementarlo y las mediciones finales están en la sección 9. Los números de las secciones 6 a 8 son los de partida; los vigentes están en `comun/clases.js`.

## 1. Escala de stats del 1 al 10

- Fuerza, agilidad, resistencia y maestría van del 1 al 10. Las pantallas muestran solo el 1 al 10.
- El motor puede seguir con valores de 15 a 90: `interno = 15 + (nivel - 1) * 75 / 9` (1 = 15, 10 = 90).
- Subir cada nivel cuesta un 70% más de puntos que el anterior:

| Subir | Puntos |
| --- | --- |
| 1 → 2 | 10 |
| 2 → 3 | 17 |
| 3 → 4 | 29 |
| 4 → 5 | 49 |
| 5 → 6 | 84 |
| 6 → 7 | 142 |
| 7 → 8 | 241 |
| 8 → 9 | 410 |
| 9 → 10 | 698 |

De 1 a 10 son 1.680 puntos. La maestría usa la misma curva, pero peleando da muchos más puntos que entrenando (como hoy con `REGLAS.oficio`).

## 2. Cómo nace un gladiador

Todas las stats arrancan en 1, más uno de dos perfiles, que reparten los mismos dos puntos extra:

- **Especialista:** una stat en 3 (por ejemplo fuerza 3, agilidad 1, resistencia 1).
- **Equilibrado:** dos stats en 2 y una en 1.

La Puerta de reclutas (sección 5) sube los puntos extra de los voluntarios.

## 3. Novatos y graduación

Todo gladiador entra como novato, sin clase. Nace con el elemento de su ludus.

| Maestría | Qué sabe hacer |
| --- | --- |
| 1 | Novato: ataca y se cubre. No desvía, no esquiva (ni dash) y no tiene habilidades |
| 2 | Aprende a desviar (parry) |
| 3 | Aprende a esquivar hacia un costado (dash) |
| 4 | Se gradúa: el dueño elige entre los dos animales de su elemento y le compra el equipo. Aprende el contraataque de la clase |
| 5 | Segunda habilidad |
| 7 | Tercera habilidad |
| 9 | Cuarta habilidad |
| 10 | Tope |

- Sin equipo comprado sigue peleando como novato aunque tenga maestría 4 o más.
- Equipo del novato (lo que se usó en la simulación): espada corta y escudo chico, `vel 3.0, aguante 3, dist 1.6, escudo 0.3, def { bloqueo 4, parry 1.2, esquive 1.2 }`, un tajo y una estocada simples, sin habilidades.
- Conviene que los novatos peleen entre ellos (una división de novatos) para que no sean carne de cañón.

Costo del equipo al graduarse (sestercios): tatú 600, pulpo 550, toro 500, avispa 500, cangrejo 500, halcón 450. La red del pulpo viene con el equipo.

## 4. Ludus de un elemento

- Al abrir el ludus se elige agua, tierra o aire, y queda de ese elemento para siempre.
- Todos los voluntarios son novatos de ese elemento; al graduarse eligen entre los dos animales del elemento (aire: halcón o avispa; tierra: tatú o toro; agua: pulpo o cangrejo).
- Reemplaza al arranque de hoy (uno de cada ambiente).

### Con qué se empieza

- 1.200 sestercios (como hoy).
- Barracas con 2 camas. La tercera cama es una mejora de 1.000. Hoy `REGLAS.maxGladiadores` es 3: pasa a ser 2 al empezar.
- Un espacio de entrenamiento por stat (fuerza, agilidad, resistencia y maestría), todos en nivel 1. La maestría de otra clase se entrena en el espacio de maestría.

### Espacios de entrenamiento

El espacio da puntos por día a la stat que se entrena (el entrenamiento se sigue aplicando al cerrar el día). Mientras dura la obra se entrena al nivel anterior.

| Nivel | Puntos por día | Costo | Obra |
| --- | --- | --- | --- |
| 1 | 6 | Viene con el ludus | Nada |
| 2 | 7,5 | 600 | 1 día |
| 3 | 9 | 1.500 | 2 días |
| 4 | 10,5 | 3.500 | 3 días |
| 5 | 12 | 8.000 | 5 días |

## 5. Mejoras del ludus

### Puerta de reclutas (voluntarios)

Cada semana llega una tanda de voluntarios novatos del elemento del ludus.

| Nivel | Voluntarios por semana | Puntos extra de stats | Qué más traen | Costo |
| --- | --- | --- | --- | --- |
| 1 | 2 | 2 | Nada | Viene con el ludus |
| 2 | 3 | 3 | Nada | 1.200 |
| 3 | 3 | 3 | Algunos ya orientados a uno de los dos animales, con maestría 2 | 3.000 |
| 4 | 4 | 4 | Algunos traen el arma de su animal (ahorran parte del equipo) | 7.000 |
| 5 | 5 | 5 | Algunos llegan con maestría 3 | 15.000 |

Los puntos extra se reparten con los perfiles de la sección 2. Ningún voluntario arranca con más de 5 en una stat.

### Mejoras que dan sestercios por día (se cobran al cerrar el día, junto con los sueldos)

| Mejora | Qué da | Costo |
| --- | --- | --- |
| Arena propia, nivel 1 | Peleas de exhibición diarias. 120 lugares a 1 sestercio; se llena entre 30% y 95% según la fama (30% + fama/2 %): 36 a 114 por día | 2.500 |
| Arena propia, nivel 2 | 300 lugares | 5.000 |
| Arena propia, nivel 3 | 600 lugares, y permite organizar eventos propios con otros ludus | 12.000 |
| Puestos de comida y vino | Medio sestercio más por espectador de la arena | 1.500 |
| Toldo | Diez puntos más de ocupación de la arena | 2.500 |
| Taller de recuerdos | 2 sestercios por día por cada victoria de los gladiadores vivos, tope 150 | 1.800 |

### Mejoras sin ingreso

| Mejora | Qué da | Costo |
| --- | --- | --- |
| Tercera cama | Un gladiador más | 1.000 |
| Enfermería | Los heridos de la liga descansan un día menos | 2.000 |
| Casa de entrenadores | Un entrenador más (hoy el tope es 2) | 3.000 |

## 6. Habilidades: dos para elegir en cada nivel

En cada nivel de maestría (4, 5, 7 y 9) el dueño elige una de dos habilidades:

- **Opción A:** la que ya existe en `comun/clases.js`, que pide la stat principal de la clase.
- **Opción B:** una nueva, que pide la stat secundaria.

La elección queda fija. Cambiarla cuesta sestercios y unos días en el espacio de maestría.

### Stat principal y secundaria de cada clase

| Clase | Principal | Secundaria |
| --- | --- | --- |
| tatu | resistencia | fuerza |
| toro | fuerza | resistencia |
| halcon | agilidad | fuerza |
| avispa | agilidad | resistencia |
| pulpo | resistencia | agilidad |
| cangrejo | fuerza | agilidad |

### Requisitos (escala 1 a 10)

| Nivel | Maestría | Opción A pide | Opción B pide |
| --- | --- | --- | --- |
| Contraataque | 4 | Nada | Nada |
| Segunda | 5 | principal 3 | secundaria 3 |
| Tercera | 7 | principal 5, secundaria 3 | secundaria 5, principal 3 |
| Cuarta | 9 | principal 7, secundaria 5 | secundaria 7, principal 5 |

Las habilidades de hoy pasan de maestría 10/25/50/75 a 4/5/7/9. La red del pulpo (nivel 0) viene con el equipo al graduarse.

### Rangos

Cada habilidad tiene tres rangos y la mejora llega sola cuando el gladiador cumple lo que pide:

- Rango 2: 1 más de maestría y 1 más de la stat que pide primero.
- Rango 3: 2 más de maestría, 2 más de la primera stat y 1 más de la segunda. Nada pasa de 10.

Ejemplo, Enjambre de la avispa: rango 1 dos picaduras (maestría 7, agilidad 5, resistencia 3); rango 2 la segunda pega como la primera y se usa más seguido (maestría 8, agilidad 6); rango 3 tres picaduras (maestría 9, agilidad 7, resistencia 4).

La simulación no incluye rangos: todos pelearon en rango 1.

### Las 24 habilidades nuevas (opción B)

Cómo deberían funcionar, y entre corchetes la aproximación usada en la simulación con lo que ya tiene el motor (después del ajuste de la sección 8).

**Tatú (fuerza)**
- 4 Escudazo: no frena, empuja con el escudo y le abre la guardia al rival; pierde contra fintas. [`activa: contra, ventana 0.7, espera 10`, `mod castigo 0.25`]
- 5 Espada corta: después de bloquear, su estocada sale más rápido. [`mod contra 0.2`]
- 7 Muralla: avanza 2 s detrás del escudo sin que le entren de frente; pierde contra quien lo rodea. [`mod bloqueo 0.15` + golpe escudo `alcance 1.3, avance 2.2, prep 0.6, rec 0.7, postura 40, filo 0, pesado`, espera 12]
- 9 Terremoto: golpea el suelo con el escudo y el rival cercano trastabilla 1 s; se ve venir. [golpe escudo `alcance 1.8, avance 0.3, prep 0.6, rec 0.8, postura 45, filo 0.35, tira 0.9, pesado`, espera 9]

**Toro (resistencia)**
- 4 Testarudo: se come el golpe con una herida leve y contesta con uno que no se puede desviar. [`contra, ventana 0.6, espera 12`, `mod temple 0.2`]
- 5 Cuero duro: aguanta una herida más (se gasta). [`mod armadura 1`]
- 7 Bramido: el rival pierde aire y el toro recupera; hay que estar quieto. [`mod aire 0.05`] (aproximado)
- 9 Furia: 4 s en que nada interrumpe sus golpes; al terminar queda sin aire. [`mod temple 0.1, rompe 0.03`, siempre activo] (aproximado)

**Halcón (fuerza)**
- 4 Garra al paso: esquiva hacia el costado y corta al pasar; pierde contra golpes que barren. [`contra, ventana 0.7, espera 12`, `mod esquive 0.1`]
- 5 Doble filo: el segundo golpe de cada cadena saca más guardia. [`mod rompe 0.12`]
- 7 Remolino: gira y pega a los dos costados aunque lo rodeen; queda mareado un instante. [golpe giro `alcance 1.8, avance 0.5, prep 0.5, rec 0.75, postura 32, filo 0.26, rodea 0.5`, espera 12]
- 9 Desplumar: tres cortes rápidos; si entran los tres, desarma 1,5 s. [golpe tajo `alcance 1.45, avance 0.8, prep 0.3, rec 0.4, postura 22, filo 0.25, sigue reves`, espera 12]

**Avispa (resistencia)**
- 4 Escudito: frena con el escudo chico y pica en la misma acción; ventana corta. [`contra, ventana 0.6, espera 10`]
- 5 Veneno: cada picadura que entra le saca un poco de aire al rival. [`mod rompe 0.08`] (aproximado)
- 7 Aguijón clavado: estocada larga; si entra, el rival queda más lento 3 s. [golpe estocada `alcance 2.6, cerca 1.2, avance 1.0, prep 0.55, rec 0.5, postura 30, filo 0.36, zona pierna`, espera 12]
- 9 Incansable: no gasta aire al esquivar mientras tenga más de la mitad. [`mod dash -0.35, aire 0.2`]

**Pulpo (agilidad)**
- 4 Soltar el brazo: el golpe pega en un tentáculo, se escurre y queda a la espalda del rival. [`contra, ventana 0.9, espera 12`]
- 5 Chorro: se impulsa hacia atrás de golpe y sale de cualquier encierro. [`mod zafa 0.4, dash -0.15`]
- 7 Camuflaje: 2 s en que el rival ataca a donde estaba; pierde contra quien espera. [`mod finta 0.06, creible 0.08`] (aproximado)
- 9 Abrazo: si la red atrapó, lo envuelve 1,5 s y le entra un golpe seguro. [`mod red 0.1`] (aproximado)

**Cangrejo (agilidad)**
- 4 Retroceso: se corre de costado y el rival pasa de largo, de espaldas un instante. [`contra, ventana 0.8, espera 10`, `mod esquive 0.1`]
- 5 Pinza rápida: la espada sale más rápido justo después de un contraataque. [`mod contra 0.25`]
- 7 Mudanza: dos pasos de costado que lo dejan a la espalda del rival. [`mod esquive 0.25, dash -0.15`]
- 9 Pinza de hierro: retiene el arma rival 1,5 s; mientras tanto él pega con la espada. [golpe revés `alcance 1.45, avance 1, prep 0.5, rec 0.55, postura 34, filo 0.55, engancha 0.4`, espera 12]

Reglas de diseño que siguen todas: lo fuerte se ve venir (preparación larga), cada habilidad le gana a algo y pierde contra algo, ningún efecto deja al rival sin actuar más de 1,5 s, y errar gasta aire y deja expuesto.

## 7. Peso del elemento por nivel

Decidido: el elemento favorable tiene que ganar cerca de 6 de cada 10 en todos los niveles. Hoy `VENTAJA.ambiente` es 0,06 fijo y eso da 63% entre novatos y 51% entre expertos. Hace falta que crezca con la maestría del gladiador:

| Maestría | Peso del elemento |
| --- | --- |
| 1 a 3 (novato) | 0,05 |
| 4 a 7 | 0,09 |
| 8 a 10 | 0,14 |

Con 0,08 en el medio la simulación dio 56%, por eso se sugiere 0,09.

## 8. Ajuste de clases (valor de hoy → nuevo)

Con estos cambios las clases pasaron de ganar entre 40% y 61% a ganar entre 43% y 57%. El objetivo es 46% a 54%. Los valores exactos también están en `herramientas/simulacion/ajustes-clases.json`.

**Base de cada clase**
- pulpo: `mod.aire` 0.35 → 0; `def.esquive` 3 → 2.2
- toro: `mod.temple` 0.15 → 0.05
- tatu: `vel` 2.6 → 2.75; `mod.temple` 0.25 → 0.55
- cangrejo: `def.parry` 3.6 → 4.6; `mod.castigo` 0.05 → 0.45; `mod.contra` → 0.1
- avispa: `mod.esquive` 0.1 → 0.26
- halcon: `mod.parry` 0.04 → 0

**Habilidades de siempre (opción A)**
- toro: contra (Aguantar y partir) `ventana` 0.75 → 0.85; bravura `rompe` 0.15 → 0.22; embestida `espera` 12 → 16; partir `espera` 14 → 22
- tatu: coraza `bloqueo` 0.25 → 0.35; rodada `postura` 46 → 52, `tira` 0.9 → 1.0
- halcon: contra (Cruce de garras) `ventana` 0.7 → 0.55; tormenta `cadena` 0.25 → 0.08; vista `leer` 0.08 → 0.15
- avispa: contra (Quiebre) `ventana` 0.7 → 0.6; zumbido `finta` 0.1 → 0.05; enjambre `postura` 24 → 30, `filo` 0.35 → 0.42; vuelo `esquive` 0.3 → 0.4
- pulpo: contra (Traba) `ventana` 0.7 → 0.95; ventosa `filo` 0.1 → 0.35, `engancha` 0.38 → 0.45; tinta `creible` 0.2 → 0.06, `finta` 0.06 → 0.03; redRapida `red` 0.35 → 0.1
- cangrejo: tenaza `parry` 0.08 → 0.1; triturar `filo` 0.6 → 0.75

**Resultado (victorias por clase)**

| Clase | Intermedio | Avanzado | Experto |
| --- | --- | --- | --- |
| toro | 45% | 52% | 57% |
| pulpo | 43% | 55% | 53% |
| halcon | 55% | 48% | 48% |
| avispa | 54% | 47% | 46% |
| tatu | 53% | 51% | 52% |
| cangrejo | 50% | 48% | 43% |

Categorías: novato = maestría 1 a 3 y stats 1 a 4; intermedio = maestría 4 a 5 y stats 2 a 5; avanzado = maestría 6 a 7 y stats 4 a 7; experto = maestría 9 a 10 y stats 8 a 10. Entre novatos los tres elementos ganan 50%.

Habilidad nueva contra la de siempre (misma clase, stats 9, maestría 10; cuántas de cada 100 gana la nueva, sano 45 a 55): 19 de 24 quedan parejas. Fuera: Terremoto 42, Desplumar 43, Bramido 57, Chorro 60, y Mudanza 46 solo con un esquive exagerado.

## 9. Cómo quedó en el juego

Medido con el motor real: `node herramientas/simulacion/simular.mjs 40000 4000` (40.000 peleas por categoría), ya con los [estados](estados.md).

| Gana (%) | Novato | Intermedio | Avanzado | Experto |
| --- | --- | --- | --- | --- |
| tatú | | 51,0 | 51,0 | 50,0 |
| toro | | 48,1 | 51,2 | 48,4 |
| halcón | | 50,9 | 48,5 | 51,8 |
| avispa | | 51,8 | 48,0 | 47,9 |
| pulpo | | 48,3 | 49,8 | 50,4 |
| cangrejo | | 49,8 | 51,5 | 51,5 |
| Elemento favorable | 61,0 | 59,1 | 58,1 | 61,0 |

- Novatos: los tres elementos ganan entre 49,8 y 50,2. Maestría 2 le gana a 1 el 64%, y 3 a 2 el 60%.
- Habilidad nueva contra la de siempre: 20 de 24 quedan entre 45 y 55. Afuera, por poco: Pinza de hierro 43,2, Muralla 43,3, Mudanza 44,5 y Camuflaje 56,1.

Diferencias con lo pedido más arriba:

- **Peso del elemento:** 0,06, 0,10 y 0,15 en lugar de 0,05, 0,09 y 0,14. Con el motor nuevo, los valores originales quedaban por debajo de 60%.
- **`etapa`, en cada clase:** un ajuste chico según si es graduada, avanzada o experta. Es lo que faltaba para emparejar una categoría sin mover las otras.
- **Golpes especiales:** `momento()`, en `comun/combate.js`, decide cuándo tirarlos según si el rival quedó vendido, expuesto o con la guardia por romperse.

## 10. Lo que estaba pendiente (resuelto)

1. **Que el gladiador elija cuándo tirar los golpes especiales.** Hoy los tira casi al azar (`azar < 0.07 + maestria * 0.0008` en `decidir`) y casi no cambian el resultado: un golpe especial pierde contra una pasiva aunque se le suba mucho el daño, y una pasiva le gana a un golpe aunque valga casi cero. Si se usaran cuando el rival quedó vendido, desacomodado o en el momento justo, se podrían equilibrar. Esto arregla las cinco habilidades de la sección 8 y probablemente el cangrejo experto.
2. **Pulpo recién graduado (43%) y toro experto (57%).** Lo que los sube o baja mueve a las otras categorías para el mismo lado; hace falta algo que pese distinto según el nivel.
3. **El parry del novato no sirve:** con maestría 2 gana 48% contra maestría 1. Aprender a esquivar en maestría 3 sí lo lleva a 60%. El parry recién aprendido necesita un mínimo de efectividad (hoy `destreza()` lo deja casi en cero por debajo de 50 interno).
4. Implementar los efectos exactos de las habilidades marcadas como aproximadas, y los rangos.
5. Después de implementar: subir `VERSION`, correr `npm test`, `npm run balance` y volver a simular.
