# Gladiadores

- Antes de modificar algo: leer `CAMBIOS.md` (en curso, decidido). Si otro está tocando esos archivos, avisar al usuario.
- Al terminar: agregar entrada en `CAMBIOS.md`.
- `comun/combate.js` es determinista: sin `Math.random`, `Date`, `Math.sin/cos/atan2/hypot`. Cambio en `comun/` → subir `VERSION`, correr `npm test` y `npm run balance`.
- El servidor manda. Nunca enviar al navegador la semilla ni el final de una pelea en vivo.
- Textos del juego en español rioplatense. Código y nombres en español.
- Interfaz: seguir `DESIGN.md`.
- Mapa de archivos y reglas del juego: `README.md`.
