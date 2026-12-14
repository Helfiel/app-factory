// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 10-ui.md "Tokens": colours come only from the generated tokens. Allowed exceptions are
// listed in docs/design/DESIGN.md and added here explicitly.
const SRC = fileURLToPath(new URL('../src', import.meta.url));
const ALLOWED = new Set(['styles/tokens.css']);
const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe('design tokens', () => {
  it('app code contains no hard-coded colour values', () => {
    const offenders = files(SRC)
      .filter((f) => /\.(tsx?|css)$/.test(f))
      .map((f) => relative(SRC, f).replaceAll('\\', '/'))
      .filter((f) => !ALLOWED.has(f))
      .filter((f) => COLOR.test(readFileSync(join(SRC, f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
