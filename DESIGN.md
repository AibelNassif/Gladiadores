# Diseño

**Idea:** novatos con casco que se convierten en seis bestias de juguete, pintadas y con tinta alrededor, en una arena de oro bajo una noche de luna. La interfaz parece parte de la misma pintura que el ludus: madera, hierro y pergamino a la luz de la antorcha, a lo Darkest Dungeon pero romano (1 de enero de 2027, pedido de Aibel).

## Reglas
- **Los personajes mandan.** Cada pantalla se apoya en las bestias, no en íconos ni en adornos. Siempre salen de los modelos 3D: el retrato propio de cada gladiador (`fig` con su `aspecto`) o, para hablar de la clase, `web/bestia-*.webp`.
- **Rojo contra azul.** El primer ludus o gladiador es rojo y el segundo azul: en la cartelera, el marcador, la ropa y la tribuna. No invertirlos.
- **Tinta.** Los contornos son casi negros y gruesos. Los marcos son objetos del mundo: madera, hierro con remaches y filete de bronce. Esquinas apenas redondeadas (`--r`, 7 px), como madera gastada. Sin vidrios ni sombras de colores.
- **Lo que se lee va liso.** El pergamino, la arena y los paneles donde hay texto no llevan grano ni manchas: solo un degradé suave. La textura queda para marcos, botones y fondos sin texto (pedido de Aibel, 1 de enero de 2027). Texto claro sobre madera, oscuro sobre pergamino y arena; el texto suave sobre papel es marrón (`#6b5640`), nunca lila.
- **Nada de plenos lisos en los marcos.** Los fondos sin texto llevan textura pintada (`web/textura-*.webp`: grano, manchas, veta) y un degradé de luz desde arriba. Los marcos grandes (panel, botón principal, placa, retrato) son piezas pintadas en Gemini (`web/ui-*.webp`, de `herramientas/hojas-interfaz.py`) estiradas con `border-image`, para que no se deformen.
- **Tres superficies:** tabla oscura para el fondo y los paneles, arena para lo que se decide hoy, pergamino para lo que se lee (fichas, tablas, formularios).
- **Oro viejo** para lo propio, lo elegido y lo que conviene tocar ya. **Rojo sangre en botones** solo para la acción principal.
- **Un dibujo por ambiente:** gota, montaña y pluma (`web/icono-agua|tierra|aire.webp`). Van siempre al lado del nombre de la bestia. Los íconos de estado están en `web/pista.js` (`iconoEstado`).
- **Menos texto, más dibujo.** Menú, solapas, stats, plata, fama, equipo y botones de compra van con su dibujo de `web/iconos.js` (`ic`). Son ilustraciones pintadas, con volumen y contorno oscuro grueso. Los de todos los días (plata, fama, liga, pelea, entrenar, ludus, bestias, armería, las cuatro stats, herido y los tres ambientes) están repintados en Gemini con la misma tinta que el ludus, más sobrios; los demás siguen el paquete "Ancient Rome Icons" (`web/icono-*.webp`, 96 px; su licencia deja usarlos y modificarlos en juegos, sin atribución, pero no revenderlos sueltos). Los que el paquete gratis no trae se generan en Gemini con la hoja del paquete como modelo, sobre fondo magenta liso, y se recortan. Las variantes de equipo salen de recolorear el metal. Todo ícono nuevo, igual. Ni emojis ni SVG dibujados a mano.
- **El nombre nunca se pierde.** Todo dibujo que se toca lleva `aria-label` y su cuadrito (`data-pista`). La solapa y el banderín elegidos muestran además su nombre. Los avisos y los motivos ("te faltan 150") siguen escritos.
- **El menú son banderines** colgados de la baranda dorada, como los de la arena: violeta, y el elegido en oro y más largo. Arriba en computadora, abajo en celular vertical.
- **Fondos del escenario, no colores lisos:** la arena rastrillada en círculos donde se decide la pelea y los tablones de la tribuna en las hojas. Son gradientes de CSS: no pesan.
- **Stats en filas finas:** el dibujo en un cuadrado de su color (fuerza naranja, agilidad celeste, resistencia rojo, maestría verde), diez tramos y el número. Lo entrenado va en tinta y lo que suma el equipo en oro.
- **Niveles del 1 al 10** en diez tramos rectos. Las obras, igual, con los tramos que tengan.
- **El ludus es la pantalla principal**, como el pueblo de Darkest Dungeon: se ve de lejos, acostado, con un edificio por cada cosa que se hace o se mejora (`web/ludus.js`). Tocar un edificio abre su panel encima del ludus, saliendo de donde se tocó; se cierra con la X o Esc. Los gladiadores van siempre a la derecha y abajo una barra con plata, fama, "Preparar la pelea" (con la cuenta regresiva) y Liga. Lo que no está construido se ve como lote con escombros; al construirlo, aparece. En celular parado, pide girarlo (1 de enero de 2027, pedido de Aibel).
- **El ludus es una sola escena pintada**, con contorno de tinta grueso, de noche, a lo Darkest Dungeon (hecha con Gemini). Cada mejora que se ve es una capa recortada de otra versión de la misma pintura, así nunca cambia el dibujo. Cada edificio lleva un cartelito con su nombre y sus niveles, del mismo tamaño en cualquier pantalla. No se mezclan edificios en 3D ni dibujos planos encima.
- **Nada se desliza.** Cada pantalla entra entera. Lo que no entra pasa de página con botones, rueda o dedo; nunca con barra de desplazamiento. En un panel, los botones para pasar van en su encabezado, entre el título y la X, y no tapan nada (2 de enero de 2027). Probar en 360×640, 390×700, 844×390, 1280×720 y 1920×1080.
- **Al entrar al ludus:** primero qué pasó, en pantalla propia, y después qué se decide hoy.
- **Marcador fino arriba, como los juegos de pelea de celular:** nombre chico, la vida en tramos (una por herida que aguanta) y el aguante debajo; las dos barras se achican hacia el reloj, en el medio. Rojo y azul, en el borde de la vida.
- **Habilidades redondas, chicas y casi transparentes** abajo a la derecha; a la izquierda, esquivar (redondo), la silla con el palco y quién decide. Es la única excepción a las esquinas rectas: lo pidió Aibel con sus referencias.
- **En la pelea, la arena primero.** Llena la pantalla. Arriba se lee (marcador y reloj); abajo a la izquierda se toca todo (pedido de Aibel): el palco con la silla, quién decide, esquivar y las habilidades. Alentar, gritar consejo y abuchear no tienen botón (1 de enero de 2027). Los botones de la pelea son fichas chicas y oscuras que dejan ver la arena: que se vea lo que pasa, no los botones. Lo de la tribuna no gasta nada: cada botón muestra su espera. El resto de la arena queda libre.
- **Celular acostado con la barra del navegador: 300 px de alto.** Todo tiene que entrar ahí, la pelea sobre todo: arriba el marcador en una sola franja, el menú arriba a la derecha y, abajo a la izquierda, tres filas: quién decide, la tribuna con el palco, y esquivar con las habilidades. Probar también 640×300 y 740×300.
- **Pantalla completa en el celular.** Se pide con el primer toque (pantalla.js) y se apaga desde el menú de la pelea. Con el manifiesto (`web/juego.webmanifest`) el juego se instala como app sin barra.
- **Chrome en modo computadora** dibuja a unos 1.100 px y todo queda chiquito: pantalla.js lo nota, agranda con `zoom` (`--z`, clase `escritorio`) y avisa una vez cómo sacarlo.
- **Botones con canto abajo** (`box-shadow` interno de 4 o 5 px, sin desenfoque): se ven como fichas que se pueden tocar.
- **La carta de A quién mandás va acostada:** retrato a la izquierda; al lado el nombre, lo que tiene puesto y sus stats. Parado, una arriba de la otra; acostado, una al lado de la otra.
- **Botones de 44 px o más** en computadora. En celular, 38 px y textos un escalón más chicos: Aibel los quiere compactos (1 de enero de 2027). La navegación va arriba en computadora y abajo en celular vertical.

