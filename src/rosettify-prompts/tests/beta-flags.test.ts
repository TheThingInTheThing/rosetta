import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIMIZE_ANTHROPIC_BETAS } from '../src/optimize.js';

/**
 * Guards the Anthropic beta-flag dedup contract (#273).
 *
 * The beta name/date lives in exactly one place: the exported
 * DEFAULT_OPTIMIZE_ANTHROPIC_BETAS constant in optimize.ts. cli.ts must import
 * it rather than hardcoding a second copy, otherwise --dry-run preview output
 * and the real API call could silently disagree after a beta rename.
 */
const cliSource = () =>
  readFileSync(fileURLToPath(new URL('../src/cli.ts', import.meta.url)), 'utf-8');
const optimizeSource = () =>
  readFileSync(fileURLToPath(new URL('../src/optimize.ts', import.meta.url)), 'utf-8');

describe('ANTHROPIC beta flags — single source of truth', () => {
  it('cli.ts does not duplicate the literal beta string in an array', () => {
    const cli = cliSource();
    const beta = DEFAULT_OPTIMIZE_ANTHROPIC_BETAS[0];
    const escapes = beta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // An inline assignment `= ['thinking-token-count-2026-05-13']` in cli.ts is
    // the exact duplication the issue calls out; importing the constant is fine.
    expect(cli).not.toMatch(new RegExp(`=\\s*\\[\\s*['"]${escapes}['"]\\s*\\]`));
  });

  it('cli.ts imports DEFAULT_OPTIMIZE_ANTHROPIC_BETAS from optimize.js', () => {
    expect(cliSource()).toMatch(/\{\s*DEFAULT_OPTIMIZE_ANTHROPIC_BETAS/);
  });

  it('the constant is exported (single declaration point in optimize.ts)', () => {
    expect(optimizeSource()).toMatch(/export const DEFAULT_OPTIMIZE_ANTHROPIC_BETAS/);
  });
});