# Recorta las dos hojas de Gemini de la interfaz (íconos y marcos, fondo magenta) y saca los archivos del juego.
# Uso: python3 herramientas/hojas-interfaz.py CARPETA   (con iconos.png e iconos2.png, de 4 x 4, y marcos.png, de 3 x 4)
# Íconos: web/icono-<id>.webp de 96 px (los reemplaza). Marcos: web/ui-<id>.webp, para border-image (ver app.css, "Madera y hierro").
import sys
import numpy as np
from PIL import Image, ImageFilter

D = sys.argv[1].rstrip('/') + '/'
WEB = 'web/'

def sin_magenta(im):
    """Alfa suave según cuánto se parece al magenta, y saca el tinte magenta del borde."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                       # magenta puro: ~255; objetos: <= 40
    alfa = np.clip((170 - m) / 110, 0, 1)
    tinte = np.clip(m, 0, None) * (1 - alfa * 0.6)
    r2, b2 = r - tinte * 0.85, b - tinte * 0.85
    out = np.dstack([np.clip(r2, 0, 255), g, np.clip(b2, 0, 255), alfa * 255]).astype(np.uint8)
    o = Image.fromarray(out, 'RGBA')
    # Un pelo de erosión en el alfa: se lleva el halo rosado del borde
    al = o.getchannel('A').filter(ImageFilter.MinFilter(3))
    o.putalpha(al)
    return o

def celdas(im, cols, filas):
    w, h = im.size
    for f in range(filas):
        for c in range(cols):
            yield im.crop((c * w // cols, f * h // filas, (c + 1) * w // cols, (f + 1) * h // filas))

def justo(o, margen=0.04):
    """Recorta al objeto y deja un margen parejo, en un cuadro (íconos) o tal cual (marcos)."""
    x0, y0, x1, y1 = o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return o.crop((x0, y0, x1, y1))

def cuadrado(o, lado=96, aire=0.06):
    w, h = o.size; s = max(w, h); p = int(s * aire)
    c = Image.new('RGBA', (s + 2 * p, s + 2 * p))
    c.paste(o, ((s - w) // 2 + p, (s - h) // 2 + p))
    return c.resize((lado, lado), Image.LANCZOS)

ICONOS = ['moneda', 'fama', 'liga', 'pelea', 'entrenar', 'ludus', 'bestias', 'armeria',
          'fuerza', 'agilidad', 'resistencia', 'maestria', 'herido', 'agua', 'tierra', 'aire']
hoja = Image.open(D + 'iconos.png')
for nombre, celda in zip(ICONOS, celdas(hoja, 4, 4)):
    o = cuadrado(justo(sin_magenta(celda)))
    o.save(WEB + f'icono-{nombre}.webp', quality=90, method=6)
    if nombre == 'agua': o.save(WEB + 'icono-gota.webp', quality=90, method=6)
    if nombre == 'tierra': o.save(WEB + 'icono-montana.webp', quality=90, method=6)

# Segunda hoja (2 de enero de 2027): los íconos de solapas y tácticas que seguían con el estilo viejo
ICONOS2 = ['obras', 'puerta', 'entrenadores', 'cuentas', 'tabla', 'fechas', 'coliseo', 'entrenamiento',
           'habilidades', 'ficha', 'mirar', 'salir', 'tambor', 'frente', 'esperar', 'enganar']
import os
if os.path.exists(D + 'iconos2.png'):
    hoja = Image.open(D + 'iconos2.png')
    for nombre, celda in zip(ICONOS2, celdas(hoja, 4, 4)):
        cuadrado(justo(sin_magenta(celda))).save(WEB + f'icono-{nombre}.webp', quality=90, method=6)

# Marcos: ancho al que quedan en el juego (se estiran con border-image, así que alcanza con poco)
MARCOS = [('panel', 420), ('pergamino', 420), ('placa-roja', 300), ('placa', 300), ('placa-oro', 300), ('retrato', 200),
          ('canal', 300), ('banderin', 150), ('cartel', 220), ('viga', 300), ('aro', 140), ('esquina', 120)]
hoja = Image.open(D + 'marcos.png')
for (nombre, ancho), celda in zip(MARCOS, celdas(hoja, 3, 4)):
    o = justo(sin_magenta(celda))
    o = o.resize((ancho, round(o.height * ancho / o.width)), Image.LANCZOS)
    o.save(WEB + f'ui-{nombre}.webp', quality=88, method=6)
    print(nombre, o.size)
