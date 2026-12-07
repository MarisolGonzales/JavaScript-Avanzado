import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createLabServer } from '../api/server.mjs';
import { workshops, receipt, list, reserve } from '../vue/src/http.mjs';

const server = createLabServer();
let base;
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

test('Contratos: aceptan datos válidos y rechazan datos rotos', () => {
  assert.equal(workshops([{ id: 'a', title: 'A', seats: 0 }]).length, 1);
  assert.throws(() => workshops([{ id: 'a', seats: '2' }]), /Contrato/);
  assert.throws(() => workshops({}), /Contrato/);
  assert.ok(receipt({ id: 'x', workshopId: 'a', seats: 2, remaining: 0 }));
  assert.throws(() => receipt({ id: 'x', workshopId: 'a', seats: 5, remaining: 0 }), /Recibo/);
});

test('Cliente HTTP contra la API real', async () => {
  const before = await list(base);
  assert.deepEqual(before.map(w => w.seats), [2, 3, 4]);
  const r = await reserve({ workshopId: 'react', seats: 1 }, base);
  assert.equal(r.remaining, 1);
  assert.equal((await list(base))[0].seats, 1);
  await assert.rejects(() => list(base, 'error'), /HTTP 503/);
  await assert.rejects(() => list(base, 'invalido'), /Contrato/);
  await assert.rejects(() => reserve({ workshopId: 'react', seats: 4 }, base), /HTTP 409/);
});

test('Vue y Next usan módulos HTTP idénticos', () => {
  const a = readFileSync(new URL('../vue/src/http.mjs', import.meta.url), 'utf8');
  const b = readFileSync(new URL('../next/lib/http.mjs', import.meta.url), 'utf8');
  assert.equal(a, b);
});

test('Route Handler de Next reenvía el POST y conserva el estado', async () => {
  const { POST } = await import('../next/app/api/reservas/route.js');
  const make = body => new Request('http://localhost/api/reservas', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  process.env.API_BASE_URL = base;
  const ok = await POST(make({ workshopId: 'pruebas', seats: 1 }));
  assert.equal(ok.status, 201);
  assert.equal((await ok.json()).remaining, 3);
  const conflict = await POST(make({ workshopId: 'pruebas', seats: 4 }));
  assert.equal(conflict.status, 409);
  process.env.API_BASE_URL = 'http://127.0.0.1:1';
  const down = await POST(make({ workshopId: 'pruebas', seats: 1 }));
  assert.equal(down.status, 502);
  delete process.env.API_BASE_URL;
});
