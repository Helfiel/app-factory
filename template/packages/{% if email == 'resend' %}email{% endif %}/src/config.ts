export interface EmailConfig {
  apiKey: string;
  /** Sender on a verified domain, e.g. `App <noreply@notify.example.com>`. */
  from: string;
}

/** Reads the required variables; a missing value is an error, never a default (00-core.md). */
export function loadEmailConfig(env: NodeJS.ProcessEnv = process.env): EmailConfig {
  const apiKey = env['RESEND_API_KEY'];
  const from = env['EMAIL_FROM'];
  if (!apiKey || !from) {
    const missing = [!apiKey && 'RESEND_API_KEY', !from && 'EMAIL_FROM'].filter(Boolean);
    throw new Error(
      `${missing.join(', ')} not set: see .env.example and docs/operations/deployment.md.`,
    );
  }
  return { apiKey, from };
}
