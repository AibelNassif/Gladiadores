// Fechas del juego: siempre 'AAAA-MM-DD' en la zona horaria del juego.
const DIA = 86400000;
export const sumarDias = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * DIA).toISOString().slice(0, 10);
export const diaSemana = f => new Date(f + 'T00:00:00Z').getUTCDay(); // 0 = domingo
export const lunesDe = f => sumarDias(f, -((diaSemana(f) + 6) % 7));
export function reloj(zona) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const partes = ms => Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type, p.value]));
  const desfase = ms => { const p = partes(ms); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
  return {
    fecha: ms => { const p = partes(ms); return `${p.year}-${p.month}-${p.day}`; },
    instante: (f, hora) => { const u = Date.parse(`${f}T${hora}:00Z`); return u - desfase(u - desfase(u)); },
  };
}
