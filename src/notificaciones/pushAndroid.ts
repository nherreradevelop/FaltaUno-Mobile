import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { pedir } from '../api/cliente';
import { Observable } from '../comun/observable';
import { almacenSesion } from '../sesion/almacenSesion';
import { leerDatosPush } from './datosPush';

const CLAVE_INSTALACION = 'faltauno.push.instalacion';
let instalacionPendiente: Promise<string> | null = null;
let generacion = 0;
let operaciones: Promise<void> = Promise.resolve();

export const pushRecibidos = new Observable<void>(() => console.warn('No se pudo actualizar el contador de notificaciones.'));

if (Platform.OS === 'android' || Platform.OS === 'ios') {
  // FCM presenta el aviso. Socket.IO actualiza la lista y el contador, sin crear un segundo aviso local.
  Notifications.setNotificationHandler({
    handleNotification: async (notificacion) => {
      const mostrar = leerDatosPush(notificacion.request.content.data, almacenSesion.actual()?.usuario.id) !== null;
      return { shouldShowBanner: mostrar, shouldShowList: mostrar, shouldPlaySound: mostrar, shouldSetBadge: false };
    },
  });
}

function instalacionId(): Promise<string> {
  instalacionPendiente ??= (async () => {
    const guardada = await SecureStore.getItemAsync(CLAVE_INSTALACION);
    if (guardada) return guardada;
    const nueva = Crypto.randomUUID();
    await SecureStore.setItemAsync(CLAVE_INSTALACION, nueva);
    return nueva;
  })().catch((error: unknown) => {
    instalacionPendiente = null;
    throw error;
  });
  return instalacionPendiente;
}

function serializar(operacion: () => Promise<void>): Promise<void> {
  operaciones = operaciones.catch(() => undefined).then(operacion);
  return operaciones;
}

/** CU40/CU07 móvil: reintenta el registro al volver a la app; denegar el permiso no impide usarla. */
export async function registrarPushAndroid(sesionToken: string, tokenRenovado?: string): Promise<void> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  const actual = generacion;
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('faltauno', {
      name: 'Notificaciones de FaltaUno',
      importance: Notifications.AndroidImportance.HIGH,
    });
  const permiso = await Notifications.getPermissionsAsync();
  const concedido = permiso.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!concedido) return;
  const id = await instalacionId();
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? Constants.easConfig?.projectId;
  if (Platform.OS === 'ios' && !projectId) throw new Error('Configurá EXPO_PUBLIC_EAS_PROJECT_ID para push iOS.');
  const token =
    Platform.OS === 'ios'
      ? (await Notifications.getExpoPushTokenAsync({ projectId })).data
      : (tokenRenovado ?? ((await Notifications.getDevicePushTokenAsync()).data as string));
  if (typeof token !== 'string') return;
  await serializar(async () => {
    if (generacion !== actual || almacenSesion.token() !== sesionToken) return;
    await pedir(`/api/notificaciones/dispositivos/${id}`, { metodo: 'PUT', cuerpo: { token, plataforma: Platform.OS } });
  });
}

/** CU37: desvincula antes de invalidar la sesión; serializa para que un registro tardío no revierta el cierre. */
export async function desvincularPushAndroid(): Promise<void> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  generacion++;
  const sesionToken = almacenSesion.token();
  await serializar(async () => {
    const id = await instalacionId();
    if (sesionToken && almacenSesion.token() === sesionToken) {
      await pedir(`/api/notificaciones/dispositivos/${id}`, { metodo: 'DELETE', tiempoDeEsperaMs: 5000 }).catch(() => undefined);
    }
    await limpiarAvisosAndroid();
    await Notifications.unregisterForNotificationsAsync().catch(() => undefined);
  }).catch(() => undefined);
}

export async function limpiarAvisosAndroid(): Promise<void> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
  Notifications.clearLastNotificationResponse();
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined);
}
