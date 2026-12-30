import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';

const SCRIPT = path.resolve(import.meta.dirname, '../skills/cqbp/scripts/cqbp.mjs');
const issue = (type, extra = {}) => ({ type, severity: 'MAJOR', rule: `js:${type}`, component: 'demo:src/a.ts', line: 3, message: 'm', ...extra });
let server; let url; let state;

before(async () => {
  server = http.createServer((req, res) => {
    const at = new URL(req.url, 'http://x');
    const list = (field, items) => ({ paging: { total: items.length }, [field]: items });
    const dismissed = at.searchParams.has('resolutions');
    const bodies = {
      '/api/system/status': { status: 'UP' },
      '/api/issues/search': list('issues', dismissed ? state.dismissed : state.open),
      '/api/hotspots/search': list('hotspots', state.hotspots),
      '/api/measures/component': { component: { measures: state.ncloc ? [{ metric: 'ncloc', value: String(state.ncloc) }] : [] } },
    };
    if (state.drop > 0 && at.pathname === '/api/hotspots/search') { state.drop -= 1; req.socket.destroy(); return; }
    res.end(JSON.stringify(bodies[at.pathname]));
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => { state = { open: [], hotspots: [], dismissed: [], ncloc: 100, drop: 0 }; });

const run = (args = [], env = { SONAR_TOKEN: 't' }) => new Promise((done) => {
  const { SONAR_TOKEN: _drop, ...rest } = process.env;
  execFile(process.execPath, [SCRIPT, '--key', 'demo', '--no-scan', '--url', url, ...args], { env: { ...rest, ...env } },
    (error, stdout, stderr) => done({ code: error?.code ?? 0, out: stdout + stderr }));
});

test('zero findings pass', async () => {
  const r = await run();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /PASS CG16 bugs: 0/);
});

test('each kind of finding fails and is counted', async () => {
  state.open = [issue('BUG'), issue('CODE_SMELL'), issue('CODE_SMELL'), issue('VULNERABILITY')];
  const r = await run();
  assert.equal(r.code, 1);
  for (const line of [/FAIL CG16 bugs: 1/, /FAIL CG16 vulnerabilities: 1/, /FAIL CG16 code smells: 2/]) assert.match(r.out, line);
});

test('an unreviewed hotspot fails', async () => {
  state.hotspots = [{ ruleKey: 'js:H', component: 'demo:src/a.ts', line: 1, message: 'm' }];
  assert.equal((await run()).code, 1);
});

test('a dismissed issue passes only with a reason, and is always listed', async () => {
  state.dismissed = [issue('BUG', { comments: [] })];
  const silent = await run();
  assert.equal(silent.code, 1);
  assert.match(silent.out, /NO REASON GIVEN/);
  state.dismissed = [issue('BUG', { comments: [{ markdown: 'the input is a constant' }] })];
  const reasoned = await run();
  assert.equal(reasoned.code, 0);
  assert.match(reasoned.out, /the input is a constant/);
});

test('no token or no server is BLOCKED, never a pass', async () => {
  assert.equal((await run([], {})).code, 78);
  assert.equal((await run(['--url', 'http://127.0.0.1:1'])).code, 78);
});

test('a scan that read no code is not a pass', async () => {
  state.ncloc = 0;
  const r = await run();
  assert.notEqual(r.code, 0);
  assert.match(r.out, /read 0 lines/);
});

test('a dropped connection is retried, and the result is saved', async () => {
  state.drop = 1;
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cqbp-')), 'a/result.json');
  assert.equal((await run(['--out', file])).code, 0);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).pass, true);
  fs.rmSync(path.dirname(path.dirname(file)), { recursive: true });
});

test('a key with shell characters is refused', async () => {
  assert.equal((await run(['--key', 'a & calc'])).code, 2);
});
