import { describe, it, expect } from '@jest/globals';
import {
  extractSiretOrSiren,
  containsSiret,
  isValidLuhn,
  formatSiret,
  isSiret,
  isSiren,
} from '../lib/analyzer/siret';

describe('SIRET Analyzer', () => {
  describe('isValidLuhn', () => {
    it('doit retourner true pour un SIRET valide (14 chiffres)', () => {
      // SIRET valide: 85001683100014
      expect(isValidLuhn('85001683100014')).toBe(true);
    });

    it('doit retourner false pour un SIRET invalide', () => {
      // SIRET avec une erreur de contrôle
      expect(isValidLuhn('85001683100015')).toBe(false);
    });

    it('doit retourner false pour une chaîne trop courte', () => {
      expect(isValidLuhn('123456789')).toBe(false);
    });

    it('doit retourner false pour une chaîne vide', () => {
      expect(isValidLuhn('')).toBe(false);
    });

    it('doit retourner false pour une chaîne avec des lettres', () => {
      expect(isValidLuhn('8500168310001A')).toBe(false);
    });
  });

  describe('extractSiretOrSiren', () => {
    it('doit extraire un SIRET valide', () => {
      const result = extractSiretOrSiren('85001683100014');
      expect(result).toBe('85001683100014');
    });

    it('doit extraire un SIRET à partir d\'un texte', () => {
      const texte = 'Contactez-nous au 85001683100014 pour plus d\'informations';
      const result = extractSiretOrSiren(texte);
      expect(result).toBe('85001683100014');
    });

    it('doit rejeter un nombre à 9 chiffres (SIREN)', () => {
      const siren = '850016831'; // 9 chiffres seulement
      const result = extractSiretOrSiren(siren);
      // Un SIREN seul ne doit pas être extrait comme SIRET
      expect(result).toBeNull();
    });

    it('doit retourner null si aucun SIRET valide n\'est trouvé', () => {
      const texte = 'Contactez-nous au 123 pour plus d\'informations';
      const result = extractSiretOrSiren(texte);
      expect(result).toBeNull();
    });

    it('doit retourner null pour une chaîne avec plus de 14 chiffres non valides', () => {
      const texte = '123456789012345'; // 15 chiffres
      const result = extractSiretOrSiren(texte);
      expect(result).toBeNull();
    });
  });

  describe('containsSiret', () => {
    it('doit détecter un SIRET valide dans le texte', () => {
      expect(containsSiret('85001683100014')).toBe(true);
    });

    it('doit détecter un SIRET dans un texte', () => {
      expect(containsSiret('Le SIRET est 85001683100014')).toBe(true);
    });

    it('doit retourner false pour un SIREN seul', () => {
      expect(containsSiret('850016831')).toBe(false);
    });

    it('doit retourner false pour une chaîne invalide', () => {
      expect(containsSiret('123456789012345')).toBe(false);
    });
  });

  describe('formatSiret', () => {
    it('doit formater un SIRET', () => {
      expect(formatSiret('85001683100014')).toBe('850 016 831 00014');
    });

    it('doit formater un SIRET avec des espaces existants', () => {
      expect(formatSiret('850 016 831 00014')).toBe('850 016 831 00014');
    });
  });

  describe('isSiret', () => {
    it('doit détecter un SIRET valide (14 chiffres)', () => {
      expect(isSiret('85001683100014')).toBe(true);
    });

    it('doit rejeter un SIREN (9 chiffres)', () => {
      expect(isSiret('850016831')).toBe(false);
    });

    it('doit rejeter un nombre avec plus de 14 chiffres', () => {
      expect(isSiret('123456789012345')).toBe(false);
    });
  });

  describe('isSiren', () => {
    it('doit détecter un SIREN valide (9 chiffres)', () => {
      expect(isSiren('850016831')).toBe(true);
    });

    it('doit rejeter un SIRET (14 chiffres)', () => {
      expect(isSiren('85001683100014')).toBe(false);
    });

    it('doit rejeter un nombre avec trop peu de chiffres', () => {
      expect(isSiren('12345678')).toBe(false);
    });
  });
});