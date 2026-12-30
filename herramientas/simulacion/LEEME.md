# Simulador de peleas por categoría

Con el motor real de `comun/`:

```
node herramientas/simulacion/simular.mjs 40000 4000
```

El primer número son las peleas por categoría (novato, intermedio, avanzado, experto) y el segundo, las de cada habilidad nueva contra la de siempre. Objetivo: cada bestia entre 46 y 54, y el elemento favorable cerca de 60.

- `CATS=experto,avanzado`: solo esas categorías.
- `AJUSTES=archivo.json`: prueba números sin tocar el juego. El formato está arriba de todo en `simular.mjs`.
- `JSON=1`: imprime todo como JSON.

## Clases libres y jefes

- `node herramientas/simulacion/jefes.mjs 1200 6,8,10`: cuántas de cada 100 ganan dos gladiadores de ese nivel contra cada jefe. `AJ='{"oso":{"aguante":6}}'` y `CJ='{"devuelve":0.5}'` prueban números sin tocar el juego.
- `node herramientas/simulacion/cruces.mjs 1200`: cada especie con cada arma contra las bestias de siempre.
- `node herramientas/simulacion/dominio.mjs 2000 5`: dominio 5 contra 0, y cuántas veces se usa cada habilidad por pelea.

## Lo anterior, como registro

El resto de los archivos midió el diseño antes de implementarlo, sobre una copia de `comun/` parchada. Los parches buscan texto exacto del commit 47a43b1: **con el código actual no andan**. Para repetirlo hay que sacar `comun/` de ese commit.

```
mkdir -p /tmp/sim && git archive 47a43b1 comun | tar -x -C /tmp/sim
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
