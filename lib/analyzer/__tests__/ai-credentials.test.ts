const oldEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { NODE_ENV: 'test', AI_PROVIDER: 'ollama', OLLAMA_API_KEY: 'synthetic-only' };
  jest.doMock('../ai-budget', () => ({
    isAIDispatchConfigured: () => true,
    withAIBudget: async (dispatch: () => Promise<unknown>) => dispatch(),
  }));
});
afterEach(() => {
  process.env = oldEnv;
  jest.restoreAllMocks();
  jest.dontMock('../ai-budget');
});

test.each([401, 403])('stops outbound calls after a provider credential refusal (%i)', async (status) => {
  const mock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('synthetic', { status }));
  const { analyzeWithAI } = await import('../ai');
  await expect(analyzeWithAI('test fixture')).resolves.toMatchObject({ source: 'heuristic' });
  await expect(analyzeWithAI('test fixture')).resolves.toMatchObject({ source: 'heuristic' });
  expect(mock).toHaveBeenCalledTimes(1);
});

test('does not permanently disable a provider on a transient service error', async () => {
  const mock = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 503 }));
  const { analyzeWithAI } = await import('../ai');
  await expect(analyzeWithAI('test fixture')).resolves.toMatchObject({ source: 'heuristic' });
  await expect(analyzeWithAI('test fixture')).resolves.toMatchObject({ source: 'heuristic' });
  expect(mock).toHaveBeenCalledTimes(2);
});
