import type { ExpoConfig } from 'expo/config';

/**
 * API_BASE_URL is read from the environment at build time. Defaults target a
 * locally-running backend. Physical devices testing against a dev laptop
 * should pass e.g. API_BASE_URL=http://192.168.1.10:4000/api/v1.
 */
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

const config: ExpoConfig = {
  name: 'Routing Buddy',
  slug: 'routing-buddy',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'routingbuddy',
  userInterfaceStyle: 'light',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#F7F7F8',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'app.routingbuddy.mobile',
  },
  android: {
    package: 'app.routingbuddy.mobile',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#F7F7F8',
    },
  },
  web: {
    bundler: 'metro',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-secure-store',
    [
      'expo-camera',
      {
        cameraPermission:
          'Routing Buddy needs the camera to scan shipping-label barcodes.',
        recordAudioAndroid: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    apiBaseUrl: API_BASE_URL,
  },
};

export default config;
