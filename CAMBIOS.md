# Cambios

Leer antes de tocar algo. Lo más nuevo va arriba.

**Cómo usarlo**
1. `git pull` y leer lo nuevo de acá.
2. Anotarse en "En curso", con los archivos que se van a tocar, y subirlo enseguida.
3. Trabajar en una rama propia.
4. Al terminar, borrar la línea de "En curso" y agregar una entrada en "Hecho": qué cambió, por qué y qué tiene que saber el otro.

## En curso

Nada por ahora.

## Decidido

- Se entra con la cuenta de Google, pidiendo los datos mínimos, o como invitado, que pierde todo al cerrar sesión.
- Gladiadores voluntarios contratados. No se compran personas. Todos nacen igual (1 en todo y un punto más en lo de su elemento) y con nombre romano corto, sin títulos: el mote se gana venciendo a un jefe.
- No hay energía fuera de la pelea: ni entrenar ni pelear cansan.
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

- Todo el juego entra en una pantalla, sin deslizar. En la pelea, los botones van sobre la arena, todos abajo a la izquierda.

## Por decidir

- Dónde se publica el servidor. Necesita un proceso siempre encendido y disco para la base. Detrás de un proxy hay que ajustar el límite de intentos de `servidor/web.js`: hoy cuenta por IP y todos compartirían la del proxy.
- Qué ideas de [docs/investigacion-juegos.md](docs/investigacion-juegos.md) se hacen primero.
- Qué hacer con el veredicto del consejo: [docs/consejo.md](docs/consejo.md).

## Hecho

- **Revisión con todas las skills después del estilo pintado (2 de enero de 2027, rama `claude/revision-skills`).** Pedido de Aibel, con sus capturas del celular acostado. Se pasaron impeccable-design (audit, critique, polish, typeset, layout, adapt), code-review, simplify, karpathy-guidelines y una revisión de seguridad, mirando cada panel en Chromium a 851×300, 891×411, 390×700 y 1280×720. Auditoría: 12/20 antes, 17/20 después.
  - **Botones para pasar de página en el encabezado del panel**, entre el título y la X (`web/hojas.js`). Antes iban abajo o arriba a la derecha, con un alto adivinado (`--pie`): tapaban la X en Tu casa y Liga, el texto en Lo que pasó y la Puerta, y dejaban páginas con un título solo. Ahora no le quitan alto al contenido; "Anterior" y "Siguiente" se ven siempre, apagados cuando no hay más. Fuera de un panel (Lo que pasó, el final de la pelea) siguen abajo, pero se mide lo que ocupan. Un título (h2 a h4) nunca queda solo al final de una página. Se borraron las reglas viejas de `.subs~.pag>.pasar`, `.mesa>.pasar` y `--pie`.
  - **Legible sobre papel:** los títulos dentro del pergamino iban en hueso (el nombre en la Ficha, la Puerta, Bestias, "El ritmo del tambor") y el texto suave en lila (obras, cuentas, enfermería): ahora tinta y marrón. El aviso de invitado, igual. La tercera cama del plantel ya no queda cortada ("Se construye en las ba…"): dos renglones en hueso apagado.
  - **Que entre todo a 300 px de alto:** Salir va en el renglón del resumen de Tu casa; la tabla de la Liga pasa de página (antes se cortaba); el bautizo pone el nombre y el botón en una fila; las cuatro stats del Patio van en una fila; la graduación se parte en dos páginas (animal y arma); filas de lista más bajas.
  - **Letra pareja:** nombres de las listas en Grenze (entrenadores, barracas, enfermería iban en Asap); las descripciones de la Armería y los precios de los botones en Asap. El plantel dice siempre para qué sirve tocarlo y cuántas camas hay.
  - **Enfermería (code-review):** una herida vieja sin gravedad anotada y con un día de baja ahora cuenta como leve (antes, grave el día de la pelea); si alguien que ya estaba en una cama se lastima de nuevo, la cura arranca de nuevo (antes salía curado de la herida nueva enseguida). Prueba nueva para lo primero.
  - **Pendiente, no se tocó:** las imágenes se revalidan en cada carga desde a8246ba (más pedidos en el celular: conviene `?v=` en las direcciones y volver a `max-age`); en la cola de la enfermería, una leve nueva siempre pasa antes que una grave que espera.
  - Probado: `npm test` 97 de 97. No toca `comun/`.

