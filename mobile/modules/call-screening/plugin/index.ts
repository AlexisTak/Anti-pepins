import {
  AndroidConfig,
  ConfigPlugin,
  createRunOncePlugin,
  withAndroidManifest,
} from 'expo/config-plugins';

const pkg = require('../package.json');

const withCallScreeningService: ConfigPlugin = (config) => {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;

    // Déclarer le service CallScreeningService
    const screeningService: AndroidConfig.Manifest.Service = {
      $: {
        'android:name': 'com.biscuitsia.antipepins.callscreening.AntiPepinsCallScreeningService',
        'android:permission': 'android.permission.BIND_SCREENING_SERVICE',
        'android:exported': 'false',
      },
      'intent-filter': [
        {
          action: [
            {
              $: {
                'android:name': 'android.telecom.CallScreeningService',
              },
            },
          ],
        },
      ],
    };

    // S'assurer que application existe
    if (!manifest.application) {
      manifest.application = [{ $: { 'android:name': '.MainApplication' } }];
    }

    const app = manifest.application[0];
    if (!app.service) {
      app.service = [];
    }

    // Éviter les doublons
    const exists = app.service?.some(
      (s) =>
        s.$?.['android:name'] ===
        'com.biscuitsia.antipepins.callscreening.AntiPepinsCallScreeningService'
    );

    if (!exists && app.service) {
      app.service.push(screeningService);
    }

    return config;
  });
};

export default createRunOncePlugin(withCallScreeningService, pkg.name, pkg.version);
