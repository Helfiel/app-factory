import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, localeFromAcceptLanguage, resolveLocale } from '@/i18n/config';

describe('locale resolution', () => {
  it('prefers a supported cookie value', () => {
    expect(resolveLocale('it', 'en-US,en;q=0.9')).toBe('it');
  });

  it('ignores an unsupported cookie value and falls back to Accept-Language', () => {
    expect(resolveLocale('de', 'it-IT,it;q=0.9,en;q=0.8')).toBe('it');
  });

  it('honours quality order, not header order', () => {
    expect(localeFromAcceptLanguage('de;q=1, en;q=0.5, it;q=0.8')).toBe('it');
  });

  it('skips languages with q=0', () => {
    expect(localeFromAcceptLanguage('it;q=0, en;q=0.1')).toBe('en');
  });

  it('falls back to the default locale when nothing matches', () => {
    expect(resolveLocale(undefined, 'de-DE,fr;q=0.9')).toBe(DEFAULT_LOCALE);
    expect(resolveLocale(undefined, null)).toBe(DEFAULT_LOCALE);
  });
});
