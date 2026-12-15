import type { EmailMessage, EmailSender } from './types.ts';

export interface SentEmail {
  to: string;
  message: EmailMessage;
  idempotencyKey?: string;
}

/** Test and local-dev sender: records messages instead of sending them. */
export function createMemorySender(): EmailSender & { sent: SentEmail[] } {
  const sent: SentEmail[] = [];
  return {
    sent,
    async send(to, message, options) {
      sent.push({
        to,
        message,
        ...(options?.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : {}),
      });
      return { ok: true, id: `memory-${sent.length}` };
    },
  };
}
