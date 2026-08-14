import { sanitize, SanitizationError } from './sanitize';

describe('sanitize', () => {
  it('trims whitespace', () => {
    expect(sanitize('  bonjour  ', 'text')).toBe('bonjour');
  });

  it('strips control characters', () => {
    expect(sanitize('bon\x00jour', 'text')).toBe('bonjour');
  });

  it('rejects empty input', () => {
    expect(() => sanitize('   ', 'text')).toThrow(SanitizationError);
  });

  it('rejects input longer than the per-type limit', () => {
    expect(() => sanitize('0'.repeat(31), 'phone')).toThrow(SanitizationError);
  });

  it('accepts input at the per-type limit', () => {
    const value = '0'.repeat(30);
    expect(sanitize(value, 'phone')).toBe(value);
  });
});
