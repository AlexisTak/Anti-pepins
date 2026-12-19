import { POST } from './route';

test('le service de demande de clé est fermé sans collecte', async () => {
  const response = await POST();
  expect(response.status).toBe(410);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
  expect(await response.json()).toMatchObject({ success: false });
});
