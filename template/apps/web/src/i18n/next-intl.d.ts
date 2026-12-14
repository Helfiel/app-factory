import type { Locale } from './config';
import type { Messages } from './messages';

// Type-checks translation keys and locales across the app.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
