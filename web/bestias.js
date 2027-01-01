// Las seis bestias, mitad persona y mitad animal, dos por ambiente, y el novato que todavía no eligió. Cada clase que se reconoce desde arriba. Todo con formas propias, tinta alrededor y luz en dos planos.
import { CLASES, ESPECIES, especieDe } from '/comun/clases.js';
import { EQUIPO, LINEAS, lineaArma } from '/comun/equipo.js';
import { aspectoDe, numeroDe } from './aspecto.js';
export const T = window.THREE; T.ColorManagement.legacyMode = false;
export const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, suave = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));
export const golpeDe = (c, id) => CLASES[c].golpes[id] ?? CLASES[c].habilidades.find(h => h.id === id)?.golpe;
export const TINTA = '#22123a', rojoU = { value: new T.Color('#ff2a08') }, sombraU = { value: new T.Color('#5a3f9e') }, res = { value: new T.Vector2(1000, 700) }, grosor = { value: 2.6 };
// Luz pareja, sombra de un solo color y rayado de tinta en el borde de la sombra.
// dib: dibujo del animal (web/aspecto.js): tipo, color, escala, giro y ancho. Se pinta en el lugar, sin texturas.
const DIBUJAR = `
  if (uT > .5) {
    vec3 q = vL * uE * 6.; float cg = cos(uG), sg = sin(uG); q.xy = mat2(cg, -sg, sg, cg) * q.xy; float k = 0.;
    if (uT < 1.5) k = step(uA, fract(q.y * .8 + sin(q.x * 1.3 + q.z) * .12));
    else if (uT < 2.5) k = punto(q * .6, .38, 0.);
    else if (uT < 3.5) k = punto(q * .6, .32, 1.);
    else if (uT < 4.5) k = punto(q * 1.6, .24, 0.);
    else if (uT < 5.5) k = 1. - step(.3, abs(dot(sin(q * 1.2), cos(q.yzx * 1.2))));
    else k = step(.62, fract(q.y * .7 + dot(sin(q * .9), cos(q.zxy * .9)) * .35));
    diffuseColor.rgb = mix(diffuseColor.rgb, uP, k);
  }`;
