import { buildHowToSchema } from './howto-schema';

describe('buildHowToSchema', () => {
  it('builds a schema.org HowTo with one HowToStep per input step, in order', () => {
    const steps = [
      { title: 'Coupez Internet', body: 'Déconnectez-vous du Wi-Fi.' },
      { title: 'Changez vos mots de passe', body: 'Boîte mail en priorité.' },
    ];

    const schema = buildHowToSchema(steps);

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('HowTo');
    expect(Array.isArray(schema.step)).toBe(true);
    expect((schema.step as unknown[]).length).toBe(2);
    expect(schema.step).toEqual([
      { '@type': 'HowToStep', position: 1, name: 'Coupez Internet', text: 'Déconnectez-vous du Wi-Fi.' },
      { '@type': 'HowToStep', position: 2, name: 'Changez vos mots de passe', text: 'Boîte mail en priorité.' },
    ]);
  });

  it('returns an empty step array for no input steps', () => {
    const schema = buildHowToSchema([]);
    expect(schema.step).toEqual([]);
  });
});
