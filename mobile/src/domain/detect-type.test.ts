import { detectType } from './detect-type';

describe('detectType', () => {
  it('detects URLs, with and without scheme', () => {
    expect(detectType('https://exemple.fr/paiement')).toBe('url');
    expect(detectType('exemple-suspect.com/login')).toBe('url');
  });

  it('detects emails', () => {
    expect(detectType('contact@exemple.fr')).toBe('email');
  });

  it('detects phone numbers in common French formats', () => {
    expect(detectType('06 12 34 56 78')).toBe('phone');
    expect(detectType('+33612345678')).toBe('phone');
  });

  it('falls back to message for longer free text', () => {
    expect(detectType('Votre colis est bloqué, cliquez ici pour le débloquer')).toBe('message');
  });

  it('falls back to text for short non-matching input', () => {
    expect(detectType('bonjour')).toBe('text');
  });
});
