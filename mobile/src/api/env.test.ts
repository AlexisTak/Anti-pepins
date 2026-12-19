describe('mobile API origin', () => {
  const saved = process.env.EXPO_PUBLIC_API_BASE_URL;

  afterEach(() => {
    if (saved === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = saved;
  });

  it('uses the Vercel launch origin by default', () => {
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
    jest.isolateModules(() => {
      const { API_BASE_URL } = jest.requireActual<typeof import('./env')>('./env');
      expect(API_BASE_URL).toBe('https://anti-pepins.vercel.app');
    });
  });

  it('retains the explicitly configured API override', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.test';
    jest.isolateModules(() => {
      const { API_BASE_URL } = jest.requireActual<typeof import('./env')>('./env');
      expect(API_BASE_URL).toBe('https://api.example.test');
    });
  });
});
