import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { marcarNotificacionLeida } from '../api/notificaciones';
import { almacenSesion } from '../sesion/almacenSesion';
import { useSesion } from '../sesion/SesionContexto';
import { leerDatosPush } from './datosPush';
import { limpiarAvisosAndroid, pushRecibidos, registrarPushAndroid } from './pushAndroid';

/** CU40/CU07 móvil: mantiene el token y retoma el toque incluso después de una apertura en frío. */
export function usePushAndroid(): void {
  const { sesion, cargando } = useSesion();
  const token = sesion?.token;
  const usuarioId = sesion?.usuario.id;
  const procesada = useRef<string | null>(null);
  const usuarioAnterior = useRef<string | undefined>(undefined);

  useEffect(() => {
    if ((Platform.OS !== 'android' && Platform.OS !== 'ios') || cargando) return;
    if (usuarioAnterior.current && usuarioAnterior.current !== usuarioId) void limpiarAvisosAndroid();
    usuarioAnterior.current = usuarioId;
    if (!token || !usuarioId) return;
    const registrar = (tokenNuevo?: string) => {
      registrarPushAndroid(token, tokenNuevo).catch(() =>
        console.warn('No se pudo registrar el dispositivo para notificaciones móviles.'),
      );
    };
    registrar();
    const renovacion = Notifications.addPushTokenListener((nuevo) => {
      if (typeof nuevo.data === 'string') registrar(nuevo.data);
    });
    const recibida = Notifications.addNotificationReceivedListener((notificacion) => {
      if (leerDatosPush(notificacion.request.content.data, usuarioId)) pushRecibidos.notificar();
    });
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') registrar();
    });
    return () => {
      renovacion.remove();
      recibida.remove();
      app.remove();
    };
  }, [token, usuarioId, cargando]);

  useEffect(() => {
    if ((Platform.OS !== 'android' && Platform.OS !== 'ios') || cargando) return;
    function abrir(respuesta: Notifications.NotificationResponse | null) {
      if (!respuesta || !token || !usuarioId || almacenSesion.token() !== token) return;
      const id = respuesta.notification.request.identifier;
      if (procesada.current === id) return;
      procesada.current = id;
      Notifications.clearLastNotificationResponse();
      const datos = leerDatosPush(respuesta.notification.request.content.data, usuarioId);
      if (!datos || respuesta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      // ER2: un fallo al marcar no impide consultar el destino. La API sigue decidiendo permisos y contador.
      if (!datos.esMensaje)
        void marcarNotificacionLeida(datos.notificacionId)
          .then(() => pushRecibidos.notificar())
          .catch(() => undefined);
      pushRecibidos.notificar();
      router.push(datos.ruta);
    }
    const toque = Notifications.addNotificationResponseReceivedListener(abrir);
    abrir(Notifications.getLastNotificationResponse());
    return () => toque.remove();
  }, [token, usuarioId, cargando]);
}
