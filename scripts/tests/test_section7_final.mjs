import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let passed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

function walkJs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, out);
    else if (/\.(js|jsx|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

console.log('Running Section 7 Schema Canonicalization, Repo Hygiene & Watchdog Tests...');

await test('Zero hot-path runtime CREATE TABLE / ALTER TABLE statements remain in src/', () => {
  const files = walkJs(path.join(ROOT, 'src'));
  const offenders = files
    .filter((f) => /\b(CREATE TABLE|ALTER TABLE)\b/.test(fs.readFileSync(f, 'utf8')))
    .map((f) => path.relative(ROOT, f));
  assert.deepEqual(offenders, [], `Found runtime DDL in: ${offenders.join(', ')}`);
});

await test('Tier 2 bloated legacy assets are purged while live public/images and TWA skeleton remain intact', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'Books&References')), false, 'Books&References should be purged');
  assert.equal(fs.existsSync(path.join(ROOT, 'Readers Archetypes')), false, 'Readers Archetypes should be purged');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/paper-thoughts.apk')), false, 'legacy APK binary should be purged');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images/Templates')), false, 'unused Canva Templates PNGs should be purged');

  // Active live site images & TWA skeleton must remain intact
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images/archetypes')), true, 'live archetypes art must exist');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images/zodiac')), true, 'live zodiac art must exist');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images/panguin')), true, 'live panguin art must exist');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/images/red_rising.jpg')), true, 'live fallback BOTM cover must exist');
  assert.equal(fs.existsSync(path.join(ROOT, 'android/build.gradle')), true, 'Android TWA skeleton must remain');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/.well-known/assetlinks.json')), true, 'assetlinks.json must remain');
});

await test('No broken /paper-thoughts.apk links remain in src/ and signing keys are gitignored', () => {
  const files = walkJs(path.join(ROOT, 'src'));
  const brokenLinks = files
    .filter((f) => fs.readFileSync(f, 'utf8').includes('/paper-thoughts.apk'))
    .map((f) => path.relative(ROOT, f));
  assert.deepEqual(brokenLinks, [], `Found broken /paper-thoughts.apk reference in: ${brokenLinks.join(', ')}`);

  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.match(gitignore, /\*\.keystore/, '.gitignore must ignore *.keystore');
  assert.match(gitignore, /signing-key-info\.txt/, '.gitignore must ignore signing-key-info.txt');
});

await test('Watchdog includes Pillar 5 security, RBAC, cron parity & runtime DDL guardrails', () => {
  const watchdog = fs.readFileSync(path.join(ROOT, 'scripts/pt_watchdog.js'), 'utf8');
  assert.match(watchdog, /auditSecurityAndArchitecture/, 'Watchdog must include Pillar 5');
  assert.match(watchdog, /requireAdminCapability/, 'Watchdog must check Admin RBAC');
  assert.match(watchdog, /Cron Parity/, 'Watchdog must check vercel.json cron parity');
  assert.match(watchdog, /CREATE TABLE\|ALTER TABLE/, 'Watchdog must block hot-path runtime DDL');
});

if (!process.exitCode) {
  console.log(`Section 7 passed: ${passed}/${passed} tests.`);
}
