// Dibuja una pelea en 3D a partir de las fotos de combate.js. No decide nada: lee el estado y los eventos.
// Usa THREE global (three.min.js 0.149.0). Todo está hecho con formas simples, sin modelos externos.
import { CLASES } from '/comun/clases.js';
const golpeDe = (c, id) => CLASES[c].golpes[id] ?? CLASES[c].habilidades.find(h => h.id === id)?.golpe;
window.THREE.ColorManagement.legacyMode = false; // colores tal como se escriben
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const suave = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));

const ORO = mat('#d9a93c'), ACERO = mat('#dfe6ea', { emissive: '#30363a' }), CUERO = mat('#6a3d22'), LINO = mat('#efe2c6'), OSC = mat('#2a1712');

// ---------- Gladiador ----------
// Cada articulación gira sobre X: negativo lleva el brazo o la pierna hacia adelante (+Z).
function tramo(padre, r, l, m, x, y, z = 0) {
  const j = new T.Group(); j.position.set(x, y, z); j.add(malla(new T.CapsuleGeometry(r, l - r, 3, 8), m, 0, -l / 2, 0)); padre.add(j); return j;
}
function espada(curva) {
  const g = new T.Group(); g.add(malla(new T.BoxGeometry(0.06, 0.06, 0.2), CUERO, 0, 0, 0)); g.add(malla(new T.BoxGeometry(0.2, 0.05, 0.05), ORO, 0, 0, 0.11));
  if (curva) { g.add(malla(new T.BoxGeometry(0.035, 0.09, 0.36), ACERO, 0, 0, 0.3)); const p = malla(new T.BoxGeometry(0.035, 0.08, 0.36), ACERO, 0, 0.11, 0.57); p.rotation.x = -0.75; g.add(p); }
  else { g.add(malla(new T.BoxGeometry(0.035, 0.11, 0.6), ACERO, 0, 0, 0.42)); const p = malla(new T.ConeGeometry(0.056, 0.16, 4), ACERO, 0, 0, 0.8); p.rotation.x = PI / 2; g.add(p); }
  return g;
}
function asta(l, tridente) {
  const g = new T.Group(), p = malla(new T.CylinderGeometry(0.028, 0.028, l, 6), CUERO, 0, 0, l * 0.18); p.rotation.x = PI / 2; g.add(p);
  const f = l * 0.68;
  if (tridente) { g.add(malla(new T.BoxGeometry(0.34, 0.04, 0.05), ACERO, 0, 0, f)); for (const x of [-0.15, 0, 0.15]) { const c = malla(new T.ConeGeometry(0.03, 0.4, 5), ACERO, x, 0, f + 0.2); c.rotation.x = PI / 2; g.add(c); } }
  else { const c = malla(new T.ConeGeometry(0.075, 0.34, 4), ACERO, 0, 0, f + 0.14); c.rotation.x = PI / 2; g.add(c); }
  return g;
}
function casco(cab, tela, estilo) {
  const h = new T.Group(); cab.add(h);
  if (estilo === 'retiarius') { h.add(malla(new T.SphereGeometry(0.185, 10, 8, 0, 2 * PI, 0, 1.5), mat('#3a2015'), 0, 0.02, -0.025)); const v = malla(new T.TorusGeometry(0.172, 0.025, 5, 14), tela, 0, 0.05, 0); v.rotation.x = PI / 2; h.add(v); for (const x of [-0.065, 0.065]) h.add(malla(new T.SphereGeometry(0.02, 6, 5), OSC, x, 0, 0.16)); return; }
  if (estilo === 'secutor' || estilo === 'scissor') { // liso, sin ala: la red no se engancha
    const m = estilo === 'secutor' ? ACERO : mat('#8d949b'); h.add(malla(new T.SphereGeometry(0.225, 14, 11), m, 0, 0, 0)); h.add(malla(new T.CylinderGeometry(0.2, 0.17, 0.16, 12), m, 0, -0.13, 0.01));
    for (const x of [-0.07, 0.07]) h.add(malla(new T.SphereGeometry(0.028, 6, 5), OSC, x, 0, 0.205));
    const c = malla(new T.BoxGeometry(0.035, 0.13, 0.36), tela, 0, 0.2, -0.03); h.add(c); return;
  }
  h.add(malla(new T.SphereGeometry(0.215, 12, 9), ORO, 0, 0.02, 0));
  h.add(malla(new T.CylinderGeometry(0.33, 0.35, 0.03, 14), ORO, 0, 0.04, 0));
  h.add(malla(new T.BoxGeometry(0.25, 0.2, 0.1), mat('#b98a2b'), 0, -0.08, 0.15));
  for (const x of [-0.06, 0.06]) h.add(malla(new T.BoxGeometry(0.07, 0.035, 0.02), OSC, x, -0.02, 0.205));
  if (estilo === 'murmillo') { const c = malla(new T.CylinderGeometry(0.3, 0.3, 0.06, 14, 1, false, 0, PI), tela, 0, 0.17, 0); c.rotation.z = PI / 2; h.add(c); }
  if (estilo === 'thraex') { h.add(malla(new T.BoxGeometry(0.05, 0.3, 0.34), tela, 0, 0.27, -0.03)); const c = malla(new T.ConeGeometry(0.07, 0.24, 5), ORO, 0, 0.4, 0.18); c.rotation.x = 1.9; h.add(c); }
  if (estilo === 'hoplomachus') for (const x of [-0.16, 0, 0.16]) { const c = malla(new T.ConeGeometry(0.055, 0.44, 6), tela, x, 0.34, 0); c.rotation.z = -x * 2; h.add(c); }
  if (estilo === 'provocator') for (const x of [-0.2, 0.2]) { const c = malla(new T.ConeGeometry(0.045, 0.4, 5), tela, x, 0.24, 0); h.add(c); }
  if (estilo === 'dimachaerus') { const c = malla(new T.BoxGeometry(0.5, 0.17, 0.04), tela, 0, 0.23, 0); h.add(c); }
}
function red(r) {
  const m = new T.Mesh(new T.SphereGeometry(r, 9, 6, 0, 2 * PI, 0, 1.7), new T.MeshBasicMaterial({ color: '#f1e3c2', wireframe: true })); return m;
}

