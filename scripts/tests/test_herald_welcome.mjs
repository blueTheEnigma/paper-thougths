import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let passed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    ${err.stack || err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n🕯️ Running Vox / Herald Welcome AI & LID Resolution Audit Suite...\n');

// Test 1: normalizeMentionJid
await runTest('normalizeMentionJid formats Nigerian phones to @s.whatsapp.net and preserves @lid JIDs', async () => {
  const { normalizeMentionJid } = await import('../../src/lib/herald.js');
  assert.equal(normalizeMentionJid('08031234567'), '2348031234567@s.whatsapp.net');
  assert.equal(normalizeMentionJid('2348031234567'), '2348031234567@s.whatsapp.net');
  assert.equal(normalizeMentionJid('2348031234567@s.whatsapp.net'), '2348031234567@s.whatsapp.net');
  assert.equal(normalizeMentionJid('154524417310896@lid'), '154524417310896@lid');
  assert.equal(normalizeMentionJid(''), null);
  assert.equal(normalizeMentionJid(null), null);
});

// Test 2: resolveParticipantIdentity (direct object, direct phone JID, @lid lookup, LID-only fallback)
await runTest('resolveParticipantIdentity resolves @lid participants via Evolution API and preserves mention JIDs', async () => {
  const { resolveParticipantIdentity } = await import('../../src/lib/herald.js');

  // Case A: Object with both id (@lid) and phoneNumber (@s.whatsapp.net)
  const objRes = await resolveParticipantIdentity({
    id: '154524417310896@lid',
    phoneNumber: '2348070422303@s.whatsapp.net'
  });
  assert.equal(objRes.phone, '2348070422303');
  assert.equal(objRes.phoneJid, '2348070422303@s.whatsapp.net');
  assert.equal(objRes.lidJid, '154524417310896@lid');
  assert.equal(objRes.isLidOnly, false);
  assert.deepEqual(objRes.mentionJids, ['2348070422303@s.whatsapp.net', '154524417310896@lid']);

  // Case A2: Evolution API v2.3.7 nested Baileys v7 participantsData quirk ({ jid: { id, phoneNumber }, phoneNumber: '[object Object]' })
  const evoNestedRes = await resolveParticipantIdentity({
    jid: {
      id: '154524417310896@lid',
      phoneNumber: '2348070422303@s.whatsapp.net'
    },
    phoneNumber: '[object Object]'
  });
  assert.equal(evoNestedRes.phone, '2348070422303');
  assert.equal(evoNestedRes.phoneJid, '2348070422303@s.whatsapp.net');
  assert.equal(evoNestedRes.lidJid, '154524417310896@lid');
  assert.equal(evoNestedRes.isLidOnly, false);

  // Case B: Raw @s.whatsapp.net string
  const strPhone = await resolveParticipantIdentity('2348031234567@s.whatsapp.net');
  assert.equal(strPhone.phone, '2348031234567');
  assert.equal(strPhone.isLidOnly, false);
  assert.deepEqual(strPhone.mentionJids, ['2348031234567@s.whatsapp.net']);

  // Case C: Raw @lid string resolved via mocked Evolution API /group/participants
  const origFetch = global.fetch;
  const origUrl = process.env.HERALD_API_URL;
  const origKey = process.env.HERALD_API_KEY;
  try {
    process.env.HERALD_API_URL = 'http://mock-evo.local';
    process.env.HERALD_API_KEY = 'mock_key';
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        participants: [
          { id: '999888777666@lid', phoneNumber: '2348129998877@s.whatsapp.net' }
        ]
      })
    });

    const lidResolved = await resolveParticipantIdentity('999888777666@lid', '120363430362177971@g.us');
    assert.equal(lidResolved.phone, '2348129998877');
    assert.equal(lidResolved.phoneJid, '2348129998877@s.whatsapp.net');
    assert.equal(lidResolved.lidJid, '999888777666@lid');
    assert.equal(lidResolved.isLidOnly, false);
    assert.deepEqual(lidResolved.mentionJids, ['2348129998877@s.whatsapp.net', '999888777666@lid']);

    // Case D: Unresolvable @lid degrades gracefully without throwing
    const lidOnly = await resolveParticipantIdentity('111222333444@lid', '120363430362177971@g.us');
    assert.equal(lidOnly.phone, '111222333444');
    assert.equal(lidOnly.isLidOnly, true);
    assert.deepEqual(lidOnly.mentionJids, ['111222333444@lid']);
  } finally {
    global.fetch = origFetch;
    if (origUrl === undefined) delete process.env.HERALD_API_URL;
    else process.env.HERALD_API_URL = origUrl;
    if (origKey === undefined) delete process.env.HERALD_API_KEY;
    else process.env.HERALD_API_KEY = origKey;
  }
});