const PUNTO = `
vec3 hz(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float punto(vec3 q, float r, float aro){ vec3 h = hz(floor(q)); float e = length(fract(q) - .5 - (h - .5) * .4), rr = r * (.6 + .4 * h.x); if (h.y < .22) return 0.; return aro > .5 ? step(e, rr) * step(rr * .55, e) : step(e, rr); }
`;
export const pinta = (c, o = {}) => {
  const { fina, dib, ...resto } = o, m = new T.MeshLambertMaterial({ color: c, ...resto });
  const D = m.userData.dib = { uR: { value: 0 }, uB: { value: 0 }, uT: { value: dib?.tipo ?? 0 }, uP: { value: new T.Color(dib?.color ?? '#000000') }, uE: { value: dib?.escala ?? 1 }, uG: { value: dib?.giro ?? 0 }, uA: { value: dib?.ancho ?? 0.5 } };
  m.customProgramCacheKey = () => (fina ? 'fina' : 'pinta') + (m.userData.unida ? '-u' : '');
  m.onBeforeCompile = s => { s.uniforms.uS = sombraU; s.uniforms.uRc = rojoU; Object.assign(s.uniforms, D); const u = m.userData.unida;
    s.vertexShader = (u ? 'attribute vec3 lugar; ' : '') + 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vL = ' + (u ? 'lugar' : 'position') + ';');
    s.fragmentShader = 'uniform vec3 uS, uP, uRc; uniform float uT, uE, uG, uA, uR, uB; varying vec3 vL;\n' + PUNTO + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + DIBUJAR + '\n  diffuseColor.rgb = mix(diffuseColor.rgb, uRc, uR);').replace('#include <output_fragment>', `
    float k = dot(reflectedLight.directDiffuse, vec3(1.)) / max(.002, dot(diffuseColor.rgb, vec3(1.)));
    float luz = smoothstep(.30, .34, k), raya = step(.55, fract((gl_FragCoord.x + gl_FragCoord.y) * ${(fina ? 0.16 : 0.11).toFixed(2)}));
    vec3 osc = diffuseColor.rgb * mix(uS, vec3(1.), .22) * 1.15;
    float medio = smoothstep(.10, .12, k) * (1. - luz); osc = mix(osc, mix(osc, diffuseColor.rgb, .55), medio * raya);
    outgoingLight = mix(osc, diffuseColor.rgb, luz) + diffuseColor.rgb * smoothstep(.93, .95, k) * .13 + totalEmissiveRadiance;
    outgoingLight = mix(outgoingLight, vec3(1.), uB); // destello blanco al recibir un golpe
    #include <output_fragment>`); }; return m;
};
const ROJO = rojoU.value;
const linea = new T.ShaderMaterial({ side: T.BackSide, uniforms: { c: { value: new T.Color(TINTA) }, r: res, g: grosor }, vertexShader: 'attribute vec3 suave; uniform vec2 r; uniform float g; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); vec3 n = normalize(mat3(projectionMatrix) * normalMatrix * suave); vec2 d = n.xy / max(.001, length(n.xy)); p.xy += d * g * 2. / r * p.w; gl_Position = p; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = linearToOutputTexel(vec4(c, 1.)); }' });
// Normales compartidas entre caras, para que el contorno no se abra en las puntas.
const lisa = g => { if (g.attributes.suave) return g; const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; for (let i = 0; i < p.count; i++) { const q = k(i), v = m.get(q) ?? m.set(q, V(0, 0, 0)).get(q); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); } const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) m.get(k(i)).clone().normalize().toArray(a, i * 3); g.setAttribute('suave', new T.BufferAttribute(a, 3)); return g; };
export const pieza = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const o = new T.Mesh(lisa(g), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.castShadow = true; o.receiveShadow = true; const l = new T.Mesh(g, linea); l.raycast = () => { }; o.add(l); return o; };
export const bola = (r, a = 18, b = 13) => new T.SphereGeometry(r, a, b), torno = (P, n = 20) => new T.LatheGeometry(P.map(p => new T.Vector2(p[0], p[1])), n);
// Lámina gruesa recortada (aletas, crestas, hojas). P en el plano XY; queda centrada en Z.
export const lamina = (P, e = 0.05, curva = true) => { const s = new T.Shape(); if (curva) { s.moveTo(...P[0]); s.splineThru(P.slice(1).map(p => new T.Vector2(...p))); } else P.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: e * 0.35, bevelSize: e * 0.35, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -e / 2); return g; };
// Cuerno, tentáculo o cola: tubo que se afina.
export const cuerno = (P, r0, r1, n = 12) => { const c = new T.CatmullRomCurve3(P.map(p => V(...p))), g = new T.TubeGeometry(c, n, 1, 8), p = g.attributes.position, q = V(0, 0, 0); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= 8; j++) { const k = i * 9 + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, q.x, q.y, q.z); } } g.computeVertexNormals(); return g; };
// Junta las piezas del mismo color que se mueven juntas en una sola malla, con una sola línea de tinta: se ve igual y el celular dibuja mucho menos.
// Sin quietos, junta solo hermanas (cada grupo sigue moviéndose). Con quietos, aplana todo lo que cuelga de raiz: solo para lo que no se mueve.
// El color de cada pieza pasa a sus vértices. El dibujo del animal sigue pintándose con las medidas de cada pieza (atributo lugar).
const claveDe = (o, l) => { const m = o.material, d = m.userData.dib; return [m.side, m.transparent, m.opacity, m.customProgramCacheKey(), d.uT.value, ...(d.uT.value > 0.5 ? [d.uP.value.getHexString(), d.uE.value, d.uG.value, d.uA.value] : []), o.castShadow, o.receiveShadow, o.renderOrder, l].join('|'); };
export function unir(raiz, { quietos = false, excluir = [] } = {}) {
  raiz.updateMatrixWorld(true); const fuera = new Set(excluir), mats = {}, base = new T.Matrix4().copy(raiz.matrixWorld).invert(), grupos = new Map(), M = new T.Matrix4();
  raiz.traverse(o => {
    if (o === raiz || !o.isMesh || o.isInstancedMesh || !o.visible || fuera.has(o) || !o.material?.userData?.dib || o.material.map) return;
    const l = o.children.length === 1 && o.children[0].material === linea; if (o.children.length && !l) return;
    for (let p = o.parent; p !== raiz; p = p.parent) if (!p || fuera.has(p) || !p.visible) return;
    const dest = quietos ? raiz : o.parent, k = claveDe(o, l); let g = grupos.get(dest); if (!g) grupos.set(dest, g = new Map()); let q = g.get(k); if (!q) g.set(k, q = []); q.push(o);
  });
  let antes = 0, despues = 0;
  for (const [dest, g] of grupos) for (const lista of g.values()) {
    if (lista.length < 2) continue; antes += lista.length; despues++;
    const partes = lista.map(o => { const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; if (quietos) M.multiplyMatrices(base, o.matrixWorld); else { o.updateMatrix(); M.copy(o.matrix); } return [geo, M.clone(), o.geometry]; });
    const n = partes.reduce((a, [geo]) => a + geo.attributes.position.count, 0), conS = partes.every(([geo]) => geo.attributes.suave), P = new Float32Array(n * 3), C = new Float32Array(n * 3), col = new T.Color(), N = new Float32Array(n * 3), L = new Float32Array(n * 3), S = conS ? new Float32Array(n * 3) : null, v = V(0, 0, 0), nm = new T.Matrix3(); let k = 0;
    partes.forEach(([geo, A, orig], z) => {
      nm.getNormalMatrix(A); col.copy(lista[z].material.color); const p = geo.attributes.position, q = geo.attributes.normal, s = geo.attributes.suave, da = A.determinant() < 0; // espejado: dar vuelta cada triángulo
      for (let i = 0; i < p.count; i++, k++) { const j = da ? i - (i % 3) + [0, 2, 1][i % 3] : i; v.fromBufferAttribute(p, j); v.toArray(L, k * 3); col.toArray(C, k * 3); v.applyMatrix4(A).toArray(P, k * 3); v.fromBufferAttribute(q, j).applyMatrix3(nm).normalize().toArray(N, k * 3); if (S) v.fromBufferAttribute(s, j).applyMatrix3(nm).normalize().toArray(S, k * 3); }
      if (geo !== orig) geo.dispose();
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('lugar', new T.BufferAttribute(L, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); if (S) geo.setAttribute('suave', new T.BufferAttribute(S, 3)); geo.computeBoundingSphere();
    const o0 = lista[0], m0 = o0.material, d = m0.userData.dib, mat = mats[claveDe(o0, 0)] ??= pinta('#ffffff', { side: m0.side, transparent: m0.transparent, opacity: m0.opacity, vertexColors: true, fina: m0.customProgramCacheKey().startsWith('fina'), dib: d.uT.value > 0.5 ? { tipo: d.uT.value, color: d.uP.value.clone(), escala: d.uE.value, giro: d.uG.value, ancho: d.uA.value } : null }); mat.userData.unida = true; const m = new T.Mesh(geo, mat); m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; m.renderOrder = o0.renderOrder;
    if (o0.children.length) { const c = new T.Mesh(geo, linea); c.raycast = () => { }; m.add(c); }
    for (const o of lista) { o.parent.remove(o); o.geometry.dispose(); } dest.add(m);
  }
  return [antes, despues];
}
export const BANDO = [{ a: '#e8361f', b: '#ff8a3c', o: '#8f1524' }, { a: '#1f5fd6', b: '#38c1d9', o: '#17307f' }];
// La ropa de todos es de cuero: los bandos no llevan color (se distinguen por el lado del que salen). BANDO queda para la tribuna.
const ROPA = { a: '#8a5a3a', b: '#c99a5b', o: '#6b3f26' };
const HUESO = '#fff0cf', ORO = '#ffc02e', FIERRO = '#dfe9f2', NEGRO = '#2b1a45';
// Lo animal lleva el aspecto propio (web/aspecto.js): an() con su dibujo, al() del color liso. La ropa (C) es igual para todos.
const an = (A, col = A.a, o = {}) => pinta(col, { ...o, dib: A.dibujo ? { tipo: A.dibujo, color: A.p, escala: A.escala, giro: A.giro, ancho: A.ancho } : null }), al = (col, o) => pinta(col, o);

// ---- Cabezas. Miran a +z. Devuelven piezas que se mecen: [grupo, eje, fuerza]
const ojos = (h, x, y, z, r = 0.075, c = HUESO) => { for (const s of [-1, 1]) { h.add(pieza(bola(r, 9, 7), pinta(c), s * x, y, z)); h.add(pieza(bola(r * 0.5, 7, 6), pinta(NEGRO), s * (x + r * 0.18), y + r * 0.1, z + r * 0.72)); } };
const CABEZA = {
  tatu(h, C, A) { // orejas cortas abiertas, hocico largo y casco de placas
    const m = an(A), v = al(A.o), o = al(A.o), cara = al(A.b); h.add(pieza(bola(0.28), cara, 0, -0.04, 0.02)); h.add(pieza(cuerno([[0, -0.06, 0.16], [0, -0.1, 0.36], [0, -0.14, 0.54]], 0.17, 0.065, 7), cara)); h.add(pieza(bola(0.075, 9, 7), pinta(NEGRO), 0, -0.14, 0.55)); ojos(h, 0.18, 0.05, 0.2, 0.06);
    [[0.31, 0.16, m], [0.33, 0.02, v], [0.32, -0.13, m]].forEach(([q, z, c]) => h.add(pieza(new T.SphereGeometry(q, 16, 8, 0, 2 * PI, 0, 1.25), c, 0, 0.0, z - 0.06, -0.35 + (0.16 - z) * -1.4, 0, 0, [1, 1, 0.8]))); h.add(pieza(lamina([[-0.13, 0], [0.13, 0], [0, -0.22]], 0.05, false), o, 0, 0.27, 0.2, -1.05, 0, 0));
    const R = []; for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 0.22, 0.18, -0.08); g.rotation.set(-0.2, 0, s * -0.75); h.add(g); g.add(pieza(lamina([[-0.08, 0], [0.08, 0], [0.13, 0.15], [0, 0.29], [-0.13, 0.15]], 0.06), cara)); g.add(pieza(lamina([[-0.035, 0.04], [0.035, 0.04], [0.065, 0.14], [0, 0.22], [-0.065, 0.14]], 0.02), o, 0, 0, 0.05)); R.push([g, 'x', 0.4]); } return R;
  },
  halcon(h, C, A) { // pico corvo, ceño y plumas para atrás
    const m = an(A), w = al(A.b), o = pinta(ORO), R = []; h.add(pieza(bola(0.29), w, 0, -0.03, 0.02, 0, 0, 0, [0.94, 1, 1])); h.add(pieza(new T.SphereGeometry(0.32, 18, 9, 0, 2 * PI, 0, 1.45), m, 0, 0.0, -0.03, -0.22, 0, 0, [0.98, 1, 1.05])); h.add(pieza(cuerno([[0, 0.03, 0.2], [0, 0.07, 0.42], [0, -0.03, 0.58], [0, -0.24, 0.56]], 0.17, 0.018, 9), o)); ojos(h, 0.19, 0.05, 0.2, 0.082, ORO);
    for (const s of [-1, 1]) h.add(pieza(cuerno([[s * 0.05, 0.09, 0.32], [s * 0.18, 0.14, 0.28], [s * 0.3, 0.19, 0.13]], 0.05, 0.03, 7), al(A.o)));
    // cresta parada de punta a nuca: lo que lo distingue desde arriba y de espaldas
    const g = new T.Group(), cr = al(A.o); g.position.set(0, 0.24, 0); h.add(g); R.push([g, 'x', 0.35]); [[0.16, 0.3, 0.2], [0.03, 0.42, -0.15], [-0.11, 0.4, -0.5], [-0.24, 0.3, -0.85]].forEach(([z, l, r], j) => g.add(pieza(lamina([[-0.04, 0], [0.04, 0], [0.09, l * 0.5], [0, l], [-0.09, l * 0.5]], 0.08), cr, 0, 0, z, r, PI / 2, 0))); return R;
  },
  avispa(h, C, A) { // ojos enormes, antenas y mandíbulas
    const m = an(A), n = al(A.p), v = al(A.b), R = []; h.add(pieza(bola(0.27), m, 0, 0, 0, 0, 0, 0, [0.95, 1.08, 0.86])); for (const s of [-1, 1]) { h.add(pieza(bola(0.19), al(A.o), s * 0.2, 0.09, 0.1, 0.1, 0, s * -0.25, [0.72, 1.22, 0.95])); h.add(pieza(bola(0.05, 8, 6), pinta(HUESO), s * 0.27, 0.2, 0.22)); h.add(pieza(cuerno([[s * 0.06, -0.18, 0.18], [s * 0.15, -0.26, 0.27], [s * 0.03, -0.33, 0.31]], 0.06, 0.015, 6), n)); const g = new T.Group(); g.position.set(s * 0.09, 0.22, 0.12); h.add(g); g.add(pieza(cuerno([[0, 0, 0], [s * 0.12, 0.26, 0.1], [s * 0.26, 0.38, 0.34], [s * 0.34, 0.32, 0.52]], 0.045, 0.028, 9), n)); g.add(pieza(bola(0.055, 8, 6), v, s * 0.34, 0.32, 0.53)); R.push([g, 'x', 0.7]); } h.add(pieza(lamina([[-0.1, 0.1], [0.1, 0.1], [0.05, -0.1], [-0.05, -0.1]], 0.05, false), n, 0, 0.24, 0.12, -0.7, 0, 0)); return R;
  },
  cangrejo(h, C, A) { // caparazón ancho con púas y ojos en antena
    const m = an(A), v = al(A.b), o = al(A.o), R = []; h.add(pieza(torno([[0, -0.2], [0.3, -0.18], [0.45, -0.02], [0.4, 0.13], [0.2, 0.24], [0, 0.27]], 18), m, 0, 0, -0.02, 0.12, 0, 0, [1.08, 1, 0.84])); h.add(pieza(bola(0.27), v, 0, -0.13, 0.08, 0, 0, 0, [1.1, 0.62, 0.95])); for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i < 3 ? -1 : 1) * (0.62 + (i % 3) * 0.42) + PI / 2; h.add(pieza(new T.ConeGeometry(0.075, 0.2, 7), o, Math.sin(a) * 0.46, 0.05, Math.cos(a) * 0.36 - 0.02, PI / 2, 0, -a)); }
    for (const [x, z] of [[-0.14, -0.1], [0.14, -0.1], [0, 0.04]]) h.add(pieza(bola(0.06, 8, 6), v, x, 0.21, z, 0, 0, 0, [1, 0.6, 1])); for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 0.15, 0.12, 0.24); h.add(g); g.add(pieza(cuerno([[0, 0, 0], [s * 0.05, 0.14, 0.05], [s * 0.07, 0.26, 0.07]], 0.05, 0.04, 6), v)); g.add(pieza(bola(0.1, 11, 9), pinta(HUESO), s * 0.07, 0.31, 0.08)); g.add(pieza(bola(0.05, 8, 6), pinta(NEGRO), s * 0.08, 0.33, 0.155)); R.push([g, 'x', 0.7]); h.add(pieza(cuerno([[s * 0.07, -0.18, 0.28], [s * 0.13, -0.27, 0.36], [s * 0.02, -0.33, 0.38]], 0.055, 0.02, 6), m)); } return R;
  },
  pulpo(h, C, A) { // pulpo
    const m = an(A), v = al(A.o), R = []; h.add(pieza(torno([[0, -0.16], [0.24, -0.14], [0.36, 0.06], [0.37, 0.28], [0.33, 0.4], [0.24, 0.5], [0.12, 0.56], [0, 0.58]], 22), m, 0, 0.02, -0.06, -0.28, 0, 0)); h.add(pieza(bola(0.24), al(A.b), 0, -0.12, 0.07)); ojos(h, 0.2, 0.09, 0.24, 0.1, ORO); for (const [x, y] of [[-0.16, 0.4], [0.12, 0.48], [0, 0.32]]) h.add(pieza(bola(0.055, 8, 6), v, x, y, 0.12));
    for (let i = 0; i < 8; i++) { const a = 0.75 + i * (2 * PI - 1.5) / 7, g = new T.Group(); g.position.set(Math.sin(a) * 0.2, -0.08, Math.cos(a) * 0.2 - 0.04); g.rotation.y = a; h.add(g); g.add(pieza(cuerno([[0, 0.02, 0], [0, -0.02, 0.2], [0.04, -0.24, 0.34], [0.12, -0.34, 0.5], [0.2, -0.24, 0.6]], 0.095, 0.022), m)); R.push([g, 'x', 0.8 + (i % 3) * 0.25]); } return R;
  },
  toro(h, C, A) {
    const m = an(A), v = al(A.b), w = al(A.cuernos ?? HUESO); h.add(pieza(torno([[0, -0.32], [0.2, -0.3], [0.3, -0.05], [0.31, 0.14], [0.2, 0.3], [0, 0.34]]), m, 0, 0, 0, 0.2, 0, 0, [1, 1, 1.1])); h.add(pieza(bola(0.19, 11, 9), v, 0, -0.14, 0.3, 0, 0, 0, [1.15, 0.8, 0.85])); for (const s of [-1, 1]) { h.add(pieza(bola(0.035, 6, 5), pinta(NEGRO), s * 0.09, -0.12, 0.46)); h.add(pieza(cuerno([[s * 0.2, 0.18, 0], [s * 0.52, 0.22, 0.02], [s * 0.74, 0.36, 0.2], [s * 0.7, 0.5, 0.5]], 0.125, 0.02), w)); } h.add(pieza(new T.TorusGeometry(0.1, 0.028, 6, 14), pinta(ORO), 0, -0.24, 0.45)); ojos(h, 0.2, 0.08, 0.25, 0.06); h.add(pieza(bola(0.17, 8, 6), al(A.o), 0, 0.3, 0.05, 0, 0, 0, [1, 0.6, 1.1])); return [];
  },
};
// Los jefes del Coliseo. Más grandes (ver la escala en Bestia) y con una corona de oro: se los reconoce de lejos.
const corona = (h, y = 0.3) => { const o = pinta(ORO); h.add(pieza(new T.TorusGeometry(0.22, 0.04, 6, 16), o, 0, y, -0.02, PI / 2 - 0.25, 0, 0)); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; h.add(pieza(new T.ConeGeometry(0.05, 0.16, 5), o, Math.sin(a) * 0.22, y + 0.09, Math.cos(a) * 0.2 - 0.02)); } };
CABEZA.tiburon = (h, C, A) => { // hocico en punta, panza clara, dientes y aleta arriba
  const m = an(A), v = al(A.b); h.add(pieza(torno([[0, -0.3], [0.24, -0.24], [0.3, -0.02], [0.27, 0.16], [0.14, 0.3], [0, 0.34]], 16), m, 0, 0, 0.04, PI / 2 + 0.15, 0, 0, [1, 1.2, 0.9])); h.add(pieza(cuerno([[0, -0.02, 0.2], [0, -0.04, 0.42], [0, -0.06, 0.6]], 0.2, 0.05, 8), m));
  h.add(pieza(bola(0.2, 12, 9), v, 0, -0.16, 0.22, 0, 0, 0, [1.1, 0.5, 1.2])); for (let i = -3; i <= 3; i++) h.add(pieza(new T.ConeGeometry(0.03, 0.08, 4), pinta(HUESO), i * 0.05, -0.12, 0.38 - Math.abs(i) * 0.03, PI, 0, 0)); ojos(h, 0.2, 0.05, 0.2, 0.05, NEGRO);
  h.add(pieza(lamina([[-0.16, 0], [0.18, 0], [0.04, 0.34]], 0.05), m, 0, 0.18, -0.08, 0, PI / 2, 0)); corona(h, 0.26); return [];
};
CABEZA.oso = (h, C, A) => { // cara redonda, orejas chicas y hocico claro
  const m = an(A), v = al(A.b), R = []; h.add(pieza(bola(0.33), m, 0, 0, 0, 0, 0, 0, [1.1, 1, 1])); h.add(pieza(bola(0.17, 11, 9), v, 0, -0.1, 0.27, 0, 0, 0, [1.1, 0.8, 0.95])); h.add(pieza(bola(0.07, 8, 6), pinta(NEGRO), 0, -0.04, 0.42)); ojos(h, 0.14, 0.07, 0.27, 0.05, NEGRO);
  for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * 0.25, 0.25, -0.02); h.add(g); g.add(pieza(bola(0.11, 9, 7), m, 0, 0, 0, 0, 0, 0, [1, 1, 0.55])); g.add(pieza(bola(0.06, 8, 6), al(A.o), 0, 0, 0.05, 0, 0, 0, [1, 1, 0.4])); R.push([g, 'z', 0.3]); } corona(h, 0.32); return R;
};
CABEZA.aguila = (h, C, A) => { // cabeza blanca, pico amarillo enorme y ceño
  const w = al(A.b), o = pinta('#ffc02e'), R = []; h.add(pieza(bola(0.3), w, 0, -0.02, 0.02, 0, 0, 0, [0.95, 1, 1.05])); h.add(pieza(cuerno([[0, 0.02, 0.22], [0, 0.06, 0.42], [0, -0.04, 0.58], [0, -0.24, 0.56]], 0.16, 0.02, 9), o)); ojos(h, 0.18, 0.07, 0.22, 0.075, ORO);
  for (const s of [-1, 1]) h.add(pieza(cuerno([[s * 0.04, 0.12, 0.33], [s * 0.18, 0.17, 0.29], [s * 0.3, 0.21, 0.12]], 0.06, 0.03, 7), al(A.o))); [-1, 0, 1].forEach(i => { const g = new T.Group(); g.position.set(i * 0.1, 0.12, -0.2); g.rotation.set(0.25, i * 0.4, 0); h.add(g); g.add(pieza(lamina([[0, -0.07], [-0.02, 0.1], [-0.36, 0.16], [-0.5, 0.05], [-0.3, -0.04]], 0.05), w, 0, 0, 0, 0, -PI / 2, 0)); R.push([g, 'x', 0.3]); }); corona(h, 0.3); return R;
};
// Novato: cara de persona, casco liso y una cresta que dice de qué elemento es su ludus.
CABEZA.novato = (h, C, A, a) => {
  const m = pinta(C.a), v = pinta(C.b), p = pinta(A.piel), x = pinta({ agua: '#38c1d9', tierra: '#ffa04a', aire: '#fffaf0' }[a]), R = [], g = new T.Group(); h.add(pieza(bola(0.28), p, 0, -0.04, 0.02, 0, 0, 0, [0.95, 1.05, 1])); h.add(pieza(bola(0.055, 8, 6), p, 0, -0.07, 0.31)); ojos(h, 0.11, 0.02, 0.24, 0.055);
  h.add(pieza(new T.SphereGeometry(0.335, 18, 9, 0, 2 * PI, 0, 1.5), m, 0, 0.02, -0.03, -0.18, 0, 0)); h.add(pieza(new T.TorusGeometry(0.325, 0.045, 7, 20), v, 0, 0.05, -0.03, PI / 2 - 0.18, 0, 0)); for (const s of [-1, 1]) h.add(pieza(lamina([[-0.09, 0.06], [0.09, 0.06], [0.05, -0.26], [-0.05, -0.2]], 0.05, false), v, s * 0.29, -0.06, 0.03, 0, s * PI / 2, 0));
  g.position.set(0, 0.3, -0.05); h.add(g); R.push([g, 'x', a === 'aire' ? 0.7 : 0.35]);
  if (a === 'agua') g.add(pieza(lamina([[0.3, -0.04], [0.16, 0.2], [-0.06, 0.38], [-0.36, 0.4], [-0.26, 0.2], [-0.32, -0.1], [0, 0]], 0.07), x, 0, 0, 0, 0, -PI / 2, 0));
  if (a === 'tierra') [-0.17, 0, 0.17].forEach((q, i) => g.add(pieza(new T.ConeGeometry(i === 1 ? 0.13 : 0.1, i === 1 ? 0.34 : 0.24, 5), x, q, i === 1 ? 0.12 : 0.05, 0, 0, 0, -q * 1.6)));
  if (a === 'aire') for (const s of [-1, 0, 1]) g.add(pieza(lamina([[-0.05, 0], [0.05, 0], [0.12, 0.34], [0, 0.62 - Math.abs(s) * 0.12], [-0.12, 0.34]], 0.035), x, s * 0.05, 0, -0.06, -0.7, s * 0.5, s * -0.35));
  return R;
};
const PLACAS = C => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d'); x.fillStyle = C.o; x.fillRect(0, 0, 256, 320); x.lineWidth = 8; x.strokeStyle = TINTA; for (let f = 0; f < 6; f++) for (let i = -1; i < 5; i++) { const cx = i * 68 + (f % 2) * 34 + 26, cy = f * 58 + 14; x.fillStyle = f === 2 || f === 3 ? C.b : C.a; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 6; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); } x.closePath(); x.fill(); x.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
// Metal según el nivel de la pieza: hierro, bronce, acero de Nórico.
const METAL = ['#dfe9f2', '#dfe9f2', '#eaa04e', '#b9ecff'], RAMA = { tierra: '#ffa04a', agua: '#38c1d9', aire: '#fffaf0' }, CUERO = '#8a5a3a';
const espadon = (metal = FIERRO, k = 1) => { const g = new T.Group(); g.scale.set(k, 1, 1 + (k - 1) * 0.6); g.add(pieza(new T.CylinderGeometry(0.05, 0.05, 0.5, 7), pinta('#7a3d2a'), 0, 0, -0.12, PI / 2, 0, 0)); g.add(pieza(bola(0.085, 9, 7), pinta(ORO), 0, 0, -0.4)); g.add(pieza(cuerno([[-0.34, 0, 0.24], [-0.18, 0, 0.13], [0.18, 0, 0.13], [0.34, 0, 0.24]], 0.055, 0.055, 9), pinta(ORO))); g.add(pieza(lamina([[0.16, -0.15], [1.35, -0.2], [1.72, 0], [1.35, 0.2], [0.16, 0.15]], 0.07, false), pinta(metal), 0, 0, 0, 0, -PI / 2, 0)); g.add(pieza(lamina([[0.2, -0.035], [1.2, -0.03], [1.2, 0.03], [0.2, 0.035]], 0.09, false), pinta('#8c9bb8'), 0, 0, 0, 0, -PI / 2, 0)); return g; };
function hoja(curva, metal = FIERRO) { const g = new T.Group(); g.add(pieza(new T.CylinderGeometry(0.045, 0.045, 0.24, 7), pinta(NEGRO), 0, 0, 0, PI / 2, 0, 0)); g.add(pieza(new T.BoxGeometry(0.3, 0.07, 0.08), pinta(ORO), 0, 0, 0.13)); g.add(pieza(curva ? lamina([[0.12, -0.07], [0.5, -0.1], [0.78, 0.06], [0.98, 0.42], [0.66, 0.28], [0.42, 0.1], [0.12, 0.08]], 0.045) : lamina([[0.12, -0.085], [0.72, -0.1], [0.98, 0], [0.72, 0.1], [0.12, 0.085]], 0.045, false), pinta(metal), 0, 0, 0, 0, -PI / 2, 0)); return g; }
function vara(tri, metal = FIERRO) { const g = new T.Group(); g.add(pieza(new T.CylinderGeometry(0.042, 0.042, 2.1, 7), pinta('#7a3d2a'), 0, 0, 0.3, PI / 2, 0, 0)); if (tri) { g.add(pieza(lamina([[-0.3, 0.62], [-0.24, 0.08], [0, -0.02], [0.24, 0.08], [0.3, 0.62], [0.2, 0.56], [0.15, 0.18], [0.05, 0.14], [0, 0.78], [-0.05, 0.14], [-0.15, 0.18], [-0.2, 0.56]], 0.05, false), pinta(metal), 0, 0, 1.28, PI / 2, 0, 0)); } else { g.add(pieza(lamina([[0, 0], [-0.13, 0.16], [0, 0.56], [0.13, 0.16]], 0.05, false), pinta(metal), 0, 0, 1.3, PI / 2, 0, 0)); g.add(pieza(new T.TorusGeometry(0.09, 0.05, 6, 10), pinta(ORO), 0, 0, 1.28)); } return g; }
export const mallaRed = r => { const m = new T.Mesh(new T.SphereGeometry(r, 10, 6, 0, 2 * PI, 0, 1.7), new T.MeshBasicMaterial({ color: '#fff6da', wireframe: true })); return m; };

