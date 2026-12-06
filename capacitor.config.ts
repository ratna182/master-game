import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vrtx.cityrun',
  appName: 'City Run',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#0f141f',
  android: {
    backgroundColor: '#0f141f',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 0,
      backgroundColor: '#0f141f',
      showSpinner: false,
    },
  },
};

export default config;
