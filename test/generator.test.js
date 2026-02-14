const assert = require('assert');
const { generate, CHAR_SETS } = require('../src/generator');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

console.log('\n🔐 Password Generator Tests\n');

// ── Basic Generation ───────────────────────────────────────────
test('generates a password of default length (16)', () => {
  const { passwords } = generate();
  assert.strictEqual(passwords[0].length, 16);
});

test('generates a password of custom length', () => {
  const { passwords } = generate({ length: 32 });
  assert.strictEqual(passwords[0].length, 32);
});

test('generates multiple passwords', () => {
  const { passwords } = generate({ count: 5 });
  assert.strictEqual(passwords.length, 5);
  // All should be unique (astronomically unlikely to collide)
  const unique = new Set(passwords);
  assert.strictEqual(unique.size, 5);
});

// ── Character Set Options ──────────────────────────────────────
test('respects --no-uppercase', () => {
  const { passwords } = generate({ uppercase: false, count: 5 });
  passwords.forEach(pw => {
    assert.ok(!/[A-Z]/.test(pw), `Found uppercase in: ${pw}`);
  });
});

test('respects --no-lowercase', () => {
  const { passwords } = generate({ lowercase: false, count: 5 });
  passwords.forEach(pw => {
    assert.ok(!/[a-z]/.test(pw), `Found lowercase in: ${pw}`);
  });
});

test('respects --no-digits', () => {
  const { passwords } = generate({ digits: false, count: 5 });
  passwords.forEach(pw => {
    assert.ok(!/[0-9]/.test(pw), `Found digit in: ${pw}`);
  });
});

test('respects --no-special', () => {
  const { passwords } = generate({ special: false, count: 5 });
  const specialChars = new Set(CHAR_SETS.special.split(''));
  passwords.forEach(pw => {
    for (const ch of pw) {
      assert.ok(!specialChars.has(ch), `Found special char '${ch}' in: ${pw}`);
    }
  });
});

// ── Minimum Requirements ───────────────────────────────────────
test('enforces minUppercase', () => {
  const { passwords } = generate({ minUppercase: 3, length: 12, count: 10 });
  passwords.forEach(pw => {
    const count = (pw.match(/[A-Z]/g) || []).length;
    assert.ok(count >= 3, `Only ${count} uppercase in: ${pw}`);
  });
});

test('enforces minDigits', () => {
  const { passwords } = generate({ minDigits: 4, length: 12, count: 10 });
  passwords.forEach(pw => {
    const count = (pw.match(/[0-9]/g) || []).length;
    assert.ok(count >= 4, `Only ${count} digits in: ${pw}`);
  });
});

test('enforces minSpecial', () => {
  const specialChars = new Set(CHAR_SETS.special.split(''));
  const { passwords } = generate({ minSpecial: 2, length: 12, count: 10 });
  passwords.forEach(pw => {
    const count = [...pw].filter(c => specialChars.has(c)).length;
    assert.ok(count >= 2, `Only ${count} special chars in: ${pw}`);
  });
});

// ── Exclusions ─────────────────────────────────────────────────
test('excludes ambiguous characters', () => {
  const ambiguous = new Set(CHAR_SETS.ambiguous.split(''));
  const { passwords } = generate({ excludeAmbiguous: true, count: 20 });
  passwords.forEach(pw => {
    for (const ch of pw) {
      assert.ok(!ambiguous.has(ch), `Found ambiguous char '${ch}' in: ${pw}`);
    }
  });
});

test('excludes custom characters', () => {
  const { passwords } = generate({ customExclude: 'abc123', count: 10 });
  const excluded = new Set('abc123'.split(''));
  passwords.forEach(pw => {
    for (const ch of pw) {
      assert.ok(!excluded.has(ch), `Found excluded char '${ch}' in: ${pw}`);
    }
  });
});

// ── Validation ─────────────────────────────────────────────────
test('rejects length < 4', () => {
  assert.throws(() => generate({ length: 2 }), /at least 4/);
});

test('rejects length > 256', () => {
  assert.throws(() => generate({ length: 300 }), /at most 256/);
});

test('rejects when all char sets disabled', () => {
  assert.throws(
    () => generate({ uppercase: false, lowercase: false, digits: false, special: false }),
    /At least one/
  );
});

test('rejects when min requirements exceed length', () => {
  assert.throws(
    () => generate({ length: 8, minUppercase: 3, minLowercase: 3, minDigits: 3 }),
    /exceeds password length/
  );
});

test('rejects minUppercase when uppercase is disabled', () => {
  assert.throws(
    () => generate({ uppercase: false, minUppercase: 1 }),
    /uppercase characters are disabled/
  );
});

// ── Metadata ───────────────────────────────────────────────────
test('returns correct metadata', () => {
  const { meta } = generate({ length: 20 });
  assert.strictEqual(meta.length, 20);
  assert.ok(meta.poolSize > 0);
  assert.ok(meta.entropy > 0);
  assert.ok(['Weak', 'Fair', 'Strong', 'Very Strong'].includes(meta.strength));
});

// ── Results ────────────────────────────────────────────────────
console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
