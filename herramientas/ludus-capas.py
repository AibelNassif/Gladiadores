# Arma la escena pintada del ludus (web/ludus-fondo.webp y una capa por obra y nivel) a partir de las imágenes de Gemini.
# Uso: python3 herramientas/ludus-capas.py CARPETA_CON_LAS_IMAGENES [--prueba SALIDA.jpg]
# Todas las imágenes son la misma escena de 2576 x 1104. El fondo es la de los lotes vacíos; cada capa es lo que cambia
# una imagen contra otra, dentro de una zona, con el borde suavizado. Las coordenadas de web/ludus-capas.js son de 2576 x 1104.
import sys, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageChops

ANCHO, ALTO = 2576, 1104
ESCALA = 0.75  # las imágenes van al juego a 1932 x 828: alcanza para un celular acostado con pantalla densa
D = sys.argv[1].rstrip('/') + '/'
IMG = {k: Image.open(D + f).convert('RGB') for k, f in {
    'lotes': '0-lotes-carteles.jpg', 'completo': '0-completo-carteles.jpg', 'precaria': '1-puerta-precaria.jpg',
    'imponente': '2-puerta-imponente.jpg', 'enf2': '3-enfermeria-2.jpg', 'enf3': '4-enfermeria-3.jpg',
    'arena3': '5-arena-sin-toldo.jpg', 'arena2': '6-arena-2.jpg', 'arena1': '7-arena-1.jpg',
    'patio1': '8-patio-bajo.jpg', 'patio5': '9-patio-max.jpg'}.items()}
BLUR = {k: np.asarray(v.filter(ImageFilter.GaussianBlur(3))).astype(np.int16) for k, v in IMG.items()}

def vacia(): return np.zeros((ALTO, ANCHO), bool)
def caja(x0, y0, x1, y1): m = vacia(); m[y0:y1, x0:x1] = True; return m
def poligono(pts): im = Image.new('L', (ANCHO, ALTO), 0); ImageDraw.Draw(im).polygon(pts, fill=255); return np.asarray(im) > 0
def cambia(a, b, umbral=80): return np.abs(BLUR[a] - BLUR[b]).sum(2) > umbral

def limpiar(m, cierre=11):
    # Cierra huecos chicos, rellena los agujeros y saca las motas sueltas. Trabaja solo alrededor de la zona, por velocidad.
    ys, xs = np.where(m)
    if not len(xs): return m
    x0, y0, x1, y1 = max(0, xs.min() - 30), max(0, ys.min() - 30), min(ANCHO, xs.max() + 31), min(ALTO, ys.max() + 31)
    r = vacia(); r[y0:y1, x0:x1] = _limpiar(m[y0:y1, x0:x1], cierre); return r

def _limpiar(m, cierre):
    im = Image.fromarray(m.astype(np.uint8) * 255)
    im = im.filter(ImageFilter.MaxFilter(cierre)).filter(ImageFilter.MinFilter(cierre))
    im = im.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    fuera = im.copy(); ImageDraw.floodfill(fuera, (0, 0), 128)
    return (np.asarray(fuera) != 128)

# Zonas de la escena (coordenadas de la imagen completa).
TECHO_ENF = [(1400, 665), (1590, 657), (1690, 552), (1866, 552), (1866, 476), (1922, 476), (1926, 556), (1952, 556), (2050, 650), (2050, 1000), (1400, 1000)]
TALLER = [(1842, 812), (1878, 760), (1958, 714), (2132, 714), (2180, 786), (2182, 1004), (1842, 1004)]
PUESTOS = [(2282, 760), (2576, 738), (2576, 1084), (2282, 1044)]
TORRE = [(1574, 250), (1868, 250), (1868, 476), (1862, 556), (1690, 554), (1598, 646), (1574, 646)]
PROPS = {'fuerza': (1008, 808, 1206, 1042), 'agilidad': (1298, 806, 1516, 956), 'tambor': (1538, 866, 1702, 1046), 'resistencia': (1384, 932, 1576, 1074)}

enf = {1: limpiar(cambia('completo', 'lotes') & poligono(TECHO_ENF))}
for n in (2, 3):
    k = f'enf{n}'
    enf[n] = limpiar((cambia(k, 'lotes') & poligono(TECHO_ENF)) | (cambia(k, 'completo') & caja(1400, 440, 2060, 1000)))
for n in enf: enf[n] &= ~poligono(TALLER)
enf_todas = enf[1] | enf[2] | enf[3]

