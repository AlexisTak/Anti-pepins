import { Linking, Platform } from 'react-native';

/** Transfert officiel au 33700 — intent SMS pré-rempli, zéro permission (plan section 1). */
export function openSms33700(body: string) {
  const separator = Platform.OS === 'ios' ? '&' : '?';
  const url = `sms:33700${separator}body=${encodeURIComponent(body)}`;
  Linking.openURL(url).catch(() => {
    /* aucune app SMS disponible (ex. émulateur) — pas d'action de repli utile ici */
  });
}
