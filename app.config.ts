import type { ExpoConfig } from 'expo/config';

/**
 * Configuración de Expo. Las variables EXPO_PUBLIC_* salen de mobile/.env (ver .env.example).
 * El login con Google necesita un development build (npx expo run:ios / run:android): no funciona en Expo Go.
 */
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

/** iOS recibe la respuesta de Google en un esquema de URL que es el Client ID de iOS invertido. */
function esquemaUrlDeGoogleParaIos(clientIdIos: string): string {
  const sufijo = '.apps.googleusercontent.com';
  const prefijo = clientIdIos.replace(sufijo, '');
  return `com.googleusercontent.apps.${prefijo}`;
}

/**
 * Reglas de R8 para el APK release (que se minifica). react-native-maps usa WorkManager, y sin estas reglas
 * R8 borra WorkDatabase_Impl: la app se cierra al abrir con
 * "Failed to create an instance of class androidx.work.impl.WorkDatabase".
 * Van acá y no en android/app/proguard-rules.pro porque la carpeta android/ se regenera con expo prebuild.
 */
const REGLAS_R8_ANDROID = [
  '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
  '-keep class androidx.work.impl.WorkDatabase_Impl { *; }',
  '-keep class androidx.work.** { *; }',
].join('\n');

const plugins: ExpoConfig['plugins'] = [
  'expo-router',
  'expo-secure-store',
  'expo-font',
  ['expo-notifications', { defaultChannel: 'faltauno', enableRemoteNotifications: true }],
  '@react-native-community/datetimepicker',
  [
    'react-native-maps',
    {
      androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY ?? '',
      iosGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY ?? '',
    },
  ],
  [
    'expo-location',
    {
      // CU08 RN1 (ordenar por cercanía) y CU10 (marcar origen o destino)
      locationWhenInUsePermission:
        'FaltaUno usa tu ubicación para ordenar las actividades por cercanía y para marcar tu punto de origen o destino cuando lo solicitás.',
      isAndroidBackgroundLocationEnabled: false,
      isAndroidForegroundServiceEnabled: false,
      isIosBackgroundLocationEnabled: false,
    },
  ],
  [
    'expo-image-picker',
    {
      // CU23 RN11: foto del comprobante. La galería usa el selector del sistema, que no necesita permiso
      cameraPermission: 'FaltaUno usa la cámara para que puedas sacarle una foto al comprobante de un gasto o pago.',
      microphonePermission: false,
    },
  ],
  ['expo-build-properties', { android: { extraProguardRules: REGLAS_R8_ANDROID } }],
  // Ícono de Android en modo oscuro (Expo no lo configura): ver plugins/icono-nocturno.cjs
  './plugins/icono-nocturno.cjs',
  './plugins/red-local-android.cjs',
];
if (GOOGLE_IOS_CLIENT_ID) {
  plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: esquemaUrlDeGoogleParaIos(GOOGLE_IOS_CLIENT_ID) }]);
}

const config: ExpoConfig = {
  name: 'FaltaUno',
  slug: 'faltauno',
  scheme: 'faltauno',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  // Sigue el modo claro u oscuro del celular (ver modoOscuro en src/comun/tema.ts)
  userInterfaceStyle: 'automatic',
  ios: {
    // Cuadrícula 2x2: clara con el celular en modo claro, noche en modo oscuro
    icon: { light: './assets/icon.png', dark: './assets/icon-noche.png' },
    supportsTablet: false,
    bundleIdentifier: 'uy.faltauno.app',
    infoPlist: {
      // Solo usa el cifrado estándar de iOS (HTTPS): evita la pregunta de cumplimiento de exportación en cada build de TestFlight
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'uy.faltauno.app',
    googleServicesFile: './google-services.json',
    adaptiveIcon: {
      backgroundColor: '#FFF7ED',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins,
};

export default config;
