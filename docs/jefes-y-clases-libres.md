# Clases libres, dominio y jefes del Coliseo

Pedido de Aibel (30/12/2026): que cualquier especie pueda usar cualquier clase, que las habilidades mejoren con el uso y que haya jefes (tiburón de agua, oso de tierra, águila de aire) con todo al máximo, para pelearles 2 contra 1 en el Coliseo.

Se hizo en la rama `claude/jefes-clases-libres` y Aibel pidió juntarlo con la del juego el 30/12/2026. **Las decisiones marcadas como "Elegido por Claude" son recomendaciones: se pueden cambiar.**

## 1. Especie y arma por separado

Antes, el animal era la clase y traía el arma pegada. Ahora:

- **Especie** (`ESPECIES` en `comun/clases.js`): el cuerpo. Velocidad, elemento, unos rasgos (por ejemplo, el tatú no se deja tumbar y el cangrejo tiene aire de sobra) y una stat de nacimiento.
- **Arma** (`CLASES`, la clase de siempre): golpes, defensa, escudo, cuántas heridas aguanta y las 8 habilidades con sus requisitos de stats.
- Al graduarse se elige uno de los dos animales del elemento del ludus y **cualquiera de las seis armas**. Un pulpo puede usar el espadón; como sus habilidades piden fuerza, le conviene un pulpo con fuerza.
- **Con su arma de siempre, la pelea sale idéntica a la de antes**, tick por tick: hay test, y `npm run balance` da exactamente lo mismo.

Decisiones:

- **Elegido por Claude: el aguante (heridas que soporta) lo pone el arma, no el cuerpo.** Con el aguante en el cuerpo, un tatú con lanza ganaba 73 a 81 de cada 100: tanque que pica de lejos. Con el aguante en el arma ninguna mezcla se dispara: cada especie con cada arma gana parecido a la bestia de siempre con esa arma (tabla abajo). Narrativamente: la escuela trae armadura y forma de pelear.
- **Elegido por Claude: por qué conviene el arma de su especie.** La stat de nacimiento entrena 20% más rápido y, con el arma de su especie, la maestría sube 20% más rápido (`REGLAS.afinidad`). Así conviene sin tocar la pelea.
- Las habilidades siguen con el arma. Algunos nombres son del animal ("Hacerse bolita", "Cerrar la pinza"): **pendiente** renombrarlas o pasar dos o tres al cuerpo.
- Los ludus de la computadora usan el arma de su animal 8 de cada 10 veces.

Medido (`node herramientas/simulacion/cruces.mjs 1200`): especie con arma, stats armadas para el arma, contra bestias de siempre, cuántas gana de cada 100. Cada columna se parece a su diagonal (la bestia de siempre):

| nivel 10 | tatú | toro | halcón | avispa | pulpo | cangrejo |
|---|---|---|---|---|---|---|
| tatú | **59** | 51 | 45 | 50 | 59 | 42 |
| toro | 60 | **52** | 41 | 45 | 54 | 45 |
| halcón | 58 | 49 | **42** | 48 | 54 | 40 |
| avispa | 57 | 53 | 43 | **46** | 56 | 45 |
| pulpo | 58 | 51 | 43 | 48 | **54** | 43 |
| cangrejo | 62 | 56 | 44 | 49 | 56 | **45** |

## 2. Dominio: las habilidades mejoran con el uso

- Cada habilidad tiene un **dominio de 0 a 5**, aparte del rango (que piden maestría y stats).
- Cada pelea de verdad suma 1 a cada habilidad que tiene, más 1 por cada vez que la usó (hasta 3). Niveles en 10, 40, 100, 200 y 350 puntos: el 5 lleva dos o tres meses con dos peleas por día. Práctica no cuenta.
- Cada nivel: 3% menos de espera, golpe con 2% más de guardia y 3% más de filo, contra con 2% más de ventana, pasiva 3% más fuerte, estado 3% más largo.
- Medido (`node herramientas/simulacion/dominio.mjs 2000 5`): mismo gladiador con dominio 5 en todo contra dominio 0, nivel 10: gana entre 50 y 55 de cada 100. Nivel 7: entre 48 y 51. Es un premio por jugar, no algo que decida.
- Al subir de nivel llega una novedad: "Fulano domina mejor Partir al medio: nivel 2 de 5."

