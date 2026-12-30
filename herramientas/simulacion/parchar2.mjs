// Agrega las 24 habilidades nuevas (rama B, por la stat secundaria) y la elección por nivel. Correr después de parchar.mjs.
import fs from 'node:fs';
const p = `${process.argv[2]}/comun/clases.js`; let t = fs.readFileSync(p, 'utf8');
const viejo = t.slice(t.indexOf('export const habilidadesDe'), t.indexOf('for (const [k, amb]'));
if (!viejo.includes('export const habilidadesDe')) throw new Error('falta parchar.mjs');
t = t.replace(viejo, `
const ct = (ventana, espera) => ({ tipo: 'contra', ventana, espera }), gl = espera => ({ tipo: 'golpe', espera });
export const HAB_B = {
  tatu: [
    { id: 'contra', nv: 4, nombre: 'Escudazo', activa: ct(0.7, 10), mod: { castigo: 0.25 } },
    { id: 'espadaCorta', nv: 5, nombre: 'Espada corta', mod: { contra: 0.2 } },
    { id: 'muralla', nv: 7, nombre: 'Muralla', mod: { bloqueo: 0.15 }, activa: gl(12), golpe: { nombre: 'un avance tras el escudo', tipo: 'escudo', alcance: 1.3, avance: 2.2, prep: 0.6, rec: 0.7, postura: 40, filo: 0, peso: 1.5, pesado: true } },
    { id: 'terremoto', nv: 9, nombre: 'Terremoto', activa: gl(14), golpe: { nombre: 'un golpe de escudo al suelo', tipo: 'escudo', alcance: 1.8, avance: 0.3, prep: 0.8, rec: 0.8, postura: 30, filo: 0, peso: 1.2, tira: 0.7, pesado: true } },
  ],
  toro: [
    { id: 'contra', nv: 4, nombre: 'Testarudo', activa: ct(0.6, 12), mod: { temple: 0.2 } },
    { id: 'cuero', nv: 5, nombre: 'Cuero duro', mod: { armadura: 1 } },
    { id: 'bramido', nv: 7, nombre: 'Bramido', mod: { aire: 0.3, leer: 0.03 } },
    { id: 'furia', nv: 9, nombre: 'Furia', mod: { temple: 0.4, rompe: 0.1 } },
  ],
  halcon: [
    { id: 'contra', nv: 4, nombre: 'Garra al paso', activa: ct(0.7, 12), mod: { esquive: 0.1 } },
    { id: 'dobleFilo', nv: 5, nombre: 'Doble filo', mod: { rompe: 0.12 } },
    { id: 'remolino', nv: 7, nombre: 'Remolino', activa: gl(12), golpe: { nombre: 'un remolino', tipo: 'giro', alcance: 1.8, avance: 0.5, prep: 0.5, rec: 0.75, postura: 32, filo: 0.3, peso: 1.4, rodea: 0.5 } },
    { id: 'desplumar', nv: 9, nombre: 'Desplumar', activa: gl(12), golpe: { nombre: 'tres cortes seguidos', tipo: 'tajo', alcance: 1.45, avance: 0.8, prep: 0.3, rec: 0.4, postura: 22, filo: 0.25, peso: 2, sigue: 'reves' } },
  ],
  avispa: [
    { id: 'contra', nv: 4, nombre: 'Escudito', activa: ct(0.6, 10) },
    { id: 'veneno', nv: 5, nombre: 'Veneno', mod: { rompe: 0.08 } },
    { id: 'aguijon', nv: 7, nombre: 'Aguijón clavado', activa: gl(12), golpe: { nombre: 'un aguijón clavado', tipo: 'estocada', alcance: 2.6, cerca: 1.2, avance: 1.0, prep: 0.55, rec: 0.5, postura: 30, filo: 0.3, peso: 1.5, zona: 'pierna' } },
    { id: 'incansable', nv: 9, nombre: 'Incansable', mod: { dash: -0.35, aire: 0.2 } },
  ],
  pulpo: [
    { id: 'contra', nv: 4, nombre: 'Soltar el brazo', activa: ct(0.75, 12), mod: { esquive: 0.1 } },
    { id: 'chorro', nv: 5, nombre: 'Chorro', mod: { zafa: 0.4, dash: -0.15 } },
    { id: 'camuflaje', nv: 7, nombre: 'Camuflaje', mod: { finta: 0.06, creible: 0.15, esquive: 0.1 } },
    { id: 'abrazo', nv: 9, nombre: 'Abrazo', mod: { red: 0.2 } },
  ],
  cangrejo: [
    { id: 'contra', nv: 4, nombre: 'Retroceso', activa: ct(0.8, 10), mod: { esquive: 0.1 } },
    { id: 'pinzaRapida', nv: 5, nombre: 'Pinza rápida', mod: { contra: 0.25 } },
    { id: 'mudanza', nv: 7, nombre: 'Mudanza', mod: { esquive: 0.25, dash: -0.15 } },
    { id: 'pinzaHierro', nv: 9, nombre: 'Pinza de hierro', activa: gl(12), golpe: { nombre: 'una pinza de hierro', tipo: 'reves', alcance: 1.45, avance: 1, prep: 0.5, rec: 0.55, postura: 34, filo: 0.45, peso: 2, engancha: 0.4 } },
  ],
};
// Puede usar la opción a (la de siempre, stat principal) o b (la nueva, stat secundaria) en ese nivel.
export const puede = (clase, n, nv, op) => { const [p, s] = PRI[clase], r = REQ[nv]; return n.maestria >= nv && (op === 'a' ? n[p] >= r[0] && n[s] >= r[1] : n[s] >= r[0] && n[p] >= r[1]); };
export const habilidadesDe = (clase, maestria, g) => { const c = CLASES[clase]; if (!g?.n) return c.habilidades.filter(h => maestria >= h.nivel); if (!PRI[clase]) return [];
  const out = c.habilidades.filter(h => h.nivel === 0 && g.n.maestria >= 4);
  for (const nv of [4, 5, 7, 9]) { const op = g.elige?.[nv]; if (!op || !puede(clase, g.n, nv, op)) continue;
    out.push(op === 'a' ? c.habilidades.find(h => h.nivel > 0 && NV[h.nivel] === nv) : HAB_B[clase].find(h => h.nv === nv)); }
  return out; };
`);
fs.writeFileSync(p, t); console.log('ok');
