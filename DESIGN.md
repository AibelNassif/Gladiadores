# Diseño

**Idea:** un afiche callejero de pelea. En Pompeya se pintaban los combates en la pared; en Buenos Aires se pegan afiches de box. Es el mismo objeto: quién contra quién, qué día, a qué hora.

## Reglas
- **Rojo contra azul.** El primer ludus o gladiador es siempre rojo y el segundo azul: en la cartelera, el marcador, la ropa y el muro. No usar esos colores al revés.
- **Amarillo** para lo de hoy y lo propio: próxima pelea, pestaña activa, tu fila en la tabla.
- **Negro** para la pantalla de pelea, que se mira de noche. El resto va sobre blanco.
- **Rojo en botones** solo para la acción principal de cada lugar.
- **Bordes rectos y tinta plena.** Sin sombras, degradados, esquinas redondeadas, transparencias ni tarjetas flotantes. Se separa con líneas.
- **Una sola clase de ilustración:** las figuras en trama (`web/fig-*.webp`), en un color más negro. Sin emojis ni íconos genéricos.
- **Números grandes** cuando el dato importa (hora, stats, resultados).

## Tipografía
De Omnibus-Type, fundición de Buenos Aires.
- **Truculenta** 900, angosta: títulos, nombres, números. Nunca en párrafos.
- **Asap**: todo lo demás. Mínimo 13 px, párrafos de hasta 68 caracteres.
- Sin mayúsculas sostenidas ni rótulos chicos encima de los títulos.

## Colores
| Variable | Valor | Uso |
|---|---|---|
| `--amarillo` | `#ffcf1a` | Papel del afiche |
| `--tinta` | `#161311` | Texto, líneas, pantalla de pelea |
| `--rojo` | `#c91d15` | Primer rincón, acción principal. Sobre amarillo: `#b81410` |
| `--azul` | `#17409c` | Segundo rincón, foco del teclado |
| `--gris` | `#5d5852` | Texto secundario |

## Voz
Rioplatense, corta, de relator: "se come la finta", "quedó vendido". Los botones dicen qué pasa ("Contratar por 530"). Si algo no se puede, el botón dice por qué ("te faltan 230").
