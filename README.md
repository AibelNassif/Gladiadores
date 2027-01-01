# Gladiadores

Juego manager multijugador: administrás un ludus, entrenás gladiadores mitad persona y mitad animal y mirás sus peleas todos los días a las 12 y a las 19.

**Antes de tocar algo, leé [CAMBIOS.md](CAMBIOS.md).**

## Correrlo

Hace falta Node 22.13 o más nuevo.

```
npm install
npm start          # http://localhost:3000
```

- `http://localhost:3000/laboratorio`: peleas al instante entre dos bestias o novatos, con los niveles y habilidades que quieras. Es lo más cómodo para probar cambios de combate.
- `npm test`: tests. `npm run balance`: tabla de quién le gana a quién. Correr los dos después de tocar `comun/`. Para el balance por categoría, `node herramientas/simulacion/simular.mjs 40000 4000`.

| Variable | Por defecto | Qué es |
|---|---|---|
| `HORA` | `12:00` | Hora de la pelea de la mañana, 1 contra 1. Para probar en vivo, poné dentro de un par de minutos y borrá `datos/`. |
| `TARDE` | `19:00` | Hora de la pelea de la tarde: duelos con final. Tiene que ser después de `HORA` |
| `JEFE` | `16:00` | Hora del jefe del Coliseo, los sábados |
| `MONITOR_CLAVE` | | Clave del monitor, de 16 caracteres o más: `/monitor?clave=...` muestra los ludus de la computadora y los jugadores, las peleas de hoy y cuánto gana cada clase. Sin clave, esa página no existe |
| `ZONA` | `America/Argentina/Buenos_Aires` | Zona horaria del juego |
| `PUERTO` | `3000` | |
| `DATOS` | `datos` | Carpeta de la base (SQLite) |
| `HTTPS` | | `1` si está detrás de HTTPS: marca la cookie como segura |
| `GOOGLE_CLIENTE`, `GOOGLE_SECRETO` | | Credenciales para entrar con Google. Sin ellas se entra con nombre y clave, que alcanza para probar en tu máquina |
| `DIRECCION` | | Dirección pública del juego, como `https://ejemplo.com`. Hace falta con Google |
| `IP_REAL` | | Encabezado donde el proxy pone la dirección de cada persona (en Fly.io, `Fly-Client-IP`). Sin esto, detrás de un proxy el tope de 20 intentos por minuto se cuenta entre todos. No ponerlo si no hay proxy |

### Entrar con Google