- **Íconos de solapas y tácticas repintados (2 de enero de 2027, rama `claude/iconos-solapas`).** Tercera hoja de Gemini (`interfaz-gemini/iconos2.png`, fuera del repo) con los 16 íconos que seguían con el estilo viejo; salen de `herramientas/hojas-interfaz.py` con el mismo nombre de archivo, así que no cambia código. Del estilo viejo queda solo el equipo.

- **Enfermería desde el arranque, con camas y minutos (1 de enero de 2027, rama `claude/enfermeria-inicial`).** Pedido de Aibel: el arranque se trababa con los dos gladiadores heridos y sin nada para hacer. Ahora la enfermería viene con el ludus (nivel 1) y cura sola, por orden, primero las leves: nivel 1, una cama, leve en 30 minutos y grave en 1 hora (lo pidió Aibel); nivel 2 (5000), dos camas, 20 y 40; nivel 3 (10000), tres camas, 10 y 20 (estos los propuso Claude). Todo en `ENFERMERIA` de `servidor/reglas.js`, y el texto de la obra se arma solo. Una herida es leve si deja un día de baja y grave si deja dos o más (columna `herida`); `cura_desde` dice desde cuándo está en la cama. `curar()` corre al final de cada latido (`servidor/juego.js`) y `turnosEnfermeria` calcula la cola, también para mostrar a qué hora sale cada uno. Se sacó la chance de ahorrar días de baja por nivel: `diasDeHerida(golpes)` ya no recibe la enfermería. El nivel 2 sigue haciendo que el que pelea herido salga con la herida leve. Al arrancar, los ludus que no la tenían pasan a nivel 1 y al jugador que la había pagado se le devuelven 2000 (`meta` `enfermeria1`). La Enfermería muestra las camas, quién está y a qué hora sale; el plantel y el Patio dicen "Se cura a las…". Probado: `npm test` 96 de 96 (una prueba nueva de la enfermería). No toca `comun/`. No se probó en navegador.

- **Estilo pintado en toda la interfaz (1 de enero de 2027, rama `claude/estilo-pintado`).** Pedido de Aibel: que todo combine con el ludus pintado, a lo Darkest Dungeon pero propio. Paleta sacada de la pintura (tabla, madera, bronce, pergamino, oro viejo, rojo sangre; ver DESIGN.md), títulos en Grenze, esquinas apenas redondeadas y textura en todos los plenos (`web/textura-*.webp`, de `herramientas/texturas.py`). Dos hojas de Gemini: 16 íconos repintados (reemplazan los de todos los días y los tres ambientes, que pasan de SVG a imagen en `vista.js`) y 12 piezas de interfaz (`web/ui-*.webp`, de `herramientas/hojas-interfaz.py`; las originales están fuera del repo). El panel, el botón principal, las placas de abajo, el nombre del ludus y el marco de los retratos usan esas piezas con `border-image`. El bloque nuevo va al final de `web/app.css` ("Madera, hierro y pergamino"). La pelea en 3D no cambió; el marcador y el final solo tomaron colores y textura. No se probó en navegador (no hay uno en el entorno donde se hizo).

