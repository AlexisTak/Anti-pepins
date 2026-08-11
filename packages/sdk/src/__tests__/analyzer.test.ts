import { describe, expect, it } from 'vitest';
import { analyzeLocal, detectType, scoreToRisk } from '../analyzer';

describe('detectType', () => {
  it('detects a URL', () => {
    expect(detectType('https://example.com')).toBe('url');
  });

  it('detects an email', () => {
    expect(detectType('someone@example.com')).toBe('email');
  });

  it('detects a phone number', () => {
    expect(detectType('+33 6 12 34 56 78')).toBe('phone');
  });

  it('detects a message', () => {
    expect(detectType('Bonjour, ceci est un message suspect envoyé par SMS')).toBe('message');
  });
});

describe('scoreToRisk', () => {
  it('maps low scores to safe', () => {
    expect(scoreToRisk(0)).toBe('safe');
    expect(scoreToRisk(20)).toBe('safe');
  });

  it('maps high scores to critical', () => {
    expect(scoreToRisk(100)).toBe('critical');
    expect(scoreToRisk(71)).toBe('critical');
  });

  it('maps mid-range scores to intermediate levels', () => {
    expect(scoreToRisk(25)).toBe('low');
    expect(scoreToRisk(40)).toBe('suspicious');
    expect(scoreToRisk(60)).toBe('dangerous');
  });
});

describe('analyzeLocal', () => {
  it('returns a coherent result shape for a plain URL', () => {
    const result = analyzeLocal('https://example.com');
    expect(result.inputType).toBe('url');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.risk).toBe(scoreToRisk(result.score));
  });

  it('respects an explicit type override', () => {
    const result = analyzeLocal('06 12 34 56 78', { type: 'phone' });
    expect(result.inputType).toBe('phone');
  });
});
