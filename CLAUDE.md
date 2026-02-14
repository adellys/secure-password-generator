# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## Project Overview

A cryptographically secure password generator with a rich CLI interface. Uses Node.js `crypto.randomBytes()` with rejection sampling to avoid modulo bias, ensuring uniform randomness across the character pool.

## Tech Stack

- **Language:** JavaScript (Node.js)
- **Dependencies:** None (stdlib only — `crypto`, `assert`)

## Build & Run

```bash
# Generate a password with defaults (16 chars, all character sets)
node src/cli.js

# Customize length and options
node src/cli.js -l 24 --min-digits 2 --min-special 2

# Generate multiple passwords
node src/cli.js -c 5 --exclude-ambiguous

# Machine-readable output (no metadata)
node src/cli.js --quiet

# Run tests
npm test
```

## Code Style

- Follow existing patterns and conventions in the codebase
- Keep changes minimal and focused on the task at hand
- Use `crypto.randomBytes()` for all randomness — never `Math.random()`
- All public functions must include JSDoc comments

## Repository Structure

```
├── src/
│   ├── generator.js   # Core password generation engine
│   └── cli.js         # CLI interface with argument parsing
├── test/
│   └── generator.test.js  # Unit tests
├── package.json
└── CLAUDE.md
```
