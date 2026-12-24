// Prueba de humo: levanta el servidor en DEMO_MODE (base en memoria, sin credenciales ni pagos reales)
// y verifica los endpoints públicos básicos y el aislamiento del panel de founders.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const PORT = 3100 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
let proc;

before(async () => {
  proc = spawn(process.execPath, ['--no-warnings', 'server/server.js'], {
    env: { ...process.env, DEMO_MODE: 'true', PORT: String(PORT) },
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/api/menu`)).ok) return; } catch { /* aún no arrancó */ }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('el servidor no arrancó');
});
after(() => proc?.kill());

test('GET /api/menu devuelve una carta con productos', async () => {
  const menu = await (await fetch(`${BASE}/api/menu`)).json();
  assert.ok(Array.isArray(menu) ? menu.length > 0 : Object.keys(menu).length > 0);
});

test('GET /api/bars devuelve barras', async () => {
  const bars = await (await fetch(`${BASE}/api/bars`)).json();
  assert.ok(bars.length > 0);
});

test('en demo no existe el panel de founders (/api/founder/*)', async () => {
  const r = await fetch(`${BASE}/api/founder/metrics`);
  assert.notEqual(r.status, 200);
});

test('la landing de la demo se sirve', async () => {
  const r = await fetch(`${BASE}/`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<html/i);
});
