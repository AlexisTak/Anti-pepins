import { render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import { WebViewScreen } from './WebViewScreen';
import { LEARN_HUB_URL } from '@/domain/learn-links';

jest.mock('react-native-webview', () => {
  const { Text: RNText } = jest.requireActual('react-native');
  return {
    WebView: ({ source }: { source: { uri: string } }) => <RNText>{source.uri}</RNText>,
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useLocalSearchParams: jest.fn(),
}));

const mockedUseLocalSearchParams = useLocalSearchParams as jest.Mock;

describe('WebViewScreen', () => {
  it('loads the URL passed as a route param', async () => {
    mockedUseLocalSearchParams.mockReturnValue({ url: 'https://anti-pepins.biscuits-ia.com/phishing' });

    await render(<WebViewScreen />);

    expect(screen.getByText('https://anti-pepins.biscuits-ia.com/phishing')).toBeTruthy();
  });

  it('falls back to the Apprendre hub when no url param is given', async () => {
    mockedUseLocalSearchParams.mockReturnValue({});

    await render(<WebViewScreen />);

    expect(screen.getByText(LEARN_HUB_URL)).toBeTruthy();
  });
});