### 2027-01-01 (noche) · El ludus como pantalla principal, al estilo del pueblo de Darkest Dungeon (Claude, pedido de Aibel)
- **Qué cambió:** al entrar se ve el ludus de lejos, acostado, con sus edificios (`web/ludus.js`). Cada edificio abre un panel encima, que sale de donde se tocó y se cierra con la X o Esc. A la derecha, siempre los gladiadores; abajo, plata y fama, "Preparar la pelea" con la cuenta regresiva, Liga y Bestias. Ya no hay solapas.
- **Cada cosa en su edificio:** Patio (entrenar, sucesos y los puestos de cada stat), Puerta de reclutas, Barracas (tercera cama), Tu casa (cuentas, todas las obras y Salir), Casa de entrenadores, Armería, Enfermería, Taller, Arena propia (con puestos, toldo e invitar) y el Coliseo a lo lejos (tabla, fechas y Coliseo). Las rutas de siempre siguen andando (`#entrenar/ID/ficha`, `#armeria/ID`, `#coliseo`…); `#ludus` es el ludus sin panel y `#pelea` es A quién mandás.
- **Escena pintada (Aibel la hizo con Gemini):** el fondo es el ludus con lotes vacíos (`web/ludus-fondo.webp`) y encima va una capa por obra y nivel (`web/ludus-*.webp`, dónde va cada una en `web/ludus-capas.js`, en coordenadas de la pintura, 2576 × 1104). Las saca `python3 herramientas/ludus-capas.py CARPETA` de las 12 imágenes de Gemini (están en los archivos del proyecto, `gladiadores-aspecto/ludus-gemini/`): cada capa es lo que cambia una imagen contra otra dentro de su zona. Si Gemini rehace una imagen, se vuelve a correr.
- **Lo que se construye aparece:** enfermería, taller y arena empiezan como lotes con escombros; la tercera cama agrega un ala a las barracas; la Casa de entrenadores suma la torre. Niveles que se ven: puerta 1–2 empalizada, 3–4 de piedra, 5 con estatua; enfermería 1 casita, 2 con anexo y brasero, 3 de dos pisos con huerta; arena 1 corral, 2 gradas bajas, 3 gradas altas; el toldo (sobre las gradas, desde el nivel 2) y los puestos de comida; cada puesto del patio 1–2 chico, 3–4 el de siempre, 5 el mejor. Lo recién construido aparece con un salto.
- **Cartelitos:** cada edificio tiene abajo su nombre y, si tiene niveles, una rayita por nivel. Miden siempre lo mismo en pantalla y no se salen por los costados. Si el lugar es más alto que la pintura, se acerca hasta cortar un 8% de los costados (se arrastra de costado para verlos) y lo que sobra es cielo.
- **El plantel de la derecha** elige a quién en el Patio, la Armería y Preparar la pelea; en el resto abre la ficha. Por eso `vEntrenar` y `vArmeria` ya no muestran su lista propia (`fichero solo`).
- **Pantalla completa:** el ludus tiene un botón arriba a la derecha (solo en celular y si no está ya en pantalla completa) que la vuelve a pedir, aunque se haya apagado desde el menú de la pelea. Girar el celular también permite volver a pedirla con el próximo toque (`pantalla.js`). Lo pidió Aibel: en Android, al girar, ya no podía esconder la barra del navegador.
- **Celular parado:** el ludus pide girar el celular. La pelea, la entrada, los ejercicios y la página de una pelea no cambian.
- **Probado:** `npm test` 95 de 95. En WebKit a 851×290 (celular acostado con barra), 844×390, 1280×720 y 390×700 (girar), con todo sin construir, con lo de siempre y con todo al máximo. No toca `comun/` ni el servidor.
- **Para el otro:** `obras(...)`, `filaMejora` y `filaEspacio` arman las filas de obras que usa cada edificio; `vObras` sigue entera en Tu casa.

### 2027-01-01 (noche) · Sensación de los golpes en la pelea (Claude, pedido de Aibel, con ideas de Game Feel Prompts)
- **Solo se ve; las reglas no cambiaron** (nada en `comun/`, sin VERSION).
- `web/coliseo.js`: `pegue()` da pausa al golpe (la arena se congela 35 a 160 ms según el golpe; la cámara sigue temblando), empujón del que recibe (desvío solo de dibujo que vuelve solo), acercamiento de cámara y una sacudida corta hacia donde va el golpe. Parada: medio segundo en cámara lenta y onda blanca. Nocaut o golpe brutal: pausa larga, cámara lenta de un segundo y acercamiento. `onda()`: aro en el suelo para golpes graves, nocaut y derribos.
- `web/bestias.js`: `golpeado()` pone al gladiador en blanco un instante (uniforme `uB` en `pinta`) y lo aplasta y estira al volver.
- `web/vista.js` y `web/estilo.css`: el tramo de vida que se pierde destella y el rincón del marcador tiembla; el aguante gastado queda un momento en blanco antes de bajar.
- Tiempos y fuerzas en las llamadas a `pegue()` dentro de `eventos()`, para afinar a ojo.
- `larga()` acepta una dirección: la sangre y las chispas de heridas, bloqueos y armadura salen hacia donde va el golpe (idea del reel "How to make a punch juicy").

