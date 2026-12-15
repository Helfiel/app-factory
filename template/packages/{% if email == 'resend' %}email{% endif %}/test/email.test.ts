import { describe, expect, it, vi } from 'vitest';
import {
  createMemorySender,
  createResendSender,
  escapeHtml,
  loadEmailConfig,
} from '../src/index.ts';
import type { ResendLike } from '../src/index.ts';

const message = { subject: 's', html: '<p>h</p>', text: 't' };
const config = { apiKey: 'k', from: 'App <noreply@example.com>' };

describe('loadEmailConfig', () => {
  it('fails loudly on missing values, naming them but never a default', () => {
    expect(() => loadEmailConfig({})).toThrow(/RESEND_API_KEY, EMAIL_FROM/);
    expect(() => loadEmailConfig({ RESEND_API_KEY: 'k' })).toThrow(/EMAIL_FROM/);
  });
  it('returns the values when set', () => {
    expect(loadEmailConfig({ RESEND_API_KEY: 'k', EMAIL_FROM: 'a@b.c' })).toEqual({
      apiKey: 'k',
      from: 'a@b.c',
    });
  });
});

describe('createResendSender', () => {
  it('sends with the configured sender and passes the idempotency key', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: 'e1' }, error: null });
    const sender = createResendSender(config, { client: { emails: { send } } as ResendLike });
    const result = await sender.send('u@example.com', message, { idempotencyKey: 'k1' });
    expect(result).toEqual({ ok: true, id: 'e1' });
    expect(send).toHaveBeenCalledWith(
      { from: config.from, to: 'u@example.com', ...message },
      { idempotencyKey: 'k1' },
    );
  });

  it('returns a stable code when the provider rejects, and logs no recipient', async () => {
    const logger = { error: vi.fn() };
    const send = vi
      .fn()
      .mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'bad' } });
    const sender = createResendSender(config, {
      client: { emails: { send } } as ResendLike,
      logger,
    });
    const result = await sender.send('secret@example.com', message);
    expect(result).toEqual({ ok: false, code: 'EMAIL_REJECTED', message: 'bad' });
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain('secret@example.com');
  });

  it('never throws: a network failure becomes EMAIL_FAILED', async () => {
    const send = vi.fn().mockRejectedValue(new Error('boom'));
    const sender = createResendSender(config, {
      client: { emails: { send } } as ResendLike,
      logger: { error: vi.fn() },
    });
    expect(await sender.send('u@example.com', message)).toEqual({
      ok: false,
      code: 'EMAIL_FAILED',
      message: 'boom',
    });
  });
});

describe('createMemorySender', () => {
  it('records what would have been sent', async () => {
    const sender = createMemorySender();
    await sender.send('u@example.com', message);
    expect(sender.sent).toEqual([{ to: 'u@example.com', message }]);
  });
});

describe('escapeHtml', () => {
  it('escapes markup and quotes', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  });
});
