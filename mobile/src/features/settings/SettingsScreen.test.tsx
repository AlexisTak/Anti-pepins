import { render, screen, fireEvent } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { SettingsScreen } from './SettingsScreen';
import { useClearHistoryMutation, useHistoryQuery } from '@/features/history/use-history';
import type { HistoryEntry } from '@/db/types';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/features/history/use-history');

const mockedUseHistoryQuery = useHistoryQuery as jest.Mock;
const mockedUseClearHistoryMutation = useClearHistoryMutation as jest.Mock;

const entries: HistoryEntry[] = [
  {
    id: '1',
    createdAt: Date.now(),
    inputType: 'text',
    inputValue: 'bonjour',
    score: 0,
    risk: 'safe',
    scamTypes: [],
    recommendation: 'Aucun signal détecté.',
  },
];

describe('SettingsScreen', () => {
  beforeEach(() => {
    mockedUseClearHistoryMutation.mockReturnValue({ mutate: jest.fn() });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows the app version', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: [], isPending: false });

    await render(<SettingsScreen />);

    expect(screen.getByText(/Version/)).toBeTruthy();
  });

  it('disables the purge action when history is empty', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: [], isPending: false });

    await render(<SettingsScreen />);

    const purge = screen.getByLabelText("Effacer tout l'historique");
    expect(purge.props.accessibilityState?.disabled ?? purge.props.disabled).toBeTruthy();
  });

  it('asks for confirmation before purging a non-empty history', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: entries, isPending: false });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByLabelText("Effacer tout l'historique"));

    expect(alertSpy).toHaveBeenCalledWith(
      'Tout effacer ?',
      expect.any(String),
      expect.any(Array),
    );
  });

  it('exposes links to the legal notice and to help', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: [], isPending: false });

    await render(<SettingsScreen />);

    expect(screen.getByLabelText('Mentions légales')).toBeTruthy();
    expect(screen.getByLabelText('Aide et associations spécialisées')).toBeTruthy();
  });
});
