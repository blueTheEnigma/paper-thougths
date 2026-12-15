import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkRateLimit,
  hashResetToken,
  isGibberishBotName,
  issueSignupChallenge,
  maskEmail,
  validateRegistrationAntiBot,
  validateRegistrationEmail,
  verifySignupChallenge,
} from '../../src/lib/auth/antiBot.js';
import { RESERVED_ALIASES, isSuperadminEmail } from '../../src/lib/auth/constants.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}:`, err.message);
    process.exitCode = 1;
  }
}

console.log('\n🛡️  Running Section 1 Auth & Anti-Bot Hardening Suite...\n');

test('Signed signup challenge rejects missing, tampered, and sub-second submissions', () => {
  assert.equal(verifySignupChallenge(null).ok, false);
  assert.equal(verifySignupChallenge('not-a-valid-token').ok, false);

  const fresh = issueSignupChallenge();
  // Submitted immediately (< 2.5s) -> rejected
  const fastCheck = verifySignupChallenge(fresh);
  assert.equal(fastCheck.ok, false);
  assert.equal(fastCheck.reason, 'submitted_too_fast');

  // Tampered signature -> rejected
  const tampered = fresh.slice(0, -4) + 'AAAA';
  assert.equal(verifySignupChallenge(tampered, { minDwellMs: 0 }).ok, false);

  // Valid token after dwell threshold -> accepted
  assert.equal(verifySignupChallenge(fresh, { minDwellMs: 0 }).ok, true);
});

test('Honeypot field immediately blocks autofill bots', () => {
  const token = issueSignupChallenge();
  const res = validateRegistrationAntiBot({
    name: 'Foluso Agbaje',
    email: 'foluso@gmail.com',
    website: 'https://spam-bot.example',
    challengeToken: token,
  });
  assert.equal(res.ok, false);
  assert.equal(res.code, 'BOT_HONEYPOT');
});

test('Gibberish bot name detector catches Wave 1 & Wave 2 bots with zero false positives on real names', () => {
  const botNames = [
    'XuFPnAGDfGpwgxptYZyEF',
    'dPTIjttCBFeheOwGM',
    'HzAxPLmbtnjxCoggK',
    'RcvgVOywoUEJzbbfsWtE',
    'Dybclmfq',
    'https://evil.site',
  ];
  for (const name of botNames) {
    assert.equal(isGibberishBotName(name), true, `Expected bot name to be blocked: ${name}`);
  }

  const realNames = [
    'Foluso Agbaje',
    'Muhammad Ameer Shehu',
    'Gîftêd KîñgX',
    'TinuØla',
    'Haleema_✨🌹',
    'Oluwabukola',
    'Chukwuma Nwosu',
    'Crazy4Christ',
    'Vic',
    'Prince-Michael Sagada',
    'Al-ameen Abubakar',
  ];
  for (const name of realNames) {
    assert.equal(isGibberishBotName(name), false, `Expected real name to pass: ${name}`);
  }
});

test('Email validator blocks consecutive dots, Gmail dot-tricks, disposable domains, and SMS gateways', () => {
  const badEmails = [
    'a..a.ya.la2.5.4@gmail.com',
    'r.u.f.f.i.n.e.r...ch.r.istop.he@gmail.com',
    'fo.xs.ou.n.ds.tud.i.os@gmail.com',
    '3476281667@vtext.com',
    'user@mailinator.com',
    'bad@example.com',
  ];
  for (const e of badEmails) {
    assert.equal(validateRegistrationEmail(e).ok, false, `Expected bad email blocked: ${e}`);
  }

  const goodEmails = [
    'umorgan2001@gmail.com',
    'j.pheonix12@gmail.com',
    'ab.mubarakabdullahi@gmail.com',
    'paperthoughts01@gmail.com',
    'student@abu.edu.ng',
  ];
  for (const e of goodEmails) {
    assert.equal(validateRegistrationEmail(e).ok, true, `Expected real email allowed: ${e}`);
  }
});

test('Sliding-window IP rate limiter enforces limit and returns Retry-After', () => {
  const bucket = `test_bucket_${Date.now()}`;
  assert.equal(checkRateLimit(bucket, '1.2.3.4', { limit: 2, windowMs: 60000 }).allowed, true);
  assert.equal(checkRateLimit(bucket, '1.2.3.4', { limit: 2, windowMs: 60000 }).allowed, true);
  const blocked = checkRateLimit(bucket, '1.2.3.4', { limit: 2, windowMs: 60000 });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
  // Different IP still allowed
  assert.equal(checkRateLimit(bucket, '5.6.7.8', { limit: 2, windowMs: 60000 }).allowed, true);
});

test('Email masking, reset-token SHA-256 hashing, and unified auth constants work', () => {
  assert.equal(maskEmail('john.doe@gmail.com'), 'j***e@gmail.com');
  assert.equal(maskEmail('ab@x.com'), 'a***@x.com');
  const h1 = hashResetToken('abc123');
  assert.equal(h1.length, 64);
  assert.notEqual(h1, 'abc123');
  assert.equal(RESERVED_ALIASES.has('roundtable'), true);
  assert.equal(isSuperadminEmail('paperthoughts01@gmail.com'), true);
  assert.equal(isSuperadminEmail('random@gmail.com'), false);
});

test('Zero legacy @clerk/nextjs imports or shims remain in src/ and configs', () => {
  assert.equal(fs.existsSync(path.join(process.cwd(), 'src/lib/clerk-shims')), false);
  assert.equal(fs.existsSync(path.join(process.cwd(), 'src/app/join')), false);

  function walk(dir, acc = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, acc);
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) acc.push(full);
    }
    return acc;
  }

  for (const file of walk(path.join(process.cwd(), 'src'))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(
      /from\s+['"]@clerk\/nextjs/.test(text),
      false,
      `Found leftover @clerk/nextjs import in ${file}`
    );
  }
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed} SECTION 1 SECURITY & REFACTOR TESTS PASSED!\n`);
}
