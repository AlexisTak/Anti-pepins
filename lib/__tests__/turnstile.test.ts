import { isLocalhostRequest, verifyTurnstileToken } from '@/lib/turnstile';

describe('Turnstile en développement local', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('accepte le jeton de développement uniquement sur une requête locale', async () => {
    const request = new Request('http://localhost:3000/api/contact');

    await expect(
      verifyTurnstileToken('localhost-development-token', undefined, request),
    ).resolves.toEqual({ success: true, errorCodes: [] });
  });

  it('ignore les en-têtes Origin et Referer falsifiés', async () => {
    const request = new Request('https://anti-pepins.fr/api/contact', {
      headers: {
        host: 'anti-pepins.fr',
        origin: 'http://localhost:3000',
        referer: 'http://localhost:3000/formulaire',
      },
    });

    expect(isLocalhostRequest(request)).toBe(false);
    await expect(
      verifyTurnstileToken('localhost-development-token', undefined, request),
    ).resolves.toEqual({ success: false, errorCodes: ['invalid-input-response'] });
  });

  it('refuse toujours le jeton de développement en production', async () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production');
    const request = new Request('http://localhost:3000/api/contact');

    await expect(
      verifyTurnstileToken('localhost-development-token', undefined, request),
    ).resolves.toEqual({ success: false, errorCodes: ['invalid-input-response'] });
  });
});
