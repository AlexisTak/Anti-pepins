import {
  isRawContactInput,
  validateContactInput,
  type RawContactInput,
} from '@/lib/validation/contact';

const VALID: RawContactInput = {
  fullname: 'Alexis Gallard',
  email: 'alexis@example.com',
  subject: 'partenariat',
  message: 'Bonjour, je représente une mairie et souhaite organiser un atelier.',
};

function withFullname(fullname: unknown): RawContactInput {
  return { ...VALID, fullname };
}

describe('isRawContactInput', () => {
  it('rejette un corps sans fullname', () => {
    // Régression : ce corps partait en base et Postgres répondait 23502
    // (violation du NOT NULL sur `contacts.fullname`), soit un 500 pour
    // l'utilisateur. Il doit désormais être arrêté par la validation.
    const withoutFullname = {
      email: VALID.email,
      subject: VALID.subject,
      message: VALID.message,
    };
    expect(isRawContactInput(withoutFullname)).toBe(false);
  });

  it('accepte un corps complet', () => {
    expect(isRawContactInput(VALID)).toBe(true);
  });
});

describe('validateContactInput — fullname', () => {
  it('accepte un nom latin usuel', () => {
    const result = validateContactInput(VALID);
    expect(result.ok).toBe(true);
  });

  it.each([
    ['中村 翔太'],
    ['Ngô Thị Hương'],
    ['Guðrún Þórsdóttir'],
    ["Marie-Claire O'Brien"],
  ])('accepte le nom non-latin ou composé %s', (fullname) => {
    expect(validateContactInput(withFullname(fullname)).ok).toBe(true);
  });

  it('normalise les espaces multiples', () => {
    const result = validateContactInput(withFullname('  Alexis   Gallard  '));
    expect(result.ok && result.data.fullname).toBe('Alexis Gallard');
  });

  it.each([
    ['un lien', 'Visitez http://spam.example'],
    ['un domaine', 'www.spam-example.com'],
    ['un email', 'contact@spam.example'],
    ['une suite de chiffres', 'Alexis 0612345678'],
  ])('rejette %s dans le nom', (_label, fullname) => {
    expect(validateContactInput(withFullname(fullname)).ok).toBe(false);
  });

  it('rejette un nom sans aucune lettre', () => {
    const result = validateContactInput(withFullname('---'));
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.errors).toContain(
      'Le nom doit contenir au moins une lettre.',
    );
  });

  it('rejette un nom trop court', () => {
    expect(validateContactInput(withFullname('A')).ok).toBe(false);
  });

  it('rejette un nom dépassant la contrainte SQL de 100 caractères', () => {
    expect(validateContactInput(withFullname('A'.repeat(101))).ok).toBe(false);
  });

  it('accepte un nom de exactement 100 caractères', () => {
    expect(validateContactInput(withFullname('A'.repeat(100))).ok).toBe(true);
  });
});
