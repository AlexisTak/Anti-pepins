import { render, screen, fireEvent } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { HistoryScreen } from './HistoryScreen';
import { useClearHistoryMutation, useDeleteHistoryEntryMutation, useHistoryQuery } from './use-history';
import type { HistoryEntry } from '@/db/types';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('./use-history');

const mockedUseHistoryQuery = useHistoryQuery as jest.Mock;
const mockedUseDeleteHistoryEntryMutation = useDeleteHistoryEntryMutation as jest.Mock;
const mockedUseClearHistoryMutation = useClearHistoryMutation as jest.Mock;

const entries: HistoryEntry[] = [
  {
    id: '1',
    createdAt: Date.now(),
    inputType: 'message',
    inputValue: 'Votre colis est bloqué, cliquez ici',
    score: 80,
    risk: 'dangerous',
    scamTypes: ['fake-delivery'],
    recommendation: 'Ne cliquez pas.',
  },
  {
    id: '2',
    createdAt: Date.now(),
    inputType: 'text',
    inputValue: 'Bonjour, comment vas-tu ?',
    score: 0,
    risk: 'safe',
    scamTypes: [],
    recommendation: 'Aucun signal détecté.',
  },
];

describe('HistoryScreen', () => {
  beforeEach(() => {
    mockedUseDeleteHistoryEntryMutation.mockReturnValue({ mutate: jest.fn() });
    mockedUseClearHistoryMutation.mockReturnValue({ mutate: jest.fn() });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows an empty state when there is no history yet', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: [], isPending: false });

    await render(<HistoryScreen />);

    expect(screen.getByText(/Aucune analyse/)).toBeTruthy();
  });

  it('lists every entry with its value and risk label', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: entries, isPending: false });

    await render(<HistoryScreen />);

    expect(screen.getByText('Votre colis est bloqué, cliquez ici')).toBeTruthy();
    expect(screen.getByText('Bonjour, comment vas-tu ?', { exact: false })).toBeTruthy();
  });

  it('filters the list by search text', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: entries, isPending: false });

    await render(<HistoryScreen />);
    await fireEvent.changeText(screen.getByLabelText("Rechercher dans l'historique"), 'colis');

    expect(screen.getByText('Votre colis est bloqué, cliquez ici')).toBeTruthy();
    expect(screen.queryByText('Bonjour, comment vas-tu ?')).toBeNull();
  });

  it('asks for confirmation before clearing everything', async () => {
    mockedUseHistoryQuery.mockReturnValue({ data: entries, isPending: false });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    await render(<HistoryScreen />);
    await fireEvent.press(screen.getByLabelText('Tout effacer'));

    expect(alertSpy).toHaveBeenCalledWith(
      'Tout effacer ?',
      expect.any(String),
      expect.any(Array),
    );
  });
});
