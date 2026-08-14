import { GET } from './route';

describe('GET /api/mobile/v1/config', () => {
  it('retourne la configuration sans authentification', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: {
        minAppVersion: expect.any(String),
        features: { callBlockingByPrefix: false },
      },
    });
  });
});
