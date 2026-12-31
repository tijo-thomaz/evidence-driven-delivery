import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const SCRIPT = path.resolve(import.meta.dirname, '../skills/spec/scripts/spec.mjs');
const SPEC = `# Thing
Status: Draft
Prefix: AB
Traces: US-01

## Acceptance criteria
- **AB-AC-01** — Given a thing, when it runs, then it stops. _Traces: US-01 · Verify: unit_

## Open questions
- none
`;
let root;
const put = (file, text) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), text); };
const get = () => fs.readFileSync(path.join(root, 'specs/thing.md'), 'utf8');
const run = (...args) => { const r = spawnSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const publish = () => run('publish', 'specs/thing.md', '--by', 'Owner', '--quote', 'yes, publish it');
const testFile = (name) => put('src/thing.test.ts', `it('${name}', () => {});\n`);

beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-')); put('specs/thing.md', SPEC); testFile('AB-AC-01 stops'); });
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

test('publish needs the owner and their words', () => {
  assert.equal(run('publish', 'specs/thing.md', '--by', 'Owner').code, 2);
  assert.match(get(), /^Status: Draft$/m);
});

test('publish stamps the owner, the words and a hash, and check passes', () => {
  assert.equal(publish().code, 0);
  assert.match(get(), /^Status: Published\nPublished: \d{4}-\d\d-\d\d by Owner, "yes, publish it" \(sha256:[0-9a-f]{16}\)$/m);
  assert.equal(run('check').code, 0);
});

test('publish refuses open questions, a missing Verify tag and a TBD', () => {
  put('specs/thing.md', SPEC.replace('- none', '- Which colour?').replace(' · Verify: unit', '').replace('stops', 'stops TBD'));
  const r = publish();
  assert.equal(r.code, 1);
  for (const text of [/open question/, /no "Verify/, /TBD/]) assert.match(r.out, text);
});

test('an edit after publish fails check until it is a draft again', () => {
  publish();
  put('specs/thing.md', get().replace('it stops', 'it stops at once'));
  assert.match(run('check').out, /changed after it was published/);
  assert.equal(run('draft', 'specs/thing.md').code, 0);
  assert.equal(run('check').code, 0);
});

test('line endings do not change the hash', () => {
  publish();
  put('specs/thing.md', get().replaceAll('\n', '\r\n'));
  assert.equal(run('check').code, 0);
});

test('a hand-written Published status fails check', () => {
  put('specs/thing.md', SPEC.replace('Status: Draft', 'Status: Published'));
  assert.match(run('check').out, /without a publish stamp/);
});

test('built needs a published spec, a test per criterion and an evidence file', () => {
  assert.equal(run('built', 'specs/thing.md', '--evidence', 'gates.md').code, 1);
  publish();
  assert.match(run('built', 'specs/thing.md', '--evidence', 'gates.md').out, /no such evidence/);
  put('gates.md', 'ok');
  assert.equal(run('built', 'specs/thing.md', '--evidence', 'gates.md').code, 0);
  assert.match(get(), /^Status: Built\nPublished: .*\nBuilt: .*gates\.md$/m);
  assert.equal(run('check').code, 0);
});

test('a criterion with no test fails, unless it is pending', () => {
  testFile('something else');
  assert.match(run('check').out, /no test names AB-AC-01/);
  put('specs/pending.txt', 'AB-AC-01 # later\n');
  assert.equal(run('check').code, 0);
  testFile('AB-AC-01 stops');
  assert.match(run('check').out, /still lists AB-AC-01/);
});

test('an ID in a comment is not coverage; an unknown ID fails; a Python name counts', () => {
  put('src/thing.test.ts', "// AB-AC-01\nit('AB-AC-09 other', () => {});\n");
  const r = run('check');
  assert.match(r.out, /no test names AB-AC-01/);
  assert.match(r.out, /unknown AB-AC-09/);
  fs.rmSync(path.join(root, 'src'), { recursive: true });
  put('test_thing.py', '# note\ndef test_AB_AC_01_stops():\n    pass\n');
  assert.equal(run('check').code, 0, run('check').out);
});

test('the same ID twice fails', () => {
  put('specs/other.md', SPEC);
  assert.match(run('check').out, /AB-AC-01 is defined twice/);
});

test('a stamp uses the local calendar day, not the UTC day', () => {
  const code = `import { localDay } from ${JSON.stringify(pathToFileURL(SCRIPT).href)};
    console.log(localDay(new Date('2026-12-30T20:00:00Z')), localDay(new Date('2026-12-30T10:00:00Z')));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', env: { ...process.env, TZ: 'Asia/Kolkata' } });
  assert.equal(r.stdout.trim(), '2026-12-31 2026-12-30', r.stderr);
});
