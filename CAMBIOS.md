# Cambios

Leer antes de tocar algo. Lo más nuevo va arriba.

**Cómo usarlo**
1. `git pull` y leer lo nuevo de acá.
2. Anotarse en "En curso", con los archivos que se van a tocar, y subirlo enseguida.
3. Trabajar en una rama propia.
4. Al terminar, borrar la línea de "En curso" y agregar una entrada en "Hecho": qué cambió, por qué y qué tiene que saber el otro.

## En curso

- Claude (once arreglos de la revisión, 31/12): `servidor/web.js`, `servidor/juego.js`, `servidor/reglas.js`, `comun/entreno.js`, `web/app.js`, `web/vista.js`, `web/app.css`, `web/estilo.css`, y `CAMBIOS.md` (pasar lo viejo de Hecho a `docs/historial.md`).

## Decidido

- Se entra con la cuenta de Google, pidiendo los datos mínimos, o como invitado, que pierde todo al cerrar sesión.
- Gladiadores voluntarios contratados. No se compran personas.
- Liga, más invitaciones a eventos por fama.
- Multijugador desde el inicio. El servidor decide todo; el navegador solo dibuja.
- Peleas todos los días a las 12 (1 contra 1) y a las 19 (dos contra dos), de 2 minutos como máximo cada una. De lunes a viernes, liga; sábados y domingos, Coliseo.
- Dos contra dos: de lunes a sábado, duelos con final; el domingo a la tarde, en el Coliseo, los cuatro a la vez.
- Gana el mejor mánager. Los gladiadores pelean solos; manejar a mano da una ventaja chica y el público inclina poco. Hay tests que controlan las dos cosas.
- El ludus es de un elemento para siempre. Todos empiezan de novatos y se gradúan en maestría 4 (`docs/diseno-v2.md`).
- Dos gladiadores por ludus, tres con la tercera cama. Del rival se ven todos, pero no a cuál manda ni con qué táctica.
- Pocos golpes decisivos, sin barra de vida. Peleas cortas y todas distintas: se puede ganar por daño, velocidad, aguante o técnica.
- La maestría es la stat definitiva: se gana sobre todo peleando. La inteligencia queda afuera por ahora.
- Las tácticas son piedra, papel o tijera, y sirven para dar vuelta un cruce de clases desfavorable.
- Se muere solo en el Coliseo (entre 1% y 25%, según fama y votos). En la liga, el herido descansa unos días; si no queda nadie sano, sale el menos lastimado con la herida encima.
- Presentarse es opcional: no mandar a nadie cuesta la fecha y fama. El rival pelea igual, contra un suplente.
- La pelea se ve en 3D, a 45° y en una arena circular, con lugar para esquivar hacia los costados. Nada de 2D.
- Los gladiadores son mitad persona y mitad animal. Agua le gana a tierra, tierra a aire y aire a agua, con dos clases por ambiente: agua es estratega y con más aire, tierra es lenta y pesada, aire es ágil.

- Todo el juego entra en una pantalla, sin deslizar. En la pelea, los botones van sobre la arena, en las esquinas.

## Por decidir

- Dónde se publica el servidor. Necesita un proceso siempre encendido y disco para la base. Detrás de un proxy hay que ajustar el límite de intentos de `servidor/web.js`: hoy cuenta por IP y todos compartirían la del proxy.
- Qué ideas de [docs/investigacion-juegos.md](docs/investigacion-juegos.md) se hacen primero.
- Qué hacer con el veredicto del consejo: [docs/consejo.md](docs/consejo.md).

## Hecho

### No mandar a nadie a pelear

- En Pelea, "No mandar a nadie" (se puede volver atrás hasta que empieza). Cuesta la fecha y fama: 3 en la liga, 4 en un evento, 6 en el Coliseo (`REGLAS.falta`). No cobra ni gasta energía.
- El rival se entera recién al empezar ("Tu adversario tuvo un inconveniente") y pelea contra un suplente parejo con el suyo. Cobra, aprende y se puede lastimar como siempre. Vale para uno contra uno, duelos y los cuatro a la vez; el jefe no cambia.
- Si no elige nada, sale alguien como siempre: con todos heridos, el menos lastimado o el que marque el dueño (ahora se puede elegir a un herido si no queda nadie sano).
- Si faltan los dos, no hay pelea (`ganador` en `NULL`) y los dos pierden fama. Un ludus sin ningún gladiador también lleva suplente, pero no pierde fama.
- **Servidor:** columnas `falta_a`, `falta_b` (1: no mandó; 2: no le queda nadie) y `suplentes` (fichas de la serie). El suplente tiene id negativo y no se guarda en `gladiadores`. `a` y `b` no cambian; en la tabla, al que faltó nunca se le cuenta la victoria del suplente. Acción `presentarse`.
- Medido en 28 días y 6 mundos: 0% de peleas sin hacerse. Queda 6% de segundos duelos del Coliseo sin rival, de ludus con un solo gladiador.
- **Pantalla:** en celular, los nombres de las cartas van en dos renglones como mucho, porque los largos tapaban las tácticas.

### Las habilidades piden lo que da el arma de su clase. VERSION 16
- **Por qué:** Aibel quiere que a quien busca las habilidades más fuertes de una clase le convenga comprar y mejorar el arma de esa clase, aunque pueda usar otra.
- **Qué:** cambian la stat principal y la secundaria (las que piden las habilidades `a` y `b`) de tres clases, para que sean las que da su arma: tatú fuerza y resistencia (antes resistencia y fuerza; la resistencia la pone el escudo grande), avispa agilidad y fuerza (antes agilidad y resistencia), pulpo fuerza y agilidad (antes resistencia y agilidad; la agilidad la pone la red). Toro, halcón y cangrejo ya coincidían. Lo aprobó Aibel.
- Esto también cambia cómo reparten stats los graduados de la computadora, los voluntarios orientados y el rival de práctica, y qué entrenan los bots.
- **Balance:** `npm run balance` no cambia. Con `node herramientas/equipo.js`, todas equipadas al máximo entre sí, nivel 6: tatú 39, toro 49, halcón 50, avispa 46, pulpo 56, cangrejo 43 (antes 48, 45, 43, 39, 63, 40); nivel 8: 40, 46, 44, 50, 62, 47. Avispa y halcón suben, el pulpo baja pero sigue arriba y el tatú queda abajo.
- **Pruebas:** en combate.test.js, el gladiador de las pruebas de estados pasa de resistencia 60 a 68 para que el tatú llegue a Terremoto. Ojo: con resistencia 78, la prueba de frenos encuentra un cangrejo aturdido de nuevo a los 2,45 s, antes de los 3 de inmunidad. Queda para revisar en el motor.

