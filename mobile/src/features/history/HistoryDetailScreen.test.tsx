import { render, screen } from '@testing-library/react-native';

import { HistoryDetailScreen } from './HistoryDetailScreen';
import { useDeleteHistoryEntryMutation, useHistoryEntryQuery } from './use-history';
import type { HistoryEntry } from '@/db/types';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '1' }),
  useRouter: () => ({ back: jest.fn() }),
}));
jest.mock('./use-history');

const mockedUseHistoryEntryQuery = useHistoryEntryQuery as jest.Mock;
const mockedUseDeleteHistoryEntryMutation = useDeleteHistoryEntryMutation as jest.Mock;

const entry: HistoryEntry = {
  id: '1',
  createdAt: Date.now(),
  inputType: 'message',
  inputValue: 'Votre colis est bloqué, cliquez ici',
  score: 80,
  risk: 'dangerous',
  scamTypes: ['fake-delivery'],
  recommendation: 'Ne cliquez pas.',
};

describe('HistoryDetailScreen', () => {
  beforeEach(() => {
    mockedUseDeleteHistoryEntryMutation.mockReturnValue({ mutate: jest.fn() });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state', async () => {
    mockedUseHistoryEntryQuery.mockReturnValue({ isPending: true, isSuccess: false, data: undefined });

    await render(<HistoryDetailScreen />);

    expect(screen.getByText('Chargement…')).toBeTruthy();
  });

  it('shows a not-found message when the entry was deleted', async () => {
    mockedUseHistoryEntryQuery.mockReturnValue({ isPending: false, isSuccess: true, data: null });

    await render(<HistoryDetailScreen />);

    expect(screen.getByText('Cette entrée n’existe plus.')).toBeTruthy();
  });

  it('renders the stored verdict and offers the transfer/delete actions', async () => {
    mockedUseHistoryEntryQuery.mockReturnValue({ isPending: false, isSuccess: true, data: entry });

    await render(<HistoryDetailScreen />);

    expect(screen.getByText('Votre colis est bloqué, cliquez ici')).toBeTruthy();
    expect(screen.getByText('Score : 80 / 100')).toBeTruthy();
    expect(screen.getByLabelText('Transférer au 33700')).toBeTruthy();
    expect(screen.getByLabelText('Signaler')).toBeTruthy();
    expect(screen.getByLabelText('Supprimer cette entrée')).toBeTruthy();
  });
});
