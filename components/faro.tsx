import { initializeFaro, getWebInstrumentations } from '@grafana/faro-web-sdk';
import { TracingInstrumentation } from '@grafana/faro-web-tracing';

// Initialize Faro only on the client side and if an app key is provided
if (typeof window !== 'undefined') {
  const faroAppKey = process.env.NEXT_PUBLIC_FARO_APP_KEY;
  
  if (faroAppKey) {
    initializeFaro({
      url: `https://faro-collector-prod-eu-west-0.grafana.net/collect/${faroAppKey}`,
      app: {
        name: 'anti-pepins',
        version: process.env.npm_package_version || '0.1.0',
      },
      instrumentations: [
        ...getWebInstrumentations(),
        new TracingInstrumentation(),
      ],
    });
  }
}

export {};