## 3. Jefes del Coliseo, 2 contra 1

- Tres especies nuevas: **Tiburón** (agua), **Oso** (tierra) y **Águila** (aire). Más grandes, con corona y aguante propio.
- El jefe tiene todo en 10, **las ocho habilidades de su arma** en rango 3 y dominio 5, y sabe enfrentar a todas las clases.
- **Elegido por Claude: un jefe por semana, el sábado a las 16** (`JEFE`), en orden tiburón, oso, águila. Cada vez que vuelve usa la otra escuela de su elemento: el tiburón con red y tridente o con pinza y espada, el oso con espadón o con escudo enorme, el águila con dos espadas o con lanza.
- **Elegido por Claude: se anota quien quiere**, con dos gladiadores graduados; **un intento por ludus y por semana**. Salen el titular y el mejor otro, si están sanos.
- **Elegido por Claude: nadie muere contra un jefe.** El que cae queda herido como en el Coliseo. Aprenden como en el Coliseo.
- **Elegido por Claude: premio** 1.500 sestercios y 12 de fama si le ganan; 100 y 1 de fama si pierden (`REGLAS.jefe`).
- Cómo pelea (`comun/jefe.js`): uno pelea de frente y el otro camina a la espalda del jefe y le pega cada tanto (el mismo `apoyo` del domingo). Si lo lastima, la mitad de las veces el jefe se da vuelta y cambian de lugar. Si cae uno, el otro sigue solo, y el jefe no se recupera. Si pasan 110 segundos y el jefe sigue en pie, gana el jefe. No se maneja a mano; la tribuna sí juega, con la Lechuza de juez.

Medido (`node herramientas/simulacion/jefes.mjs 1200 6,8,10`): cuántas de cada 100 ganan dos gladiadores del mismo nivel (arma y habilidades al azar):

| jefe | nivel 6 | nivel 8 | nivel 10 |
|---|---|---|---|
| Tiburón con red | 3 | 15 | 48 |
| Tiburón con pinza | 6 | 19 | 47 |
| Oso con espadón | 3 | 14 | 45 |
| Oso con escudo | 7 | 22 | 55 |
| Águila con dos espadas | 7 | 22 | 50 |
| Águila con lanza | 8 | 24 | 53 |

Duran entre 30 y 50 segundos. El jefe se da vuelta 0,4 a 0,6 veces por pelea.

## Qué cambió en el código

- `comun/clases.js`: `ESPECIES`, `especieDe`, `nombreDe`, `animalesDe`, dominio (`DOMINIO`, `conDominio`, `dominioDe`), `habilidadesDe` con `todas` y `dominio`, `aguanteDe` y `ventajaDe` por especie. Las armas ya no tienen `vel`; sus `mod` de cuerpo pasaron a la especie.
- `comun/combate.js`: el cuerpo sale de la especie; cuenta `usos` de cada habilidad; despacha al modo jefe. VERSION 13.
- `comun/jefe.js` nuevo: fichas de jefe, la pelea 2 contra 1, foto y explicación.
- `servidor/`: columnas `especie` y `dominio` en gladiadores, `jefe` en peleas; graduarse con `especie`; acción `jefe`; `estado().jefe`; dominio al cerrar cada pelea; afinidad al entrenar y pelear. Variable `JEFE` (16:00).
- `web/`: graduación en dos pasos (animal y arma), dominio en la lista de habilidades, jefe de la semana en el Coliseo, marcador y relato con tres en la arena, cuerpo por especie y arma por clase en el 3D, los tres jefes, retratos de mezclas y el laboratorio con "Animal" y "Contra un jefe".
- Tests nuevos en `test/jefes.test.js`.

## Pendiente

- Verlo en un navegador: acá no había ninguno. Los 43 modelos (6 especies por 6 armas, novato y 6 jefes) se arman y se animan sin errores en una prueba sin pantalla, pero falta mirar cómo quedan.
- Nombres de habilidades del animal cuando la usa otra especie.
- Los dibujos fijos (`web/bestia-*.webp`) de los jefes: hoy se ve el retrato propio cuando termina de armarse.
- La idea del "gladiador definitivo" (todo al máximo de todas las especies y maestrías) quedó para después: puede ser el jefe final de la temporada.
