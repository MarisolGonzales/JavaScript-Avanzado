import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './src/app.mjs';

const ORIGIN = 'http://localhost:5173';

async function withServer(fn, opts = {}) {
  const app = createApp({ origins: [ORIGIN], labModes: true, ...opts });
  const server = await new Promise(res => {
    const s = app.listen(0, '127.0.0.1', () => res(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (path, headers) => fetch(base + path, { headers });
  const post = (body, headers = { 'Content-Type': 'application/json' }) =>
    fetch(base + '/api/reservas', { method: 'POST', headers, body });
  const reserve = (seats, workshopId = 'react') =>
    post(JSON.stringify({ workshopId, seats }));
  try {
    await fn({ base, get, post, reserve });
  } finally {
    server.closeAllConnections?.();
    await new Promise(res => server.close(res));
  }
}

test('Catálogo: 200 con tres talleres y /health', () => withServer(async ({ get }) => {
  const h = await get('/health');
  assert.equal(h.status, 200);
  assert.deepEqual(await h.json(), { status: 'ok' });
  const r = await get('/api/talleres');
  assert.equal(r.status, 200);
  assert.ok(r.headers.get('x-request-id'));
  assert.deepEqual((await r.json()).map(w => w.seats), [2, 3, 4]);
}));

test('POST válido: 201, Location y recibo consultable', () => withServer(async ({ get, reserve, base }) => {
  const r = await reserve(1);
  assert.equal(r.status, 201);
  const receipt = await r.json();
  assert.equal(receipt.remaining, 1);
  const loc = r.headers.get('location');
  assert.equal(loc, `/api/reservas/${receipt.id}`);
  const again = await fetch(base + loc);
  assert.equal(again.status, 200);
  assert.deepEqual(await again.json(), receipt);
  assert.equal((await (await get('/api/talleres/react')).json()).seats, 1);
}));

test('Errores 400/413/415/422', () => withServer(async ({ post, get }) => {
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(JSON.stringify({ workshopId: 'react', x: 'a'.repeat(5000) }))).status, 413);
  assert.equal((await post('x', { 'Content-Type': 'text/plain' })).status, 415);
  const r = await post(JSON.stringify({ workshopId: 'react', seats: '1' }));
  assert.equal(r.status, 422);
  assert.ok((await r.json()).message);
  assert.equal((await (await get('/api/talleres/react')).json()).seats, 2);
}));

test('404 y 405 con Allow', () => withServer(async ({ get, base }) => {
  const a = await get('/api/talleres/x');
  assert.equal(a.status, 404);
  assert.ok((await a.json()).message);
  assert.equal((await get('/api/inexistente')).status, 404);
  const m = await get('/api/reservas');
  assert.equal(m.status, 405);
  assert.equal(m.headers.get('allow'), 'POST');
  const d = await fetch(base + '/api/talleres', { method: 'DELETE' });
  assert.equal(d.status, 405);
}));

test('Concurrencia: un éxito y un conflicto', () => withServer(async ({ get, reserve }) => {
  const r = await Promise.all([reserve(2), reserve(2)]);
  assert.deepEqual(r.map(x => x.status).sort(), [201, 409]);
  const detail = await get('/api/talleres/react');
  assert.equal((await detail.json()).seats, 0);
}));

test('CORS: preflight permitido y origen no permitido', () => withServer(async ({ base, get }) => {
  const p = await fetch(base + '/api/reservas', {
    method: 'OPTIONS',
    headers: {
      Origin: ORIGIN,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  assert.equal(p.status, 204);
  assert.equal(p.headers.get('access-control-allow-origin'), ORIGIN);
  const bad = await get('/api/talleres', { Origin: 'https://example.org' });
  assert.equal(bad.status, 200); // CORS no es control de acceso
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
}));

test('Simulaciones: error, vacío, inválido; desactivadas con LAB_MODES=false', async () => {
  await withServer(async ({ get }) => {
    assert.equal((await get('/api/talleres?modo=error')).status, 503);
    assert.deepEqual(await (await get('/api/talleres?modo=vacio')).json(), []);
    assert.equal((await (await get('/api/talleres?modo=invalido')).json())[0].seats, '2');
  });
  await withServer(async ({ get }) => {
    const r = await get('/api/talleres?modo=error');
    assert.equal(r.status, 200);
    assert.equal((await r.json()).length, 3);
  }, { labModes: false });
});

test('Reto: filtro ?disponibles=true', () => withServer(async ({ get, reserve }) => {
  assert.equal((await reserve(2)).status, 201);
  const filtrado = await (await get('/api/talleres?disponibles=true')).json();
  assert.deepEqual(filtrado.map(w => w.id), ['accesibilidad', 'pruebas']);
  const todos = await (await get('/api/talleres')).json();
  assert.deepEqual(todos.map(w => w.id), ['react', 'accesibilidad', 'pruebas']);
  assert.equal(todos[0].seats, 0);
  assert.deepEqual(
    (await (await get('/api/talleres?disponibles=true&modo=vacio')).json()), []);
}));
