import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aspectoDe, numeroDe, RARO } from '../web/aspecto.js';

test('el mismo número da siempre el mismo aspecto', () => {
  for (const c of ['pulpo', 'cangrejo', 'tatu', 'toro', 'halcon', 'avispa']) assert.deepEqual(aspectoDe(c, 123456), aspectoDe(c, 123456));
});
test('el novato que se gradúa conserva la piel', () => {
  for (let n = 1; n < 200; n++) assert.equal(aspectoDe('novatoAgua', n).piel, aspectoDe('pulpo', n).piel);
});
test('los raros salen cerca de 1 de cada 50', () => {
  let r = 0; const N = 50000; for (let n = 0; n < N; n++) if (aspectoDe('toro', n * 7919 + 1).raro) r++;
  assert.ok(Math.abs(r / N - RARO) < 0.004, `salieron ${r} de ${N}`);
});
test('hay variedad: muchos pulpos distintos', () => {
  const vistos = new Set(); for (let n = 0; n < 300; n++) vistos.add(aspectoDe('pulpo', n).nombre); assert.ok(vistos.size >= 20, `solo ${vistos.size}`);
});
test('sin número sale del nombre', () => {
  assert.equal(numeroDe(undefined, 'Espartaco'), numeroDe(undefined, 'Espartaco')); assert.notEqual(numeroDe(undefined, 'Espartaco'), numeroDe(undefined, 'Crixo')); assert.equal(numeroDe(7, 'x'), 7);
});
