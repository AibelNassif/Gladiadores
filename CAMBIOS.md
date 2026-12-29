# Cambios

Leer antes de tocar algo. Lo más nuevo va arriba.

**Cómo usarlo**
1. `git pull` y leer lo nuevo de acá.
2. Anotarse en "En curso", con los archivos que se van a tocar, y subirlo enseguida.
3. Trabajar en una rama propia.
4. Al terminar, borrar la línea de "En curso" y agregar una entrada en "Hecho": qué cambió, por qué y qué tiene que saber el otro.

## En curso

_Nadie._

## Decidido

- Gladiadores voluntarios contratados. No se compran personas.
- Liga, más invitaciones a eventos por fama.
- Multijugador desde el inicio. El servidor decide todo; el navegador solo dibuja.
- Peleas diarias a hora fija, de 2 minutos como máximo. Sábados y domingos, Coliseo.
- Los gladiadores pelean solos. El público inclina poco: hay un test que lo controla.
- Pocos golpes decisivos, sin barra de vida.

## Por decidir

- ¿Está bien que se pueda morir en el Coliseo? Hoy es entre 1% y 25%, según fama y votos.
- Hora de las peleas: hoy 21:00 de Buenos Aires.
- Dónde se publica el servidor. Necesita un proceso siempre encendido y disco para la base. Detrás de un proxy hay que ajustar el límite de intentos de `servidor/web.js`: hoy cuenta por IP y todos compartirían la del proxy.
- Qué hacer con el veredicto del consejo: [docs/consejo.md](docs/consejo.md).

## Hecho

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
