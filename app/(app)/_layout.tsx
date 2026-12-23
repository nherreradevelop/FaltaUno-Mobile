import { Stack } from 'expo-router';
import { ProveedorAmigos } from '../../src/amigos/ProveedorAmigos';
import { ProveedorNotificaciones } from '../../src/notificaciones/ProveedorNotificaciones';

/**
 * Pantallas con sesión. Las notificaciones (CU40) viven mientras haya sesión y cierran su conexión al salir.
 * (tabs) tiene la barra de navegación (CU39); las pantallas de una sola tarea, como crear una actividad,
 * van fuera de (tabs) para que la tapen (CU39 A2 paso 2).
 * La cantidad de solicitudes de amistad recibidas (CU06 RN9) vive dentro de las notificaciones, que tienen el socket.
 */
export default function LayoutApp() {
  return (
    <ProveedorNotificaciones>
      <ProveedorAmigos>
        <Stack screenOptions={{ headerShown: false }} />
      </ProveedorAmigos>
    </ProveedorNotificaciones>
  );
}
