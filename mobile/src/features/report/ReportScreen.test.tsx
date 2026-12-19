import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ReportScreen } from './ReportScreen';

afterEach(() => jest.restoreAllMocks());

it('oriente vers un service officiel sans formulaire ni collecte', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<ReportScreen />);
  expect(screen.queryByLabelText('Description')).toBeNull();
  expect(screen.queryByText('Envoyer le signalement')).toBeNull();
  expect(open).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Obtenir de l’aide avec 17Cyber'));
  await waitFor(() => expect(open).toHaveBeenCalledWith('https://www.cybermalveillance.gouv.fr/17cyber'));
});