1. En [Google Cloud](https://console.cloud.google.com/auth/clients), crear un proyecto y un cliente OAuth de tipo **Aplicación web**.
2. URI de redirección autorizada: `DIRECCION` seguida de `/entrar/google/vuelta`.
3. Permisos (alcances): solo `openid`. No agregar correo ni perfil.
4. Poner las tres variables en el servidor. El secreto no va nunca al repositorio.

Se guarda un hash del número de cuenta que da Google. Ni nombre, ni correo, ni foto.

### Invitados

Se juega sin cuenta. Al cerrar sesión, o a los 30 días sin entrar, el progreso se borra y el ludus pasa a la computadora. Antes de eso se puede guardar con Google.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `comun/clases.js` | Clases, golpes, habilidades, tácticas. Solo números y textos |
| `comun/jefe.js` | Jefes del Coliseo: sus fichas y la pelea de dos contra uno |
| `comun/combate.js` | Reglas de la pelea. Corre en el servidor, en el laboratorio y en las repeticiones |
| `comun/equipo.js` | Arma de cada clase (tres niveles), escudo o red, y armadura pesada o liviana: qué suma cada pieza y cuánto cuesta |
| `comun/entreno.js` | Minijuegos de entrenamiento: qué toca hoy y qué nota lleva |
| `servidor/reglas.js` | Economía, obras, entrenamiento, voluntarios |
| `servidor/sucesos.js` | Sucesos del día: situaciones, efectos, sorteo |
| `servidor/juego.js` | Base de datos, liga, Coliseo, mercado, cierre del día, peleas en vivo |
| `servidor/web.js` | HTTP, sesiones, API |
| `servidor/google.js` | Ida y vuelta para entrar con Google |
| `web/bestias.js` | Los novatos y las seis bestias en 3D: modelos, tinta, dibujos del pelaje y poses. `unir()` junta piezas para dibujar menos |
| `web/iconos.js` | Los íconos de la interfaz, pintados como las bestias |
| `web/aspecto.js` | El aspecto de cada gladiador: color, dibujo, piel y rarezas, a partir de su número |
| `web/retrato.js` | El retrato propio de cada gladiador, sacado del modelo 3D en el navegador |
| `web/coliseo.js` | Arena circular, tribunas, efectos y cámara a 45 grados. Medidor con `?medir` |
| `web/juez.js` | El juez (caracol o lechuza) que se ve en su palco, al lado de la tribuna |
| `web/vista.js` | Marcador, carteles, relato, sonido, botones de la tribuna y del mando |
| `web/app.js` | Pantallas del ludus: cada una es el panel de un edificio |
| `web/ludus.js` | El ludus visto de lejos: dónde va cada edificio y qué panel abre |
| `web/ludus-fondo.webp`, `web/ludus-*.webp`, `web/ludus-capas.js` | La escena pintada del ludus y una capa por obra y nivel. Se regeneran con `python3 herramientas/ludus-capas.py CARPETA` a partir de las imágenes de Gemini |
| `web/entreno.js` | Dibujo y toques de los minijuegos |
| `web/hojas.js` | Reparte en páginas lo que no entra en la pantalla |
| `web/bestia-*.webp` | Retratos de cada bestia, en rojo y en azul. Se regeneran con `herramientas/figuras.cjs` si cambian los modelos |

Para compartir una pelea: `/pelea/ID`, sirve antes, durante y después, sin cuenta. El servidor tiene que estar publicado para que otros lo abran.

El aspecto visual está explicado en [DESIGN.md](DESIGN.md).

## Las seis bestias

| Ambiente | Le gana a | Bestias |
|---|---|---|
| Agua: estrategas, con mucho aire | Tierra | Pulpo (red y tridente), cangrejo (pinza y espada) |
| Tierra: pesadas y lentas | Aire | Tatú (escudo enorme, mucha vida), toro (espadón a dos manos) |
| Aire: ágiles, aguantan poco | Agua | Halcón (dos espadas), avispa (lanza aguijón) |

El ambiente ayuda pero no decide: gana cerca de 6 de cada 10 en todos los niveles.

**Especie y arma van por separado** (`ESPECIES` y `CLASES` en `comun/clases.js`): cualquier animal puede usar cualquiera de las seis armas. La especie pone velocidad, elemento y una stat de nacimiento; el arma, golpes, aguante y habilidades. Cada habilidad sube su dominio (0 a 5) peleando. Los sábados hay un **jefe** (tiburón, oso o águila) para pelearle con dos gladiadores: [docs/jefes-y-clases-libres.md](docs/jefes-y-clases-libres.md).

## El ludus

- **Un elemento para siempre.** Se elige al registrarse. Se empieza con dos novatos; la tercera cama se construye.
- **Novatos.** Todos nacen igual: 1 en todo y un punto más en lo de su elemento (tierra fuerza, aire agilidad, agua resistencia y maestría). Todos bloquean, desvían y esquivan desde el primer día. Cada uno arranca con la habilidad básica de su elemento y aprende las otras dos con los dos niveles de maestría que siguen (ver Básicas, abajo). Con 4 se gradúan: el dueño elige una de las dos bestias de su elemento y paga el equipo.
- **Nombres.** Cortos y romanos, sin títulos. Al llegar cada uno, el dueño lo deja o le pone otro. El mote se gana venciendo a un jefe del Coliseo, según cómo peleó (`moteDe` en `servidor/reglas.js`).
- **Stats del 1 al 10.** Cada nivel cuesta un 70% más que el anterior. Se guardan en puntos; ver `nivelDe` y `puntosDe`.
- **Entrenar.** Cada noche se practica una stat, con ritmo normal o fuerte. El fuerte rinde 50% más y una de cada diez noches lastima. No hay energía fuera de la pelea: ni entrenar ni pelear cansan. Un minijuego por día suma hasta 30% durante tres noches.
- **Suceso del día.** Pasa algo y se elige entre dos salidas con costo, premio y riesgo a la vista. Vale por hoy.
- **Habilidades.** Con maestría 4, 5, 7 y 9 se elige una de dos. Piden stats y suben de rango solas. Cambiar una cuesta plata y días.
- **Obras.** Un espacio de entrenamiento por stat, más Puerta de reclutas, arena propia, taller, enfermería (viene en nivel 1 y cura sola a los heridos en minutos; cada nivel suma una cama y va más rápido) y casa de entrenadores.
- **Voluntarios.** Cada lunes llega una tanda a la puerta de cada ludus. Los entrenadores sí son de un mercado compartido.
- Del próximo rival se ven todos sus gladiadores, no a cuál manda ni con qué táctica.

El diseño completo está en [docs/diseno-v2.md](docs/diseno-v2.md) y los estados (sangrando, desarmado…), en [docs/estados.md](docs/estados.md).

## Cómo funciona una pelea

La **vida** son las heridas que aguanta cada uno (una barra en tramos arriba de la pantalla). Debajo va el **aguante**: una sola barra, que antes eran guardia y aire. Pegar, esquivar y usar habilidades lo gastan; cubrir un golpe también, pero menos que tirarlo (`CONFIG.aguante`). Se recupera al separarse. Un golpe solo lastima si agarra al rival **vendido**: sin aguante, parry, finta, esquive, red, gancho o derribo. El que aprieta sin parar se cansa y queda expuesto.

**Presentarse es opcional.** Si no mandás a nadie perdés la fecha y fama, y tu rival pelea contra un suplente.

Cada uno **aguanta distinto**: entre dos y seis heridas, según la clase y la resistencia. Un golpe leve quita una, uno grave dos y uno brutal tres; depende del arma y de la fuerza. También se gana por nocaut. Sin agilidad casi no hay esquives, y sin maestría casi no hay parry.

**Stats:** fuerza, agilidad, resistencia y maestría. Las tres primeras suben entrenando y definen el **estilo**, cuando una se despega de las otras dos:

| Estilo | Stat | Jugada propia |
|---|---|---|
| Demoledor | Fuerza | Atraviesa el escudo, sacude y puede definir de una |
| Veloz | Agilidad | Entra con dash por el costado y pega antes de que se cubran |
| Roca | Resistencia | No retrocede con un roce: contesta en el mismo cruce |
| Técnico | Cuerpo parejo y maestría 4 o más | Su parry puede desarmar |

**Maestría:** hay una por clase, y es la stat que más pesa. Sube poco entrenando y mucho peleando, sobre todo en el Coliseo. La que se tiene en otra clase sirve para enfrentarla: se cae en menos fintas y se anticipan golpes repetidos.

**Tácticas:** ir al frente le gana a moverse, moverse le gana a esperar y esperar le gana a ir al frente. Además, cada clase tiene una táctica que la complica (`conviene`) y otra que le hace el juego (`evitar`).

**Tribuna y juez:** quien mira puede alentar, abuchear, gritar un consejo o tirar una silla. No gasta nada: cada acción tiene su espera (12, 30, 12 y 40 segundos, por bando). La silla es trampa: pasa solo si el juez (Caracol en la semana, Lechuza en el Coliseo) está de espaldas. Si te ve, amarilla; la segunda, afuera del estadio.

**A mano:** el dueño puede tomar el mando en vivo ("Lo manejo yo"): saltar a un costado y usar las habilidades. Da una ventaja chica a quien está atento, y tocar al voleo perjudica.

**Básicas (piedra, papel o tijera):** cargar (tierra: un segundo de carga y pega doble), contragolpe (agua: un segundo quieto, para el próximo golpe sin habilidad o cargado y lo devuelve entero) y estocada (aire: medio segundo y un dash que pega una vez y media y pasa cualquier defensa). Cargar le gana a la estocada, la estocada al contragolpe y el contragolpe a cargar. Mientras se prepara, sobre la cabeza sale un círculo del color de su elemento: el rival sabe el tipo, no cuándo sale (como las intenciones de Slay the Spire). El que pelea solo lo lee más seguido cuanto más maestría tiene (`intencion` en `comun/combate.js`). Orden: la propia, la del elemento al que le gana y la del que le gana a él (`BASICAS` en `comun/clases.js`).

**Habilidades:** las toca el dueño o las decide el gladiador, que espera el momento justo: rival vendido, mal parado o con la guardia por romperse. El contraataque frena cualquier golpe y lo devuelve; a mano y clavado justo, la herida es grave; apurado, deja expuesto. Una finta lo hace gastar.

La pelea alterna estudio, cruce y pausa, y dura unos 25 segundos y 70 como máximo. Con la presentación y la votación, siempre menos de 2 minutos.

## Semana

- Lunes a viernes: liga, divisiones de seis, todos contra todos. El lunes siguiente sube el primero y baja el último.
- Con la arena propia en nivel 3 se organiza un evento por semana en casa. Nadie muere.
- La última división es la de novatos.
- Viernes: invitaciones al Coliseo según la fama. Sábado y domingo se pelea ahí. Hay que aceptar, y es el único lugar donde un gladiador puede morir.
- Los lugares sin jugador los ocupan ludus de la computadora. Quien se registra toma el lugar de uno.
