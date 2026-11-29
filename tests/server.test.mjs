import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../server/index.mjs';

let server, base;
before(async () => {
  server = makeServer({ dataDir: ':memory:', distDir: '/nowhere', sarvamKey: '' });
  await new Promise((ok) => server.listen(0, ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });

const id = 'home_0123456789abcdef';
const call = async (method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const entry = (n, data, level = 'good') => ({ id: `entry_${String(n).padStart(12, '0')}`, at: Date.now() - 1000 * n, level, heard: 'સુગર 140', data });

test('starts with no keys and says what is missing', async () => {
  assert.deepEqual((await call('GET', '/api/health')).body, { ok: true, store: 'sqlite' });
  assert.deepEqual((await call('GET', '/api/config')).body, { stt: { sarvam: false } });
  const r = await fetch(`${base}/api/stt`, { method: 'POST', body: 'x' });
  assert.equal(r.status, 501);
  assert.equal((await r.json()).error, 'key not set');
});

test('a diary: create, write, read, resend safely, remove', async () => {
  assert.equal((await call('PUT', `/api/homes/${id}`, { code: 'ABC123', name: 'Ramesh', lang: 'gu', familyName: 'Rohan', familyPhone: '+91 98123 45678' })).status, 200);
  const other = await call('PUT', '/api/homes/home_ffffffffffffffff', { code: 'ABC123', name: 'X', lang: 'hi' });
  assert.equal(other.status, 409);
  assert.equal((await call('PUT', '/api/homes/short', { code: 'ABC999', name: 'X', lang: 'hi' })).status, 400);

  const list = [entry(1, { kind: 'sugar', value: 140, when: 'random' }), entry(2, { kind: 'bp', sys: 130, dia: 80 })];
  assert.equal((await call('POST', `/api/homes/${id}/entries`, { entries: list })).body.saved, 2);
  assert.equal((await call('POST', `/api/homes/${id}/entries`, { entries: list })).body.saved, 0, 'resending is safe');
  assert.equal((await call('POST', `/api/homes/${id}/entries`, { entries: [{ id: 'bad' }, entry(3, { kind: 'pizza' })] })).body.saved, 0);

  const got = (await call('GET', `/api/homes/${id}`)).body;
  assert.equal(got.home.familyPhone, '919812345678');
  assert.deepEqual(got.entries.map((e) => e.data.kind), ['bp', 'sugar']);

  const fam = (await call('GET', '/api/family/abc123')).body;
  assert.equal(fam.home.name, 'Ramesh');
  assert.equal(fam.home.id, undefined, 'the family link never reveals the write key');
  assert.equal(fam.entries.length, 2);

  assert.equal((await call('DELETE', `/api/homes/${id}/entries/${list[0].id}`)).body.removed, true);
  assert.equal((await call('GET', `/api/homes/${id}`)).body.entries.length, 1);
  assert.equal((await call('GET', '/api/family/ZZZ999')).status, 404);
});

test('the family sees an alert on its next look (it checks every 2 seconds)', async () => {
  await call('POST', `/api/homes/${id}/entries`, { entries: [entry(9, { kind: 'sugar', value: 320, when: 'after_meal' }, 'urgent')] });
  const fam = (await call('GET', '/api/family/ABC123')).body;
  const alert = fam.entries.find((e) => e.level === 'urgent');
  assert.equal(alert.data.value, 320);
});

test('two diaries can use the same entry id (sample weeks, phones that collide)', async () => {
  const other = 'home_aaaaaaaaaaaaaaaa';
  assert.equal((await call('PUT', `/api/homes/${other}`, { code: 'XYZ789', name: 'Meena', lang: 'hi' })).status, 200);
  const e = entry(1, { kind: 'sugar', value: 150, when: 'random' });
  assert.equal((await call('POST', `/api/homes/${other}/entries`, { entries: [e] })).body.saved, 1);
  assert.equal((await call('GET', `/api/homes/${other}`)).body.entries.length, 1);
});

test('without a built app the server still answers', async () => {
  const r = await fetch(`${base}/f/ABC123`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /running/);
});
