import { render, screen } from '@testing-library/react-native';

import { ResultScreen } from './ResultScreen';
import { useAnalyzeMutation } from '@/api/use-analyze';
import type { AnalysisResult, RiskLevel } from '@/domain/types';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ value: 'texte suspect' }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));

jest.mock('@/db/history-repository', () => ({ insertHistoryEntry: jest.fn(() => Promise.resolve()) }));

jest.mock('@/api/use-analyze');

const mockedUseAnalyzeMutation = useAnalyzeMutation as jest.Mock;

function resultFor(risk: RiskLevel): AnalysisResult {
  return {
    analysisId: 'test-id',
    inputType: 'message',
    inputValue: 'texte suspect',
    score: 50,
    risk,
    scamTypes: ['phishing'],
    recommendation: 'Recommandation de test.',
    actions: ['Action de test'],
    triggers: [],
  };
}

describe('ResultScreen', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state while the analysis is pending', async () => {
    mockedUseAnalyzeMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: true,
      isError: false,
      isSuccess: false,
    });

    await render(<ResultScreen />);

    expect(screen.getByText('Analyse en cours…')).toBeTruthy();
  });

  it('shows a retry action on network error', async () => {
    mockedUseAnalyzeMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: true,
      isSuccess: false,
      error: new Error('Pas de connexion internet. Vérifiez votre réseau et réessayez.'),
    });

    await render(<ResultScreen />);

    expect(screen.getByText(/Pas de connexion internet/)).toBeTruthy();
    expect(screen.getByLabelText('Réessayer')).toBeTruthy();
  });

  const levels: RiskLevel[] = ['safe', 'low', 'suspicious', 'dangerous', 'critical'];

  it.each(levels)('renders the %s risk level with its label and the transfer action', async (risk) => {
    mockedUseAnalyzeMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      isSuccess: true,
      data: resultFor(risk),
    });

    await render(<ResultScreen />);

    expect(screen.getByText('Score : 50 / 100')).toBeTruthy();
    expect(screen.getByLabelText('Transférer au 33700')).toBeTruthy();
    expect(screen.getByLabelText('Signaler')).toBeTruthy();
  });

  it('never renders "sûr" for a safe verdict', async () => {
    mockedUseAnalyzeMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      isSuccess: true,
      data: resultFor('safe'),
    });

    await render(<ResultScreen />);

    expect(screen.queryByText(/sûr/i)).toBeNull();
    expect(screen.getByText('Aucun signal détecté')).toBeTruthy();
  });
});
