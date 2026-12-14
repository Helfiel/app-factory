import { describe, expect, it } from 'vitest';
import { requireEnv } from '../src/env.ts';

describe('requireEnv', () => {
  it('returns a set value', () => {
    expect(requireEnv('X', { X: 'value' })).toBe('value');
  });

  it('throws on a missing or empty value instead of defaulting', () => {
    expect(() => requireEnv('X', {})).toThrow(/X is not set/);
    expect(() => requireEnv('X', { X: '' })).toThrow(/X is not set/);
  });
});