### Equipo: armas con tres niveles, escudos, red y armaduras de tierra, agua y aire. Sin cascos. VERSION 15
- **Por qué:** Aibel pidió armaduras que vayan para guerrero pesado (más resistencia) y otras para agilidad, más armas que la espada, escudo chico y escudo grande con mejoras, lanzas y redes, y sacar los cascos: lo que distingue a cada especie es la cabeza.
- **Armas (lo definió Aibel; daño = fuerza, velocidad = agilidad):** cada clase usa la suya y la mejora en tres niveles (hierro, bronce, Nórico). Espada (novatos y tatú): F1, F2, F2 A1. Dos espadas livianas (halcón): A1, A1 F1, A2 F2. Mandoble (toro): F1 R1, F2 R1, F3 R1, y rompe la guardia (`rompe` 0,07 a 0,22). Lanza (avispa): F1, F1 A1, F2 A2, y frena al que entra corriendo. Tridente (pulpo): F1, F1 M1, F2 M2. Pinza (cangrejo): F1, F1 M1, F1 A1 M2. Solo las armas de agua suman maestría. El nivel 1 viene con la clase; el 2 cuesta 600 a 800 y el 3, 1.800 a 2.200.
- **Cualquier arma:** al graduarse recibe la de su clase (si la que tenía era de hierro), pero puede comprar y mejorar cualquier otra: las habilidades de su clase piden lo que da la suya. El novato pelea con espada.
- **Otra mano:** el lugar del casco pasa a ser "Otra mano" y depende del arma que tiene. Dos espadas, mandoble y pinza con espada ocupan las dos manos; al comprar una de esas, el escudo se vende por la mitad. El tridente va con red (cáñamo, plomos, ganchos: suma agilidad y tira la red antes). Los demás eligen escudo chico redondo (parma: agilidad y desvía mejor) o grande (scutum: resistencia y bloquea más, pero esquivar cansa más).
- **Armaduras (números de Aibel):** una sola armadura en tres niveles que se ven distintos (túnica simple, túnica con hombreras, media coraza de metal). Todas dan resistencia; el color dice la rama, como las túnicas de Link en Zelda: tierra (R1, R2 F1, R3 F2), agua (R1, R1 F1 A1, R3 F1 A1) y aire, blanca (R1, R2 A1, R3 A2). Cualquiera las usa. Cuestan 250, 900 y 2.400.
- **Motor:** el equipo puede traer palancas del motor (`mods` en la ficha, `modEquipo`), que `preparar` suma a las de la clase y la especie. Por eso VERSION pasa a 15. El equipo puede restar (hasta −2 por stat); ninguna baja de 1.
- **Cascos y piezas que ya no sirven:** al arrancar el servidor, a cada gladiador se le saca lo que ya no existe o no entra (cascos, espada liviana suelta, armaduras de antes, escudo con arma a dos manos) y se le devuelve entero lo que costó, con una novedad. Si le falta arma, recibe la de su clase. Al graduarse, lo que deja de servir se vende por la mitad, como al cambiar una pieza.
- **Ludus de la computadora:** `equipoPara(maestría, clase)` les da el arma de su clase.
- **Balance** (`node herramientas/equipo.js 1500 6`): con todo al 3, un gladiador le gana a uno con el arma de nivel 1 entre 68 y 70 de cada 100. Todas las clases equipadas al máximo entre sí, en nivel 6: tatú 48, toro 45, halcón 43, avispa 39, pulpo 63, cangrejo 40 (sin equipo: 43, 52, 47, 47, 48, 43). El pulpo es el que más gana (tridente con maestría y la resistencia, que le suma un golpe de aguante). Queda para que decida Aibel.
- **Íconos:** las piezas nuevas usan por ahora el dibujo de otra (`PROVISORIO` en `web/iconos.js`: espadas para las armas, la armería para escudos y redes, las armaduras viejas para los tres niveles). En la Armería, cada armadura lleva una franja de su color (`--tierra`, `--agua`, `--aire`). En la pelea en 3D la ropa sigue con el color del bando. El pedido para Gemini está en `gladiadores-aspecto/pedido-gemini-equipo.md` de la carpeta del proyecto. Se borraron los íconos de cascos.
- **En la arena se ve lo que tiene puesto:** la ficha de la pelea guarda el equipo y el servidor lo manda una vez al empezar (`equipos`, como `aspectos`); repeticiones y prácticas lo sacan de la ficha. `web/bestias.js` dibuja el arma de la línea equipada (con la forma y las poses de la clase que la usa de siempre: espada, dos espadas, mandoble, lanza, tridente, pinza) en el metal de su nivel (hierro, bronce, Nórico; el mandoble se alarga y ensancha), la otra mano (escudo grande, escudo redondo o red) y la armadura sobre el torso: túnica del color de su rama, más hombreras y cinturón en el nivel 2 y media coraza de metal en el 3. Sin equipo (retratos, demo, peleas viejas) se ve lo de su clase. El ataque sigue siendo el de la clase.
- **Bando:** los gladiadores ya no llevan rojo o azul (Aibel: se distinguen por el lado del que salen, sin sumar colores). La ropa de todos es de cuero (`ROPA` en `web/bestias.js`); el rojo y azul quedan solo en la tribuna. DESIGN.md decía que el bando va en la ropa: ya no.
- `npm run balance` no cambia (no usa equipo). 88 pruebas. No se pudo ver en un navegador ni dibujar sin uno: falta mirarlo.