## 3D
- Cámara a 45 grados. Arena circular: tiene que haber lugar para esquivar a los costados. Nada de 2D.
- Luz en dos planos: color pleno y sombra violeta, con un rayado de tinta en el borde (`pinta`, en `web/bestias.js`).
- El novato es una persona con casco liso. La cresta dice su elemento: ola, picos o plumas.
- **Cada bestia es única.** Lo animal (cabeza, caparazón, alas, cola, tentáculos) lleva el color y el dibujo de su `aspecto` (`web/aspecto.js`). La ropa es de cuero para todos, sin color de bando (se distinguen por el lado del que salen); el equipo puesto se ve: arma y metal de su nivel, escudo o red, y armadura del color de su rama (tierra, agua o aire). Una de cada 50 sale rara, y pelea igual.
- **Cuadrito de ayuda:** fondo hueso, borde de tinta, título y una o dos líneas, al lado de lo que explica. Lo que hace una habilidad va ahí, no en la pantalla. En celular, durante la pelea, va debajo del marcador.
- **El juez** se ve en su palco, un cuadrito arriba de los botones de la tribuna (en la práctica también: es el Caracol) (`web/juez.js`, dibujado por `Coliseo.dibujarPalco` en el mismo lienzo): de frente te mira y la silla no pasa; de espaldas, pasa. Gira lo que dura su giro de verdad y levanta la tarjeta. No va en la arena porque en celular vertical y con la cámara cerca quedaría afuera de cuadro.
- **El aviso de una básica** es un círculo sobre la cabeza, con el color y el dibujo de su elemento (tierra rojo, agua celeste, aire blanco), como las intenciones de Slay the Spire: dice el tipo, no cuál ni cuándo sale. El botón de la básica que lo para se pinta de oro.
- Los estados que deja el rival van en íconos al pie, con cuenta regresiva. Los propios se ven además en el cuerpo: camuflado queda transparente y sin tinta; con furia, al rojo; con la muralla, agachado detrás del escudo.
- Cada bestia se tiene que reconocer desde arriba y en chico: cabeza grande, silueta propia, un arma clara.
- La arena guarda la pelea: huellas, arrastres y sangre. El sol baja a medida que pasa el tiempo.
- **Liviano en celular.** Todo se arma con `pieza()` y `unir()` junta las del mismo grupo: no agregar mallas sueltas por fuera. Antes de cerrar un cambio en 3D, mirar `?medir`: una pelea de dos tiene que quedar cerca de 135 dibujos por cuadro, y la de cuatro, cerca de 225.

