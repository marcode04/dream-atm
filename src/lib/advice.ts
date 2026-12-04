import { type Currency } from './atm';
import { isValidAiMessage } from './aiMessage';
import { generateSpendingMessage } from './spendingMessages';

export interface SpendingAdvice {
  text: string;
  source: 'ai' | 'local';
  templateId?: string;
}

interface AdviceRequest {
  name: string;
  amount: number;
  currency: Currency;
  recentMessageIds: readonly string[];
  endpoint?: string;
  signal: AbortSignal;
}

export async function getSpendingAdvice({
  name,
  amount,
  currency,
  recentMessageIds,
  endpoint,
  signal,
}: AdviceRequest): Promise<SpendingAdvice> {
  if (endpoint) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (signal.aborted) throw new DOMException('Request cancelled', 'AbortError');
      const url = new URL(endpoint);
      if (
        url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
      ) {
        throw new Error('AI endpoint must use HTTPS (or localhost for development).');
      }
      const data: unknown = await Promise.race([
        (async () => {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount, currency }),
            signal: controller.signal,
            credentials: 'omit',
          });
          if (!response.ok) throw new Error(`AI service returned HTTP ${response.status}`);
          return response.json();
        })(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('AI service timed out'));
            controller.abort();
          }, 4000);
        }),
      ]);
      if (
        typeof data !== 'object' ||
        data === null ||
        !('message' in data) ||
        !isValidAiMessage(data.message)
      ) {
        throw new Error('AI service returned an invalid message');
      }
      return { text: `${name}, ${data.message.trim()}`, source: 'ai' };
    } catch (error) {
      if (!signal.aborted) {
        console.warn('AI advice unavailable; using the local catalog.', error);
      }
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }

  const local = generateSpendingMessage(name, amount, currency, recentMessageIds);
  return { text: local.text, source: 'local', templateId: local.id };
}
