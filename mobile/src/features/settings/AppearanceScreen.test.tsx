import { render, screen, fireEvent } from '@testing-library/react-native';

import { AppearanceScreen } from './AppearanceScreen';
import { usePreferencesStore } from '@/device/preferences-store';

describe('AppearanceScreen', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ themeMode: 'system', accent: 'emerald' });
  });

  it('renders the three theme mode cards and the six accent swatches', async () => {
    await render(<AppearanceScreen />);

    expect(screen.getByLabelText('Thème Clair')).toBeTruthy();
    expect(screen.getByLabelText('Thème Sombre')).toBeTruthy();
    expect(screen.getByLabelText('Thème Système')).toBeTruthy();
    expect(screen.getByLabelText('Accent Émeraude')).toBeTruthy();
    expect(screen.getByLabelText('Accent Bleu')).toBeTruthy();
    expect(screen.getByLabelText('Accent Indigo')).toBeTruthy();
    expect(screen.getByLabelText('Accent Violet')).toBeTruthy();
    expect(screen.getByLabelText('Accent Rose')).toBeTruthy();
    expect(screen.getByLabelText('Accent Cyan')).toBeTruthy();
  });

  it('marks the current theme mode and accent as selected', async () => {
    usePreferencesStore.setState({ themeMode: 'dark', accent: 'violet' });

    await render(<AppearanceScreen />);

    expect(screen.getByLabelText('Thème Sombre').props.accessibilityState?.selected).toBe(true);
    expect(screen.getByLabelText('Thème Clair').props.accessibilityState?.selected).toBe(false);
    expect(screen.getByLabelText('Accent Violet').props.accessibilityState?.selected).toBe(true);
    expect(screen.getByLabelText('Accent Émeraude').props.accessibilityState?.selected).toBe(false);
  });

  it('updates the store when a theme mode card is tapped', async () => {
    await render(<AppearanceScreen />);

    await fireEvent.press(screen.getByLabelText('Thème Sombre'));

    expect(usePreferencesStore.getState().themeMode).toBe('dark');
  });

  it('updates the store when an accent swatch is tapped', async () => {
    await render(<AppearanceScreen />);

    await fireEvent.press(screen.getByLabelText('Accent Cyan'));

    expect(usePreferencesStore.getState().accent).toBe('cyan');
  });
});