export class Gladiador {
  constructor(g, i) {
    const piel = mat(['#d39a6d', '#a86f49'][i]), tela = mat(['#d3221a', '#1d4fc4'][i]), e = g.clase;
    this.e = e; this.raiz = new T.Group(); this.cuerpo = new T.Group(); this.raiz.add(this.cuerpo);
    const c = this.cadera = new T.Group(); c.position.y = 0.92; this.cuerpo.add(c);
    c.add(malla(new T.CylinderGeometry(0.2, 0.33, 0.34, 9), tela, 0, -0.08, 0)); c.add(malla(new T.CylinderGeometry(0.215, 0.215, 0.1, 10), ORO, 0, 0.09, 0));
    const t = this.torso = new T.Group(); t.position.y = 0.1; c.add(t);
    const p = malla(new T.CylinderGeometry(0.27, 0.19, 0.5, 9), piel, 0, 0.27, 0); p.scale.z = 0.7; t.add(p);
    for (const x of [-0.1, 0.1]) { const q = malla(new T.SphereGeometry(0.115, 8, 6), piel, x, 0.4, 0.13); q.scale.z = 0.55; t.add(q); }
    const cr = malla(new T.BoxGeometry(0.075, 0.62, 0.42), CUERO, 0, 0.28, 0); cr.rotation.z = 0.62; cr.scale.y = 0.85; t.add(cr);
    const cab = this.cabeza = new T.Group(); cab.position.y = 0.72; t.add(cab); cab.add(malla(new T.SphereGeometry(0.17, 10, 8), piel)); casco(cab, tela, e);
    // Mirando hacia +Z, la mano derecha está en -X.
    this.hD = tramo(t, 0.085, 0.33, piel, -0.33, 0.47); this.cD = tramo(this.hD, 0.075, 0.32, e === 'retiarius' ? piel : LINO, 0, -0.32); this.mD = new T.Group(); this.mD.position.y = -0.34; this.cD.add(this.mD);
    this.hI = tramo(t, 0.085, 0.33, e === 'retiarius' ? LINO : piel, 0.33, 0.47); this.cI = tramo(this.hI, 0.075, 0.32, piel, 0, -0.32); this.mI = new T.Group(); this.mI.position.y = -0.34; this.cI.add(this.mI);
    for (const m of [this.mD, this.mI]) m.add(malla(new T.SphereGeometry(0.085, 7, 6), piel));
    this.pD = tramo(c, 0.115, 0.44, piel, -0.13, -0.08); this.rD = tramo(this.pD, 0.09, 0.42, piel, 0, -0.42); this.pI = tramo(c, 0.115, 0.44, piel, 0.13, -0.08); this.rI = tramo(this.pI, 0.09, 0.42, piel, 0, -0.42);
    for (const r of [this.rD, this.rI]) { r.add(malla(new T.BoxGeometry(0.15, 0.09, 0.28), CUERO, 0, -0.4, 0.05)); if (e !== 'retiarius') r.add(malla(new T.CylinderGeometry(0.1, 0.085, 0.3, 8), ORO, 0, -0.19, 0.025)); }
    this.asta = e === 'retiarius' || e === 'hoplomachus';
    this.arma = this.asta ? asta(e === 'retiarius' ? 2 : 1.9, e === 'retiarius') : espada(e === 'thraex'); this.mD.add(this.arma);
    if (e === 'dimachaerus') this.mI.add(espada());
    if (e === 'retiarius') { const h = malla(new T.BoxGeometry(0.06, 0.36, 0.34), ORO, 0.46, 0.55, 0); h.rotation.z = 0.25; t.add(h); this.redMano = red(0.2); this.redMano.scale.y = 1.7; this.redMano.position.y = -0.2; this.mI.add(this.redMano); }
    const es = this.escudo = new T.Group(); t.add(es);
    if (e === 'murmillo' || e === 'secutor') { const s = malla(new T.CylinderGeometry(0.5, 0.5, 1.12, 10, 1, true, -0.6, 1.2), new T.MeshLambertMaterial({ color: tela.color, side: 2 }), 0, 0, -0.42); es.add(s); for (const y of [-0.56, 0.56]) { const b = malla(new T.TorusGeometry(0.5, 0.025, 4, 10, 1.2), ORO, 0, y, -0.42); b.rotation.set(PI / 2, 0, PI / 2 - 0.6); es.add(b); } es.add(malla(new T.SphereGeometry(0.1, 8, 6), ORO, 0, 0, 0.09)); es.add(malla(new T.BoxGeometry(0.05, 0.9, 0.02), ORO, 0, 0, 0.085)); }
    if (e === 'provocator') { es.add(malla(new T.BoxGeometry(0.62, 0.82, 0.06), tela)); es.add(malla(new T.BoxGeometry(0.66, 0.05, 0.08), ORO, 0, 0.4, 0)); es.add(malla(new T.BoxGeometry(0.66, 0.05, 0.08), ORO, 0, -0.4, 0)); es.add(malla(new T.SphereGeometry(0.1, 8, 6), ORO, 0, 0, 0.05)); this.pecho = malla(new T.BoxGeometry(0.4, 0.3, 0.1), ORO, 0, 0.38, 0.17); t.add(this.pecho); }
    if (e === 'scissor') { const m = malla(new T.CylinderGeometry(0.1, 0.12, 0.36, 9), ACERO, 0, -0.18, 0); this.cI.add(m); const h = malla(new T.TorusGeometry(0.17, 0.028, 5, 14, 3.6), ACERO, 0, -0.17, 0.02); h.rotation.set(0, PI / 2, 2.6); this.mI.add(h); }
    if (e === 'thraex') { es.add(malla(new T.BoxGeometry(0.5, 0.56, 0.06), tela)); es.add(malla(new T.BoxGeometry(0.36, 0.42, 0.08), ORO)); es.add(malla(new T.BoxGeometry(0.28, 0.34, 0.1), tela)); }
    if (e === 'hoplomachus') { for (const [r, m, z] of [[0.36, ORO, 0], [0.29, tela, 0.03], [0.1, ORO, 0.06]]) { const d = malla(new T.CylinderGeometry(r, r + 0.02, 0.05, 16), m, 0, 0, z); d.rotation.x = PI / 2; es.add(d); } }
    this.conEscudo = ['murmillo', 'secutor', 'provocator', 'thraex', 'hoplomachus'].includes(e);
    this.atrapa = red(0.85); this.atrapa.scale.y = 1.35; this.atrapa.position.y = 0.75; this.atrapa.visible = false; this.raiz.add(this.atrapa);
    const venda = (padre, rad, y) => { const m = malla(new T.CylinderGeometry(rad, rad, 0.17, 9), mat('#a3161d'), 0, y, 0); m.visible = false; padre.add(m); return m; };
    this.marcas = { pierna: venda(this.pD, 0.13, -0.24), brazo: venda(this.hD, 0.1, -0.2), torso: malla(new T.SphereGeometry(0.12, 8, 6), mat('#a3161d'), 0.13, 0.2, 0.14) }; this.marcas.torso.scale.z = 0.4; this.marcas.torso.visible = false; t.add(this.marcas.torso);
    this.brillo = new T.Mesh(new T.OctahedronGeometry(0.16, 0), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.brillo.position.z = this.asta ? 1.45 : 0.75; this.brillo.visible = false; this.mD.add(this.brillo);
    this.raiz.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
    this.raiz.scale.setScalar(1.12); this.j = {}; this.paso = i * 2; this.fase = 0; this.ang = i ? -PI / 2 : PI / 2; this.giro = 0; this.sacude = 0;
    this.raiz.position.set(g.x, 0, g.y);
  }
  // Pose buscada según lo que está haciendo. Devuelve ángulos y a qué velocidad llegar.
  pose(g, t, fin) {
    const a = this.asta, b = { hD: 0.35, cD: a ? -1.55 : -1.35, mD: a ? 1.2 : 0.75, zD: -0.22, hI: this.conEscudo ? -0.55 : -0.35, cI: -1.15, zI: 0.25, tx: 0.12, ty: a ? -0.35 : -0.25, cab: 0, y: -0.07, ex: 0.27, ey: 0.2, ez: 0.5, er: 0.25, sep: 0.3, inc: 0, alto: 0, v: 12 };
    if (this.e === 'dimachaerus') { b.hI = -0.5; b.cI = -1.2; b.ty = 0; }
    if (fin === 'gana') return { ...b, hD: -2.9 + Math.sin(t * 7) * 0.12, cD: -0.15, mD: 0.4, zD: -0.25, tx: -0.12, ty: 0, y: 0, sep: 0.12, ey: 0.05, v: 7 };
    if (fin === 'rinde') return { ...b, hD: 0.2, cD: -0.2, mD: 0.9, hI: -2.85, cI: -0.15, zI: 0.1, tx: 0.2, ty: 0, y: -0.42, rodilla: 1, ex: 0.55, ey: -0.45, ez: 0.1, er: 1, v: 6 };
    if (fin === 'muere' || fin === 'duerme') return { ...b, hD: -0.7, cD: -0.3, hI: -0.9, cI: -0.3, zD: -0.8, zI: 0.8, inc: -1.5, alto: 0.22, sep: 0.15, tx: 0, ex: 0.75, ey: -0.1, ez: 0, v: 5 };
    const ge = g.est;
    if (ge === 'prepara' || (ge === 'recupera' && g.ult !== 'red')) {
      const id = ge === 'prepara' ? g.golpe : g.ult, d = golpeDe(this.e, id); if (!d) return b;
      const carga = ge === 'prepara' && g.te > 0.1, q = { ...b, v: carga ? 15 : 34, sep: 0.75, y: -0.16 };
      if (ge === 'recupera' && g.te < d.rec * 0.45) return { ...b, v: 9 };
      if (d.tipo === 'gancho') return carga ? { ...q, hD: -1.5, cD: -0.3, mD: 1.3, ty: 0.3, tx: 0.45 } : { ...q, hD: 0.7, cD: -1.9, mD: 1, ty: -0.7, tx: -0.3 };
      if (d.tipo === 'estocada') return carga ? { ...q, hD: 0.9, cD: -1.9, mD: a ? 1 : 1.05, ty: -0.75, tx: 0.05 } : { ...q, hD: -1.35, cD: -0.12, mD: a ? 1.45 : 1.5, ty: 0.65, tx: 0.42 };
      if (d.tipo === 'escudo') return carga ? { ...q, ez: 0.25, ty: 0.5, tx: 0 } : { ...q, ez: 0.95, ex: 0.05, er: 0, ty: -0.3, tx: 0.45, hI: -1.4, cI: -0.3 };
      if (d.tipo === 'reves') return carga ? { ...q, hI: -2.3, cI: -0.9, zI: 0.6, ty: 0.7 } : { ...q, hI: -0.7, cI: -0.1, zI: -0.5, ty: -0.8, tx: 0.35 };
      if (d.tipo === 'giro') return { ...q, hD: -1.3, cD: -0.15, zD: -1.2, hI: -1.3, cI: -0.15, zI: 1.2, mD: 1.4, gira: carga ? 0 : 1, tx: 0.1 };
      if (d.tipo === 'salto') return carga ? { ...q, hD: -2.8, cD: -1, mD: 0.2, tx: -0.2, y: -0.25 } : { ...q, hD: -0.7, cD: -0.1, mD: 1, tx: 0.55, alto: ge === 'prepara' ? 0.65 : 0 };
      return carga ? { ...q, hD: -2.4, cD: -1, mD: 0.3, zD: -0.6, ty: -0.7, tx: -0.05 } : { ...q, hD: -0.65, cD: -0.1, mD: 1.1, zD: 0.45, ty: 0.8, tx: 0.4 };
    }
    if (ge === 'recupera') return { ...b, hI: -2.2, cI: -0.2, ty: -0.6, tx: 0.25, v: 24 };
    if (ge === 'bloquea') return { ...b, ex: 0.08, ey: 0.28, ez: 0.58, er: 0, hI: -1.2, cI: -0.9, tx: 0.2, y: -0.2, hD: this.conEscudo ? 0.5 : -1.5, zD: this.conEscudo ? -0.3 : 0.5, sep: 0.6, v: 26 };
    if (ge === 'parry') return { ...b, hD: -1.9, cD: -0.5, mD: 0.1, zD: 0.75, hI: -1, zI: 0.5, tx: -0.05, ty: 0.75, y: -0.18, sep: 0.7, ex: 0.55, v: 40 };
    if (ge === 'dash') return { ...b, tx: 0.5, y: -0.28, sep: 0.9, v: 28, dash: 1 };
    if (ge === 'abierto') return { ...b, tx: -0.42 + Math.sin(t * 9) * 0.1, ty: Math.sin(t * 7) * 0.25, cab: -0.3, hD: 0.5, cD: -0.35, zD: -1.25, hI: 0.4, cI: -0.35, zI: 1.25, ex: 0.85, ey: -0.1, ez: 0, er: 1.1, y: -0.2, sep: 0.55, v: 16 };
    if (ge === 'herido') return { ...b, tx: 0.75, cab: 0.4, hD: -0.5, cD: -1.9, hI: -0.6, cI: -1.9, ey: -0.1, y: -0.34, sep: 0.6, v: 22 };
    if (ge === 'aturdido') return { ...b, tx: -0.38, cab: -0.45, hD: 0.1, cD: -0.5, zD: -0.8, zI: 0.8, ex: 0.55, ey: 0, y: -0.1, v: 24 };
    if (ge === 'enredado') return { ...b, tx: 0.35 + Math.sin(t * 16) * 0.13, ty: Math.sin(t * 11) * 0.35, hD: -0.6, cD: -1.6, hI: -0.7, cI: -1.7, y: -0.22, v: 20 };
    if (ge === 'caido') return { ...b, inc: g.te > 0.45 ? -1.4 : -0.4, alto: 0.2, y: -0.1, hD: -0.4, zD: -0.9, zI: 0.9, v: 12 };
    if (g.puntos >= 2) Object.assign(b, { tx: 0.34 + Math.sin(t * 4) * 0.05, y: -0.14, ey: 0.08 });
    return g.aire < 18 ? { ...b, tx: 0.42 + Math.sin(t * 5) * 0.06, cab: 0.2, ey: 0, hD: 0.2, cD: -0.9 } : b;
  }
  mover(g, dt, t, fin, dx = 0, dz = 0) {
    const r = this.raiz, px = r.position.x, pz = r.position.z;
    r.position.x = suave(px, g.x + dx, fin ? 5 : 22, dt); r.position.z = suave(pz, g.y + dz, fin ? 5 : 22, dt);
    const obj = Math.atan2(g.fx, g.fy); let d = obj - this.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ang += d * (1 - Math.exp(-14 * dt));
    const p = this.pose(g, t, fin), j = this.j, k = 1 - Math.exp(-p.v * dt);
    for (const q of ['hD', 'cD', 'mD', 'zD', 'hI', 'cI', 'zI', 'tx', 'ty', 'cab', 'y', 'ex', 'ey', 'ez', 'er', 'inc', 'alto', 'sep', 'rodilla']) { const o = p[q] ?? 0; j[q] = j[q] === undefined ? o : j[q] + (o - j[q]) * k; }
    this.giro = p.gira ? Math.min(this.giro + dt * 24, 2 * PI) : 0;
    // Pasos: la velocidad real mueve las piernas, hacia adelante o de costado.
    const vx = (r.position.x - px) / Math.max(dt, 0.001), vz = (r.position.z - pz) / Math.max(dt, 0.001), sn = Math.sin(this.ang), cs = Math.cos(this.ang);
    const ad = vx * sn + vz * cs, la = vx * cs - vz * sn, vel = Math.min(1, Math.sqrt(ad * ad + la * la) / 2.6), quieto = fin === 'rinde' || fin === 'muere' || fin === 'duerme' || g.est === 'caido';
    this.paso += dt * (3 + vel * 10); const o = Math.sin(this.paso) * vel * 0.75 * (quieto ? 0 : 1), sf = Math.abs(ad) > 0.3 ? Math.sign(ad) * Math.min(1, Math.abs(ad) / 1.2) : 0, sl = Math.max(-1, Math.min(1, la / 2.5));
    const s = j.sep * (1 - vel * 0.5);
    if (p.dash) { this.pD.rotation.x = -0.9 * (sf || 0.4); this.pI.rotation.x = 0.8 * (sf || 0.4); } else { this.pD.rotation.x = s * 0.9 - o * (sf || 0.25); this.pI.rotation.x = -s * 1.1 + o * (sf || 0.25); }
    this.pD.rotation.z = -0.1 - o * sl * 0.6; this.pI.rotation.z = 0.1 - o * sl * 0.6; const fl = -j.y * 2.2;
    this.rD.rotation.x = 0.15 + fl + Math.max(0, o) * 0.8; this.rI.rotation.x = 0.15 + fl + Math.max(0, -o) * 0.8;
    if (j.rodilla > 0.02) { this.pD.rotation.x = suave(this.pD.rotation.x, 0.15, 1e3, j.rodilla); this.rD.rotation.x = 1.55 * j.rodilla; this.pI.rotation.x = -1.45 * j.rodilla; this.rI.rotation.x = 1.5 * j.rodilla; }
    const renguea = g.heridas.some(h => h.zona === 'pierna'); if (renguea && !quieto) this.rD.rotation.x *= 0.35;
    for (const z in this.marcas) this.marcas[z].visible = this.sangre !== false && g.heridas.some(h => h.zona === z); if (this.pecho) this.pecho.visible = g.armadura > 0;
    const av = g.est === 'prepara' ? golpeDe(this.e, g.golpe) : null; this.brillo.visible = !!av; if (av) { this.brillo.material.color.set(av.pesado ? '#ff4a2e' : '#fff6d8'); this.brillo.scale.setScalar((av.pesado ? 1.7 : 0.9) * (0.6 + 0.4 * Math.sin(t * 40))); this.brillo.rotation.z += dt * 9; }
    this.sacude = Math.max(0, this.sacude - dt * 6);
    this.cadera.position.y = 0.94 + j.y + Math.abs(Math.cos(this.paso)) * vel * 0.045 - (renguea && !quieto ? Math.max(0, Math.sin(this.paso)) * vel * 0.13 : 0); this.cuerpo.position.y = j.alto;
    r.rotation.y = this.ang + this.giro; this.cuerpo.rotation.x = j.inc; this.cuerpo.rotation.z = quieto ? 0 : -la * 0.035 + Math.sin(t * 60) * this.sacude * 0.06;
    this.torso.rotation.set(j.tx + Math.sin(t * 2.4) * 0.018, j.ty, 0); this.cabeza.rotation.set(j.cab - j.tx * 0.6, -j.ty * 0.8, 0);
    this.hD.rotation.set(j.hD, 0, j.zD); this.cD.rotation.x = j.cD; this.mD.rotation.x = j.mD; this.hI.rotation.set(j.hI, 0, j.zI); this.cI.rotation.x = j.cI; if (this.e === 'dimachaerus') this.mI.rotation.x = 1.1;
    this.escudo.position.set(j.ex, j.ey, j.ez); this.escudo.rotation.y = j.er; this.atrapa.visible = g.est === 'enredado'; if (this.redMano) this.redMano.visible = g.red < 6;
  }
}

// ---------- Arena ----------
function texturaArena() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e2ad63'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { x.fillStyle = ['#c98d4522', '#f6cf8c33', '#a86a3022'][i % 3]; const r = 1 + Math.random() * 7; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, r * 1.8, r * 0.7, Math.random() * 3, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.encoding = T.sRGBEncoding; return t;
}
export class Arena {
  constructor(canvas, { calmo = false } = {}) {
    this.cv = canvas; this.calmo = calmo; this.t = 0; this.festejo = 0; this.golpeCam = 0; this.sangre = true;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true }); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    const e = this.e = new T.Scene(); e.background = new T.Color('#6fc0cf'); e.fog = new T.Fog('#e9c48e', 24, 52);
    this.cam = new T.PerspectiveCamera(38, 1, 0.1, 90); this.foco = V(0, 1, 0); this.dist = 12;
    e.add(new T.HemisphereLight('#dff4ff', '#c98a4a', 0.85)); const sol = new T.DirectionalLight('#fff0cf', 1.35); sol.position.set(-7, 13, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 }); sol.shadow.bias = -0.002; e.add(sol);
    this.construir(); this.particulas(); this.g = []; this.vuelan = [];
  }
  construir() {
    const e = this.e, ex = 1.5, piso = new T.Mesh(new T.CircleGeometry(6.4, 48), new T.MeshLambertMaterial({ map: texturaArena() })); piso.rotation.x = -PI / 2; piso.scale.x = ex; piso.receiveShadow = true; e.add(piso);
    // Solo se construye el lado del fondo: la cámara está sentada en la tribuna de adelante.
    const A0 = PI * 0.5 - 0.42, AL = PI + 0.84, ovalo = (geo, m) => { const o = new T.Mesh(geo, m); o.scale.x = ex; e.add(o); return o; };
    const anillo = (r1, r2, y, m) => { const o = ovalo(new T.RingGeometry(r1, r2, 56, 1, -0.42, AL), m); o.rotation.x = -PI / 2; o.position.y = y; return o; };
    const muro = (r, h, y, m) => { const o = ovalo(new T.CylinderGeometry(r, r, h, 56, 1, true, A0, AL), m); o.position.y = y + h / 2; return o; };
    const L = (c) => new T.MeshLambertMaterial({ color: c, side: 2 });
    this.pared = muro(6.4, 1.7, 0, new T.MeshLambertMaterial({ side: 2 })); muro(6.38, 0.1, 1.62, L('#161311')); muro(6.38, 0.28, 0, L('#161311')); anillo(6.4, 6.9, 1.78, L('#f4f1e6'));
    const N = 8; for (let i = 0; i < N; i++) { muro(6.9 + i * 0.85, 0.55, 1.4 + i * 0.55, L(i % 2 ? '#b9b2a4' : '#c6bfb0')); anillo(6.9 + i * 0.85, 7.75 + i * 0.85, 1.95 + i * 0.55, L(i % 2 ? '#e2dccd' : '#d8d1c1')); }
    const R = 6.9 + N * 0.85, Y = 1.4 + N * 0.55; muro(R, 3.4, Y, L('#c9c1af')); muro(R - 0.05, 0.25, Y + 3.3, L('#ffcf1a'));
    const punto = (a, r) => [-Math.cos(a) * r * ex, Math.sin(a) * -r]; // a: 0 = izquierda, PI/2 = fondo
    for (let i = 0; i <= 20; i++) { // arcos y estandartes
      const a = -0.36 + (PI + 0.72) * i / 20, [x, z] = punto(a, R - 0.12), o = new T.Mesh(new T.PlaneGeometry(1.15, 1.7), new T.MeshLambertMaterial({ color: '#5e2b2c' })), c = new T.Mesh(new T.CircleGeometry(0.575, 14, 0, PI), o.material); c.position.y = 0.85; o.add(c); o.position.set(x, Y + 1.1, z); o.lookAt(0, Y + 1.1, 0); e.add(o);
    }
    for (const a of [0.02, PI - 0.02]) { const [x, z] = punto(a, 6.32), p = malla(new T.PlaneGeometry(1.7, 1.5), new T.MeshLambertMaterial({ color: '#2b1016' }), x, 0.75, z); p.lookAt(0, 0.75, 0); e.add(p); for (let i = -3; i <= 3; i++) p.add(malla(new T.BoxGeometry(0.06, 1.5, 0.06), CUERO, i * 0.25, 0, 0.05)); }
    // Palco del organizador
    const pal = new T.Group(); pal.position.set(0, 0, -7); e.add(pal); const marmol = mat('#f5e8cf');
    pal.add(malla(new T.BoxGeometry(4.2, 0.3, 2.2), marmol, 0, 2.05, -0.1)); pal.add(malla(new T.BoxGeometry(4.2, 0.55, 0.14), marmol, 0, 2.4, 0.95)); pal.add(malla(new T.BoxGeometry(4.3, 0.08, 0.2), ORO, 0, 2.7, 0.95));
    for (const x of [-1.95, 1.95]) for (const z of [0.8, -1.1]) pal.add(malla(new T.CylinderGeometry(0.12, 0.14, 2.1, 10), marmol, x, 3.2, z));
    pal.add(malla(new T.BoxGeometry(4.5, 0.16, 2.5), mat('#d3221a'), 0, 4.3, -0.1)); for (let i = 0; i < 9; i++) pal.add(malla(new T.ConeGeometry(0.25, 0.4, 3), i % 2 ? ORO : mat('#d3221a'), -2 + i * 0.5, 4.08, 1.15)).children.at(-1).rotation.x = PI;
    const org = this.org = new T.Group(); org.position.set(0, 2.2, 0.25); pal.add(org); org.add(malla(new T.CylinderGeometry(0.17, 0.34, 1, 9), mat('#fbf4e6'), 0, 0.55, 0)); const ban = malla(new T.BoxGeometry(0.1, 0.8, 0.5), mat('#1d4fc4'), 0.05, 0.62, 0); ban.rotation.z = 0.5; org.add(ban); org.add(malla(new T.SphereGeometry(0.17, 9, 7), mat('#d39a6d'), 0, 1.22, 0)); const la = malla(new T.TorusGeometry(0.17, 0.03, 5, 12), ORO, 0, 1.28, 0); la.rotation.x = PI / 2; org.add(la);
    this.brazo = tramo(org, 0.07, 0.6, mat('#d39a6d'), -0.24, 0.95); this.pulgar = malla(new T.CylinderGeometry(0.035, 0.035, 0.2, 6), mat('#d39a6d'), 0, -0.62, 0.1); this.brazo.add(this.pulgar); this.brazo.rotation.x = -0.3;
    for (const x of [-1.2, 1.2]) { pal.add(malla(new T.CylinderGeometry(0.15, 0.28, 0.9, 8), mat(x < 0 ? '#2f7f8a' : '#d8803c'), x, 2.65, 0)); pal.add(malla(new T.SphereGeometry(0.15, 8, 6), mat('#a86f49'), x, 3.24, 0)); }
    // Público: pocas piezas repetidas, en 5 grupos que saltan a destiempo
    this.gente = []; const cu = new T.CapsuleGeometry(0.17, 0.34, 2, 6), ca = new T.SphereGeometry(0.13, 6, 5), br = new T.BoxGeometry(0.06, 0.4, 0.06), M = new T.Matrix4(), C = new T.Color(), pts = [[], [], [], [], []];
    for (let f = 0; f < N; f++) { const r = 7.3 + f * 0.85, n = Math.round(r * ex * 4.4); for (let i = 0; i < n; i++) { const a = -0.36 + (PI + 0.72) * (i + Math.random() * 0.6) / n, [x, z] = punto(a, r); if (Math.random() < 0.13 || (Math.abs(x) < 2.9 && z < -5 && z > -9.3)) continue; pts[Math.random() * 5 | 0].push([x, 2.25 + f * 0.55, z]); } }
    const ro = ['#f4ead5', '#cf4646', '#2f93a3', '#e6b23c', '#7a4a86', '#dd7d42', '#f4ead5', '#5c8a4a'], pi = ['#e3b189', '#c48a60', '#8a5638'];
    for (const p of pts) { const g = new T.Group(), a = new T.InstancedMesh(cu, mat('#fff'), p.length), b = new T.InstancedMesh(ca, mat('#fff'), p.length), c = new T.InstancedMesh(br, mat('#fff'), p.length); p.forEach(([x, y, z], i) => { const co = pi[Math.random() * 3 | 0]; a.setMatrixAt(i, M.makeTranslation(x, y, z)); a.setColorAt(i, C.set(ro[Math.random() * 8 | 0])); b.setMatrixAt(i, M.makeTranslation(x, y + 0.45, z)); b.setColorAt(i, C.set(co)); c.setMatrixAt(i, M.makeTranslation(x + (i % 2 ? 0.2 : -0.2), y + 0.35, z)); c.setColorAt(i, C.set(co)); }); for (const m of [a, b, c]) m.frustumCulled = false; g.add(a, b, c); g.brazos = c; this.e.add(g); this.gente.push(g); }
    for (let i = 0; i < 9; i++) { const a = PI * (i + 0.5) / 9, [x, z] = punto(a, R - 0.1), v = new T.Mesh(new T.PlaneGeometry(4.4, 5.5), L(i % 2 ? '#ffcf1a' : '#d3221a')); v.position.set(x * 0.87, Y + 4.4, z * 0.87); v.lookAt(0, Y + 13, 0); e.add(v); }
  }
  particulas() {
    this.pz = []; const g = new T.IcosahedronGeometry(0.06, 0); for (let i = 0; i < 90; i++) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true })); m.visible = false; m.v = V(0, 0, 0); this.e.add(m); this.pz.push(m); } this.pi = 0;
    this.mz = []; for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.CircleGeometry(1, 9), new T.MeshBasicMaterial({ color: '#8c1c1f', transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -PI / 2; m.visible = false; this.e.add(m); this.mz.push(m); } this.mi = 0;
    this.est = [0, 1].map(() => { const m = new T.Mesh(new T.RingGeometry(0.65, 1.5, 18, 1, 0, 2.3), new T.MeshBasicMaterial({ color: '#fff8e0', transparent: true, opacity: 0, side: 2, depthWrite: false })); this.e.add(m); return m; });
    this.aros = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 36), new T.MeshBasicMaterial({ transparent: true, side: 2, depthWrite: false, depthTest: false })); m.visible = false; this.e.add(m); return m; }); this.ai = 0;
    this.sombras = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.CapsuleGeometry(0.27, 1, 3, 8), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.visible = false; this.e.add(m); return m; }); this.si = 0;
  }
  aro(x, y, z, color, tam) { const m = this.aros[this.ai++ % this.aros.length]; m.visible = true; m.position.set(x, y, z); m.material.color.set(color); m.material.opacity = 1; m.k = 0; m.tam = tam; }
  soltar(x, y, z, n, color, f, tam = 1, sube = 1) { for (let i = 0; i < n; i++) { const p = this.pz[this.pi++ % this.pz.length]; p.visible = true; p.position.set(x, y, z); p.v.set((Math.random() - 0.5) * f, Math.random() * f * 0.6 * sube, (Math.random() - 0.5) * f); p.vida = p.tot = 0.35 + Math.random() * 0.35; p.tam = tam * (0.6 + Math.random()); p.cae = sube < 0.6 ? 1 : 9; p.material.color.set(color); } }
  // El anuncio de la pelea va pintado en el muro, como hacían en Pompeya.
  pintarMuro(s) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 200; const x = c.getContext('2d');
    const pinta = () => { x.fillStyle = '#ffcf1a'; x.fillRect(0, 0, 2048, 200); x.textBaseline = 'middle'; x.font = '900 128px Truculenta, "Arial Narrow", sans-serif'; const P = [[s.g[0].nombre, '#b81410'], ['contra', '#161311'], [s.g[1].nombre, '#17409c']], an = P.map(([t]) => x.measureText(t).width), k = Math.min(1, 1900 / (an.reduce((a, b) => a + b) + 120)); x.save(); x.scale(k, 1); let q = (2048 / k - an.reduce((a, b) => a + b) - 120) / 2; P.forEach(([t, co], i) => { x.fillStyle = co; x.fillText(t, q, 92); q += an[i] + 60; }); x.restore(); tx.needsUpdate = true; };
    const tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.repeat.x = -3; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; this.pared.material.map?.dispose(); this.pared.material.map = tx; this.pared.material.needsUpdate = true; pinta(); document.fonts?.load('900 128px Truculenta').then(pinta).catch(() => {});
  }
  preparar(s) { this.pintarMuro(s); for (const g of this.g) this.e.remove(g.raiz); for (const v of this.vuelan) this.e.remove(v.m); this.vuelan = []; for (const m of this.mz) m.visible = false; this.g = s.g.map((g, i) => new Gladiador(g, i)); this.golpeCam = 0; this.palco = false; this.pulgarAbajo = false; for (const g of this.g) this.e.add(g.raiz); this.fin = null; this.brazoObj = -0.3; }
  eventos(s, ev) {
    for (const q of ev) {
      const a = s.g[q.de], b = s.g[1 - q.de]; if (!a) continue; const mx = (a.x + b.x * 2) / 3, mz = (a.y + b.y * 2) / 3;
      if (q.t === 'dash') this.soltar(a.x, 0.1, a.y, 12, '#f3d6a0', 3, 2.6, 0.4);
      const filo = ['roce', 'herida', 'bloqueo', 'parry', 'aire', 'esquive', 'armadura'].includes(q.t);
      if (filo && !['escudo', 'estocada', 'gancho'].includes(q.tipo)) { const m = this.est[q.de]; m.position.set(a.x + a.fx * 0.25, 1.25, a.y + a.fy * 0.25); m.rotation.set(-PI / 2 + 0.25, 0, Math.atan2(-a.fy, a.fx) - 1.15, 'XYZ'); m.material.opacity = 0.75; }
      if (q.t === 'roce') { this.g[1 - q.de].sacude = 0.6; this.soltar(b.x, 1.3, b.y, 5, '#ffe9bd', 2.6, 0.7); }
      if (q.t === 'bloqueo') { this.soltar(mx, 1.25, mz, q.pesado ? 16 : 9, '#ffe08a', 4.2, 0.8); if (q.pesado) this.golpeCam = 0.6; }
      if (q.t === 'parry') { this.soltar(mx, 1.5, mz, 22, '#fffbe0', 6.5, 0.8); this.aro(mx, 1.5, mz, '#ffffff', 1.5); this.golpeCam = 0.7; this.festejo = Math.max(this.festejo, 0.9); }
      if (q.t === 'habilidad') this.aro(a.x, 1.3, a.y, '#ffffff', 1.4);
      if (q.t === 'contraataque' && q.justo) this.golpeCam = 1.2;
      if (q.t === 'anticipa' || q.t === 'desarma' || q.t === 'contraataque') { this.soltar(mx, 1.5, mz, 24, '#fffbe0', 7, 0.9); this.golpeCam = 0.8; this.festejo = 1.3; }
      if (q.t === 'sacude') { this.g[1 - q.de].sacude = 1; this.golpeCam = 0.9; }
      if (q.t === 'abre') this.aro(b.x, 1.2, b.y, '#ffc94d', 1.7);
      if (q.t === 'armadura') { this.soltar(b.x, 1.4, b.y, 20, '#ffd76b', 5, 1); this.golpeCam = 1; }
      if (q.t === 'herida' || q.t === 'nocaut') {
        this.g[1 - q.de].sacude = 1; this.golpeCam = q.brutal ? 2.4 : q.grave || q.t === 'nocaut' ? 1.6 : 1.1; this.festejo = 1.6; this.aro(b.x, 1.2, b.y, '#ff4a2e', 2.1);
        if (this.sangre && q.t === 'herida') { this.soltar(b.x, 1.25, b.y, q.grave ? 34 : 20, '#b3141c', 4.2, 1.3); for (let i = 0; i < 3; i++) { const m = this.mz[this.mi++ % this.mz.length]; m.visible = true; m.position.set(b.x + (Math.random() - 0.5), 0.012 + this.mi % 26 * 0.0006, b.y + (Math.random() - 0.5)); m.scale.set(0.16 + Math.random() * 0.2, 0.1 + Math.random() * 0.14, 1); } }
        else this.soltar(b.x, 1.3, b.y, 20, '#fff3c9', 4, 1.2);
      }
      if (q.t === 'derriba' || q.t === 'frena') { this.golpeCam = 0.9; this.soltar(b.x, 0.2, b.y, 16, '#f3d6a0', 3.2, 2.6, 0.5); }
      if (q.t === 'enreda') this.festejo = 1.4; if (q.t === 'silla') this.golpeCam = 1;
    }
  }
  animar(s, dt) {
    this.t += dt; const t = this.t, [a, b] = s.g;
    this.g.forEach((g, i) => g.mover(s.g[i], dt, t, s.fin && s.fin.motivo !== 'tiempo' ? (s.fin.ganador === i ? 'gana' : this.fin === 'muere' ? 'muere' : s.fin.motivo === 'nocaut' ? 'duerme' : 'rinde') : s.fin && s.fin.ganador === i ? 'gana' : null, ...(s.fin && s.fin.ganador === i ? [(s.g[i].x < s.g[1 - i].x ? -1 : 1) * Math.max(0.5, 1.9 - Math.abs(s.g[i].x - s.g[1 - i].x)), 0] : [])));
    s.g.forEach((g, i) => { this.g[i].sangre = this.sangre; if (g.est !== 'dash') { this.g[i].rastro = 0; return; } if ((this.g[i].rastro -= dt) > 0) return; this.g[i].rastro = 0.045; const m = this.sombras[this.si++ % this.sombras.length], o = this.g[i].raiz.position; m.visible = true; m.position.set(o.x, 0.95, o.z); m.material.color.set(['#ff6a55', '#6f9bff'][i]); m.material.opacity = 0.42; });
    for (const m of this.sombras) if (m.visible && (m.material.opacity -= dt * 1.3) <= 0) m.visible = false;
    for (const m of this.aros) if (m.visible) { m.k += dt * 4.5; m.scale.setScalar(0.2 + m.tam * Math.sqrt(Math.min(1, m.k))); m.material.opacity = (1 - m.k) * 0.9; m.quaternion.copy(this.cam.quaternion); if (m.k >= 1) m.visible = false; }
    // Las fotos llegan como datos nuevos cada vez: los proyectiles se reconocen por id.
    for (const v of this.vuelan) { const p = s.proy.find(q => q.id === v.p.id); if (p) v.p = p; else v.p.listo = true; }
    for (const p of s.proy) if (!this.vuelan.some(v => v.p.id === p.id)) { const m = p.tipo === 'red' ? red(0.75) : new T.Group(); if (p.tipo === 'silla') { m.add(malla(new T.BoxGeometry(0.5, 0.06, 0.5), CUERO), malla(new T.BoxGeometry(0.5, 0.55, 0.06), CUERO, 0, 0.3, -0.24)); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) m.add(malla(new T.BoxGeometry(0.06, 0.45, 0.06), CUERO, x, -0.24, z)); } this.e.add(m); this.vuelan.push({ p, m, k: 0 }); }
    this.vuelan = this.vuelan.filter(v => { const p = v.p; v.k = p.listo ? v.k + dt / p.dura : suave(v.k, p.t / p.dura, 25, dt); const k = Math.min(v.k, 1), r = s.g[1 - p.de], dx = p.tipo === 'silla' ? (p.acierto ? r.x : p.x + 1.3) : p.x, dz = p.tipo === 'silla' && p.acierto ? r.y : p.y; if (v.k < 1) { v.m.position.set(p.x0 + (dx - p.x0) * k, p.tipo === 'silla' ? 4 * (1 - k) + Math.sin(k * PI) * 1.6 + 0.9 * k : 1.3 + Math.sin(k * PI) * 0.7, p.y0 + (dz - p.y0) * k); if (p.tipo === 'silla') v.m.rotation.set(k * 9, k * 5, 0); else { v.m.rotation.y = k * 8; v.m.scale.set(0.35 + k * 0.8, 0.5, 0.35 + k * 0.8); } } else if (p.tipo === 'silla') { v.m.position.y = suave(v.m.position.y, 0.25, 12, dt); v.m.position.x += dt * 1.2 * Math.max(0, 1.5 - v.k); } else v.m.position.y = suave(v.m.position.y, 0.05, 10, dt), v.m.scale.y = suave(v.m.scale.y, 0.06, 10, dt); if (p.listo && v.k > (p.tipo === 'silla' ? 5 : s.g[1 - p.de].est === 'enredado' ? 1 : 4)) { this.e.remove(v.m); return false; } return true; });
    for (const p of this.pz) if (p.visible) { p.vida -= dt; if (p.vida <= 0) { p.visible = false; continue; } p.v.y -= p.cae * dt; p.position.addScaledVector(p.v, dt); if (p.position.y < 0.03) p.position.y = 0.03; p.scale.setScalar(p.tam * (0.4 + p.vida / p.tot)); p.material.opacity = Math.min(1, p.vida / p.tot * 1.4) * (p.cae < 2 ? 0.5 : 1); }
    for (const m of this.est) m.material.opacity = Math.max(0, m.material.opacity - dt * 4.5);
    this.festejo = Math.max(0, this.festejo - dt * 0.7); const f = Math.min(1, this.festejo); if (!this.calmo) this.gente.forEach((g, i) => { g.position.y = Math.abs(Math.sin(t * (5 + i * 0.5) + i)) * (0.03 + f * 0.22); g.brazos.position.y = f * 0.3; });
    this.brazo.rotation.x = suave(this.brazo.rotation.x, this.brazoObj, 5, dt); this.pulgar.position.y = -0.62; this.pulgar.position.z = 0; this.pulgar.rotation.x = PI / 2; this.pulgar.position.z = this.pulgarAbajo ? -0.12 : 0.12;
    // Cámara: sigue el medio de la pelea y se acerca cuando están juntos
    const W = this.cv.clientWidth, H = this.cv.clientHeight; if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); }
    const as = Math.min(1.5, W / H), v = this.calmo ? 6 : 2.6, m = this.muestra; // muestra: de cerca, para elegir gladiador
    this.tension = !s.fin && !m && (s.vel < 1 || [a, b].some(g => ['abierto', 'enredado', 'caido'].includes(g.est))); // de cerca cuando se define
    const abre = Math.abs(a.x - b.x), obj = m ? 4.7 : this.palco ? 7.5 : Math.min(17, Math.max(this.tension ? 5.6 : 7.4, ((this.tension ? 1.4 : 2.4) + abre) / as / 0.62 + Math.abs(a.y - b.y) * 0.8));
    const fx = m ? a.x + 0.1 : this.palco ? 0 : (a.x + b.x) / 2 * 0.95, fy = m ? 1.15 : this.palco ? 2.9 : 1.25 + this.dist * 0.03, fz = m ? a.y : this.palco ? -6 : (a.y + b.y) / 2 * 0.9;
    // Si uno tapa al otro, la cámara gira de costado hasta unos 40 grados.
    const tapa = Math.abs(a.y - b.y) / (abre + Math.abs(a.y - b.y) + 0.6); if (tapa > 0.45 && Math.abs(this.yaw ?? 0) < 0.15) this.signo = (a.x - b.x) * (a.y - b.y) > 0 ? 1 : -1;
    this.yaw = suave(this.yaw ?? 0, m || this.palco || s.fin ? 0 : (this.signo ?? 1) * Math.max(0, tapa - 0.2) * 1.25, 2.4, dt); this.alto = suave(this.alto ?? 0, m || this.palco || s.fin ? 0 : Math.max(0, tapa - 0.35) * 0.45, 2.4, dt);
    this.foco.set(suave(this.foco.x, fx, v, dt), suave(this.foco.y, fy, v, dt), suave(this.foco.z, fz, v, dt)); this.dist = suave(this.dist, obj, this.tension ? 5 : v * 0.7, dt); this.lado = suave(this.lado ?? 0, m ? 1 : 0, v, dt); this.golpeCam = Math.max(0, this.golpeCam - dt * 5); const te = this.calmo ? 0 : this.golpeCam * 0.09;
    this.cam.position.set(this.foco.x * (0.82 + 0.18 * this.lado) + this.lado * this.dist * 0.62 + Math.sin(this.yaw) * this.dist * 0.93 + Math.sin(t * 70) * te, this.foco.y + this.dist * (0.33 + this.alto - 0.2 * this.lado) + Math.cos(t * 83) * te, this.foco.z + this.dist * (0.93 - 0.2 * this.lado) * Math.cos(this.yaw)); this.cam.lookAt(this.foco); this.r.render(this.e, this.cam);
  }
  veredicto(vive) { this.pulgarAbajo = !vive; this.brazoObj = -1.5; this.festejo = 2.5; if (!vive) this.fin = 'muere'; }
  aPantalla(x, y, z) { const p = V(x, y, z).project(this.cam); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * this.H]; }
}