// Sin equipo (retratos, demo): lo que trae su clase. Con equipo (la pelea): arma, otra mano y armadura como las tiene puestas.
const ESCUDO_DE = { tatu: 'scutumMadera', avispa: 'parmaMadera', pulpo: 'redCanamo' };
const equipoDe = (g, w) => g.equipo ?? { arma: Object.keys(EQUIPO).find(k => EQUIPO[k].linea === lineaArma(w) && EQUIPO[k].nivel === 1), ...(ESCUDO_DE[w] || CLASES[w].novato ? { escudo: ESCUDO_DE[w] ?? 'parmaMadera' } : {}) };
// Cómo se ve cada arma: con la forma y las poses de la clase que la usa de siempre.
const VE = { espada: 'espada', livianas: 'halcon', mandoble: 'toro', lanza: 'avispa', tridente: 'pulpo', pinza: 'cangrejo' };

export class Bestia {
  // asp: el número de aspecto del gladiador. Sin él sale del nombre.
  constructor(g, i, asp) {
    // e: la especie (cabeza, patas, cola, alas, caparazón). w: el arma (lo que tiene en las manos, escudo y poses).
    const C = ROPA, e = this.e = especieDe(g), w = this.w = g.clase, eq = this.eq = equipoDe(g, w), EA = EQUIPO[eq.arma], v = this.v = VE[EA?.linea ?? lineaArma(w)], metal = METAL[EA?.nivel ?? 1], ES = EQUIPO[eq.escudo], AR = EQUIPO[eq.armadura], A = this.A = aspectoDe(e, numeroDe(asp, g.nombre)), piel = pinta(A.piel), tela = pinta(C.a), tel2 = pinta(C.b), oro = pinta(ORO); this.i = i;
    const G = () => new T.Group(), en = (p, x, y, z) => { const q = G(); q.position.set(x, y, z); p.add(q); return q; };
    this.raiz = G(); this.cuerpo = G(); this.raiz.add(this.cuerpo); const c = this.cadera = G(); this.cuerpo.add(c);
    // pecho en V, bien ancho: es lo que más se ve desde arriba
    c.add(pieza(torno([[0, -0.36], [0.46, -0.34], [0.36, -0.1], [0.25, 0.1], [0, 0.12]], 10), tela)); c.add(pieza(new T.TorusGeometry(0.25, 0.065, 7, 16), oro, 0, 0.08, 0, PI / 2, 0, 0)); this.panos = [0, PI].map((a, k) => { const q = en(c, 0, 0.04, k ? -0.24 : 0.24); q.add(pieza(lamina([[-0.13, 0], [0.13, 0], [0.17, -0.5], [0, -0.6], [-0.17, -0.5]], 0.04, false), tel2)); return q; });
    const t = this.torso = en(c, 0, 0.1, 0); t.add(pieza(torno([[0, 0], [0.22, 0], [0.27, 0.16], [0.42, 0.42], [0.36, 0.56], [0, 0.62]], 12), piel, 0, 0, 0, 0, 0, 0, [1.05, 1, 0.68]));
    if (AR) { // una sola armadura: túnica, túnica con hombreras o media coraza. El color dice la rama.
      const ro = pinta(RAMA[LINEAS[AR.linea].color] ?? HUESO), nv = AR.nivel, hm = nv >= 3 ? pinta(METAL[3]) : pinta(CUERO); t.add(pieza(torno([[0, 0.02], [0.25, 0.02], [0.3, 0.16], [0.45, 0.42], [0.38, 0.55], [0, 0.6]], 12), ro, 0, 0, 0, 0, 0, 0, [1.08, 1, 0.74]));
      if (nv >= 2) { for (const s of [-1, 1]) t.add(pieza(new T.SphereGeometry(0.22, 12, 6, 0, 2 * PI, 0, 1.4), hm, s * 0.44, 0.5, 0, 0, 0, s * -0.5, [1, 0.7, 1])); t.add(pieza(new T.TorusGeometry(0.29, 0.04, 6, 16), pinta(CUERO), 0, 0.05, 0, PI / 2, 0, 0, [1, 0.72, 1])); }
      if (nv >= 3) t.add(pieza(new T.SphereGeometry(0.46, 14, 8, PI / 2 - 0.9, 1.8, 0.5, 1.1), pinta(METAL[3]), 0, 0.3, -0.08, 0, 0, 0, [1, 1, 0.72])); } for (const x of [-0.17, 0.17]) t.add(pieza(bola(0.17, 10, 8), piel, x, 0.38, 0.16, 0, 0, 0, [1.05, 0.85, 0.65]));
    const cab = this.cabeza = en(t, 0, 0.86, 0.04); cab.scale.setScalar(1.12); this.mece = (CABEZA[e] ?? CABEZA.novato)(cab, C, A, ESPECIES[e].ambiente); this.novato = !!CLASES[w].novato; this.bas = this.mece.map(([q, a]) => q.rotation[a]);
    const brazo = (s, arm) => { const h = en(t, s * 0.46, 0.47, 0); h.add(pieza(bola(0.19, 11, 9), arm ? oro : piel)); h.add(pieza(cuerno([[0, 0, 0], [0, -0.16, 0], [0, -0.33, 0]], 0.15, 0.11, 5), piel)); const q = en(h, 0, -0.32, 0); q.add(pieza(cuerno([[0, 0.02, 0], [0, -0.16, 0], [0, -0.32, 0]], 0.125, 0.13, 5), arm ? pinta(HUESO) : piel)); if (arm) for (const y of [-0.07, -0.17, -0.27]) q.add(pieza(new T.TorusGeometry(0.128, 0.026, 6, 12), tel2, 0, y, 0, PI / 2, 0, 0)); const m = en(q, 0, -0.36, 0); m.add(pieza(bola(0.12, 9, 7), piel)); return [h, q, m]; };
    const zurdo = v === 'pulpo'; [this.hD, this.cD, this.mD] = brazo(-1, !zurdo); [this.hI, this.cI, this.mI] = brazo(1, zurdo || ['halcon', 'toro'].includes(v));
    const pata = s => { const p = en(c, s * 0.19, -0.1, 0); p.add(pieza(cuerno([[0, 0, 0], [0, -0.2, 0], [0, -0.4, 0]], 0.2, 0.13, 5), piel)); const r = en(p, 0, -0.38, 0); r.add(pieza(cuerno([[0, 0.03, 0], [0, -0.18, 0], [0, -0.38, 0]], 0.13, 0.12, 5), e === 'pulpo' ? piel : ['halcon', 'avispa'].includes(e) ? pinta(NEGRO) : oro)); r.add(pieza(bola(0.15, 9, 7), pinta(e === 'halcon' ? ORO : NEGRO), 0, -0.4, 0.08, 0, 0, 0, [0.95, 0.55, 1.5])); return [p, r]; }; [this.pD, this.rD] = pata(-1);[this.pI, this.rI] = pata(1);
    this.asta = v === 'pulpo' || v === 'avispa'; this.arma = this.asta ? vara(v === 'pulpo', metal) : v === 'toro' ? espadon(metal, [1, 1, 1.12, 1.25][EA?.nivel ?? 1]) : hoja(false, metal); this.mD.add(this.arma); if (v === 'halcon') this.mI.add(hoja(false, metal));
    if (v === 'pulpo') t.add(pieza(lamina([[-0.05, -0.15], [0.3, -0.2], [0.42, 0.12], [0.2, 0.42], [-0.1, 0.36]], 0.07), oro, 0.42, 0.5, 0, 0, PI / 2 - 0.5, 0)); if (ES?.linea === 'red') { this.redMano = mallaRed(0.24 + 0.03 * (ES.nivel - 1)); this.redMano.scale.y = 1.8; this.redMano.position.y = -0.24; this.mI.add(this.redMano); }
    // Lo animal del cuerpo: caparazón, cola, alas, aguijón o pinza.
    const cuelga = (p, x, y, z, eje, k) => { const q = en(p, x, y, z); this.mece.push([q, eje, k]); this.bas.push(0); return q; }; this.alas = [];
    if (e === 'tatu') { const ca = an(A), cb = al(A.o); // cúpula grande en bandas que tapa la espalda y hombreras de caparazón: de espaldas y desde arriba es una bola con rayas
      [[0.6, 0.56, 0], [0.68, 0.4, 1], [0.72, 0.22, 0], [0.7, 0.04, 1], [0.6, -0.14, 0]].forEach(([q, y, b]) => t.add(pieza(new T.SphereGeometry(q, 20, 9, 0, 2 * PI, 0, 1.3), b ? cb : ca, 0, y - 0.02, -0.14, -1.1, 0, 0, [1.02, 0.66, 0.66]))); for (const s of [-1, 1]) t.add(pieza(new T.SphereGeometry(0.27, 14, 7, 0, 2 * PI, 0, 1.25), ca, s * 0.44, 0.6, -0.02, 0, 0, s * -0.45, [1, 0.8, 1.05])); const q = cuelga(c, 0, -0.08, -0.3, 'x', 0.5); q.add(pieza(cuerno([[0, 0, 0], [0, -0.2, -0.24], [0, -0.34, -0.52], [0, -0.3, -0.78]], 0.13, 0.03), ca)); }
    if (e === 'toro') { const q = cuelga(c, 0, 0, -0.28, 'x', 0.8); q.add(pieza(cuerno([[0, 0, 0], [0, -0.1, -0.2], [0, -0.42, -0.3], [0, -0.62, -0.26]], 0.05, 0.03), an(A))); q.add(pieza(bola(0.1, 9, 7), al(A.o), 0, -0.68, -0.25, 0, 0, 0, [0.8, 1.5, 0.8])); t.add(pieza(cuerno([[-0.4, 0.5, -0.02], [0, 0.4, 0.3], [0.4, 0.5, -0.02]], 0.05, 0.05), oro)); }
    if (e === 'halcon' || e === 'aguila') { for (const s of [-1, 1]) { const w = en(t, s * 0.2, 0.46, -0.2); if (e === 'aguila') w.scale.setScalar(1.35); else w.scale.set(1.3, 1.15, 1.15); [[0.98, 0, A.o], [0.82, 0.05, A.a], [0.6, 0.1, A.b]].forEach(([l, z, col], k) => w.add(pieza(lamina([[0, 0.1], [l * 0.5, 0.2], [l, 0.02], [l * 0.93, -0.3], [l * 0.72, -0.24], [l * 0.66, -0.48 + k * 0.08], [l * 0.42, -0.34], [l * 0.32, -0.5 + k * 0.1], [0, -0.16]], 0.045), k === 1 ? an(A, col, { side: 2 }) : al(col, { side: 2 }), 0, 0, -0.06 + z, 0, s > 0 ? 0 : PI, 0))); this.alas.push([w, s, 0, e === 'halcon']); } const q = cuelga(c, 0, 0, -0.26, 'x', 0.6); for (const i of [-1, 0, 1]) q.add(pieza(lamina([[-0.07, 0], [0.07, 0], [0.12, -0.5], [0, -0.58], [-0.12, -0.5]], 0.04), i ? al(A.o) : an(A), i * 0.07, 0, -0.05 - (i ? 0 : 0.03), 0.75, 0, i * 0.3)); }
    if (e === 'avispa') { const ala = new T.MeshBasicMaterial({ color: '#fff6da', transparent: true, opacity: 0.62, side: 2, depthWrite: false }); for (const s of [-1, 1]) for (const k of [0, 1]) { const w = en(t, s * 0.14, 0.48 - k * 0.12, -0.22), l = k ? 0.72 : 1.05, a = new T.Mesh(lamina([[0, 0.05], [l * 0.55, 0.24], [l, 0.12], [l * 0.92, -0.08], [l * 0.45, -0.12], [0, -0.05]], 0.012), ala); a.rotation.y = s > 0 ? 0 : PI; a.add(new T.LineSegments(new T.EdgesGeometry(a.geometry, 60), new T.LineBasicMaterial({ color: TINTA }))); a.castShadow = true; w.add(a); this.alas.push([w, s, 1 + k]); }
      const q = cuelga(c, 0, 0.02, -0.24, 'x', 0.55); const pz = an(A); [[0.19, -0.02, -0.06], [0.24, -0.1, -0.24], [0.24, -0.2, -0.42], [0.19, -0.31, -0.58], [0.13, -0.41, -0.7]].forEach(([k, y, z]) => q.add(pieza(bola(k, 14, 10), pz, 0, y, z))); q.add(pieza(cuerno([[0, -0.44, -0.74], [0, -0.58, -0.84], [0, -0.74, -0.84]], 0.07, 0.01, 6), al(A.p))); }
    if (e === 'tiburon') { const m = an(A); t.add(pieza(lamina([[-0.3, 0], [0.3, 0], [0.02, 0.72], [-0.12, 0.6]], 0.07), m, 0, 0.55, -0.32, -0.35, PI / 2, 0)); const q = cuelga(c, 0, -0.05, -0.3, 'x', 0.7); q.add(pieza(cuerno([[0, 0, 0], [0, -0.16, -0.26], [0, -0.3, -0.5]], 0.14, 0.05, 7), m)); q.add(pieza(lamina([[0, 0], [0.32, 0.36], [0.12, 0], [0.26, -0.36]], 0.05, false), m, 0, -0.3, -0.52, 0, PI / 2, 0)); for (const s of [-1, 1]) for (const k of [0, 1, 2]) t.add(pieza(new T.BoxGeometry(0.02, 0.16, 0.05), al(A.o), s * 0.3, 0.6 - k * 0.07, 0.1)); }
    if (e === 'oso') { const m = an(A); t.add(pieza(bola(0.5, 16, 12), m, 0, 0.42, -0.2, 0, 0, 0, [1.1, 0.9, 0.7])); const q = cuelga(c, 0, -0.02, -0.3, 'x', 0.4); q.add(pieza(bola(0.12, 9, 7), m)); }
    if (v === 'cangrejo') { const nat = e === 'cangrejo', ca = nat ? an(A) : pinta(FIERRO), cb = nat ? al(A.b) : pinta('#8c9bb8'); this.cI.add(pieza(bola(0.17, 11, 9), ca, 0, -0.14, 0, 0, 0, 0, [1, 1.35, 1])); const p = this.pinza = en(this.mI, 0, 0.04, 0); p.add(pieza(bola(0.25, 14, 11), ca, 0, -0.12, 0, 0, 0, 0, [1.1, 1, 0.75])); this.dedos = [-1, 1].map(s => { const d = en(p, s * 0.09, -0.24, 0); d.add(pieza(cuerno([[0, 0.02, 0], [s * 0.2, -0.16, 0], [s * 0.2, -0.38, 0.02], [s * -0.03, -0.58, 0.03]], s > 0 ? 0.17 : 0.13, 0.03, 10), s > 0 ? ca : cb)); for (const y of [-0.24, -0.36]) d.add(pieza(new T.ConeGeometry(0.04, 0.09, 6), pinta(HUESO), s * 0.09, y, 0, 0, 0, s * PI / 2)); return [d, s]; }); }
    if (e === 'cangrejo') { const ca = an(A); for (const s of [-1, 1]) for (const k of [0, 1, 2]) t.add(pieza(cuerno([[s * 0.18, 0.36 - k * 0.13, -0.18], [s * 0.42, 0.42 - k * 0.14, -0.42], [s * 0.62, 0.14 - k * 0.14, -0.5]], 0.065, 0.02, 7), k % 2 ? al(A.o) : ca)); t.add(pieza(bola(0.34), ca, 0, 0.32, -0.16, 0, 0, 0, [1.15, 0.95, 0.62])); }
    const es = this.escudo = G(); t.add(es); if (ES?.linea === 'grande') { const r = 0.82, y = 1.3, R = 0.68; es.add(pieza(new T.CylinderGeometry(R, R, y, 14, 1, true, -r, r * 2), pinta('#ffffff', { map: PLACAS(C), side: 2 }), 0, 0, -0.52)); for (const q of [-1, 1]) { es.add(pieza(new T.TorusGeometry(R, 0.05, 7, 14, r * 2), oro, 0, q * y / 2, -0.52, PI / 2, 0, PI / 2 - r)); es.add(pieza(new T.CylinderGeometry(0.05, 0.05, y, 7), oro, Math.sin(q * r) * R, 0, Math.cos(r) * R - 0.52)); } es.add(pieza(new T.ConeGeometry(0.15, 0.24, 9), oro, 0, 0, 0.24, PI / 2, 0, 0)); }
    if (ES?.linea === 'redondo') { const k = [1, 1, 1.08, 1.15][ES.nivel]; es.add(pieza(torno([[0, -0.05], [0.33, -0.05], [0.35, 0], [0.31, 0.04], [0, 0.07]], 18), pinta(ES.nivel > 1 ? METAL[ES.nivel] : '#a8623f'), 0, 0, 0, PI / 2, 0, 0, k)); es.add(pieza(new T.TorusGeometry(0.33 * k, 0.045, 7, 20), tel2)); es.add(pieza(bola(0.1, 10, 8), oro, 0, 0, 0.07)); }
    this.conEscudo = !!es.children.length; this.atrapa = mallaRed(0.95); this.atrapa.scale.y = 1.4; this.atrapa.position.y = 0.75; this.raiz.add(this.atrapa);
    const venda = (p, r, y) => { const m = pieza(new T.CylinderGeometry(r, r, 0.15, 9), pinta('#c4123c'), 0, y, 0); m.visible = false; p.add(m); return m; }; this.marcas = { pierna: venda(this.pD, 0.19, -0.2), brazo: venda(this.hD, 0.15, -0.22), torso: pieza(bola(0.15, 9, 7), pinta('#c4123c'), 0.2, 0.22, 0.2, 0, 0, 0, [1, 1, 0.45]), cabeza: pieza(bola(0.12, 8, 6), pinta('#c4123c'), 0.18, 0.28, 0.12) }; t.add(this.marcas.torso); cab.add(this.marcas.cabeza);
    this.brillo = new T.Mesh(new T.OctahedronGeometry(0.17, 0), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.brillo.position.z = this.asta ? 1.7 : v === 'toro' ? 1.65 : 0.95; this.brillo.visible = false; this.mD.add(this.brillo);
    this.j = {}; this.paso = i * 2; this.ang = i ? -PI / 2 : PI / 2; this.giro = 0; this.sacude = 0; this.sec = [0, 0]; this.raiz.position.set(g.x, 0, g.y); this.raiz.scale.setScalar({ tatu: 1.1, toro: 1.22, halcon: 1.02, avispa: 1, tiburon: 1.42, oso: 1.5, aguila: 1.36 }[e] ?? 1.08); if (['halcon', 'avispa', 'aguila'].includes(e)) { t.scale.set(0.9, 1, 0.9); c.scale.x = 0.92; }; this.cadera.position.y = 0.94;
    unir(this.raiz, { excluir: Object.values(this.marcas) });
  }
  // Pose buscada según lo que está haciendo. Devuelve ángulos y a qué velocidad llegar.
  pose(g, t, fin) {
    const a = this.asta, b = { hD: 0.35, cD: a ? -1.55 : -1.35, mD: a ? 1.2 : 0.75, zD: -0.22, hI: this.conEscudo ? -0.55 : -0.35, cI: -1.15, zI: 0.25, tx: 0.12, ty: a ? -0.35 : -0.25, cab: 0, y: -0.07, ex: 0.27, ey: 0.2, ez: 0.5, er: 0.25, sep: 0.3, inc: 0, alto: 0, v: 12 };
    if (this.v === 'halcon') { b.hI = -0.5; b.cI = -1.2; b.ty = 0; }
    if (this.v === 'toro') Object.assign(b, { hD: -0.45, cD: -0.95, mD: -0.25, zD: 0.5, ty: 0.1 });
    if (fin === 'gana') return { ...b, hD: -2.9 + Math.sin(t * 7) * 0.12, cD: -0.15, mD: 0.4, zD: -0.25, tx: -0.12, ty: 0, y: 0, sep: 0.12, ey: 0.05, v: 7 };
    if (fin === 'rinde') return { ...b, hD: 0.2, cD: -0.2, mD: 0.9, hI: -2.85, cI: -0.15, zI: 0.1, tx: 0.2, ty: 0, y: -0.42, rodilla: 1, ex: 0.55, ey: -0.45, ez: 0.1, er: 1, v: 6 };
    if (fin === 'muere' || fin === 'duerme') return { ...b, hD: -0.7, cD: -0.3, hI: -0.9, cI: -0.3, zD: -0.8, zI: 0.8, inc: -1.5, alto: 0.22, sep: 0.15, tx: 0, ex: 0.75, ey: -0.1, ez: 0, v: 5 };
    const ge = g.est;
    if (ge === 'prepara' || (ge === 'recupera' && g.ult !== 'red')) {
      const id = ge === 'prepara' ? g.golpe : g.ult, d = golpeDe(this.w, id); if (!d) return b;
      const carga = ge === 'prepara' && g.te > 0.1, q = { ...b, v: carga ? 15 : 34, sep: 0.75, y: -0.16 };
      if (ge === 'recupera' && g.te < d.rec * 0.45) return { ...b, v: 9 };
      if (d.tipo === 'gancho') return carga ? { ...q, hD: -1.5, cD: -0.3, mD: 1.3, ty: 0.3, tx: 0.45 } : { ...q, hD: 0.7, cD: -1.9, mD: 1, ty: -0.7, tx: -0.3 };
      if (d.tipo === 'estocada') return carga ? { ...q, hD: 0.9, cD: -1.9, mD: a ? 1 : 1.05, ty: -0.75, tx: 0.05 } : { ...q, hD: -1.35, cD: -0.12, mD: a ? 1.45 : 1.5, ty: 0.65, tx: 0.42 };
      if (d.tipo === 'escudo') return carga ? { ...q, ez: 0.25, ty: 0.5, tx: 0 } : { ...q, ez: 0.95, ex: 0.05, er: 0, ty: -0.3, tx: 0.45, hI: -1.4, cI: -0.3 };
      if (d.tipo === 'reves') return carga ? { ...q, hI: -2.3, cI: -0.9, zI: 0.6, ty: 0.7 } : { ...q, hI: -0.7, cI: -0.1, zI: -0.5, ty: -0.8, tx: 0.35 };
      if (d.tipo === 'giro' && this.v === 'toro') return { ...q, hD: -1.15, cD: -0.2, zD: 0.45, mD: 1.35, gira: carga ? 0 : 1, tx: 0.15 };
      if (d.tipo === 'giro') return { ...q, hD: -1.3, cD: -0.15, zD: -1.2, hI: -1.3, cI: -0.15, zI: 1.2, mD: 1.4, gira: carga ? 0 : 1, tx: 0.1 };
      if (d.tipo === 'salto') return carga ? { ...q, hD: -2.8, cD: -1, mD: 0.2, tx: -0.2, y: -0.25 } : { ...q, hD: -0.7, cD: -0.1, mD: 1, tx: 0.55, alto: ge === 'prepara' ? 0.65 : 0 };
      return carga ? { ...q, hD: -2.4, cD: -1, mD: 0.3, zD: -0.6, ty: -0.7, tx: -0.05 } : { ...q, hD: -0.65, cD: -0.1, mD: 1.1, zD: 0.45, ty: 0.8, tx: 0.4 };
    }
    if (ge === 'recupera') return { ...b, hI: -2.2, cI: -0.2, ty: -0.6, tx: 0.25, v: 24 };
    if (g.efectos?.includes('muralla') && ge === 'libre') return { ...b, ex: 0.04, ey: 0.3, ez: 0.72, er: 0, hI: -1.35, cI: -0.55, tx: 0.38, y: -0.24, hD: 0.55, zD: -0.3, sep: 0.55, v: 20 };
    if (ge === 'brama') return { ...b, tx: -0.45, cab: -0.55 + Math.sin(t * 38) * 0.05, hD: 0.7, cD: -0.6, zD: -0.9, hI: 0.7, cI: -0.6, zI: 0.9, y: -0.16, sep: 0.75, v: 18 };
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
    // Pasos: caminan, no patinan. La velocidad se suaviza (las fotos llegan a saltos y temblaba) y el paso avanza
    // según lo que recorre en el suelo: cada medio ciclo, una zancada. Quieto o casi quieto, junta las piernas.
    const vx = (r.position.x - px) / Math.max(dt, 0.001), vz = (r.position.z - pz) / Math.max(dt, 0.001), sn = Math.sin(this.ang), cs = Math.cos(this.ang), kv = 1 - Math.exp(-7 * dt);
    this.vs ??= [0, 0]; this.vs[0] += (vx - this.vs[0]) * kv; this.vs[1] += (vz - this.vs[1]) * kv;
    const ad = this.vs[0] * sn + this.vs[1] * cs, la = this.vs[0] * cs - this.vs[1] * sn, rap = Math.sqrt(ad * ad + la * la), vel = Math.min(1, rap / 2.6), quieto = fin === 'rinde' || fin === 'muere' || fin === 'duerme' || g.est === 'caido';
    const fa = rap > 0.05 ? ad / rap : 0, fla = rap > 0.05 ? la / rap : 0, sf = Math.sign(ad) * Math.min(1, Math.abs(ad) / 1.2), anda = !quieto && !p.dash && rap > 0.15, ampObj = anda ? 0.28 + 0.4 * vel : 0;
    this.amp = suave(this.amp ?? 0, ampObj, 8, dt);
    if (anda) { const zancada = Math.max(0.3, 2 * 0.94 * r.scale.x * Math.sin(ampObj * (Math.abs(fa) + 0.6 * Math.abs(fla)))); this.paso += rap * dt / zancada * PI; }
    else if (this.amp > 0.01) { const meta = Math.round(this.paso / PI) * PI; this.paso += (meta - this.paso) * (1 - Math.exp(-10 * dt)); } // termina el paso con los pies juntos
    const o = Math.sin(this.paso) * this.amp;
    const s = j.sep * (1 - vel * 0.5);
    if (p.dash) { this.pD.rotation.x = -0.9 * (sf || 0.4); this.pI.rotation.x = 0.8 * (sf || 0.4); } else { this.pD.rotation.x = s * 0.9 - o * fa; this.pI.rotation.x = -s * 1.1 + o * fa; }
    this.pD.rotation.z = -0.1 - Math.abs(o * fla) * 0.6; this.pI.rotation.z = 0.1 + Math.abs(o * fla) * 0.6; const fl = -j.y * 2.2; // de costado: abre y junta, como un paso lateral
    this.rD.rotation.x = 0.15 + fl + Math.max(0, o) * 0.8; this.rI.rotation.x = 0.15 + fl + Math.max(0, -o) * 0.8;
    if (j.rodilla > 0.02) { this.pD.rotation.x = suave(this.pD.rotation.x, 0.15, 1e3, j.rodilla); this.rD.rotation.x = 1.55 * j.rodilla; this.pI.rotation.x = -1.45 * j.rodilla; this.rI.rotation.x = 1.5 * j.rodilla; }
    const renguea = g.heridas.some(h => h.zona === 'pierna'); if (renguea && !quieto) this.rD.rotation.x *= 0.35;
    for (const z in this.marcas) this.marcas[z].visible = this.sangre !== false && g.heridas.some(h => h.zona === z);
    const av = g.est === 'prepara' ? golpeDe(this.w, g.golpe) : null; this.brillo.visible = !!av; if (av) { this.brillo.material.color.set(av.pesado ? '#ff4a2e' : '#fff6d8'); this.brillo.scale.setScalar((av.pesado ? 1.7 : 0.9) * (0.6 + 0.4 * Math.sin(t * 40))); this.brillo.rotation.z += dt * 9; }
    this.sacude = Math.max(0, this.sacude - dt * 6);
    this.cadera.position.y = 0.94 + j.y + Math.abs(Math.cos(this.paso)) * vel * 0.045 - (renguea && !quieto ? Math.max(0, Math.sin(this.paso)) * vel * 0.13 : 0); this.cuerpo.position.y = j.alto;
    r.rotation.y = this.ang + this.giro; this.cuerpo.rotation.x = j.inc; this.cuerpo.rotation.z = quieto ? 0 : -la * 0.035 + Math.sin(t * 60) * this.sacude * 0.06;
    this.torso.rotation.set(j.tx + Math.sin(t * 2.4) * 0.018, j.ty, 0); this.cabeza.rotation.set(j.cab - j.tx * 0.6, -j.ty * 0.8, 0);
    this.hD.rotation.set(j.hD, 0, j.zD); this.cD.rotation.x = j.cD; this.mD.rotation.x = j.mD; this.hI.rotation.set(j.hI, 0, j.zI); this.cI.rotation.x = j.cI; if (this.v === 'halcon') this.mI.rotation.x = 1.1;
    this.escudo.position.set(j.ex, j.ey, j.ez); this.escudo.rotation.y = j.er; this.atrapa.visible = g.est === 'enredado'; if (this.redMano) this.redMano.visible = g.red < 6;
  }
  // Al recibir: un instante en blanco y el cuerpo que se aplasta y vuelve. Solo se ve; no cambia la pelea.
  golpeado(k = 1) { this.fl = Math.max(this.fl ?? 0, k); this.ap = Math.max(this.ap ?? 0, k); }
  // Camuflaje: queda casi transparente y sin tinta. Furia: se pone al rojo.
  tinge(k, si) { this.cuerpo.traverse(o => { const m = o.material; if (!m) return; if (k === 'oculto') { if (m === linea) o.visible = !si; else if (m.isMeshLambertMaterial) { m.transparent = si; m.opacity = si ? 0.3 : 1; m.needsUpdate = true; } } else if (m.userData.dib) m.userData.dib.uR.value = si ? 0.55 : 0; else if (m.isMeshLambertMaterial) { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c); const P = m.userData.dib?.uP; if (P) { m.userData.p ??= P.value.clone(); P.value.copy(m.userData.p); if (si) P.value.lerp(ROJO, 0.55); } if (si) m.color.lerp(ROJO, 0.55); } }); }
  dosManos() { // la izquierda va a buscar la empuñadura
    const p = V(0, 0, -0.26); this.raiz.updateMatrixWorld(true); this.mD.localToWorld(p); this.torso.worldToLocal(p).sub(this.hI.position); const a = 0.32, b = 0.38, d0 = p.length(); if (d0 > 1.02) return; const d = Math.min(a + b - 0.01, Math.max(0.15, d0)), q = -(PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))))); this.cI.rotation.x = q; this.hI.quaternion.setFromUnitVectors(V(0, -a - b * Math.cos(q), -b * Math.sin(q)).normalize(), p.normalize());
  }
  tras(g, dt) { // rebote de lo que cuelga, y el cuerpo que se estira al pasar
    const r = this.raiz.position, v = this.pv ?? r.clone(), dx = (r.x - v.x) / Math.max(dt, 0.004), dz = (r.z - v.z) / Math.max(dt, 0.004); this.pv = r.clone(); const vel = Math.sqrt(dx * dx + dz * dz), s = this.sec, f = -vel * 0.09 - (this.j.tx ?? 0) * 0.35; s[1] += ((f - s[0]) * 130 - s[1] * 9) * Math.min(dt, 0.03); s[0] += s[1] * Math.min(dt, 0.03); s[0] = Math.max(-1.2, Math.min(1, s[0]));
    this.mece.forEach(([q, a, k], i) => q.rotation[a] = this.bas[i] + s[0] * k * (a === 'x' ? 0.55 : 1) + Math.sin(this.paso + i) * 0.04); this.panos[0].rotation.x = -0.12 - s[0] * 0.6 - Math.max(0, -(this.pD.rotation.x)) * 0.5; this.panos[1].rotation.x = 0.12 - s[0] * 0.8;
    const abre = ['dash', 'herido', 'aturdido'].includes(g.est) || (g.est === 'prepara' && this.giro > 0) ? 1 : g.est === 'prepara' ? 0.6 : 0.28; this.ab = suave(this.ab ?? 0, abre, 14, dt); this.zu = (this.zu ?? 0) + dt * 70; for (const [w, s, k, abierta] of this.alas) if (abierta) w.rotation.set(-0.15, s * (0.62 - this.ab * 0.42), s * (0.06 + this.ab * 0.32 + Math.sin(this.paso) * 0.05)); else w.rotation.set(k ? -0.25 : -0.1, s * ((k ? 0.55 : 1.15) - this.ab * (k ? 0.2 : 0.85)), s * (k ? 0.75 - k * 0.42 + Math.sin(this.zu + k) * 0.16 : -0.55 + this.ab * 1.0 + Math.sin(this.paso) * 0.05));
    if (this.dedos) { const ab = ['prepara', 'parry'].includes(g.est) && !(g.est === 'prepara' && g.te < 0.1) ? 0.55 : g.est === 'recupera' ? -0.12 : 0.12; this.pz = suave(this.pz ?? 0.1, ab, 26, dt); for (const [d, s] of this.dedos) d.rotation.z = s * this.pz; }
    if (this.v === 'toro' && !['caido', 'herido', 'brama'].includes(g.est)) this.dosManos();
    for (const k of ['oculto', 'furia']) { const v = !!g.efectos?.includes(k); if (v !== !!this[k]) this.tinge(k, this[k] = v); }
    const e = g.est === 'dash' ? 1 : 0; this.es = suave(this.es ?? 0, e, 24, dt); const ap = this.ap = Math.max(0, (this.ap ?? 0) - dt * 7), q = Math.sin(Math.min(1, ap) * PI) * 0.16; this.cuerpo.scale.set(1 - this.es * 0.1 + q * 0.6, 1 - this.es * 0.14 - q, 1 + this.es * 0.2 + q * 0.6);
    const fl = this.fl = Math.max(0, (this.fl ?? 0) - dt * 9), b = fl > 0.55 ? 1 : fl / 0.55 * 0.8; if (b !== this.flV) { this.flV = b; if (!this.dibs) { this.dibs = []; this.cuerpo.traverse(o => { const d = o.material?.userData?.dib; if (d && !this.dibs.includes(d)) this.dibs.push(d); }); } for (const d of this.dibs) d.uB.value = b; } this.vel = vel; this.marcas.cabeza.visible = g.heridas.some(h => h.zona === 'cabeza');
  }
}
