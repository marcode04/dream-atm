import { isValidWithdrawal } from '../src/lib/atm';
import { isValidAiMessage } from '../src/lib/aiMessage';

export interface Env {
  ALLOWED_ORIGINS: string;
  AI: {
    run(model: string, input: {
      messages: { role: 'system' | 'user'; content: string }[];
      max_completion_tokens: number;
      temperature: number;
      chat_template_kwargs: { enable_thinking: boolean };
    }): Promise<unknown>;
  };
  ADVICE_RATE_LIMITER: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin');
    const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim());
    if (!origin || !allowedOrigins.includes(origin)) {
      return Response.json({ error: 'Origin not allowed' }, { status: 403 });
    }
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store',
      'Vary': 'Origin',
    };
    const respond = (body: object, status = 200) =>
      Response.json(body, { status, headers });

    if (new URL(request.url).pathname !== '/advice') {
      return respond({ error: 'Not found' }, 404);
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
      return respond({ error: 'Expected application/json' }, 415);
    }

    try {
      const { success } = await env.ADVICE_RATE_LIMITER.limit({
        key: request.headers.get('CF-Connecting-IP') ?? 'unknown',
      });
      if (!success) return respond({ error: 'Too many requests' }, 429);

      // Read at most 1 KiB, including requests without Content-Length.
      const reader = request.body?.getReader();
      if (!reader) return respond({ error: 'Missing request body' }, 400);
      const decoder = new TextDecoder();
      let size = 0;
      let body = '';
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 1024) {
            await reader.cancel();
            return respond({ error: 'Request too large' }, 413);
          }
          body += decoder.decode(value, { stream: true });
        }
        body += decoder.decode();
      } finally {
        reader.releaseLock();
      }
      let input: unknown;
      try {
        input = JSON.parse(body);
      } catch {
        return respond({ error: 'Invalid JSON' }, 400);
      }
      if (
        typeof input !== 'object' || input === null ||
        !('amount' in input) || typeof input.amount !== 'number' ||
        !isValidWithdrawal(input.amount) ||
        !('currency' in input) || (input.currency !== 'EUR' && input.currency !== 'USD') ||
        Object.keys(input).some((key) => key !== 'amount' && key !== 'currency')
      ) {
        return respond({ error: 'Expected a positive whole amount and EUR or USD currency' }, 400);
      }

      const output = await env.AI.run('@cf/google/gemma-4-26b-a4b-it', {
        messages: [
          {
            role: 'system',
            content: 'Write one playful, family-friendly spending suggestion for a fictional ATM called Bank of Bad Decisions. '
              + 'Use English, 1-2 short sentences, and at most 240 characters. Match the scale of the amount. '
              + 'Be witty, gently sarcastic, or encouraging. For huge amounts use clearly imaginary purchases. '
              + 'No greeting, personal names, markdown, links, financial advice, investments, gambling, '
              + 'adult content, discrimination, insults, illegal activity, drugs, violence, or dangerous suggestions. '
              + 'Return only the suggestion.',
          },
          { role: 'user', content: `Imaginary withdrawal: ${input.amount} ${input.currency}. What could I spend it on?` },
        ],
        max_completion_tokens: 100,
        temperature: 0.9,
        chat_template_kwargs: { enable_thinking: false },
      });
      const message = extractMessage(output);
      if (!isValidAiMessage(message)) {
        console.warn('Workers AI returned an empty or invalid suggestion.');
        return respond({ error: 'AI response unavailable' }, 502);
      }
      return respond({ message });
    } catch (error) {
      console.error('Workers AI advice request failed.', error);
      return respond({ error: 'AI temporarily unavailable; use local advice' }, 503);
    }
  },
};

function extractMessage(output: unknown): unknown {
  if (typeof output !== 'object' || output === null || !('choices' in output)) return undefined;
  if (!Array.isArray(output.choices)) return undefined;
  const choice: unknown = output.choices[0];
  if (typeof choice !== 'object' || choice === null || !('message' in choice)) return undefined;
  const message = choice.message;
  if (typeof message !== 'object' || message === null || !('content' in message)) return undefined;
  return typeof message.content === 'string' ? message.content.trim() : undefined;
}
