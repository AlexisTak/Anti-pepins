import { render, screen } from '@testing-library/react-native';
import { SettingsScreen } from './SettingsScreen';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

describe('SettingsScreen', () => {
  it('shows the app version and retains appearance preferences', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByText(/Version/)).toBeTruthy();
    expect(screen.getByLabelText('Apparence')).toBeTruthy();
  });

  it('explains that mobile history is not stored, without a purge or history action', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByText(/n’enregistre pas d’historique des vérifications/)).toBeTruthy();
    expect(screen.queryByLabelText("Effacer tout l'historique")).toBeNull();
  });

  it('exposes links to the legal notice and to help', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByLabelText('Mentions légales')).toBeTruthy();
    expect(screen.getByLabelText('Aide et associations spécialisées')).toBeTruthy();
  });
});
