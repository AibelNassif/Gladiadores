# Texturas de los plenos (grano, manchas de pintura y veta de madera), en mosaico sin costura. Salen a web/textura-*.webp.
# Uso: python3 herramientas/texturas.py
import numpy as np
from PIL import Image

rng = np.random.default_rng(7)

def suave(n, sx, sy=None):
    """Ruido borroneado con FFT: el desenfoque da la vuelta, así la textura no tiene costura."""
    sy = sx if sy is None else sy
    h, w = n.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi ** 2) * ((fx * sx) ** 2 + (fy * sy) ** 2))
    r = np.real(np.fft.ifft2(np.fft.fft2(n) * g))
    return (r - r.mean()) / (r.std() + 1e-9)

def guardar(rgba, nombre):
    Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA').save(f'web/textura-{nombre}.webp', quality=82, method=6)

# Grano: motitas claras y oscuras, muy suaves
t = 160; n = suave(rng.standard_normal((t, t)), 0.6)
claro = n > 0
a = np.clip(np.abs(n) * 22, 0, 60)
c = np.where(claro, 255, 0)
guardar(np.dstack([c, c, c, a]), 'grano')

# Manchas: pintura despareja, en parches grandes, oscuros con un toque tostado
t = 320; n = suave(rng.standard_normal((t, t)), 18) * 0.7 + suave(rng.standard_normal((t, t)), 5) * 0.3
a = np.clip((n + 0.1) * 16, 0, 34)
guardar(np.dstack([np.full_like(a, 60), np.full_like(a, 34), np.full_like(a, 14), a]), 'manchas')

# Veta: líneas largas y finas, estiradas a lo ancho, con algún nudo
w, h = 512, 128; n = suave(rng.standard_normal((h, w)), 60, 1.2)
lineas = np.abs(np.sin(n * 3.2))
a = np.clip((0.55 - lineas) * 150, 0, 75)
guardar(np.dstack([np.full_like(a, 20), np.full_like(a, 10), np.full_like(a, 6), a]), 'veta')
