import type { Locale } from './config';
import en from './messages/en.json';
import it from './messages/it.json';

/** English is the reference catalog: every other catalog has exactly the same keys (tested). */
export type Messages = typeof en;

export const messages: Record<Locale, Messages> = { en, it };