### Íconos pintados: los 46
- **Por qué:** a Aibel los SVG le parecieron básicos y algunos se veían rotos. Mandó el paquete gratis "Ancient Rome Icons" como referencia.
- **Qué:** 30 íconos pasan a ser imágenes del paquete (`web/icono-*.webp`, 96 px, 100 KB en total), elegidos por lo que significan: pelea, coliseo, moneda, resistencia, maestría, energía, obras, ludus, liga, fechas, cuentas, ficha, entrenadores, armería, fama, bestias, entrenamiento, herido y todo el equipo. Los niveles del equipo salen de recolorear el metal (bronce, Nórico, cuero, liviano). `ic()` devuelve `<img>` para esos; el resto sigue en SVG.
- **Licencia:** se pueden usar y modificar en juegos, sin atribución. No se pueden revender ni repartir sueltos como paquete.
- **Los otros 16** (fuerza, agilidad, entrenar, habilidades, tabla, puerta, salir, descansar, mirar, avisar, esperar, engañar, frente, tambor, gota y montaña) los generó Aibel en Gemini con la hoja del paquete como modelo, en una grilla de 4×4 sobre magenta; se recortaron, se sacó el fondo y el halo, y se bajaron a 96 px.
- `web/iconos.js` quedó en los nombres y las ayudas: `ic()` devuelve siempre la imagen. Se fue el SVG pintado a mano (máscaras y rayado), que en algunos íconos se veía roto. Los 46 pesan 224 KB.

### Tercera revisión con skills
- **Vender equipo:** `sacarEquipo` con un lugar raro (`__proto__`, `toString`) rompía con error 500 en vez de contestar; ahora se rechaza. Si una pieza guardada deja de existir en `EQUIPO`, cambiarla o venderla ya no rompe (vale 0). Test nuevo.
- **Armería:** comprar ahora pregunta antes de cobrar, como vender ("¿Comprar espada de bronce por 300? Vendés espada de hierro por la mitad."). Lo pidió Aibel.
- Lo demás de la revisión (contraste del +1 sobre oro, equipo de los bots que ya existían) quedó para que decida Aibel.

### Íconos, banderines, fondos y equipo por gladiador
- **Íconos:** `web/iconos.js` dibuja 46 íconos propios en SVG, pintados como las bestias. El menú son banderines colgados de la baranda; las solapas muestran el dibujo y, la elegida, su nombre. Todo lleva `aria-label` y cuadrito. Reglas nuevas en DESIGN.md.
- **Fondos:** la arena rastrillada y los tablones de la tribuna, con gradientes de CSS.
- **Entrenar:** las stats son filas finas con su dibujo; arriba, los tres lugares del equipo.
- **Equipo:** `comun/equipo.js`. Arma, casco y armadura; todos arrancan con espada de hierro (+1 de fuerza). Se compra en Ludus > Armería; la pieza que se cambia se vende sola por la mitad. Suma hasta 3 por stat, ninguna pasa de 10 y nunca suma maestría. Las habilidades salen de lo entrenado; el estilo de pelea sí cuenta el equipo, porque sale de las stats con que pelea.
- **Balance:** `node herramientas/equipo.js [peleas] "fuerza:1;resistencia:2"` mide cuánto gana un gladiador con esa pieza contra el mismo sin ella. Con nivel 4 en todo, +1 en una stat gana cerca del 60%, y todo al máximo (+3 fuerza y +3 resistencia) el 70%. La resistencia por encima de +1 casi no suma con nivel 4, pero sí con nivel 7.
- **Ludus de la computadora:** sus graduados traen equipo según su maestría (`equipoPara`).
- **Base:** columna nueva `equipo` en gladiadores; los que ya existían reciben la espada de hierro. El campo que el estado mandaba como `equipo` (lo que cuesta graduarse en cada clase) ahora se llama `costoClase`.
- No toca `comun/combate.js`, así que `VERSION` sigue igual: las repeticiones usan la ficha guardada de cada pelea.
- Probado con las 86 pruebas y dibujando cada pantalla en un DOM falso. Falta mirarlo en un navegador.

### El juez se ve en su palco
- **Por qué:** en la segunda revisión, el juez era solo un texto en una esquina. Aibel eligió verlo darse vuelta.
- **Qué:** `web/juez.js` arma al Caracol y a la Lechuza de juguete, con faja a rayas y tarima de oro. Se dibujan en un cuadrito (`.palco`) al lado de la cuenta de la tribuna, en el mismo lienzo de la arena (`Coliseo.dibujarPalco`, con tijera). De frente te mira; de espaldas, la silla pasa. Gira lo que dura su giro de verdad (`s.ojo`), y levanta la amarilla o la roja dos segundos. El marco se pone rojo cuando mira y oro cuando está de espaldas.
- **Por qué no en la arena:** en celular vertical y con la cámara cerca, cualquier lugar de la tribuna queda afuera de cuadro.
- Suma unos 9 dibujos por cuadro. Probado el dibujo con headless-gl (`gladiadores-aspecto/juez-palco.png` en la carpeta del proyecto); la pantalla entera falta verla en el navegador, sobre todo en 360×640.

### Segunda revisión con skills: once arreglos chicos. VERSION 14.
- **Jefe:** el duelo de adentro cortaba a los 70 s y el ludus podía ganar por tiempo (9 de cada 100 victorias del ludus eran así). Ahora el tiempo lo corta solo `jefeMax` y, si sigue en pie, gana el jefe (`s.max` en `comun/combate.js`). Medido en 360 peleas: el ludus gana igual que antes (52% con todo al 10), pero ninguna por tiempo.
- **Jefe:** la tribuna volvía a tener 7 al darse vuelta el jefe o al quedar uno solo; ahora sigue con lo que le quedaba. Lo usado en el duelo cuenta para el dominio también en el cuatro (final) y en el jefe (al quedar uno).
- **Pantalla del jefe:** `equipos` en `web/app.js` rompía en vivo y en la repetición (buscaba un cuarto gladiador).
- **Servidor:** anotarse al jefe por la web daba "Falta el id"; dos anotados podían caer a la misma hora; el invitado que se iba dejaba su anotación. La clemencia del domingo de cuatro usaba la fama del ganador (ahora la del que pierde, como en 1 contra 1). La secuela de una herida vieja volvía con una lesión de entrenamiento o de un suceso: se borra al cerrar el día si ya está sano.
- **Seguridad:** con `IP_REAL`, el límite de intentos usaba el encabezado entero y se esquivaba inventando IPs; ahora cuenta la última, la que pone el proxy.
- **Celular acostado:** se escondía el cartel del juez junto con la influencia; ahora el juez se ve.
- Lo que es decisión de Aibel quedó en el reporte de la tarea, no en el código. 84 tests; el 1 contra 1 no cambia.

