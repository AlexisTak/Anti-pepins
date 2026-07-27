import {
  isRawTemoignageInput,
  validateTemoignageInput,
  type RawTemoignageInput,
} from '@/lib/validation/temoignage';

const VALID: RawTemoignageInput = {
  prenom:       'Marie',
  age:          '45',
  scamType:     'phishing',
  incidentDate: '2024-01-15',
  content:
    "J'ai reçu un email frauduleur imitant ma banque. J'ai failli cliquer sur le lien.",
};

function withField<K extends keyof RawTemoignageInput>(
  field: K,
  value: unknown,
): RawTemoignageInput {
  return { ...VALID, [field]: value };
}

describe('isRawTemoignageInput', () => {
  it('rejette un corps incomplet', () => {
    expect(isRawTemoignageInput({})).toBe(false);
    expect(isRawTemoignageInput({
      age:          VALID.age,
      scamType:     VALID.scamType,
      incidentDate: VALID.incidentDate,
      content:      VALID.content,
    })).toBe(false);
  });

  it('accepte un corps complet', () => {
    expect(isRawTemoignageInput(VALID)).toBe(true);
  });
});

describe('validateTemoignageInput — prénom', () => {
  it('accepte un prénom simple', () => {
    expect(validateTemoignageInput(VALID).ok).toBe(true);
  });

  it.each([
    ['Jean-Pierre'],
    ['Marie Claire'],
    ["O'Brien"],
    ['中村'],
    ['Ngô'],
  ])('accepte le prénom %s', (prenom) => {
    expect(validateTemoignageInput(withField('prenom', prenom)).ok).toBe(true);
  });

  it('normalise les espaces multiples', () => {
    const result = validateTemoignageInput(withField('prenom', '  Marie   Claire  '));
    expect(result.ok && result.data.prenom).toBe('Marie Claire');
  });

  it('rejette un prénom vide', () => {
    const result = validateTemoignageInput(withField('prenom', ''));
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.fieldErrors.prenom).toBeDefined();
  });

  it('rejette un prénom trop long', () => {
    expect(validateTemoignageInput(withField('prenom', 'A'.repeat(51))).ok).toBe(false);
  });

  it.each([
    ['un lien', 'Visitez http://spam.example'],
    ['un domaine', 'www.spam-example.com'],
    ['un email', 'contact@spam.example'],
    ['une suite de chiffres', 'Marie 0612345678'],
  ])('rejette %s dans le prénom', (_label, prenom) => {
    expect(validateTemoignageInput(withField('prenom', prenom)).ok).toBe(false);
  });

  it('rejette un prénom sans lettre', () => {
    const result = validateTemoignageInput(withField('prenom', '123'));
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.fieldErrors.prenom).toContain(
      'Le prénom doit contenir au moins une lettre.',
    );
  });
});

describe('validateTemoignageInput — âge', () => {
  it('accepte un âge sous forme de chaîne', () => {
    expect(validateTemoignageInput(VALID).ok).toBe(true);
  });

  it('accepte un âge sous forme de nombre', () => {
    expect(validateTemoignageInput(withField('age', 45)).ok).toBe(true);
  });

  it('rejette un âge non numérique', () => {
    expect(validateTemoignageInput(withField('age', 'quarante-cinq')).ok).toBe(false);
  });

  it('rejette un âge décimal', () => {
    expect(validateTemoignageInput(withField('age', '45.5')).ok).toBe(false);
  });

  it('rejette un âge en dessous de la borne SQL', () => {
    expect(validateTemoignageInput(withField('age', 9)).ok).toBe(false);
  });

  it('rejette un âge au-dessus de la borne SQL', () => {
    expect(validateTemoignageInput(withField('age', 121)).ok).toBe(false);
  });
});

describe('validateTemoignageInput — date', () => {
  it('accepte une date valide dans le passé', () => {
    expect(validateTemoignageInput(VALID).ok).toBe(true);
  });

  it('rejette une date dans le futur', () => {
    const future = new Date();
    future.setDate(future.getDate() + 5);
    const yyyy = future.getFullYear();
    const mm = String(future.getMonth() + 1).padStart(2, '0');
    const dd = String(future.getDate()).padStart(2, '0');
    expect(validateTemoignageInput(withField('incidentDate', `${yyyy}-${mm}-${dd}`)).ok).toBe(false);
  });

  it('rejette une date avant 2000', () => {
    expect(validateTemoignageInput(withField('incidentDate', '1999-12-31')).ok).toBe(false);
  });

  it('rejette un format invalide', () => {
    expect(validateTemoignageInput(withField('incidentDate', '15/01/2024')).ok).toBe(false);
  });
});

describe('validateTemoignageInput — contenu', () => {
  it('accepte un témoignage de longueur valide', () => {
    expect(validateTemoignageInput(VALID).ok).toBe(true);
  });

  it('rejette un contenu trop court', () => {
    expect(validateTemoignageInput(withField('content', 'Trop court.')).ok).toBe(false);
  });

  it('rejette un contenu trop long', () => {
    expect(validateTemoignageInput(withField('content', 'A'.repeat(5001))).ok).toBe(false);
  });
});

describe('validateTemoignageInput — régression 23502', () => {
  it('arrête un corps sans prénom avant la base', () => {
    const result = validateTemoignageInput({ ...VALID, prenom: undefined } as unknown as RawTemoignageInput);
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.fieldErrors.prenom).toBeDefined();
  });

  it('arrête un corps sans âge avant la base', () => {
    const result = validateTemoignageInput({ ...VALID, age: undefined } as unknown as RawTemoignageInput);
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.fieldErrors.age).toBeDefined();
  });
});
