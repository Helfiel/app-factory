# email

Transactional email behind one small port (`EmailSender`), with a Resend adapter (D-036).
Self-contained on purpose: no imports from the app, so it can later move to a shared package
unchanged. Rules it encodes:

- **Config is explicit.** `loadEmailConfig` throws on a missing `RESEND_API_KEY` or `EMAIL_FROM`.
  There is no sandbox-sender fallback (a silent default that masks missing config is a bug).
- **`send` never throws.** It returns `{ ok: false, code }` with a stable code, so a failed email
  never aborts the action that triggered it. The caller decides whether that is user-visible.
- **No personal data in logs.** Failures log the code and provider message, never the recipient.
- **Copy is not here.** Subjects and bodies come from the app's message catalogs (en, it), rendered
  in the recipient's locale, then passed in as `EmailMessage`. Format money and dates with `Intl`.
  Use `escapeHtml` for every interpolated value in HTML.
- **Retries need an idempotency key** (`{ idempotencyKey }`, valid 24 h at Resend) so a retried
  verification or reset email is not sent twice.

Resend facts (checked 2026-12-15, re-verify): free plan 3,000 emails/month, 100/day, 3 domains;
a verified sending domain (SPF/DKIM, plus DMARC) is needed to reach anyone but the account owner.

Usage:

```ts
import { createResendSender, loadEmailConfig } from 'email';

const email = createResendSender(loadEmailConfig());
const result = await email.send(user.email, { subject, html, text }, { idempotencyKey });
if (!result.ok) {
  /* show a visible state, e.g. "verification email not sent, retry" */
}
```

Tests use `createMemorySender()`. Never call the real API from tests.