### Heridas por golpes y enfermería con tres niveles
- Pedido de Aibel (por voz): que la herida dependa de cuántos golpes recibió, que pierda atributos hasta curarse y que la enfermería se pueda mejorar para curar más rápido.
- Un golpe es un punto de aguante perdido en esa pelea. Con uno no queda herido. Desde el segundo, un día de baja y un nivel menos de fuerza, agilidad o resistencia (al azar) por cada golpe (`diasDeHerida` y `ENFERMERIA` en `servidor/reglas.js`, `lastimar` en `servidor/juego.js`).
- Lo perdido se guarda en `secuela` y solo pesa mientras está herido: pelea con esos niveles menos (`ficha`), así que puede perder habilidades que pedían ese nivel. Al curarse vuelve todo. Si lo vuelven a lastimar estando herido, se suma.
- Enfermería: 2000, 5000 y 10000 sestercios. Cada nivel cura cada día de baja con chance 1/4, casi 1/2 y 6/10; si los cura todos, no queda herido ni pierde nada. En nivel 2, el que sale herido porque no hay nadie sano entra con la herida leve. Vale para todas las peleas (antes, solo la liga).
- Medido en 4 mundos de 28 días, con todos los ludus en el mismo nivel: heridos por día 48, 40, 33 y 27 de cada 100 en los niveles 0 a 3. Ninguna pelea queda sin hacerse. El 1 contra 1 del motor no cambia (huella igual) y pasan los 81 tests.

### Halcón y tatú con silueta propia, y dibujos de clase al día
- **Por qué:** mirado desde arriba y en chico, el halcón de espaldas era una mancha: las alas iban plegadas atrás. Aibel pidió bocetos a Gemini y elegimos la primera fila (colores planos y contorno oscuro).
- **Halcón:** alas más grandes y abiertas a los costados, que se abren más en el dash y al recibir; cresta parada de cuatro plumas de punta a nuca; pico más grande. Solo la especie halcón: el águila jefe sigue igual.
- **`web/bestia-*.webp`:** rehechos los 18 con los modelos de hoy. Ahora muestran el animal con su color natural (el bando va en la ropa), como en la pelea. Se sacaron con headless-gl en vez de Playwright; mismo encuadre que `herramientas/figuras.cjs`.
- **Tatú (con su boceto de Gemini):** cúpula grande de cinco bandas que tapa la espalda, hombreras de caparazón y orejas cortas abiertas a los costados. Antes, con las orejas largas, se leía como conejo.

### Clases libres, dominio de habilidades y jefes del Coliseo. VERSION 13.
- Todo, con las decisiones y las mediciones, en [docs/jefes-y-clases-libres.md](docs/jefes-y-clases-libres.md). Las que dicen "Elegido por Claude" esperan el visto bueno de Aibel.
- **Especie y arma por separado:** la especie pone velocidad, elemento, rasgos y una stat de nacimiento; el arma (la clase de siempre) pone golpes, defensa, aguante y habilidades. Al graduarse se elige animal del elemento y cualquier arma. Con su arma de siempre la pelea sale idéntica (test y `npm run balance` iguales).
- **Dominio de 0 a 5** por habilidad, que sube peleando. Dominio 5 en todo gana 50 a 55 de cada 100 contra 0.
- **Jefes:** tiburón, oso y águila, uno por semana, el sábado a las 16 (`JEFE`). Dos graduados contra el jefe, un intento por semana, nadie muere. Dos al máximo le ganan 45 a 55 de cada 100.
- Para el que toque `web/bestias.js`: `this.e` es la especie (cabeza, patas, cola, alas) y `this.w` el arma (manos, escudo, poses).
- Falta mirarlo en un navegador.

### Pelea más liviana en celular
- **Por qué:** la investigación de Gemini (Doc "Pipeline 3D IA para Gladiadores") pone el techo en 100 a 150 dibujos por cuadro para un celular de gama media. Medido con el navegador de verdad: una pelea de dos pedía unos 300 y la de cuatro, 517.
- **`unir()` en `web/bestias.js`:** junta las piezas hermanas en una sola malla con una sola línea de tinta, sin importar el color (pasa a los vértices). En la arena aplana todo lo que no se mueve (no toca la tribuna ni los gallardetes). Ahora: unos 135 de dos y 223 de cuatro. Comparado píxel a píxel contra la versión anterior en cinco cruces, el domingo de cuatro, furia y camuflado: igual.
- **El dibujo del animal** se sigue pintando con las medidas de cada pieza (atributo `lugar`). **La furia** pasa a un uniforme (`uR`) en vez de cambiar el color del material, porque las piezas juntas comparten material.
- **Pantallas chicas o táctiles:** nitidez tope 1,5 (antes 2) y sombra de 1024 (antes 2048).
- **Medidor:** `?medir` muestra cuadros por segundo, dibujos y triángulos arriba a la izquierda. Queda prendido en ese navegador hasta `?medir=no`.
- **Para seguir bajando:** cada bestia todavía son unas 45 mallas porque cada articulación se mueve aparte. Bajar más pide esqueleto (una malla por bestia), y es otro trabajo.
- No toca `comun/` ni las reglas.

### Si no queda nadie sano, sale el menos lastimado
- Pedido: que no se pierdan peleas por las heridas. Aibel dijo que avance con la recomendación; **se puede volver atrás** si prefiere heridas más cortas o dejarlo como estaba (todo está en `porHerida` y `fichaDe`, en `servidor/juego.js`).
- Si a un ludus no le queda ningún sano, sale el que vuelve antes (y, si empatan, el mejor). Lo mismo para el segundo de los duelos y de los cuatro a la vez. Pelea con la herida encima: 1 punto de daño si vuelve hoy, 2 si le falta más (`arrastra` en la ficha).
- Lo que ya traía no vuelve a contar para la próxima baja: solo cuenta el daño nuevo de esa pelea. Eso también arregla la final de los duelos, que antes sumaba dos veces el daño del primer duelo.
- Antes de esto, en 28 días y 4 mundos, se quedaban sin pelear 40 de cada 100 peleas de las 12 y 64 de cada 100 series de las 19. Ahora, ninguna. Los domingos con los cuatro a la vez pasaron de 17 a 32 de 32, y hay cruce final en 42 de cada 100 series.
- A cambio, hay más heridos: el día promedio tiene heridos a 57 de cada 100 gladiadores (antes 42), y hubo 12 muertes en el Coliseo en vez de 7. El herido le gana a uno sano 39 de cada 100 veces.
- Una pelea sin nadie se da solo si el ludus no tiene ningún gladiador vivo.