### 2027-01-01 (noche) · Aguante: guardia y aire en una sola barra; marcador y habilidades como los juegos de pelea de celular (Claude, pedido de Aibel). VERSION 20
- **Reglas:** `aire` dejó de existir; todo lo gasta y lo recupera `postura`, que ahora se llama aguante. Atacar cuesta `(4 + peso del golpe × 0,2) × CONFIG.aguante.golpe` (2,4); cubrir un golpe saca la mitad de lo de antes (`bloqueo` 0,5), así que cubrirse gasta menos que pegar. Una sola recuperación (`recupera` 6, más con resistencia y con `mod.aire`/`mod.temple`). Si llega a cero, el próximo golpe que entra lastima.
- **Ajustes para que nada domine:** esquivar cuesta 8 (antes 11); Ir al frente gasta 0,8 al pegar; halcón y avispa recuperan más (`mod.aire` 0,3) y la avispa gasta menos al pegar (`mod.gasta` −0,35); veloz esquiva 2,7; roca contesta 0,3; técnico desarma 0,5; conocer al rival ayuda un poco más a cubrirse.
- **Probado:** `npm test` 95 de 95 (dos pruebas se cambiaron solo porque miraban `aire`). `npm run balance 100`: clases entre 43 y 56 (antes 44 a 54), duración mediana 19 s, +20 en cualquier stat gana 56 a 61, tácticas piedra, papel o tijera, estilos entre 47 y 52.
- **Pantalla:** marcador fino arriba (vida en tramos y aguante, achicándose hacia el reloj); habilidades redondas y casi transparentes abajo a la derecha; esquivar redondo, silla y quién decide abajo a la izquierda. Textos: "aire" y "guardia" como cansancio pasaron a "aguante".

### 2027-01-01 (tarde) · La pelea primero (Claude, pedido de Aibel)
- En la tribuna solo queda **Tirar una silla**, al lado del palco. Alentar, gritar consejo y abuchear ya no tienen botón (`TRIBUNA` en `web/vista.js`); las reglas de `comun/` no cambiaron.
- Habilidades como fichas chicas y oscuras (el color del elemento arriba, el nombre en Asap), esquivar solo con la flecha, quién decide más chico, carteles y números flotantes más chicos. En el celular parado el marcador va en menos alto. La arena se ve detrás de todo.
- Laboratorio en celular parado: más compacto, los botones de abajo ya no pisan las habilidades.

### 2027-01-01 (mediodía) · Celular más compacto (Claude, pedido de Aibel)
- Aibel probó la versión vieja con Chrome ya en modo celular: los botones y los textos le quedaban grandes. En celulares (ancho hasta 900 o alto hasta 520) los botones bajan a 38 px de alto, los títulos a 24 px y los textos un escalón; en la pelea, tribuna, quién decide, esquivar y habilidades más chicos.
- Armería acostada: se esconde la explicación general para que entre la pieza; el paginador ya no tapa la espada.
- Hoy acostado: la carta propia sin la fila de equipo y el rival con sus stats en una fila, así entran las tácticas.
- Esto relaja la regla de 44 px de DESIGN.md en celulares, por pedido de él.

### 2027-01-01 · Celular: la pelea entra entera, pantalla completa y modo computadora (Claude, pedido de Aibel)
- **Pelea en horizontal con la barra del navegador (300 px de alto):** antes esquivar y las habilidades quedaban afuera. Ahora el marcador ocupa una franja, el menú va arriba a la derecha (con Sonido, Sangre y Pantalla completa adentro) y abajo a la izquierda quedan tres filas: quién decide, la tribuna con el palco, y esquivar con las habilidades. Probado en 640×300, 740×300, 844×390, 390×760 y 1280×720.
- **Habilidades:** el botón crece con el nombre ("Contragolpe" ya no se sale) y, si son muchas, bajan de fila.
- **Parado:** el menú ya no tapa al juez.
- **Hoy:** la carta propia va acostada (retrato al lado de los datos): entran las dos y las tácticas en un celular parado. Practicar y No mandar a nadie van debajo de las tácticas. En horizontal bajo, la cita va en dos renglones y le deja lugar al botón del rival.
- **Chrome en modo computadora** (Aibel lo tenía así: por eso todo se veía chiquito en vertical): `web/pantalla.js` lo nota, agranda con `zoom` y avisa una vez cómo sacarlo.
- **Pantalla completa** con el primer toque en el celular; se apaga desde el menú de la pelea. Manifiesto `web/juego.webmanifest` con íconos `web/icono-app-*.png` para instalarlo como app. El servidor ahora sirve `.png` y `.webmanifest` de `web/`.
- **Botones con canto abajo** para que se vean tocables.
- Archivos: `web/estilo.css`, `web/app.css`, `web/app.js`, `web/index.html`, `web/pantalla.js` (nuevo), `web/juego.webmanifest` (nuevo), `web/icono-app-192.png`, `web/icono-app-512.png`, `servidor/web.js`, `test/juego.test.js`, `DESIGN.md`. No toca `comun/`.
- Probado con WebKit (no había Chrome en la máquina): conviene mirarlo en el celular.

