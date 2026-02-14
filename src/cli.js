#!/usr/bin/env node

const { generate, DEFAULTS } = require('./generator');

const RESET = '\x1b[0m';
const BOLD  = '\x1b[1m';
const DIM   = '\x1b[2m';
const CYAN  = '\x1b[36m';
const GREEN = '\x1b[32m';
const WHITE = '\x1b[37m';

// ─── Argument Parsing ──────────────────────────────────────────
function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = {};

  const HELP_TEXT = `
${BOLD}${CYAN}🔐 Secure Password Generator${RESET}
${DIM}Cryptographically secure passwords with customizable options${RESET}

${BOLD}Usage:${RESET}
  node src/cli.js [options]
  passgen [options]

${BOLD}Options:${RESET}
  ${GREEN}-l, --length <n>${RESET}           Password length          ${DIM}(default: ${DEFAULTS.length})${RESET}
  ${GREEN}-c, --count <n>${RESET}            Number of passwords      ${DIM}(default: ${DEFAULTS.count})${RESET}
  ${GREEN}--no-uppercase${RESET}             Exclude uppercase letters
  ${GREEN}--no-lowercase${RESET}             Exclude lowercase letters
  ${GREEN}--no-digits${RESET}                Exclude digits
  ${GREEN}--no-special${RESET}               Exclude special characters
  ${GREEN}--exclude-ambiguous${RESET}        Exclude ambiguous chars (I,l,1,O,0)
  ${GREEN}--exclude <chars>${RESET}          Exclude specific characters
  ${GREEN}--min-uppercase <n>${RESET}        Minimum uppercase chars  ${DIM}(default: 0)${RESET}
  ${GREEN}--min-lowercase <n>${RESET}        Minimum lowercase chars  ${DIM}(default: 0)${RESET}
  ${GREEN}--min-digits <n>${RESET}           Minimum digit chars      ${DIM}(default: 0)${RESET}
  ${GREEN}--min-special <n>${RESET}          Minimum special chars    ${DIM}(default: 0)${RESET}
  ${GREEN}--quiet${RESET}                    Output only passwords (no metadata)
  ${GREEN}-h, --help${RESET}                 Show this help message

${BOLD}Examples:${RESET}
  ${DIM}# 20-char password with at least 2 digits and 2 special chars${RESET}
  passgen -l 20 --min-digits 2 --min-special 2

  ${DIM}# 5 passwords, no ambiguous characters${RESET}
  passgen -c 5 --exclude-ambiguous

  ${DIM}# Simple alphanumeric password${RESET}
  passgen --no-special -l 12

  ${DIM}# Machine-readable output${RESET}
  passgen -l 32 --quiet
`;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '-h': case '--help':
        process.stdout.write(HELP_TEXT + '\n');
        process.exit(0);
        break;
      case '-l': case '--length':
        opts.length = parseInt(args[++i], 10);
        break;
      case '-c': case '--count':
        opts.count = parseInt(args[++i], 10);
        break;
      case '--no-uppercase':
        opts.uppercase = false;
        break;
      case '--no-lowercase':
        opts.lowercase = false;
        break;
      case '--no-digits':
        opts.digits = false;
        break;
      case '--no-special':
        opts.special = false;
        break;
      case '--exclude-ambiguous':
        opts.excludeAmbiguous = true;
        break;
      case '--exclude':
        opts.customExclude = args[++i];
        break;
      case '--min-uppercase':
        opts.minUppercase = parseInt(args[++i], 10);
        break;
      case '--min-lowercase':
        opts.minLowercase = parseInt(args[++i], 10);
        break;
      case '--min-digits':
        opts.minDigits = parseInt(args[++i], 10);
        break;
      case '--min-special':
        opts.minSpecial = parseInt(args[++i], 10);
        break;
      case '--quiet':
        opts.quiet = true;
        break;
      default:
        console.error(`Unknown option: ${arg}\nRun with --help for usage.`);
        process.exit(1);
    }
  }

  return opts;
}

// ─── Strength Bar ──────────────────────────────────────────────
function strengthBar(bits) {
  const maxBits = 128;
  const barLen  = 20;
  const filled  = Math.min(barLen, Math.round((bits / maxBits) * barLen));
  const empty   = barLen - filled;
  return '█'.repeat(filled) + '░'.repeat(empty);
}

// ─── Main ──────────────────────────────────────────────────────
function main() {
  try {
    const cliOpts = parseArgs(process.argv);
    const quiet   = cliOpts.quiet;
    delete cliOpts.quiet;

    const { passwords, meta } = generate(cliOpts);

    if (quiet) {
      passwords.forEach(p => console.log(p));
      return;
    }

    console.log();
    console.log(`${BOLD}${CYAN}🔐 Secure Password Generator${RESET}`);
    console.log(`${DIM}${'─'.repeat(40)}${RESET}`);

    passwords.forEach((pw, i) => {
      const label = passwords.length > 1 ? ` ${DIM}#${i + 1}${RESET}` : '';
      console.log(`${BOLD}${WHITE}${pw}${RESET}${label}`);
    });

    console.log(`${DIM}${'─'.repeat(40)}${RESET}`);
    console.log(`  ${DIM}Length:${RESET}    ${meta.length}`);
    console.log(`  ${DIM}Pool:${RESET}      ${meta.poolSize} characters`);
    console.log(`  ${DIM}Entropy:${RESET}   ${meta.entropy.toFixed(1)} bits`);
    console.log(`  ${DIM}Strength:${RESET}  ${meta.strengthColor}${strengthBar(meta.entropy)} ${meta.strength}${RESET}`);
    console.log();
  } catch (err) {
    console.error(`${BOLD}\x1b[31mError:${RESET} ${err.message}`);
    process.exit(1);
  }
}

main();