### Domingo a la tarde: los cuatro a la vez. VERSION 12
- Pedido: el domingo a las 19, en el Coliseo, los dos gladiadores de cada ludus pelean juntos en la arena. **Cómo funciona** (`comun/cuatro.js`): arrancan dos duelos, cada uno en su mitad de la arena (lugares 0 contra 1 y 2 contra 3; 0 y 2 son del primer ludus). El que gana el suyo camina hasta la espalda del que quedó solo en el otro duelo y le pega cada tanto: dos contra uno. Si cada duelo lo gana un ludus distinto, los dos que quedan en pie se cruzan en el medio con las heridas y el aire que traen. Toda la pelea dura como mucho 100 segundos.
- **Dos contra uno** (`apoyo` en `comun/combate.js`, números en `CONFIG.ayuda`): tarda 4,5 segundos en llegar y pega cada 5 a 7. El que está solo lo ve venir 6 de cada 10 veces: se cubre, pierde guardia y, 6 de cada 10 veces, le contesta y lo puede lastimar o dejar afuera. Si no lo ve, le entra como a uno vendido.
- **El 1 contra 1 no cambió:** 1.500 peleas dan exactamente el mismo resultado, tick por tick, que antes. `crearCombate`, `avanzar`, `foto`, `explicar` y las acciones reciben listas de dos fichas y pasan a `cuatro.js`. En esta pelea no se maneja a mano: pelean solos. La tribuna apoya al ludus entero, con 7 de influencia, en el duelo que se está mirando.
- Medido en 1.200 peleas entre las seis bestias: hay cruce final en 24 de cada 100, dura 38 segundos en promedio, y el ludus que gana el primer duelo termina ganando 84 de cada 100. Ninguna clase cambia más de 2 puntos respecto del 1 contra 1.
- **Servidor:** la invitación del viernes crea el domingo a la tarde con `formato: 'cuatro'`. Las fichas se guardan como listas de dos. Si a un ludus no le quedan dos sanos, esa pelea pasa a duelos con final. Cada uno aprende, se cansa y se lastima por lo suyo. En el Coliseo, los que cayeron del ludus que pierde pueden morir, con un solo voto de la tribuna.
- **Pantalla:** cuatro bestias con el color de su ludus, el marcador con dos rincones por lado (el que quedó afuera se apaga) y el relato de "se mete a ayudar" y "mano a mano". Falta probarlo en un navegador: acá no había ninguno.

### Sucesos del día
- Desde el segundo día, cada ludus tiene un suceso por día: 14 situaciones, dos salidas cada una, con costo, premio y riesgo a la vista. Vale por hoy; no elegir no cuesta nada. No se repite ninguno de los últimos siete.
- Todo está en `servidor/sucesos.js`: para agregar uno, sumar una entrada a `SUCESOS`. Los puntos van en `noches` (lo que rinde una noche normal en ese espacio), así valen parecido al principio y al final.
- Tabla nueva `sucesos` (se crea sola). Se sortea la primera vez que el dueño entra y queda fijo. Efectos al momento, por la acción `suceso`. Los ludus de la computadora no tienen. No toca `comun/`.
- Una lesión deja sin pelear ni entrenar ese día, y solo puede salir si queda otro sano.
- Aparece al entrar a Pelea, después de lo de anoche. "Decidir después" lo deja en Entrenar, botón rojo "Hoy".
- Medido en 28 días, 16 ludus por forma de elegir: suma cerca de 20% de puntos contra no elegir nunca, y las dos salidas rinden parecido. La primera salida da más fama y cansa; la segunda conserva energía y plata.
- De paso: una acción propia ya no vuelve a abrir "Anoche ganaste"; Pelea y Entrenar entran en celular con tres gladiadores.
- **Arreglado:** desde la VERSION 12 ningún gladiador guardaba récord, cansancio, maestría, heridas ni muerte: un comentario `//` a mitad de línea en `cerrarPelea` anulaba el `guardar`. Las medidas de economía de esa entrada conviene repetirlas.
- **Sin resolver, por ese arreglo:** ahora que las heridas cuentan, con dos turnos por día se quedan sin rival 43 de cada 100 peleas de las 12 y 61 de cada 100 series de las 19 (28 días, 6 mundos). Propuesta medida, sin aplicar: si no queda nadie sano, sale el menos lastimado; baja a casi 0.
- **Arreglado:** después de los duelos de las 19 el ludus no abría (`vAnoche` buscaba un gladiador que la serie no tiene). Ahora `vAnocheSerie` cuenta duelo por duelo. En medio de una serie no se puede decidir el suceso.

### Cada bestia con su aspecto propio
- **Aspecto:** cada gladiador tiene un número (`aspecto` en la base), sorteado una vez al llegar. Los que ya estaban reciben el suyo al arrancar el servidor. De ese número salen el color, el dibujo (liso, rayas, manchas, anillos, moteado, red o barcino) y la piel de la mitad persona: `web/aspecto.js`.
- **Por especie**, cada una con sus colores y dibujos. **Una de cada 50 es rara** (pulpo de anillos azules, cangrejo albino, tatú rosado, overo azul, gerifalte, avispa azul metálico...). Es solo de lujo: pelea igual y cuesta igual.
- **El bando pasa a la ropa:** pecho, paños, brazales, casco del novato y escudos siguen rojo o azul. Lo animal ya no.
- Los dibujos se pintan en el shader de `pinta`, sin texturas: `pinta(color, { dib })`. Casi no cuesta nada.
- El número va en la ficha (`ficha`), en `verPelea`, en el rival, en el ejercicio y en el `hola` del vivo (`aspectos`). **No entra al combate:** `comun/combate.js` no cambió y VERSION sigue igual. Peleas viejas sin número toman uno del nombre.
- **Retratos propios:** `fig(clase, color, aspecto)` marca la imagen y `web/retrato.js` la cambia por el retrato de ese gladiador, armado en el navegador uno por vez. Mientras tanto se ve el de la clase.
- El laboratorio sortea aspectos nuevos en cada muestra.
- Test nuevo: `test/aspecto.test.js`.