### Habilidades básicas: piedra, papel o tijera. VERSION 19 (31/12, idea de Aibel, charlada en el chat: "Me cierra")
- **Tres básicas** (`BASICAS` en `comun/clases.js`): cargar (tierra, 1 s de carga, golpe doble que no se puede desviar y que un roce no frena), contragolpe (agua, 1 s quieto: el próximo golpe sin habilidad o cargado lo para y lo devuelve entero, sin bloqueo ni esquive) y estocada (aire, 0,5 s y un dash de 3 m: pega 1,5 y pasa bloqueo, parry, esquive, contragolpe y el contraataque de las clases). Tierra le gana a aire: si la estocada llega mientras carga, el golpe cargado sale primero y lastima (`carga-primero`). Espera de 6 s cada una. El golpe sale del arma: el cargado del más pesado, la estocada del más rápido.
- **Orden** (`ORDEN_BASICAS`): la propia, la del elemento al que le gana y la del que le gana a él. Tierra: cargar, estocada, contragolpe. Agua: contragolpe, cargar, estocada. Aire: estocada, contragolpe, cargar. Llegan con la maestría de nacimiento, +1 y +2: tierra y aire en 1, 2 y 3; agua (que nace con 2) en 2, 3 y 4, para que todos arranquen con una sola. Los graduados las tienen todas.
- **Desviar y esquivar** ya no se aprenden con maestría ni dependen del elemento: los sabe cualquiera desde el primer día. Esto reemplaza el arranque con desviar/esquivar por elemento de la entrada de abajo.
- **El aviso** (`intencionDe`, en la foto como `intencion`): mientras carga o hace la estocada, o durante el contragolpe, el gladiador lleva un círculo del color de su elemento. El que pelea solo lo lee con una chance que sube con la maestría (`lecturaDe`: 20% con maestría 1, 87% con 10) y contesta con la que le gana si la tiene lista; sin respuesta, al contragolpe no le pega. A mano, eso lo hace el dueño; solo el "no pegarle al contragolpe" lo sigue haciendo el gladiador.
- **Pantalla:** el círculo reemplaza al rombo del golpe especial cuando es una básica (`web/vista.js`, `web/estilo.css`); las básicas van primero en los botones (1 a 3), con una franja de su color, y la que le gana a lo que avisa el rival se pinta de oro. Nuevos relatos: contragolpe, golpe cargado que sale primero, estocada que pasa el contragolpe. El Oficio y la pestaña Bestias explican el triángulo.
- **Arreglos que salieron al medir:** la finta deja al rival 0,42 s a contrapié y no lo que le quedaba de otra cosa, y recién salido de un freno ni la finta ni un roce lo dejan duro (podía quedar 1,6 s sin actuar). Los golpes especiales automáticos no se tiran al contragolpe.
- **Medido:** novatos recién llegados, tierra le gana a aire 59, aire a agua 63 y agua a tierra 64 (`herramientas/simulacion/novatos.mjs`, que ahora prueba números de las básicas con `BASICAS=`). Por categoría (`simular.mjs 8000`): todas las bestias entre 45 y 55 (avispa avanzada 44,6), elemento favorable 57 a 61, peleas de 21 a 29 s. A mano y atento (lee ocho de cada diez avisos) gana 59 contra el automático; el que toma el mando y no toca nada, 33. Tribuna a pleno: 59 en `npm run balance`.
- **Pruebas que se aflojaron un poco** (las básicas cambian el ritmo): la roca muestra su jugada en 15 de cada 100 peleas (antes 20), los golpes especiales salen en buen momento 7 de cada 10 (antes 7,5), el veloz esquiva 1,7 veces lo del demoledor (antes 1,8) y sin agilidad ni maestría hay 3,5 veces menos esquives y parries (antes 4).
- Sin ver en navegador.