CAPAS = {}  # nombre: (imagen, máscara)
CAPAS['ala'] = ('completo', limpiar(cambia('completo', 'lotes') & caja(960, 540, 1216, 832)))
CAPAS['torre'] = ('completo', limpiar(cambia('completo', 'lotes') & poligono(TORRE)))
# La arena va entera en su zona: las gradas oscuras se parecen demasiado al cerro de atrás para separarlas por color.
# Arriba se funde de a poco con el cerro; a la izquierda la tapan la enfermería y el taller.
for n in (1, 2, 3):
    k = f'arena{n}'
    CAPAS[f'arena-{n}'] = (k, (caja(1950, 470, 2576, ALTO) | limpiar(cambia(k, 'lotes') & caja(1950, 420, 2576, ALTO))) & ~enf_todas)
    # Debajo del taller no hay arena pintada: se pone el piso del fondo, con el color de la arena de esta imagen.
    t = poligono(TALLER); anillo = poligono([(1800, 820), (2300, 820), (2300, 1060), (1800, 1060)]) & ~np.asarray(Image.fromarray(t.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(41))).astype(bool)
    A = np.asarray(IMG[k]).astype(float); B = np.asarray(IMG['lotes']).astype(float)
    gan = A[anillo].mean(0) / B[anillo].mean(0)
    suave = np.asarray(Image.fromarray(t.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(18))).astype(float)[..., None] / 255
    A = A * (1 - suave) + np.clip(B * gan, 0, 255) * suave
    IMG[k] = Image.fromarray(A.astype(np.uint8))
CAPAS['toldo'] = ('completo', limpiar(cambia('completo', 'arena3') & caja(1950, 430, 2576, 800), 7) & ~enf_todas & ~poligono(TALLER) & ~poligono(PUESTOS))
for n in (1, 2, 3): CAPAS[f'enfermeria-{n}'] = ('completo' if n == 1 else f'enf{n}', enf[n])
CAPAS['taller'] = ('completo', limpiar(cambia('completo', 'lotes') & poligono(TALLER), 15))
CAPAS['puestos'] = ('completo', limpiar(cambia('completo', 'arena3') & poligono(PUESTOS)))
CAPAS['puerta-1'] = ('precaria', caja(0, 0, 452, 1010) | caja(0, 0, 540, 460) | limpiar(cambia('precaria', 'lotes') & caja(0, 0, 490, 1010)))
CAPAS['puerta-5'] = ('imponente', limpiar(cambia('imponente', 'lotes') & caja(0, 170, 482, 1000)))
for p, b in PROPS.items():
    for n in (1, 5):
        m = cambia(f'patio{n}', 'lotes') | cambia('completo', 'lotes')  # también tapa el puesto de siempre
        m = limpiar(m & caja(*b), 15)
        CAPAS[f'{p}-{n}'] = (f'patio{n}', m & caja(*b))

FUNDIDO = {'arena-1': 470, 'arena-2': 470, 'arena-3': 470}  # capas que se funden hacia arriba desde esta altura

def alfa(m, nombre):
    im = Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2.5))
    if nombre.startswith('arena'):  # el borde izquierdo se funde de a poco con el piso del fondo
        g = np.ones((1, ANCHO)); g[0, :1950] = 0; g[0, 1950:2050] = np.linspace(0, 1, 100)
        im = Image.fromarray((np.asarray(im) * g).astype(np.uint8))
    if nombre in FUNDIDO:
        y0 = FUNDIDO[nombre]; g = np.ones((ALTO, 1)); g[:y0] = 0; g[y0:y0 + 70, 0] = np.linspace(0, 1, 70)
        im = Image.fromarray((np.asarray(im) * g).astype(np.uint8))
    return im

def guardar(nombre, im):
    w, h = im.size
    im = im.resize((max(1, round(w * ESCALA)), max(1, round(h * ESCALA))), Image.LANCZOS)
    im.save(f'web/ludus-{nombre}.webp', quality=82, method=6)

mapa = {}
guardar('fondo', IMG['lotes'])
for nombre, (k, m) in CAPAS.items():
    a = alfa(m, nombre); x0, y0, x1, y1 = a.getbbox()
    rgba = IMG[k].copy(); rgba.putalpha(a)
    guardar(nombre, rgba.crop((x0, y0, x1, y1)))
    mapa[nombre] = [x0, y0, x1 - x0, y1 - y0]

with open('web/ludus-capas.js', 'w') as f:
    f.write('// Hecho por herramientas/ludus-capas.py: dónde va cada capa de la escena pintada, en coordenadas de 2576 x 1104.\n')
    f.write('export const CAPAS = ' + json.dumps(mapa).replace('],', '],\n  ').replace('{', '{\n  ').replace(']}', ']\n}') + ';\n')

# Prueba: arma el ludus completo con las capas, para compararlo con la imagen completa.
if '--prueba' in sys.argv:
    out = sys.argv[sys.argv.index('--prueba') + 1]
    for combo, sufijo in [(['ala', 'torre', 'arena-3', 'toldo', 'enfermeria-1', 'taller', 'puestos'], 'a'),
                          (['puerta-1', 'arena-1', 'enfermeria-2', 'fuerza-1', 'agilidad-5', 'resistencia-1', 'tambor-5'], 'b'),
                          (['puerta-5', 'torre', 'arena-2', 'toldo', 'enfermeria-3', 'fuerza-5', 'agilidad-1', 'resistencia-5', 'tambor-1'], 'c'),
                          (['enfermeria-1', 'taller'], 'd')]:
        base = IMG['lotes'].copy().convert('RGBA')
        orden = [c for c in mapa if c in combo]
        for c in orden:
            x, y, w, h = mapa[c]
            capa = Image.open(f'web/ludus-{c}.webp').convert('RGBA').resize((w, h), Image.LANCZOS)
            base.alpha_composite(capa, (x, y))
        base.convert('RGB').save(out.replace('.jpg', f'-{sufijo}.jpg'), quality=85)