### Peleas a las 12 y a las 19, duelos con final y monitor. VERSION 12
- Pedido: más peleas por día, también entre semana, con dos contra dos. **Todos los días hay dos turnos:** a las 12 (`HORA`) uno contra uno y a las 19 (`TARDE`) duelos con final, contra el mismo rival. Vale para la liga y para el Coliseo. Se sacaron las 21.
- **Duelos con final** (`formato: 'duelos'` en `peleas`): la fila de la serie no tiene gladiadores. Al empezar se arman los duelos (`formato: 'duelo'`, con `serie`, `orden` y `gl_a`/`gl_b` ya elegidos): primero los titulares, dos minutos y medio después los otros dos. Si un ludus gana los dos, gana la serie. Si ganó uno cada uno, a los cinco minutos se pelea la **final entre los dos ganadores**, con las heridas que trajeron (`arrastra` en la ficha) y el cansancio que les quedó.
- Con un solo gladiador sano, el segundo duelo es del rival sin pelear: el que quedó solo tiene que ganar el suyo y la final.
- Solo la serie cuenta en la tabla y paga premio y fama; los duelos dejan maestría, heridas y, en el Coliseo, se puede morir en cualquiera. Al volver, "anoche" muestra la serie con todo sumado.
- **Economía:** con dos peleas por día, cada pelea paga la mitad (liga y Coliseo), cansa 15 en vez de 30, y en la liga enseña 9 y 6,5 de maestría. Cada duelo de la tarde enseña la mitad de eso y cansa 10 (`REGLAS.duelos`), porque uno puede pelear dos en la misma tarde.
- El Coliseo se acepta para el día entero: aceptar una invitación acepta la de las 12 y la de las 19.
- **Motor:** `preparar` acepta `arrastra: { puntos, heridas }`, y nunca arranca vencido. Es lo único que cambió en `comun/`. El balance sale igual.
- En la página de la pelea, una serie muestra el duelo que está en vivo, y entre duelo y duelo espera el siguiente. En la liga y el Coliseo la serie va en una fila con sus duelos abajo.
- **Monitor** (`/monitor?clave=`, con `MONITOR_CLAVE`): ludus de la computadora y jugadores por división, gladiadores con energía y heridas, las peleas de hoy con sus duelos y cuánto gana cada clase en la semana. Se recarga cada 15 segundos. No muestra plata ni claves.
- Medido en 4 semanas simuladas: hay final en 46 de cada 100 series, y cuando los dos llegan con distinto daño gana el menos lastimado 74 de cada 100.
- Las bases que ya existen siguen con las fechas de esta semana a las 21 hasta el lunes, cuando se arma la semana nueva.

### El juez y las tarjetas. VERSION 11
- Pedido: que tirar la silla sea una apuesta. Cada pelea tiene un **juez**, un animal que mira a la tribuna y cada tanto se da vuelta. Una trampa solo pasa mientras está de espaldas: si te ve, la silla no hace efecto (la influencia se gasta igual).
- **Tarjetas:** la primera trampa vista es amarilla; la segunda, roja, y quien la hizo queda afuera del estadio el resto de esa pelea: no puede usar la tribuna, y si es el dueño su gladiador pasa a pelear solo. La tarjeta es para el ludus que hizo la trampa, nunca para el gladiador que apoya, así nadie puede hacer sancionar a otro. Sin multas.
- **Jueces** (`CONFIG.jueces`, en `comun/combate.js`): el Caracol en liga y eventos, que tarda 2 segundos en darse vuelta; la Lechuza en el Coliseo, que gira en medio segundo. El giro es el aviso. Cuánto se queda de cada lado varía y no se manda al navegador: hay que mirarlo.
- La silla ya no es una sola por pelea: espera 20 segundos, y con 7 de influencia alcanza para dos. Es la única trampa por ahora (`trampa: true`); las que se destraben en el ludus se agregan igual.
- El giro corre con el reloj real y la tirada es del motor: la repetición sale idéntica. `crearCombate` y `simular` reciben el juez al final; sin juez nadie ve nada (práctica, `npm run balance`).
- La pelea guarda su juez (columna `juez`, se agrega sola). Las tarjetas viven solo durante la pelea en vivo.
- Peso medido (4.000 peleas, stats 50): dos sillas con el juez de espaldas suman unos 3 puntos de cada 100; tiradas sin mirar, 1 con el Caracol y nada con la Lechuza. Toda la tribuna de espaldas, unos 5. El test de tribuna a pleno sigue por debajo de 59.
- En la tribuna se ve el juez y hacia dónde mira; el botón de la silla se ilumina cuando está de espaldas. Falta dibujarlo en la arena 3D.

### Todo en una pantalla y minijuegos de entrenamiento
- **Nada se desliza.** La pelea ocupa toda la pantalla y los controles van en las esquinas. En el resto, lo que no entra se reparte en páginas: `paginar` (`web/hojas.js`) sobre cualquier caja con clase `pag`. Un título con `data-junto` no queda solo al final de una página.
- **Cinco pestañas:** Pelea, Entrenar, Ludus (obras, puerta, entrenadores, cuentas), Liga (tabla, fechas, Coliseo) y Bestias. El primer día no se muestra Ludus.
- **Minijuegos** (`comun/entreno.js` las reglas, `web/entreno.js` el dibujo): partir el poste, sandías, sostener la roca y seguir el tambor. Uno por gladiador y por día. Suman hasta 30% a ese entrenamiento durante tres noches, y se ponen más difíciles con el nivel. No jugar no resta nada.
- El navegador manda los toques y **el servidor pone la nota**. Un modo más tranquilo llega a 70, para quien no puede tocar rápido.
- **Ritmo:** suave, normal o fuerte. Fuerte rinde una vez y media, cansa y, con menos de 60 de energía, puede lastimar un día. Los ludus de la computadora entrenan normal.
- **Sin gladiadores sanos en ninguno de los dos ludus**, la pelea no se hace: `ganador` queda en `NULL` y no cuenta en la tabla.
- El laboratorio también es a pantalla completa, con un panel para armar la pelea.
- También: archivo para el calendario ("Recordármelo"), archivos comprimidos y con caché, y las habilidades de los ludus de la computadora.
- El motor no cambió: sigue VERSION 10. La base agrega sola las columnas nuevas.

