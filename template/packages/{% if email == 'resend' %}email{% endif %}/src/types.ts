/** A fully rendered email. Copy comes from the app's message catalogs, never from this package. */
export interface EmailMessage {
  subject: string;
  html: string;
  text: string;
}

export type EmailErrorCode = 'EMAIL_REJECTED' | 'EMAIL_FAILED';

export type EmailResult =
  { ok: true; id: string } | { ok: false; code: EmailErrorCode; message: string };

export interface SendOptions {
  /** Makes a retried send safe: the provider drops a repeat with the same key (24 h at Resend). */
  idempotencyKey?: string;
}

/** The port every caller uses. `send` never throws. */
export interface EmailSender {
  send(to: string, message: EmailMessage, options?: SendOptions): Promise<EmailResult>;
}

/** Receives failures. Must not be given recipient addresses or message bodies. */
export interface EmailLogger {
  error(code: EmailErrorCode, detail: string): void;
}