// Test 3: getNewMemberGreeting deterministic fallback + AI guardrails
await runTest('getNewMemberGreeting enforces @phone tag, Vox save reminder, and Zodiac link (fallback & AI guard)', async () => {
  const { getNewMemberGreeting } = await import('../../src/lib/heraldLore.js');
  const origGemKey = process.env.GEMINI_API_KEY;
  const origFetch = global.fetch;

  try {
    // 3a. Fallback when GEMINI_API_KEY is absent
    delete process.env.GEMINI_API_KEY;
    const fallbackMsg = await getNewMemberGreeting({ phone: '2348012345678' });
    assert.ok(fallbackMsg.includes('@2348012345678'), 'Fallback must tag @phone');
    assert.match(fallbackMsg, /save my number as \*?Vox\*?/i, 'Fallback must tell newcomer to save Vox');
    assert.ok(fallbackMsg.includes('https://paperthoughts.org/zodiac'), 'Fallback must include Zodiac URL');

    // 3b. AI response that forgets @phone and zodiac link gets auto-repaired by guardrails
    process.env.GEMINI_API_KEY = 'mock_gemini_key';
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: 'Pull up a warm chair and step right into *Paper Thoughts*! Tell us your name, what book is currently sitting on your nightstand, and what brought you into our literary sanctuary. ✨📖'
            }]
          }
        }]
      })
    });
    const repairedAi = await getNewMemberGreeting({ phone: '2348099998888', displayName: 'Amina' });
    assert.ok(repairedAi.includes('@2348099998888'), 'Guard must prepend missing @phone');
    assert.match(repairedAi, /save my number as \*?Vox\*?/i, 'Guard must append missing Vox save tip');
    assert.ok(repairedAi.includes('https://paperthoughts.org/zodiac'), 'Guard must append missing Zodiac link');
  } finally {
    global.fetch = origFetch;
    if (origGemKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGemKey;
  }
});

// Test 4: getNewMemberIntroReply reacts to intro or falls back cleanly
await runTest('getNewMemberIntroReply falls back cleanly when offline and supports AI intro reactions', async () => {
  const { getNewMemberIntroReply } = await import('../../src/lib/heraldLore.js');
  const origGemKey = process.env.GEMINI_API_KEY;
  const origFetch = global.fetch;

  try {
    delete process.env.GEMINI_API_KEY;
    const fb = await getNewMemberIntroReply({
      senderName: 'Zainab',
      phone: '2348012345678',
      introText: 'Hi everyone! I am Zainab and I am currently reading Half of a Yellow Sun.'
    });
    assert.ok(fb.includes('Zainab'), 'Fallback must address senderName');
    assert.ok(fb.includes('Vox'), 'Fallback must mention Vox');

    process.env.GEMINI_API_KEY = 'mock_gemini_key';
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: 'Welcome in, Zainab — *Half of a Yellow Sun* is an unforgettable read! Pull up a seat and make yourself right at home. 📖✨\n\n_(Save my number as *Vox* and try */commands* anytime!)_'
            }]
          }
        }]
      })
    });
    const ai = await getNewMemberIntroReply({
      senderName: 'Zainab',
      phone: '2348012345678',
      introText: 'Hi everyone! I am Zainab and I am currently reading Half of a Yellow Sun.'
    });
    assert.ok(ai.includes('Half of a Yellow Sun'), 'AI reply should react to the book mentioned');
  } finally {
    global.fetch = origFetch;
    if (origGemKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGemKey;
  }
});

// Test 5: Webhook security & welcome flow static invariants
await runTest('Webhook route preserves strict auth, resolves @lid, awaits async AI welcome, and sets mentionsEveryOne: false', () => {
  const code = fs.readFileSync(
    path.join(ROOT, 'src/app/api/whatsapp/herald/webhook/route.js'),
    'utf8'
  );
  assert.match(code, /timingSafeEqual/, 'Must keep timingSafeEqual auth');
  assert.match(code, /resolveParticipantIdentity/, 'Must resolve @lid participants');
  assert.match(code, /await getNewMemberGreeting\(/, 'Must await async getNewMemberGreeting');
  assert.match(code, /await getNewMemberIntroReply\(/, 'Must await async getNewMemberIntroReply');
  assert.match(code, /mentionsEveryOne:\s*false/, 'Must NOT @everyone-tag the whole group on single newcomer welcomes');
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed}/${passed} HERALD WELCOME AI & LID AUDIT TESTS PASSED!\n`);
}
