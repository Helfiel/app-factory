import { describe, expect, it } from 'vitest';
import { LOCALES } from '@/i18n/config';
import { messages } from '@/i18n/messages';

function keys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe('message catalogs', () => {
  const reference = keys(messages.en).sort();

  it.each(LOCALES)('%s has exactly the keys of the English catalog', (locale) => {
    expect(keys(messages[locale]).sort()).toEqual(reference);
  });

  it.each(LOCALES)('%s has no empty string', (locale) => {
    const empty = keys(messages[locale]).filter((path) => {
      const value = path
        .split('.')
        .reduce<unknown>((node, k) => (node as Record<string, unknown>)[k], messages[locale]);
      return typeof value === 'string' && value.trim() === '';
    });
    expect(empty).toEqual([]);
  });
});
