/**
 * Écran affiché quand la configuration distante impose une version minimale
 * supérieure à celle installée.
 */

import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';

interface UpdateRequiredScreenProps {
  currentVersion: string;
  minAppVersion: string;
}

export function UpdateRequiredScreen({ currentVersion, minAppVersion }: UpdateRequiredScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mise à jour requise</Text>
      <Text style={styles.body}>
        La version installée ({currentVersion}) n’est plus prise en charge.
        Veuillez mettre à jour l’application vers la version {minAppVersion} ou
        supérieure pour continuer.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={() => {
          // Redirection générique vers la fiche store — à remplacer par le vrai
          // lien App Store / Play Store avant publication.
          void Linking.openURL('https://anti-pepins.biscuits-ia.com');
        }}
      >
        <Text style={styles.buttonText}>Mettre à jour</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems:      'center',
    backgroundColor: colors.background,
    flex:            1,
    gap:             spacing.md,
    justifyContent:  'center',
    padding:         spacing.lg,
  },
  title: {
    color:      colors.text,
    fontSize:   22,
    fontWeight: '800',
  },
  body: {
    color:      colors.textMuted,
    fontSize:   15,
    lineHeight: 22,
    textAlign:  'center',
  },
  button: {
    alignItems:      'center',
    backgroundColor: colors.primary,
    borderRadius:    12,
    marginTop:       spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  buttonText: {
    color:      colors.white,
    fontSize:   15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
