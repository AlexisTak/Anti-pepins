import { requestOllamaChat } from '../ollama-cloud';

const originalFetch = globalThis.fetch;
const input = { apiKey: 'fixture-only', model: 'fixture-model', system: 'fixture rules', prompt: 'fixture content' };
const success = { done: true, done_reason: 'stop', message: { role: 'assistant', content: '{"result":true}' } };
const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  globalThis.fetch = mockFetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.useRealTimers();
});

test.each([undefined, 'aGk='])('uses a bounded plain nonstreaming request with fixed provider (%s)', async (imageBase64) => {
  mockFetch.mockResolvedValue(new Response(JSON.stringify(success)));
  await expect(requestOllamaChat({ ...input, imageBase64 })).resolves.toBe(success.message.content);
  expect(mockFetch).toHaveBeenCalledTimes(1);
  const [url, options] = mockFetch.mock.calls[0];
  expect(url).toBe('https://ollama.com/api/chat');
  expect(options).toMatchObject({ method: 'POST', redirect: 'error', cache: 'no-store', headers: { Authorization: 'Bearer fixture-only' } });
  const body = JSON.parse(options.body);
  expect(body).toEqual({ model: input.model, stream: false, options: { num_predict: 2500 },
    messages: [{ role: 'system', content: input.system }, { role: 'user', content: input.prompt, ...(imageBase64 ? { images: [imageBase64] } : {}) }] });
});

test.each([[401, 'unauthorized'], [402, 'payment_required'], [403, 'unauthorized'], [429, 'rate_limited'], [503, 'unavailable']])(
  'does not retry or expose provider error details on HTTP %i',
  async (status, reason) => {
    mockFetch.mockResolvedValue(new Response('provider detail', { status }));
    await expect(requestOllamaChat(input)).rejects.toMatchObject({ reason, message: `Ollama Cloud : ${reason}` });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  },
);

test.each([
  { ...success, done: false },
  { ...success, done_reason: 'length' },
  { ...success, message: { ...success.message, content: 'a'.repeat(12_001) } },
  { ...success, message: { ...success.message, content: ' ' } },
  { ...success, extra: 'é'.repeat(40_000) },
])('rejects truncated, oversized and empty responses', async (value) => {
  mockFetch.mockResolvedValue(new Response(JSON.stringify(value)));
  await expect(requestOllamaChat(input)).rejects.toMatchObject({ reason: 'invalid_response' });
});

test('enforces a deadline and does not retry', async () => {
  jest.useFakeTimers();
  mockFetch.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const outcome = expect(requestOllamaChat(input)).rejects.toMatchObject({ reason: 'timeout' });
  await jest.advanceTimersByTimeAsync(10_000);
  await outcome;
  expect(mockFetch).toHaveBeenCalledTimes(1);
});
