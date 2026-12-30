// El juez de la pelea, de juguete como las bestias. Se dibuja en su palco, al lado de la tribuna (Coliseo.palco):
// de frente te mira (la silla no pasa); de espaldas, la silla pasa. Mira hacia +z.
import { T, PI, pinta, pieza, bola, torno, lamina, cuerno, unir } from './bestias.js';
const HUESO = '#fff0cf', NEGRO = '#2b1a45', ORO = '#ffc02e';
const ojos = (g, x, y, z, r, iris = HUESO) => { for (const s of [-1, 1]) g.add(pieza(bola(r, 12, 9), pinta(iris), s * x, y, z), pieza(bola(r * 0.5, 9, 7), pinta(NEGRO), s * x, y + r * 0.1, z + r * 0.62)); };
// Silbato y faja a rayas: lo que lo hace juez y no una bestia más.
const faja = (g, y, r) => { for (let i = 0; i < 4; i++) g.add(pieza(new T.CylinderGeometry(r, r, 0.07, 18, 1, true), pinta(i % 2 ? NEGRO : HUESO, { side: 2 }), 0, y + i * 0.07, 0)); };
const MODELOS = {
  caracol(g) {
    const piel = pinta('#9fd46e'), casa = pinta('#d9813f', { dib: { tipo: 1, color: '#8a3f1f', escala: 1.4, giro: 0.6, ancho: 0.55 } });
    g.add(pieza(bola(0.3), piel, 0, 0.2, 0.05, 0, 0, 0, [0.8, 0.6, 1.5])); // pie
    g.add(pieza(torno([[0, 0], [0.2, 0.02], [0.2, 0.45], [0.16, 0.62], [0, 0.66]], 16), piel, 0, 0.25, 0.28)); // cuello
    faja(g.children.at(-1), 0.12, 0.205);
    g.add(pieza(bola(0.46, 18, 14), casa, 0, 0.66, -0.28, 0, 0, 0, [0.62, 1, 1])); // la casa, que es lo que se ve de espaldas
    g.add(pieza(new T.TorusGeometry(0.27, 0.07, 8, 22), pinta('#ffb36b'), 0.27, 0.68, -0.28, 0, PI / 2, 0), pieza(new T.TorusGeometry(0.12, 0.05, 8, 16), pinta('#ffb36b'), 0.29, 0.7, -0.26, 0, PI / 2, 0));
    for (const s of [-1, 1]) g.add(pieza(cuerno([[s * 0.06, 0.88, 0.3], [s * 0.14, 1.08, 0.34], [s * 0.18, 1.22, 0.36]], 0.035, 0.025, 6), piel));
    ojos(g, 0.18, 1.26, 0.37, 0.085); g.add(pieza(bola(0.05, 8, 6), pinta(ORO), 0, 0.72, 0.5)); // silbato
  },
  lechuza(g) {
    const pluma = pinta('#a8704a'), clara = pinta('#f3d6a8');
    g.add(pieza(torno([[0, 0], [0.3, 0.04], [0.36, 0.3], [0.3, 0.6], [0, 0.66]], 18), pluma, 0, 0.05, 0)); faja(g.children.at(-1), 0.48, 0.345);
    g.add(pieza(bola(0.24, 14, 10), clara, 0, 0.32, 0.17, 0, 0, 0, [1, 1.2, 0.5])); // pecho
    for (const s of [-1, 1]) g.add(pieza(bola(0.2, 12, 9), pluma, s * 0.33, 0.38, -0.02, 0, 0, s * 0.2, [0.45, 1, 0.9])); // alas
    g.add(pieza(bola(0.34, 18, 14), pluma, 0, 0.98, 0, 0, 0, 0, [1.1, 0.95, 0.95])); // cabeza grande
    for (const s of [-1, 1]) g.add(pieza(bola(0.16, 14, 10), clara, s * 0.15, 1.0, 0.24, 0, 0, 0, [1, 1, 0.45]), pieza(lamina([[0, 0], [s * 0.12, 0.05], [s * 0.04, 0.24]], 0.05, false), pluma, s * 0.22, 1.2, 0)); // cara y penachos
    ojos(g, 0.15, 1.0, 0.3, 0.09, ORO); g.add(pieza(new T.ConeGeometry(0.05, 0.14, 6), pinta(ORO), 0, 0.88, 0.32, PI / 2 + 0.5, 0, 0));
  },
};
// Devuelve { raiz, gira, carta }: gira es lo que se da vuelta; carta, la tarjeta que levanta.
export function modeloJuez(id) {
  const raiz = new T.Group(), gira = new T.Group(); raiz.add(gira); (MODELOS[id] ?? MODELOS.caracol)(gira);
  gira.add(pieza(new T.CylinderGeometry(0.42, 0.48, 0.1, 22), pinta(ORO), 0, -0.04, 0)); // tarima
  const carta = pieza(new T.BoxGeometry(0.26, 0.36, 0.03), pinta('#ffc02e'), 0.44, 1.3, 0.15, 0, 0, -0.2); carta.visible = false; raiz.add(carta);
  unir(gira); return { raiz, gira, carta };
}