### Pelea de práctica, final propio y qué pasó anoche. VERSION 10
- **Práctica** (`#practica/ID`): tu gladiador contra uno parejo, con la táctica elegida. El servidor arma las dos fichas (`practica`) y la pelea corre en el navegador. No da premio, heridas ni maestría, y no guarda nada.
- **Final propio:** dice si ganaste, cuánto cobraste, qué aprendió, si quedó herido y un consejo para tu gladiador. Quien mira de afuera ve el final de siempre.
- **Al volver**, arriba de todo va la última pelea y lo que cambió desde entonces. Se va con "Listo", y no aparece si ya viste el final y no hubo novedades.
- Lo que dejó cada pelea va en `resumen.saldo`. `verPelea` lo saca y le da a cada uno solo lo suyo (`mio`): no mandar `saldo` entero.
- Las subidas de nivel por entrenamiento ahora son novedades.
- VERSION sube porque `explicar` da un consejo para cada uno. Las reglas no cambiaron y el balance es idéntico.

### Errores de la revisión previa a publicar. VERSION 9
- **Coliseo:** nadie pelea sin aceptar. Quien se registra recibe la invitación sin aceptar, y si no hay suplente la pelea se suspende.
- **Liga:** si el servidor estuvo apagado un lunes, al volver se juegan todas las fechas.
- **Divisiones:** a primera se llega solo subiendo. Si se llena la de novatos, se abre otra debajo.
- **Fintas:** `foto` ya no manda el tiempo exacto del golpe ni el aire gastado mientras se prepara. No agregar nada que lo delate: hay test.
- **Red y sillazo** cortan el contraataque. El balance quedó igual: clases entre 47,9 y 51,8.
- **Modo manual:** salir antes de que empiece la pelea cancela el mando.
- **Ludus:** se sigue actualizando después de elegir táctica o entrenamiento.
- En "Elegí una", la habilidad que no alcanza se ve distinta y dice qué pide.

### Jugar como invitado
- Se avisa antes de empezar, en todas las pantallas del ludus y al cerrar sesión: si salís, se pierde todo.
- Al salir, o a los 30 días sin entrar, `liberar` borra lo del invitado y el ludus pasa a la computadora. La liga sigue.
- "Guardar mi ludus con Google" conserva el progreso. Si esa cuenta ya tiene ludus, no se toca ninguno.
- La sesión se renueva sola mientras se juega, para todos.
- `IP_REAL`: detrás de un proxy, el tope de intentos se cuenta por persona. Ponerla al publicar.

### Entrar con Google
- Con `GOOGLE_CLIENTE`, `GOOGLE_SECRETO` y `DIRECCION`, se entra con Google o como invitado. Sin ellas sigue nombre y clave, para probar en tu máquina. Los pasos están en `README.md`.
- Se pide solo `openid`: **no agregar correo ni perfil**. En `ludus.clave` queda `google:` y un hash del número de cuenta.
- Un ludus por cuenta. La primera vez se eligen nombre y elemento después de entrar.
- Falta probarlo con credenciales reales: los tests usan un Google falso.

### Estados y cuadritos de ayuda
- Siete estados y 14 de las 24 habilidades nuevas que los dejan: [docs/estados.md](docs/estados.md). `VERSION` pasa a 8: las repeticiones viejas dejan de valer, pero no hace falta reiniciar la base.
- La interfaz está en `web/pista.js`. Una habilidad nueva necesita `d` (qué hace, hasta 60 caracteres) y `c` (cómo se contrarresta, hasta 32). Si deja un estado, `deja: 'sangrando'`.
- Los textos largos de habilidades salieron de las fichas, de Bestias y de la pelea: ahora van en el cuadrito.
- El evento `desarma` ya no existe: es `estado`, con `estado: 'desarmado'`.
- **Balance:** cada bestia gana entre 47,9% y 51,8% por categoría, y el elemento favorable entre 58,1% y 61,0%. Entre las dos opciones de un nivel, cuatro quedan apenas fuera de 45–55: Muralla, Mudanza y Pinza de hierro ganan 43–45%; Camuflaje, 56%.

### Diseño v2 en el juego
- Novatos que se gradúan en maestría 4, stats del 1 al 10, ludus de un elemento, Puerta de reclutas, un espacio de entrenamiento por stat, mejoras que dejan plata, 48 habilidades (una de dos por nivel, con requisitos y rangos) y eventos en arenas propias. Todo está en [docs/diseno-v2.md](docs/diseno-v2.md); la sección 9 dice qué cambió al implementarlo.
- Los gladiadores eligen cuándo tirar los golpes especiales: `momento()`, en `comun/combate.js`.
- **Balance medido con el motor real:** cada bestia gana entre 47% y 52,5% en cada categoría, y el elemento favorable entre 58,5% y 61,3%. Se mide con `node herramientas/simulacion/simular.mjs 40000 4000`.
- Stats y maestría se guardan en **puntos** (0 a 1.680). El nivel sale de `nivelDe(puntos)` y el motor usa `interno(nivel)`, de 15 a 90. No mezclarlos.
- La última división es la de novatos. Los precios y sueldos están en `REGLAS` y `MEJORAS`, en `servidor/reglas.js`.
- Pantallas nuevas: Obras y Puerta (reemplaza al mercado). La ficha muestra cómo graduarse y qué habilidad elegir. El laboratorio deja elegir niveles, novatos y las dos opciones de cada habilidad.
- Modelo 3D del novato, con una cresta según su elemento, y poses para bramido, muralla, furia y camuflaje.
- **Ojo:** el mundo empieza de cero otra vez, en `datos/mundo3.db`. Las bases anteriores quedan sin tocar y sin usar. `VERSION` pasó a 7.

### Diseño v2 para implementar (solo documentos)
- [docs/diseno-v2.md](docs/diseno-v2.md): novatos que se gradúan en maestría 4, stats del 1 al 10 (+70% por nivel), ludus de un elemento con Puerta de reclutas y mejoras, un espacio de entrenamiento por stat, dos habilidades por nivel (48 en total) con requisitos y rangos, peso del elemento por nivel y ajuste de clases. Decidido por Aibel el 29/12/2026.
- `herramientas/simulacion/`: simulador que mide ese diseño sobre una copia de `comun/`. Ver su LEEME.
- No se tocó el código del juego. **Ojo:** lo más urgente para el balance es que el gladiador elija cuándo tirar los golpes especiales (sección 9 del diseño).

