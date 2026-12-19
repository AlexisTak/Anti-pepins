import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { HomeScreen } from './HomeScreen';
import { stageAnalysis, usePendingAnalysisValue } from './pending-analysis';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

afterEach(() => mockPush.mockClear());

it('opens a result with an id only and shows no history action', async () => {
  await render(<HomeScreen />);
  expect(screen.queryByLabelText('Historique')).toBeNull();

  const text = 'Message fictif de démonstration';
  await fireEvent.changeText(screen.getByLabelText('Contenu à analyser'), text);
  await fireEvent.press(screen.getByLabelText('Analyser'));

  expect(mockPush).toHaveBeenCalledWith({ pathname: '/result', params: { id: expect.any(String) } });
  const id = mockPush.mock.calls[0][0].params.id as string;
  const { result } = await renderHook(() => usePendingAnalysisValue(id));
  expect(result.current).toBe(text);
});

it('retains a single active request in memory', async () => {
  const first = stageAnalysis('Message fictif A');
  const second = stageAnalysis('Message fictif B');
  const firstHook = await renderHook(() => usePendingAnalysisValue(first));
  const secondHook = await renderHook(() => usePendingAnalysisValue(second));

  expect(first).not.toBe(second);
  expect(firstHook.result.current).toBeUndefined();
  expect(secondHook.result.current).toBe('Message fictif B');
});
