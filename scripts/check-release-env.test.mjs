import test from 'node:test';
import assert from 'node:assert/strict';
import { productionConfigErrors } from './check-release-env.mjs';

const base = {
  NEXT_PUBLIC_SITE_URL: 'https://anti-pepins.vercel.app',
};

test('accepts the rules-only public profile and refuses cloud activated by mistake', () => {
  assert.deepEqual(productionConfigErrors(base, 'rules'), []);
  assert.match(productionConfigErrors({...base, AI_PROVIDER:'ollama'}, 'rules').join(' '), /AI_PROVIDER/);
});

test('rejects missing hostname and accidentally public secrets without echoing them', () => {
  const failures = productionConfigErrors({
    NEXT_PUBLIC_SITE_URL:'https://test.invalid',
    NEXT_PUBLIC_OLLAMA_API_KEY:'synthetic-should-not-print',
  }, 'rules').join('\n');
  assert.match(failures, /NEXT_PUBLIC_SITE_URL/);
  assert.match(failures, /variable publique/);
  assert.doesNotMatch(failures, /synthetic-should-not-print/);
});

test('requires a separate confirmation and bounded local limits for Ollama', () => {
  const opts = {...base, AI_PROVIDER:'ollama', OLLAMA_API_KEY:'synthetic-key'};
  const errors = productionConfigErrors(opts, 'ollama');
  assert.equal(errors.length, 4);
  assert.match(errors.join(' '), /AI_PUBLIC_RATE_LIMIT_CONFIRMED/);
  assert.deepEqual(productionConfigErrors({
    ...opts, AI_PROVIDER_LIMITS_CONFIRMED:'true', AI_PUBLIC_RATE_LIMIT_CONFIRMED:'true', AI_DAILY_CALL_LIMIT:'200', AI_MAX_CONCURRENT_CALLS:'2',
  }, 'ollama'), []);
});

