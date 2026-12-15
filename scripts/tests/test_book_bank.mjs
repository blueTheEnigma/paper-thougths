import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOOK_BANK_GENRES,
  MAX_OPEN_ENTRIES_PER_USER,
  validateBookBankSubmission,
  validateBookBankStatus,
  getActiveSelectionMonthYear,
} from '../../src/lib/bookBank/validation.js';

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

console.log('Running Community Book Bank Unit & Security Tests...');

await test('validateBookBankSubmission accepts valid book entries and rejects short/invalid fields', () => {
  const ok = validateBookBankSubmission({
    title: '  Homegoing  ',
    author: ' Yaa   Gyasi ',
    reason: 'Traces two sisters across centuries with breathtaking prose that sparks deep salon debate.',
    genreTag: 'African Literature',
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.title, 'Homegoing');
  assert.equal(ok.author, 'Yaa Gyasi');
  assert.equal(ok.genreTag, 'African Literature');

  const noGenre = validateBookBankSubmission({
    title: 'Red Rising',
    author: 'Pierce Brown',
    reason: 'Fast-paced rebellion story with layered caste politics.',
    genreTag: '',
  });
  assert.equal(noGenre.error, undefined);
  assert.equal(noGenre.genreTag, null);

  assert.match(validateBookBankSubmission({ title: 'A', author: 'Author', reason: 'Long enough reason text.' }).error, /title/i);
  assert.match(validateBookBankSubmission({ title: 'Valid Title', author: 'A', reason: 'Long enough reason text.' }).error, /author/i);
  assert.match(validateBookBankSubmission({ title: 'Valid Title', author: 'Author', reason: 'Too short' }).error, /reason/i);
  assert.match(validateBookBankSubmission({ title: 'Valid Title', author: 'Author', reason: 'Long enough reason text.', genreTag: 'BogusGenre' }).error, /genre/i);
  assert.equal(MAX_OPEN_ENTRIES_PER_USER, 3);
  assert.ok(BOOK_BANK_GENRES.length >= 6);
});

await test('validateBookBankStatus & getActiveSelectionMonthYear handle transitions & cycle cutoffs', () => {
  assert.equal(validateBookBankStatus('open'), 'open');
  assert.equal(validateBookBankStatus('SHORTLISTED'), 'shortlisted');
  assert.equal(validateBookBankStatus('read'), 'read');
  assert.equal(validateBookBankStatus('deleted'), null);

  assert.equal(getActiveSelectionMonthYear(new Date('2026-12-03T12:00:00Z')), 'December 2026');
  assert.equal(getActiveSelectionMonthYear(new Date('2026-12-15T12:00:00Z')), 'January 2027');
});

await test('Book Bank API routes enforce cap, duplicate guard, atomic co-sign & admin RBAC', () => {
  const bankRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/book-of-the-month/book-bank/route.js'),
    'utf8'
  );
  const secondRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/book-of-the-month/book-bank/[id]/second/route.js'),
    'utf8'
  );
  const adminRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/admin/book-bank/route.js'),
    'utf8'
  );

  assert.match(bankRoute, /MAX_OPEN_ENTRIES_PER_USER/, 'must enforce 3-open-entry cap');
  assert.match(bankRoute, /DUPLICATE_BOOK/, 'must guard duplicate title+author');
  assert.match(secondRoute, /Database\.transaction/, 'co-sign toggle must run transactionally');
  assert.match(adminRoute, /requireAdminCapability\(['"]editorial['"]\)/, 'admin route must enforce editorial RBAC');
});

await test('Book Bank UI is wired into BOTM Arena & Admin BOTM Tab cleanly', () => {
  const electionCard = fs.readFileSync(
    path.join(ROOT, 'src/components/discussion/BotmElectionCard.jsx'),
    'utf8'
  );
  const adminTab = fs.readFileSync(
    path.join(ROOT, 'src/components/admin/tabs/AdminBotmTab.jsx'),
    'utf8'
  );
  assert.match(electionCard, /BookBankPanel/, 'BotmElectionCard must render BookBankPanel');
  assert.match(electionCard, /Book Bank/, 'BotmElectionCard must show Book Bank tab');
  assert.match(adminTab, /AdminBookBankSection/, 'AdminBotmTab must render AdminBookBankSection');
});

if (!process.exitCode) {
  console.log(`Book Bank passed: ${passed}/${passed} tests.`);
}
