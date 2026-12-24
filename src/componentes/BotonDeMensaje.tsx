import { router } from 'expo-router';
import { BotonRedondo } from './BotonRedondo';

/** CU07 (disparador): globito que abre la conversación con otro usuario, desde su perfil, la lista de amigos o una actividad. */
export function BotonDeMensaje({ usuarioId, nombre }: { usuarioId: string; nombre: string }) {
  return (
    <BotonRedondo
      icono="chatbubble-outline"
      variante="suave"
      etiqueta={`Enviar mensaje a ${nombre}`}
      alPresionar={() => router.push(`/mensajes/usuario/${usuarioId}`)}
    />
  );
}
