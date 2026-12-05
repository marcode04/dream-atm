import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSpendingAdvice } from './advice';

const request = () => ({
  name: 'Sam Tester',
  amount: 40,
  currency: 'EUR' as const,
  recentMessageIds: [],
  endpoint: 'https://advice.example/advice',
  signal: new AbortController().signal,
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('live spending advice', () => {
  it('uses the AI response, personalizes locally, and never sends the name', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ message: 'Kupi picu. Tvoj izmišljeni računovođa odobrava ovaj trošak.' }));
    vi.stubGlobal('fetch', fetch);
    const result = await getSpendingAdvice(request());
    expect(result).toEqual({
      text: 'Sam Tester, Kupi picu. Tvoj izmišljeni računovođa odobrava ovaj trošak.',
      source: 'ai',
    });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ amount: 40, currency: 'EUR' });
    expect(fetch.mock.calls[0][1].credentials).toBe('omit');
  });

  it('uses the local catalog without making a request when AI is not configured', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const result = await getSpendingAdvice({ ...request(), endpoint: undefined });
    expect(result.source).toBe('local');
    expect(result.templateId).toBeDefined();
    expect(result.text).toContain('40 €');
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([429, 503])('falls back and logs when AI returns HTTP %i', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = await getSpendingAdvice(request());
    expect(result.source).toBe('local');
    expect(result.text).toContain('Sam Tester');
    expect(warning).toHaveBeenCalled();
  });

  it.each([
    { message: '' },
    { message: 'x'.repeat(281) },
    { message: '<script>not a safe message</script>' },
    { message: 'See https://example.com for advice.' },
    { choices: [] },
  ])('falls back for malformed or unacceptable AI output (%j)', async (output) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(output)));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await getSpendingAdvice(request())).source).toBe('local');
  });

  it('falls back on network errors and respects template history', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network unavailable')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const seen = Array.from({ length: 10 }, (_, index) => `dinner-plans:${index}`);
    const result = await getSpendingAdvice({ ...request(), recentMessageIds: seen });
    expect(result.source).toBe('local');
    expect(seen).not.toContain(result.templateId);
  });

  it('aborts a slow AI request and falls back within four seconds', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal('fetch', fetch);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pending = getSpendingAdvice(request());
    await vi.advanceTimersByTimeAsync(4000);
    expect((await pending).source).toBe('local');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it('cancels the network call when the transaction is disposed', async () => {
    const controller = new AbortController();
    const fetch = vi.fn().mockImplementation((_url, options: RequestInit) =>
      new Promise((_resolve, reject) => {
        options.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const pending = getSpendingAdvice({ ...request(), signal: controller.signal });
    controller.abort();
    expect((await pending).source).toBe('local');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  });
});
