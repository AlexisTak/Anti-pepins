import { render, screen, fireEvent } from '@testing-library/react-native';

import { ReportScreen } from './ReportScreen';
import { useReportMutation } from '@/api/use-report';

const params: { description?: string; scamType?: string } = {
  description: 'Un message frauduleux prétendant venir de ma banque me demandait mes codes.',
  scamType: 'phishing',
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => params,
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/api/use-report');

const mockedUseReportMutation = useReportMutation as jest.Mock;

describe('ReportScreen', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('pre-fills the description from the route params', async () => {
    mockedUseReportMutation.mockReturnValue({ mutate: jest.fn(), isPending: false, isError: false, isSuccess: false });

    await render(<ReportScreen />);

    expect(screen.getByDisplayValue(params.description as string)).toBeTruthy();
  });

  it('keeps the submit button disabled until consent is given', async () => {
    mockedUseReportMutation.mockReturnValue({ mutate: jest.fn(), isPending: false, isError: false, isSuccess: false });

    await render(<ReportScreen />);

    const submit = screen.getByLabelText('Envoyer le signalement');
    expect(submit.props.accessibilityState?.disabled ?? submit.props.disabled).toBeTruthy();
  });

  it('submits the report once consent is given', async () => {
    const mutate = jest.fn();
    mockedUseReportMutation.mockReturnValue({ mutate, isPending: false, isError: false, isSuccess: false });

    await render(<ReportScreen />);
    await fireEvent.press(screen.getByLabelText('J’accepte que ces informations soient transmises pour analyse'));
    await fireEvent.press(screen.getByLabelText('Envoyer le signalement'));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        scamType: 'phishing',
        description: params.description,
      }),
    );
  });

  it('shows a confirmation once the report succeeded', async () => {
    mockedUseReportMutation.mockReturnValue({ mutate: jest.fn(), isPending: false, isError: false, isSuccess: true });

    await render(<ReportScreen />);

    expect(screen.getByText('Signalement envoyé')).toBeTruthy();
  });

  it('shows the error message on failure', async () => {
    mockedUseReportMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: true,
      isSuccess: false,
      error: new Error('Le service est momentanément indisponible. Réessayez dans un instant.'),
    });

    await render(<ReportScreen />);

    expect(screen.getByText(/momentanément indisponible/)).toBeTruthy();
  });
});