## Tipografía
- **Grenze** (600 y 700): títulos, nombres y números, chicos. Serif grabada, a lo Darkest Dungeon. Nunca en párrafos. Los botones, las solapas y los que pasan de página van en Asap; el único botón en Grenze es "Preparar la pelea".
- **Asap:** todo lo demás. Mínimo 15 px y párrafos de hasta 66 caracteres.
- Sin mayúsculas sostenidas ni rótulos chicos encima de los títulos.

## Colores
| Variable | Valor | Uso |
|---|---|---|
| `--noche` | `#1c1720` | Fondo (de las sombras del ludus) |
| `--tinta` | `#0f0b0e` | Contornos, marcos, texto sobre claro |
| `--violeta` (`--tabla`), `--lila` (`--madera`) | `#2b2127`, `#5a3e30` | Paneles oscuros, botones de madera |
| `--bronce` | `#b5884f` | Filete de adentro de los marcos, remaches |
| `--hueso` | `#ead5a6` | Pergamino: texto sobre oscuro, fichas |
| `--claro` | `#aea8cc` | Texto suave: la luz de la luna, el violeta que queda |
| `--arena` | `#d8b077` | Arena, la apuesta del día |
| `--oro` | `#e3a93b` | Elegido, propio, listo para usar |
| `--sangre`, `--canto` | `#9e2418`, `#5a1109` | Botón principal |
| `--rojo`, `--azul` | `#b8321f`, `#2f5ea8` | Los dos bandos. Como texto sobre claro: `#b3200c`, `#174ab0` |
| `--agua`, `--tierra`, `--aire` | `#38c1d9`, `#ffa04a`, `#fffaf0` | Íconos de ambiente |

## Voz
Rioplatense, corta, de relator: "se come la finta", "quedó vendido". Los botones dicen qué pasa ("Contratar por 530"). Si algo no se puede, se dice por qué ("te faltan 230").
