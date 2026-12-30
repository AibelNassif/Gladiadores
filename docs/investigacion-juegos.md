# Juegos parecidos: qué funcionó y qué aplicar

Búsqueda del 30/12/2026. Lo marcado como **propuesta** es idea nuestra a partir de lo leído, no algo medido.

## Casos

| Juego | Qué funcionó | Qué se le criticó | Qué tomamos |
|---|---|---|---|
| My Brute | Pelea sola, 3 a 5 por día, se elige una mejora al subir. Elogiado por corto y simple | Poco control | Sesión corta y elección al subir. El control lo dan la táctica y las habilidades a mano |
| Uma Musume | Cada turno se elige entrenar, descansar o correr. Con poca energía, entrenar puede fallar. Más de US$ 2.500 millones acumulados a marzo de 2025 | | Ritmo de entrenamiento con energía y riesgo a la vista |
| Super Auto Pets | 10 monedas por turno, rivales guardados: nadie espera a nadie. Lo difundieron streamers | | Presupuesto chico y parejo: obliga a elegir |
| Hattrick | Desde 1997. Pico cercano al millón en 2009 y 201.895 en 2022. No se paga por ganar. Comunidad y juveniles propios | | Liga con fecha fija, formar novatos, nunca vender ventajas |
| Punch Club | Más de 300.000 vendidas a marzo de 2016 | Desgaste de stats y repetición. Metacritic 73 | No bajar stats por no entrar |
| Gladiator Guild Manager | 81/100 | Repetitivo a las 4 o 5 horas, microgestión | Pocas decisiones por día, con novedad semanal |

## Auto battlers

Base común: preparar, pelear solo, cobrar y volver a preparar. Dota Auto Chess llegó a 8 millones de jugadores en mayo de 2019.

| Mecánica | Acá |
|---|---|
| Preparación con información parcial del rival | Ya está: se ven sus gladiadores, no a cuál manda |
| Elegir uno entre pocos | Ya está: una de dos habilidades por nivel |
| Economía: gastar o ahorrar con interés | **Propuesta:** 5% semanal sobre lo ahorrado, con tope |
| Sinergias entre piezas | **Propuesta:** dos gladiadores que entrenan lo mismo se ayudan; si son de bestias distintas, aprenden a enfrentarse |
| Rivales guardados | **Propuesta:** desafíos sueltos contra el gladiador que otro dejó, sin esperar horario |

## Entrenar: decisiones

Una decisión interesa si ninguna opción gana siempre y se entiende qué se pierde.

**Hecho**
- Qué stat, viendo cuántos puntos suma esta noche.
- Suave, normal o fuerte: más puntos contra energía para la pelea y riesgo de lastimarse.
- Aprender a enfrentar una bestia en vez de mejorar la propia.
- Minijuego: suma hasta 30% por tres noches. Cambiar de stat lo pierde.

**Propuestas, por orden**
1. **Suceso del día** (hecho: `servidor/sucesos.js`), dos opciones con costo claro: "Llegó un maestro de paso: maestría doble hoy, pero queda agotado".
2. **Entrenar de a dos:** se acercan las stats del más débil a las del más fuerte, que ese día no avanza.
3. **Preparar al rival de la semana:** ver una de sus peleas y ganar conocimiento contra esa bestia, en vez de entrenar.
4. **Meta de la semana:** tres noches seguidas de lo mismo dan un extra; cortar para descansar lo pierde.

## Minijuegos

| Stat | Juego | Nivel 1 | Nivel 5 | Nivel 10 |
|---|---|---|---|---|
| Fuerza | Partir el poste: tocar rápido 6 s | 22 toques | 30 | 40 |
| Agilidad | Sandías al aire: cortarlas sin tocar piedras | 4 sandías | 6 y 1 piedra | 9 y 3 piedras |
| Resistencia | Sostener la roca en la franja 10 s | franja de 36% | 28% | 17% |
| Maestría | Seguir el tambor | 8 golpes, 0,20 s de margen | 12 y 0,16 s | 18 y 0,10 s |

Tocar rápido deja gente afuera: las guías de accesibilidad piden alternativa. Por eso hay un modo más tranquilo, con nota hasta 70, y no jugar no resta. Los niveles son un punto de partida: falta probarlos con personas.

## Habilidades

Hoy: 48, una de dos por nivel. **Propuestas:**
- Que cada par oponga dos planes (seguro contra arriesgado) y no más daño contra menos daño.
- Que la segunda habilidad se apoye en el estado que deja la primera, para que haya combinaciones que descubrir.
- Medir cuál se elige: si una pasa del 75%, ajustar la otra.

## Interfaz

| Regla | Aplicado |
|---|---|
| Lo que se toca, abajo y a los costados; arriba solo se lee | Esquivar abajo a la izquierda, habilidades abajo a la derecha |
| Botones de unos 48 px | 44 px o más |
| Menú donde no se toque sin querer | Arriba a la izquierda |
| Sacrificar ideas por claridad (Into the Breach) | Lo que hace cada habilidad va en un cuadrito, no en la pantalla |
| Lo frecuente, en una sola barra (análisis de This War of Mine) | Cinco pestañas fijas |
| Explicar la primera vez | Cuadritos que salen una vez |

## Fuentes

Wikipedia en inglés (My Brute, Uma Musume, Super Auto Pets, Hattrick, Punch Club, Auto battler), vaporlens.app (Gladiator Guild Manager), gameaccessibilityguidelines.com, egmatic.com (controles para pulgares), gamedeveloper.com (Into the Breach y This War of Mine), developer.apple.com (Marvel Snap). El detalle de energía y fallas de Uma Musume sale de guías de fans.

No se pudieron leer: Namu Wiki, Bulbapedia, Gladiatus y la guía de Apple sobre interfaces.
