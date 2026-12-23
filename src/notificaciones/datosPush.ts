/** CU40 RN6: un push solo puede abrir destinos conocidos de la cuenta que lo recibió. */
export interface DatosPush {
  usuarioId: string;
  notificacionId: string;
  esMensaje?: boolean;
  ruta: string;
}

/** Igual a RUTA_SOLICITUDES_RECIBIDAS (comun/mensajesAmigos): se repite para que este módulo no dependa de otros. */
const RUTA_SOLICITUDES_RECIBIDAS = '/amigos?pestana=recibidas';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function leerDatosPush(datos: Record<string, unknown> | undefined, usuarioId: string | undefined): DatosPush | null {
  if (
    !datos ||
    !usuarioId ||
    datos.usuarioId !== usuarioId ||
    typeof datos.notificacionId !== 'string' ||
    !(/^[0-9a-f]{24}$/i.test(datos.notificacionId) || (datos.destinoTipo === 'conversacion' && UUID.test(datos.notificacionId)))
  )
    return null;
  let ruta = '/notificaciones';
  if (datos.destinoTipo === 'solicitudesAmistad') {
    ruta = RUTA_SOLICITUDES_RECIBIDAS; // CU40 V3: este destino no lleva id
  } else if (datos.destinoTipo !== '') {
    if (typeof datos.destinoId !== 'string' || !UUID.test(datos.destinoId)) return null;
    if (datos.destinoTipo === 'actividad') ruta = `/actividades/${datos.destinoId}`;
    else if (datos.destinoTipo === 'usuario') ruta = `/perfil/${datos.destinoId}`;
    else if (datos.destinoTipo === 'conversacion') ruta = `/mensajes/${datos.destinoId}`;
    else return null;
  }
  return {
    usuarioId,
    notificacionId: datos.notificacionId,
    ruta,
    ...(datos.destinoTipo === 'conversacion' ? { esMensaje: true } : {}),
  };
}
