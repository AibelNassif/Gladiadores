# Simulador de peleas por categoría

Mide el diseño de `docs/diseno-v2.md` con el motor de `comun/` sin tocarlo: trabaja sobre una copia.
Los parches buscan texto exacto del commit 47a43b1. Cuando el juego implemente el diseño, dejan de aplicar y hay que medir con el motor real.

```
rm -rf /tmp/sim && mkdir -p /tmp/sim && cp -r comun /tmp/sim/
node herramientas/simulacion/parchar.mjs /tmp/sim      # novatos y requisitos de stats del 1 al 10
node herramientas/simulacion/parchar2.mjs /tmp/sim     # las 24 habilidades nuevas y la elección por nivel
AJUSTES=herramientas/simulacion/ajustes-clases.json node herramientas/simulacion/simular4.mjs /tmp/sim 20000
```

La ruta de la copia tiene que ser absoluta.

- `simular4.mjs SIM N`: N peleas por categoría (novato, intermedio, avanzado, experto), siempre del mismo nivel, y la prueba espejo de cada habilidad nueva. Imprime JSON.
  Variables: `AJUSTES` (JSON con cambios a clases y habilidades), `CATS=experto,avanzado` (solo esas), `AMB=0.1` (peso de elemento fijo; si no, usa el de cada nivel), `NOESPEJO=1`, `ESPEJO_M=2000`.
- `espejo1.mjs SIM clase nivel ajustes.json M`: un solo par, por ejemplo `tatu 9`. Dice cuántas de cada 100 gana la habilidad nueva.
- `afinar.mjs SIM ajustes.json`: busca para cada habilidad nueva el factor que la deja cerca de 50 contra la de siempre. Escribe `afinado.json`.
- `ajustes-clases.json`: el ajuste de la sección 8 del diseño.

Escala: cada nivel del 1 al 10 vale `15 + (nivel - 1) * 75 / 9` en el motor.
