import { Resend } from 'resend';
import type { EmailConfig } from './config.ts';
import type { EmailLogger, EmailMessage, EmailResult, EmailSender, SendOptions } from './types.ts';

/** The slice of the Resend client this module uses; tests pass a fake. */
export interface ResendLike {
  emails: {
    send(
      payload: { from: string; to: string; subject: string; html: string; text: string },
      options?: { idempotencyKey?: string },
    ): Promise<
      | { data: { id: string }; error: null }
      | { data: null; error: { name: string; message: string } }
    >;
  };
}

// Never log the recipient or the body (30-security.md): code and provider message only.
const defaultLogger: EmailLogger = {
  error: (code, detail) => console.error(`[email] ${code}: ${detail}`),
};

export function createResendSender(
  config: EmailConfig,
  deps: { client?: ResendLike; logger?: EmailLogger } = {},
): EmailSender {
  const client: ResendLike = deps.client ?? new Resend(config.apiKey);
  const logger = deps.logger ?? defaultLogger;

  return {
    async send(to: string, message: EmailMessage, options: SendOptions = {}): Promise<EmailResult> {
      try {
        const { data, error } = await client.emails.send(
          {
            from: config.from,
            to,
            subject: message.subject,
            html: message.html,
            text: message.text,
          },
          options.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : undefined,
        );
        if (error) {
          logger.error('EMAIL_REJECTED', `${error.name}: ${error.message}`);
          return { ok: false, code: 'EMAIL_REJECTED', message: error.message };
        }
        return { ok: true, id: data.id };
      } catch (e) {
        const detail = e instanceof Error ? e.message : 'unknown error';
        logger.error('EMAIL_FAILED', detail);
        return { ok: false, code: 'EMAIL_FAILED', message: detail };
      }
    },
  };
}
