import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { ResultScreen } from './ResultScreen';
import { stageAnalysis } from './pending-analysis';
import { useAnalyzeMutation } from '@/api/use-analyze';
import { toApiError } from '@/api/errors';
import { ANALYZE_WEB_URL } from '@/domain/learn-links';
import type { AnalysisResult, RiskLevel } from '@/domain/types';

let mockAnalysisId: string | undefined;

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: mockAnalysisId }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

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
  beforeEach(() => { mockAnalysisId = stageAnalysis('texte suspect'); });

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

  it('does not re-run a result whose temporary request is no longer available', async () => {
    mockAnalysisId = undefined;
    const mutate = jest.fn();
    mockedUseAnalyzeMutation.mockReturnValue({ mutate, isPending: false, isError: false, isSuccess: false });

    await render(<ResultScreen />);

    expect(mutate).not.toHaveBeenCalled();
    expect(screen.getByText('Aucune analyse en cours.')).toBeTruthy();
  });

  const levels: RiskLevel[] = ['uncertain', 'safe', 'low', 'suspicious', 'dangerous', 'critical'];

  it.each(levels)('renders the %s risk level with its label and the transfer action', async (risk) => {
    mockedUseAnalyzeMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      isSuccess: true,
      data: resultFor(risk),
    });

    await render(<ResultScreen />);

    if (risk === 'uncertain') {
      expect(screen.getByText('Impossible de conclure')).toBeTruthy();
      expect(screen.queryByText(/Score :/)).toBeNull();
    } else {
      expect(screen.getByText('Score : 50 / 100')).toBeTruthy();
    }
    expect(screen.getByLabelText('Transférer au 33700')).toBeTruthy();
    expect(screen.getByLabelText('Signaler')).toBeTruthy();
  });

  it('offers the official website on a 503 without transferring the selected text', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    try {
      mockedUseAnalyzeMutation.mockReturnValue({
        mutate: jest.fn(), isPending: false, isError: true, isSuccess: false, error: toApiError(503),
      });

      await render(<ResultScreen />);
      expect(screen.getByText('texte suspect').props.selectable).toBe(true);
      await fireEvent.press(screen.getByText('Vérifier sur le site'));
      expect(open).toHaveBeenCalledWith(ANALYZE_WEB_URL);
      expect(new URL(ANALYZE_WEB_URL).search).toBe('');
    } finally {
      open.mockRestore();
    }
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