### Mejoras de la primera prueba de Aibel. VERSION 18 (31/12, su mensaje del timeline con 4 capturas)
- **Pelea:** todos los controles abajo a la izquierda (tribuna con el juez arriba, quién decide, esquivar y habilidades; `web/estilo.css`). La tribuna no gasta influencia: cada acción tiene su espera por bando (alentar y abuchear 12 s, consejo 30, silla 40) y el botón muestra los segundos. Se fue `presupuestoPublico`, `g.publico` y el contador "Tribuna: N". Medido: con la tribuna a pleno gana 56 de cada 100 (antes 57; el test sigue en menos de 59).
- **Juez:** en la práctica no había (se creaba sin juez). Ahora la práctica tiene al Caracol, con su palco más grande (76 px), y si te ve la silla avisa que en una pelea de verdad es amarilla.
- **Pasos:** caminaban temblando y patinando porque la velocidad salía cuadro a cuadro (las fotos llegan a saltos) y las piernas iban al doble de lo que avanzaban. Ahora la velocidad se suaviza y el paso avanza según lo que recorre (una zancada cada medio ciclo); quieto, termina el paso con los pies juntos; de costado abre y junta (`web/bestias.js`, `mover`). Sin ver en navegador.
- **Nombres:** romanos y cortos (`NOMBRES` en `servidor/reglas.js`), sin "el Zurdo" ni "de Cartago" (los apodos quedan para los entrenadores). Al llegar cada gladiador, la pantalla de Pelea pregunta si le dejás el nombre o le ponés otro (acción `nombrar`, columna `bautizado`); en la ficha se puede cambiar. Los que ya estaban pierden el apodo al arrancar el servidor.
- **Mote:** al vencer a un jefe, cada gladiador del ludus que todavía no tiene mote recibe uno según cómo peleó (`moteDe`: redes → el Inmovilizador, bloqueos → el Inamovible, esquives → el Escurridizo, parries → el Desviador, contras → el Que Devuelve, fintas → el Embaucador, entradas → el Rayo, habilidades → el Mañoso, en pie con heridas → el Indomable; si nada se despega, el Cazatiburones/Cazaosos/Cazaáguilas). Queda en el nombre, sale en Cuentas y la pantalla de Pelea muestra el cartel una vez. `comoQuedoJefe` ahora pasa los `datos` de cada uno.
- **A quién mandás:** la carta propia muestra el nombre arriba, a la izquierda la clase y lo que tiene puesto, y abajo el dibujo del elemento y las cuatro stats (`cartaMia` en `web/app.js`). Sin ver en navegador.
- **Arranque fijo:** todos los novatos nacen con 1 en todo y un punto más en lo de su elemento (`NACE`): tierra fuerza, aire agilidad, agua resistencia y maestría. Tierra nace desviando, aire esquivando y agua con las dos (`nace` del novato en `comun/clases.js`). Para que el de aire no arranque perdido, su novato esquiva mejor (mod esquive 1 y dash −0,5). Medido con `herramientas/simulacion/novatos.mjs`: tierra le gana a aire 63, aire a agua 55, agua a tierra 61.
- **Puerta de reclutas:** ya no da puntos extra ni maestría (todos nacen igual). Da más voluntarios por semana y, desde el nivel 3, la mitad trae el arma de un animal. Prima fija: 80, y 160 con arma.
- **Sin energía:** entrenar y pelear no cansan; `energia` queda en 100 para todos. El ritmo suave y Descansar se fueron; el fuerte rinde 50% más y una de cada diez noches lastima (un día). Los sucesos que costaban energía ahora cuestan moral o plata.
- **Menú:** la pestaña Ludus (Obras, Puerta, Entrenadores, Armería, Cuentas) se escondía hasta la primera pelea de verdad; ahora está siempre.
- Por decidir con Aibel: qué más da la Puerta de reclutas, y si el fuerte tiene que seguir lastimando.

### Red y escudo según lo comprado. VERSION 17 (31/12, decidido por Aibel: "cuenta lo comprado")
- **Red:** la tira cualquiera que tenga una red puesta (con tridente), sea pulpo o no; el pulpo sin red no la tira. Sin red de clase usa la del pulpo (espera 21 s, enreda 1,35). En la ficha, la habilidad Red dice "Necesita una red puesta" si no la tiene.
- **Escudo:** con arma de una mano, sin escudo se cubre con el arma (absorbe 0,16); el escudo chico suma 0,16 y el grande 0,62 (el tatú con scutum queda como antes, 0,78). Sin escudo no hay empujón. Las armas a dos manos y el tridente se cubren como su clase; el novato no baja de lo suyo (0,3).
- Sin equipo en la ficha (jefes, fichas viejas) pelea como su clase. `comun/combate.js` (`otraManoDe`), `web/vista.js` (nombre de la red para cualquier clase).
- **Medido** (`herramientas/equipo.js`, que ahora pasa el equipo al motor; 300 peleas por clase): con el arma 1 entre sí, el pulpo sin red baja de 50% a 43% y el tatú sin escudo sube de 44% a 47%; con todo al 3 no cambia nada (48,2% de promedio). Al pulpo recién graduado le conviene comprar la red (300).