### Seis bestias y estilo nuevo
- Se fueron las ocho clases romanas. Ahora son seis, mitad persona y mitad animal: tatú y toro (tierra), halcón y avispa (aire), pulpo y cangrejo (agua). Agua le gana a tierra, tierra a aire y aire a agua, cerca de 6 de cada 10. Con la táctica que complica al rival, el cruce se empareja.
- Tres gladiadores por ludus (`REGLAS.maxGladiadores`). Se empieza con el que uno elige y uno de cada uno de los otros dos ambientes. Nadie cambia de animal: para tener otro hay que contratarlo.
- La pantalla del ludus es una apuesta: a quién mandás y con qué táctica, contra los tres que puede mandar el rival. Los ludus de la computadora sortean a quién mandan.
- Esquivar a mano, hacia un costado (botones o flechas). Tomar el mando da poco: alguien atento gana cerca del 56%, un robot con reflejos perfectos un 73% (antes 88%) y el que toca al voleo pierde más. Se ajusta en `CONFIG.paso`, `CONFIG.contraSaca` y `CONFIG.justo`.
- El aguante por resistencia ahora sube en 75 y 95 (antes 65 y 85): con aguantes de 2 o 3, el salto en 65 hacía ganar el 75%.
- Un ludus que se queda sin nadie recibe un voluntario al cerrar el día.
- Arena circular vista a 45 grados, que guarda huellas y sangre, con el sol que baja durante la pelea. `web/arena3d.js` se dividió en `web/bestias.js` (modelos y poses) y `web/coliseo.js` (arena, efectos y cámara).
- Todas las pantallas rehechas. Reglas en `DESIGN.md`. En la entrada pelean dos bestias al azar.
- **Ojo:** el mundo empieza de cero. La base nueva es `datos/mundo2.db`; la vieja, `datos/juego.db`, queda sin tocar y sin usar. `VERSION` pasó a 6.

### Tácticas, maestría y habilidades a mano
- Se sacó la inteligencia. Leer golpes y fintas ahora depende de la maestría propia y de la que se tiene en la clase del rival.
- Tácticas en piedra, papel o tijera, y cada clase con una que la complica y otra que la favorece. El peso está en `VENTAJA`, en `comun/clases.js`.
- La maestría sube mucho más peleando que entrenando (`REGLAS.oficio`). Se puede entrenar la de otra clase para aprender a enfrentarla.
- Cada clase tiene un contraataque desde maestría 10 y golpes especiales después. Se tocan en vivo (botones o teclas 1 a 4) o los decide el gladiador. Si el dueño se desconecta, sigue solo.
- La pantalla del ludus muestra a quién mandaría el próximo rival y qué táctica conviene.
- Nadie recibe si un golpe es finta: `foto` no lo dice, porque a mano sería hacer trampa.
- `npm run medir`: stats al máximo, tácticas, clases y a mano contra automático.
- Las bases viejas se adaptan solas. `VERSION` pasó a 4.

### Mirar sin cuenta y compartir
- Cada pelea tiene un enlace, `/pelea/ID`. Antes muestra la cuenta regresiva, durante la pelea en vivo y después la repetición. No pide cuenta.
- Para alentar, abuchear, votar o tirar sillas sigue haciendo falta un ludus.
- La vista previa del enlace nunca dice quién ganó. La imagen es `web/tapa.jpg` (se regenera con `herramientas/tapa.cjs`).
- La entrada ofrece mirar una pelea antes de registrarse, y al terminar una se ofrece otra.
- Tope de 500 espectadores por pelea (`MIRONES`, en `servidor/juego.js`).
- **Ojo:** lo que devuelven `/api/pelea` y `/api/cartelera` lo ve cualquiera. No agregar ahí ganador, resumen ni semilla: hay un test que lo controla.

### Peleas más cortas y únicas
- Pedido: que no sean siempre tres heridas, tres parries y cuatro esquives, y que haya varias formas de pelear.
- Duración típica: de unos 43 a unos 25 segundos. Máximo: de 100 a 70. Casi la mitad de ataques.
- El aguante ya no es fijo: de dos a seis heridas, según clase y resistencia. Los golpes valen una, dos o tres.
- Cinco estilos según la mejor stat, cada uno con una jugada propia. Se tocan en `ESTILOS`, en `comun/clases.js`.
- Agilidad y maestría deciden de verdad cuánto se esquiva y cuánto se desvía.
- Los gladiadores nuevos nacen con una stat fuerte y una floja.
- En la base, las heridas de cada pelea se guardan de 0 a 3 en proporción al aguante, para que la tabla sea justa.
- `npm run balance` ahora compara también los estilos. `VERSION` pasó a 3.

### Identidad visual y consejo
- Rediseño completo: afiche de pelea, rincón rojo contra rincón azul. Reglas en `DESIGN.md`.
- El anuncio de cada pelea va pintado en el muro de la arena. Las figuras salen de los modelos 3D.
- Pantalla de entrada que explica el juego en tres pasos. La tribuna muestra cuánta influencia queda y cuánto cuesta cada acción.
- Arreglo: si el servidor se caía en plena pelea, se recalculaba sin las acciones del público. Ahora se guardan al momento.
- El barrido del retiarius ahora siempre hiere en la pierna. `VERSION` pasó a 2.

### Primera versión jugable
- Motor de combate nuevo, a partir del prototipo "Pelea en la arena": guardia, aperturas y heridas en vez de vida.
- Ocho clases con ventajas propias y tres habilidades cada una, que se destraban con maestría 25, 50 y 75.
- Stats: fuerza, agilidad, inteligencia, resistencia y maestría por clase. Se entrena una por día por gladiador.
- Servidor con cuentas, mercado compartido, entrenadores, sueldos, liga, Coliseo, peleas en vivo con público y repeticiones.
- **Ojo:** si cambia cualquier regla o número de `comun/`, hay que subir `VERSION` en `comun/combate.js`. Si no, las repeticiones viejas muestran otra pelea.
