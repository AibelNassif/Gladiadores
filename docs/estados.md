# Estados

Siete estados que dejan algunas habilidades. Los números están en `ESTADOS` (`comun/clases.js`); los aplican `poner` y `dejar`, en `comun/combate.js`.

| Estado | Qué hace | Dura | Cómo se contrarresta |
| --- | --- | --- | --- |
| Sangrando | Pierde 6 de guardia por segundo; el doble si esquiva | 4 s | Cubrirse en vez de esquivar |
| Envenenado | Pierde 4 de aire por segundo | 5 s | Pegar menos y tomar distancia |
| Lento | Se mueve y esquiva 30% menos | 3 s | Cubrirse y no salir a buscar |
| Atontado | No puede usar habilidades | 3 s | Tomar distancia hasta que pase |
| Expuesto | La próxima herida entra más grave | 4 s o una herida | Cubrirse |
| Debilitado | Sus golpes sacan 25% menos de guardia | 4 s | Esperar y defenderse |
| Desarmado | Solo se cubre y esquiva | 1,5 s como máximo | Saltar a un costado |

- **La resistencia los acorta:** duran 1,2 veces con resistencia 1 y 0,8 veces con 10. Cada rango de la habilidad los alarga 10%.
- **Frenos fuertes:** Desarmado, la red, el derribo y el temblor. Ninguno pasa de 1,5 s, y después hay 3 s de inmunidad a otro freno (también a Lento y Atontado). Romper la guardia no es un estado y no entra en esta cuenta.
- El sangrado desgasta, pero no rompe la guardia solo: siempre deja 1.

## Las 14 habilidades

Siempre es la segunda opción del nivel: la primera queda como estaba.

| Bestia | Habilidad (maestría) | Deja | Cuándo | Por qué |
| --- | --- | --- | --- | --- |
| Tatú | Escudazo (4) | Debilitado | Al responder con el escudo | Le entumece el brazo |
| Tatú | Espada corta (5) | Sangrando | Con el golpe rápido que sigue a un bloqueo | Tajo por debajo del escudo |
| Tatú | Terremoto (9) | Atontado | Si lo alcanza el temblor | Le mueve el piso |
| Toro | Testarudo (4) | Atontado | Al aguantar el golpe y contestar | Cabezazo |
| Toro | Bramido (7) | Debilitado | Al bramar cerca | Miedo |
| Halcón | Garra al paso (4) | Sangrando | Al esquivar y tajear | Garras |
| Halcón | Desplumar (9) | Desarmado | Si entra | Le vuela el arma |
| Avispa | Veneno (5) | Envenenado | Con sus golpes | Aguijón |
| Avispa | Aguijón clavado (7) | Lento | Si entra | Le clava la pierna |
| Pulpo | Soltar el brazo (4) | Lento | Al zafar | El tentáculo queda agarrado |
| Pulpo | Camuflaje (7) | Expuesto | Si el rival le pega a donde estaba | Queda pasado de largo |
| Cangrejo | Retroceso (4) | Expuesto | Si el rival pasa de largo | Queda de espaldas |
| Cangrejo | Pinza rápida (5) | Sangrando | Con el golpe que sigue a un bloqueo | Corte de pinza |
| Cangrejo | Pinza de hierro (9) | Desarmado | Si entra | Le agarra el arma |

Además, el estilo técnico deja Desarmado con algunos de sus parries.

## En pantalla

- **Cuadrito de ayuda** (`web/pista.js`): mouse, foco del teclado o dedo apoyado. Dice qué hace, cuánto le dura y le afecta a ese rival, y cómo se contrarresta. Escape lo cierra. Los textos salen de `d` y `c` de cada habilidad: 60 y 32 caracteres como máximo, controlado por un test.
- **En la pelea:** íconos con cuenta regresiva al pie de cada uno, y un rombo dorado sobre la cabeza antes de una habilidad fuerte. Nunca avisa una finta, porque los golpes especiales no se amagan.
- **Una sola vez:** cada cosa nueva abre su cuadrito la primera vez que aparece (`unaVez`, en `localStorage.visto`). No hay glosario.