### Última pasada antes de juntar (31/12)
- **Tribuna:** el dueño que no mandó a nadie mira como cualquiera: no maneja la tribuna del suplente ni frena a los que lo alientan.
- **Evento:** si el organizador no manda a nadie, no cobra la taquilla.
- **Minijuego:** el ritmo demasiado exacto cuenta como 12 milésimas de error, no como cero (un buen jugador podía sacar 0).
- **Graduarse:** el aviso dice qué pieza se vende por la mitad cuando el arma nueva no la deja usar.
- **Invitados de antes:** al arrancar, sus sesiones se acortan a 2 días, como dice la pantalla.
- **Contraste:** el −N del equipo va en un rojo más oscuro (6,5:1 sobre el hueso).

### Once arreglos de la revisión (31/12, pedido de Aibel: "arreglá todo")
- **Invitados:** 3 por hora por IP y 300 por día en total (`servidor/web.js`), y la sesión de invitado dura 2 días sin entrar (antes 30); los textos lo dicen. Las sesiones van con el reloj del juego (`juego.ahora`), que es el que las borra al cerrar el día.
- **Tribuna:** si el dueño de un ludus está mirando, solo él gasta su influencia; nadie alienta al jefe.
- **Final de los duelos:** el que viene lastimado trae sus heridas y pelea con sus niveles, sin la secuela del mismo día (antes las pagaba dos veces). Si ya venía herido de antes, en la final pierde esa secuela: es lo que se resignó para no guardar la del inicio del día.
- **Minijuego:** el servidor saca lo que una mano no hace: en fuerza, más de 12 toques por segundo; en el tambor, pegarle a todo con menos de 12 milésimas de error (`deMano`). No cierra la trampa, la frena.
- **Amarilla:** queda escrita al lado de la tribuna ("· amarilla"), también al volver a entrar.
- **Despedir:** el equipo se vende por la mitad, como al sacarlo; el aviso lo dice.
- **Bots:** al cerrar cada día, los graduados de la computadora llevan `equipoPara` su maestría (antes, en bases viejas, quedaban con la espada de hierro).
- **Contraste:** el +N del equipo sobre la fila elegida (oro) va en tinta.
- **Monitor:** la clave se usa una vez y se cambia por una galleta; la dirección queda sin clave. Mirar en vivo: 3 conexiones por pelea y por IP.
- **CAMBIOS.md:** lo viejo de "Hecho" pasó a `docs/historial.md`. Pesaba 45 KB; ahora 17.

### Íconos del equipo nuevo
- Aibel generó en Gemini una hoja de 12 dibujos (dos espadas, espadón, mandoble, lanza, tridente, pinza, escudo redondo, scutum, red, túnica, túnica con hombreras y media coraza) con la hoja del paquete como modelo. Se recortaron, se sacó el fondo magenta y se bajaron a 96 px.
- Los niveles salen de recolorear el metal: el dibujo tal cual es hierro (o madera, o cáñamo), el bronce es cobrizo y el Nórico celeste, como las espadas. El mandoble de hierro es el espadón; los de bronce y Nórico, el mandoble grande.
- Las túnicas se tiñen del color de su rama: tierra naranja, agua celeste, aire blanca.
- **Acabado por nivel (pedido de Aibel):** todo lo de nivel 1 tiene manchas de suciedad y está un poco más apagado; todo lo de nivel 3 tiene dos destellos, más luz y un aura dorada. Vale también para la espada de hierro y la de Nórico. Script: `acabado-niveles.py` en `gladiadores-aspecto/` (parte de los íconos limpios).
- 33 íconos nuevos; se fue el `PROVISORIO` de `web/iconos.js` y los dibujos que ya no usa nadie (espada liviana suelta, acolchada, malla, segmentada, cuero de gladiador). El script que los arma (`cortar-equipo.py`) y la hoja de muestra (`iconos-equipo.png`) quedan en `gladiadores-aspecto/` de la carpeta del proyecto.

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

Lo anterior está en [docs/historial.md](docs/historial.md).
