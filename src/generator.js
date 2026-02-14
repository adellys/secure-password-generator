const crypto = require('crypto');

// ─── Character Sets ────────────────────────────────────────────
const CHAR_SETS = {
  lowercase:  'abcdefghijklmnopqrstuvwxyz',
  uppercase:  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits:     '0123456789',
  special:    '!@#$%^&*()_+-=[]{}|;:,.<>?',
  ambiguous:  'Il1O0',           // chars often confused visually
};

// ─── Defaults ──────────────────────────────────────────────────
const DEFAULTS = {
  length: 16,
  uppercase: true,
  lowercase: true,
  digits: true,
  special: true,
  excludeAmbiguous: false,
  customExclude: '',
  minUppercase: 0,
  minLowercase: 0,
  minDigits: 0,
  minSpecial: 0,
  count: 1,
};

/**
 * Generate a cryptographically secure random integer in [0, max).
 * Uses rejection sampling to avoid modulo bias.
 */
function secureRandomInt(max) {
  if (max <= 0) throw new RangeError('max must be > 0');
  const byteCount = Math.ceil(Math.log2(max) / 8) || 1;
  const maxValid  = Math.pow(256, byteCount) - (Math.pow(256, byteCount) % max);

  let value;
  do {
    const buf = crypto.randomBytes(byteCount);
    value = buf.reduce((acc, byte, i) => acc + byte * Math.pow(256, i), 0);
  } while (value >= maxValid);

  return value % max;
}

/**
 * Pick a random character from a string using CSPRNG.
 */
function randomChar(charset) {
  return charset[secureRandomInt(charset.length)];
}

/**
 * Securely shuffle an array in-place (Fisher-Yates with CSPRNG).
 */
function secureShuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Build the available character pool from options.
 */
function buildPool(options) {
  let pool = '';
  if (options.lowercase)  pool += CHAR_SETS.lowercase;
  if (options.uppercase)  pool += CHAR_SETS.uppercase;
  if (options.digits)     pool += CHAR_SETS.digits;
  if (options.special)    pool += CHAR_SETS.special;

  if (!pool) {
    throw new Error('At least one character set must be enabled.');
  }

  // Remove ambiguous characters if requested
  if (options.excludeAmbiguous) {
    pool = pool.split('').filter(c => !CHAR_SETS.ambiguous.includes(c)).join('');
  }

  // Remove custom-excluded characters
  if (options.customExclude) {
    const excluded = new Set(options.customExclude.split(''));
    pool = pool.split('').filter(c => !excluded.has(c)).join('');
  }

  if (!pool.length) {
    throw new Error('Character pool is empty after exclusions.');
  }

  return pool;
}

/**
 * Validate options and throw descriptive errors.
 */
function validateOptions(opts) {
  if (opts.length < 4)  throw new Error('Password length must be at least 4.');
  if (opts.length > 256) throw new Error('Password length must be at most 256.');

  const totalMin = opts.minUppercase + opts.minLowercase + opts.minDigits + opts.minSpecial;
  if (totalMin > opts.length) {
    throw new Error(
      `Sum of minimum requirements (${totalMin}) exceeds password length (${opts.length}).`
    );
  }

  if (opts.minUppercase > 0 && !opts.uppercase) {
    throw new Error('minUppercase > 0 but uppercase characters are disabled.');
  }
  if (opts.minLowercase > 0 && !opts.lowercase) {
    throw new Error('minLowercase > 0 but lowercase characters are disabled.');
  }
  if (opts.minDigits > 0 && !opts.digits) {
    throw new Error('minDigits > 0 but digits are disabled.');
  }
  if (opts.minSpecial > 0 && !opts.special) {
    throw new Error('minSpecial > 0 but special characters are disabled.');
  }

  if (opts.count < 1 || opts.count > 100) {
    throw new Error('Count must be between 1 and 100.');
  }
}

/**
 * Calculate Shannon entropy of the password (bits).
 */
function calcEntropy(password) {
  const freq = {};
  for (const ch of password) freq[ch] = (freq[ch] || 0) + 1;
  const len = password.length;
  let entropy = 0;
  for (const ch in freq) {
    const p = freq[ch] / len;
    entropy -= p * Math.log2(p);
  }
  return entropy * len;
}

/**
 * Estimate password strength based on pool size and length.
 */
function strengthLabel(poolSize, length) {
  const bits = Math.log2(poolSize) * length;
  if (bits < 40)  return { label: 'Weak',       bits, color: '\x1b[31m' };  // red
  if (bits < 60)  return { label: 'Fair',       bits, color: '\x1b[33m' };  // yellow
  if (bits < 80)  return { label: 'Strong',     bits, color: '\x1b[32m' };  // green
  return              { label: 'Very Strong', bits, color: '\x1b[36m' };    // cyan
}

/**
 * Generate one or more secure passwords.
 *
 * @param {Object} userOptions - overrides for DEFAULTS
 * @returns {{ passwords: string[], meta: Object }}
 */
function generate(userOptions = {}) {
  const opts = { ...DEFAULTS, ...userOptions };
  validateOptions(opts);

  const pool = buildPool(opts);
  const passwords = [];

  for (let n = 0; n < opts.count; n++) {
    const chars = [];

    // 1. Guarantee minimums from each required set
    const guaranteedSets = [
      { enabled: opts.uppercase, min: opts.minUppercase, set: CHAR_SETS.uppercase },
      { enabled: opts.lowercase, min: opts.minLowercase, set: CHAR_SETS.lowercase },
      { enabled: opts.digits,    min: opts.minDigits,    set: CHAR_SETS.digits },
      { enabled: opts.special,   min: opts.minSpecial,   set: CHAR_SETS.special },
    ];

    for (const { enabled, min, set } of guaranteedSets) {
      if (enabled && min > 0) {
        let filteredSet = set;
        if (opts.excludeAmbiguous) {
          filteredSet = set.split('').filter(c => !CHAR_SETS.ambiguous.includes(c)).join('');
        }
        if (opts.customExclude) {
          const excluded = new Set(opts.customExclude.split(''));
          filteredSet = filteredSet.split('').filter(c => !excluded.has(c)).join('');
        }
        for (let i = 0; i < min; i++) {
          chars.push(randomChar(filteredSet));
        }
      }
    }

    // 2. Fill the rest from the full pool
    while (chars.length < opts.length) {
      chars.push(randomChar(pool));
    }

    // 3. Shuffle so guaranteed chars aren't clustered at the start
    secureShuffle(chars);

    passwords.push(chars.join(''));
  }

  const strength = strengthLabel(pool.length, opts.length);

  return {
    passwords,
    meta: {
      length: opts.length,
      poolSize: pool.length,
      entropy: strength.bits,
      strength: strength.label,
      strengthColor: strength.color,
    },
  };
}

module.exports = { generate, DEFAULTS, CHAR_SETS, calcEntropy, strengthLabel };
