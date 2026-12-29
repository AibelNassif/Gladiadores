# Gladiadores

Juego manager multijugador: administrás un ludus, entrenás gladiadores voluntarios y mirás sus peleas todas las noches a la misma hora.

**Antes de tocar algo, leé [CAMBIOS.md](CAMBIOS.md).**

## Correrlo

Hace falta Node 22.13 o más nuevo.

```
npm install
npm start          # http://localhost:3000
```

- `http://localhost:3000/laboratorio`: peleas al instante entre dos clases, con las stats que quieras. Es lo más cómodo para probar cambios de combate.
- `npm test`: tests. `npm run balance`: tabla de quién le gana a quién. Correr los dos después de tocar `comun/`.

| Variable | Por defecto | Qué es |
|---|---|---|
| `HORA` | `21:00` | Hora de las peleas. Para probar en vivo, poné dentro de un par de minutos y borrá `datos/`. |
| `ZONA` | `America/Argentina/Buenos_Aires` | Zona horaria del juego |
| `PUERTO` | `3000` | |
| `DATOS` | `datos` | Carpeta de la base (SQLite) |
| `HTTPS` | | `1` si está detrás de HTTPS: marca la cookie como segura |

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `comun/clases.js` | Clases, golpes, habilidades, tácticas. Solo números y textos |
| `comun/combate.js` | Reglas de la pelea. Corre en el servidor, en el laboratorio y en las repeticiones |
| `servidor/reglas.js` | Economía, entrenamiento, generación de gladiadores |
| `servidor/juego.js` | Base de datos, liga, Coliseo, mercado, cierre del día, peleas en vivo |
| `servidor/web.js` | HTTP, sesiones, API |
| `web/arena3d.js` | Escena 3D: poses, efectos, cámara |
| `web/vista.js` | Marcador, carteles, relato, sonido, botones de la tribuna |
| `web/app.js` | Pantallas del ludus |
| `web/fig-*.webp` | Figuras de los afiches. Se regeneran con `herramientas/figuras.cjs` si cambian los modelos |

Para compartir una pelea: `/pelea/ID`, sirve antes, durante y después, sin cuenta. El servidor tiene que estar publicado para que otros lo abran.

El aspecto visual está explicado en [DESIGN.md](DESIGN.md).

## Cómo funciona una pelea

No hay barra de vida. Cada gladiador tiene **guardia**, que baja al bloquear o recibir roces y se recupera al separarse. Un golpe solo lastima si agarra al rival **vendido**: guardia rota, parry, finta, esquive, red, gancho o derribo.

Cada uno **aguanta distinto**: entre dos y seis heridas, según la clase y la resistencia. Un golpe leve quita una, uno grave dos y uno brutal tres; depende del arma y de la fuerza. También se gana por nocaut. Sin agilidad casi no hay esquives, y sin maestría casi no hay parry.

**Stats:** fuerza, agilidad, resistencia y maestría. Las tres primeras suben entrenando y definen el **estilo**, si una le saca al menos 7 puntos al promedio de las otras dos:

| Estilo | Stat | Jugada propia |
|---|---|---|
| Demoledor | Fuerza | Atraviesa el escudo, sacude y puede definir de una |
| Veloz | Agilidad | Entra con dash por el costado y pega antes de que se cubran |
| Roca | Resistencia | No retrocede con un roce: contesta en el mismo cruce |
| Técnico | Cuerpo parejo y maestría 40 | Su parry puede desarmar |

**Maestría:** hay una por clase, y es la stat que más pesa. Sube poco entrenando y mucho peleando, sobre todo en el Coliseo. Destraba habilidades y pasivas con 10, 25, 50 y 75. La que se tiene en otra clase sirve para enfrentarla: se cae en menos fintas y se anticipan golpes repetidos.

**Tácticas:** ir al frente le gana a moverse, moverse le gana a esperar y esperar le gana a ir al frente. Además, cada clase tiene una táctica que la complica (`conviene`) y otra que le hace el juego (`evitar`).

**Habilidades:** el dueño puede tocarlas en vivo ("Decido yo") o dejar que el gladiador decida. El contraataque frena cualquier golpe y lo devuelve; clavado justo, la herida es grave; apurado, deja expuesto. Una finta lo hace gastar.

La pelea alterna estudio, cruce y pausa, y dura unos 25 segundos y 70 como máximo. Con la presentación y la votación, siempre menos de 2 minutos.

## Semana

- Lunes a viernes: liga, divisiones de seis, todos contra todos. El lunes siguiente sube el primero y baja el último.
- Viernes: invitaciones al Coliseo según la fama. Sábado y domingo se pelea ahí. Hay que aceptar, y es el único lugar donde un gladiador puede morir.
- Los lugares sin jugador los ocupan ludus de la computadora. Quien se registra toma el lugar de uno.
