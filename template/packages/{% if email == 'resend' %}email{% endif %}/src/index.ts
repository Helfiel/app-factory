export { loadEmailConfig, type EmailConfig } from './config.ts';
export { escapeHtml } from './escape.ts';
export { createMemorySender, type SentEmail } from './memory.ts';
export { createResendSender, type ResendLike } from './resend.ts';
export type {
  EmailErrorCode,
  EmailLogger,
  EmailMessage,
  EmailResult,
  EmailSender,
  SendOptions,
} from './types.ts';
