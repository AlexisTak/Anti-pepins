import { renderHook } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';

import { useShareIntentRedirect } from './use-share-intent-redirect';
import { usePendingAnalysisValue } from './pending-analysis';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('expo-share-intent', () => ({ useShareIntentContext: jest.fn() }));

const mockedUseRouter = useRouter as jest.Mock;
const mockedUseShareIntentContext = useShareIntentContext as jest.Mock;

describe('useShareIntentRedirect', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('does nothing when there is no share intent', async () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    mockedUseShareIntentContext.mockReturnValue({
      hasShareIntent: false,
      shareIntent: { text: null },
      resetShareIntent: jest.fn(),
    });

    await renderHook(() => useShareIntentRedirect());

    expect(push).not.toHaveBeenCalled();
  });

  it('redirects with an opaque id, keeps the shared text only in memory and clears the intent', async () => {
    const push = jest.fn();
    const resetShareIntent = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    mockedUseShareIntentContext.mockReturnValue({
      hasShareIntent: true,
      shareIntent: { text: 'Votre colis est bloqué, cliquez ici' },
      resetShareIntent,
    });

    await renderHook(() => useShareIntentRedirect());

    expect(resetShareIntent).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith({
      pathname: '/result',
      params: { id: expect.any(String) },
    });
    const id = push.mock.calls[0][0].params.id as string;
    const { result } = await renderHook(() => usePendingAnalysisValue(id));
    expect(result.current).toBe('Votre colis est bloqué, cliquez ici');
  });

  it('ignores a share intent without text (e.g. an image share)', async () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    mockedUseShareIntentContext.mockReturnValue({
      hasShareIntent: true,
      shareIntent: { text: null },
      resetShareIntent: jest.fn(),
    });

    await renderHook(() => useShareIntentRedirect());

    expect(push).not.toHaveBeenCalled();
  });
});
