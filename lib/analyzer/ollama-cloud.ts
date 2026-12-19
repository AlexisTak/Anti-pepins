import 'server-only';

import { readBoundedJson } from './read-bounded-json';

const URL = 'https://ollama.com/api/chat';
const TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 64 * 1024;
const MAX_CONTENT_CHARS = 12_000;
const MAX_OUTPUT_TOKENS = 2_500;

type Failure = 'unauthorized' | 'payment_required' | 'rate_limited' | 'unavailable' | 'invalid_response' | 'timeout';

export class OllamaChatError extends Error {
  constructor(public readonly reason: Failure) {
    super(`Ollama Cloud : ${reason}`);
    this.name = 'OllamaChatError';
  }
}

interface ChatInput {
  readonly apiKey: string;
  readonly model: string;
  readonly system: string;
  readonly prompt: string;
  /** Bare base64, without a data URL prefix. */
  readonly imageBase64?: string;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined;
}

export async function requestOllamaChat(input: ChatInput): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response | undefined;
  try {
    response = await fetch(URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      redirect: 'error',
      cache: 'no-store',
      signal: controller.signal,
      body: JSON.stringify({
        model: input.model,
        stream: false,
        ...(input.model.startsWith("gpt-oss:") ? { think: "low" } : {}),
        options: { num_predict: MAX_OUTPUT_TOKENS },
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: input.prompt, ...(input.imageBase64 ? { images: [input.imageBase64] } : {}) },
        ],
      }),
    });

    if (response.status === 401 || response.status === 403) throw new OllamaChatError('unauthorized');
    if (response.status === 402) throw new OllamaChatError('payment_required');
    if (response.status === 429) throw new OllamaChatError('rate_limited');
    if (!response.ok) throw new OllamaChatError('unavailable');

    const parsed = await readBoundedJson(response, MAX_RESPONSE_BYTES);
    if (controller.signal.aborted) throw new OllamaChatError('timeout');
    if (!parsed.ok) throw new OllamaChatError('invalid_response');

    const value = record(parsed.value);
    const message = record(value?.message);
    const content = message?.content;
    if (value?.done !== true || (value.done_reason !== undefined && value.done_reason !== 'stop')
      || message?.role !== 'assistant' || typeof content !== 'string'
      || content.length > MAX_CONTENT_CHARS || !content.trim()) {
      throw new OllamaChatError('invalid_response');
    }
    return content;
  } catch (error) {
    if (controller.signal.aborted) throw new OllamaChatError('timeout');
    if (error instanceof OllamaChatError) throw error;
    throw new OllamaChatError('unavailable');
  } finally {
    clearTimeout(timer);
    // Don't retain nor surface provider error bodies (they may echo the request).
    if (response?.body && !response.bodyUsed) void response.body.cancel().catch(() => undefined);
  }
}
