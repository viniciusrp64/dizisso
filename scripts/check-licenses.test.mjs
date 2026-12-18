import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('./check-licenses.mjs', import.meta.url));
const files = ['THIRD_PARTY_NOTICES.md', 'public/legal/THIRD_PARTY_NOTICES.txt', 'public/legal/LICENSE.txt', 'public/legal/PRIVACY.txt', 'public/legal/NOTICE.txt'];
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'dizisso-licenses-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  git('init', '-q');
  mkdirSync(join(cwd, 'public/legal'), { recursive: true });
  for (const file of files) writeFileSync(join(cwd, file), 'original\n');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
  return { cwd, git, run: () => spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' }) };
}
test('accepts matching committed files', t => { assert.equal(fixture(t).run().status, 0); });
for (const file of files) {
  test(`rejects changed ${file}`, t => {
    const f = fixture(t); writeFileSync(join(f.cwd, file), 'updated\n');
    assert.equal(f.run().status, 1);
  });
}
test('rejects staged changes', t => { const f = fixture(t); writeFileSync(join(f.cwd, files[0]), 'updated'); f.git('add', files[0]); assert.equal(f.run().status, 1); });
test('rejects untracked regenerated file', t => { const f = fixture(t); f.git('rm', '--cached', files[0]); f.git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'remove'); assert.equal(f.run().status, 1); });
test('rejects deleted file', t => { const f = fixture(t); rmSync(join(f.cwd, files[0])); assert.equal(f.run().status, 1); });
test('ignores unrelated changes', t => { const f = fixture(t); writeFileSync(join(f.cwd, 'other.txt'), 'other'); assert.equal(f.run().status, 0); });
