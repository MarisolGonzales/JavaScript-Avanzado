import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, validateReservation, HttpError } from './src/store.mjs';

const reserve = (s, seats, workshopId = 'react') => s.reserve({ workshopId, seats });
const status = code => err => err instanceof HttpError && err.status === code;

test('Semilla: tres talleres con cupos 2, 3 y 4', () => {
  const s = createStore();
  assert.deepEqual(s.list().map(w => [w.id, w.seats]),
    [['react', 2], ['accesibilidad', 3], ['pruebas', 4]]);
});

test('Aislamiento: cada store tiene su propio catálogo', () => {
  const a = createStore(); const b = createStore();
  reserve(a, 2);
  assert.equal(a.detail('react').seats, 0);
  assert.equal(b.detail('react').seats, 2);
});

test('Copias: modificar un resultado no altera el store', () => {
  const s = createStore();
  const list = s.list(); list[0].seats = 99;
  const d = s.detail('react'); d.seats = 99;
  assert.equal(s.detail('react').seats, 2);
});

test('Recibo: reservar crea un comprobante consultable', () => {
  const s = createStore();
  const r = reserve(s, 1);
  assert.equal(r.remaining, 1);
  assert.deepEqual(s.receipt(r.id), r);
  assert.throws(() => s.receipt('no-existe'), status(404));
});

test('Validación: rechaza datos inválidos con 422 y no descuenta', () => {
  const s = createStore();
  const malos = [
    null, [], 'x', {}, { workshopId: 'react' },
    { workshopId: 'react', seats: '1' },
    { workshopId: 'react', seats: 0 },
    { workshopId: 'react', seats: 5 },
    { workshopId: 'react', seats: 1.5 },
    { workshopId: '  ', seats: 1 },
    { workshopId: 'react', seats: 1, extra: true },
  ];
  for (const m of malos) assert.throws(() => validateReservation(m), status(422));
  assert.doesNotThrow(() => validateReservation({ workshopId: 'react', seats: 4 }));
  assert.equal(s.detail('react').seats, 2);
});

test('No hay sobreventa ni descuento ante conflicto; taller inexistente da 404', () => {
  const s = createStore(); reserve(s, 2);
  assert.throws(() => reserve(s, 1), status(409));
  assert.equal(s.detail('react').seats, 0);
  assert.throws(() => reserve(s, 1, 'x'), status(404));
});
