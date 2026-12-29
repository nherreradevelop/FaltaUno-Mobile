import { conectarActualizacionesChatActividad } from '../comun/actualizacionesChatActividad';
import { limpiarBorradores } from '../mensajeria/borradores';
import { conectarActualizacionesMensajeria, refrescarMensajeria } from '../comun/actualizacionesMensajeria';
import { useIndicadorMensajeria } from '../mensajeria/useIndicadorMensajeria';
import { conectarActualizacionesDeActividades, refrescarActividadesDelUsuario } from '../comun/actualizacionesActividades';
import { conectarActualizacionesFinancieras, refrescarFinanzasDelUsuario } from '../comun/actualizacionesFinancieras';
import { conectarActualizacionesDeAmigos, refrescarAmigos } from '../comun/actualizacionesAmigos';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { contarNotificacionesNoLeidas, type Notificacion } from '../api/notificaciones';
import { conectarTiempoReal } from '../api/tiempoReal';
import { Observable } from '../comun/observable';
import { useSesion } from '../sesion/SesionContexto';
import { EVENTOS_EN_VIVO, type AvisoDeNotificacionEliminada, type AvisoDeNotificacionNueva } from './notificaciones';
import { pushRecibidos } from './pushAndroid';

interface ValorNotificaciones {
  chatsSinLeer: number;
  /** Cantidad sin leer confirmada por la API (RN4, ER2). */
  noLeidas: number;
  /** Actualiza el indicador con la cantidad que devolvió la API al marcar como leída (FP paso 6, A1). */
  actualizarNoLeidas: (cantidad: number) => void;
  /** Observer: avisa cada notificación nueva que llega en tiempo real (A3), por ejemplo a la pantalla abierta. */
  nuevas: Observable<Notificacion>;
  /** Observer: avisa el id de cada notificación que la API retiró (CU06 A4 v3), para sacarla de la lista abierta. */
  eliminadas: Observable<string>;
  /** Vuelve a pedir la cantidad sin leer (al abrir la pantalla). */
  refrescarNoLeidas: () => void;
}

const NotificacionesContexto = createContext<ValorNotificaciones | null>(null);

/**
 * CU40: mantiene el indicador de no leídas y la conexión en tiempo real mientras haya sesión.
 * Al cerrar la sesión se desmonta junto con las pantallas privadas y cierra la conexión.
 */
export function ProveedorNotificaciones({ children }: { children: ReactNode }) {
  const { sesion } = useSesion();
  const token = sesion?.token ?? null;
  const usuarioId = sesion?.usuario.id;
  const chatsSinLeer = useIndicadorMensajeria(usuarioId, token);
  const [noLeidas, setNoLeidas] = useState(0);
  const nuevas = useMemo(
    () => new Observable<Notificacion>((error) => console.error('Falló un observador de notificaciones', error)),
    [],
  );
  const eliminadas = useMemo(
    () => new Observable<string>((error) => console.error('Falló un observador de notificaciones eliminadas', error)),
    [],
  );
  // Cambia con cada pedido para que refrescarNoLeidas() vuelva a disparar la consulta del efecto de abajo
  const [pedidoDeRefresco, setPedidoDeRefresco] = useState(0);

  useEffect(() => {
    if (token === null || !usuarioId) return;
    let vigente = true;

    // ER1 y ER3: si falla, se conserva el último valor y se vuelve a pedir más tarde
    function refrescarNoLeidas() {
      contarNotificacionesNoLeidas()
        .then((cantidad) => {
          if (vigente) setNoLeidas(cantidad);
        })
        .catch(() => undefined);
    }

    refrescarNoLeidas();
    const desuscribirPush = pushRecibidos.suscribir(() => {
      refrescarNoLeidas();
      refrescarMensajeria(usuarioId);
    });
    const socket = conectarTiempoReal(token);
    const desconectarMensajeria = conectarActualizacionesMensajeria(socket, usuarioId);
    const desconectarChatActividad = conectarActualizacionesChatActividad(socket, usuarioId);
    const desconectarFinanzas = conectarActualizacionesFinancieras(socket, usuarioId);
    const desconectarActividades = conectarActualizacionesDeActividades(socket, usuarioId);
    // CU06: la pantalla Amigos y el indicador de la barra se actualizan cuando otro usuario cambia la relación
    const desconectarAmigos = conectarActualizacionesDeAmigos(socket);
    socket.on(EVENTOS_EN_VIVO.nueva, (aviso: AvisoDeNotificacionNueva) => {
      setNoLeidas(aviso.noLeidas);
      nuevas.notificar(aviso.notificacion);
    });
    socket.on(EVENTOS_EN_VIVO.noLeidas, ({ cantidad }: { cantidad: number }) => setNoLeidas(cantidad));
    socket.on(EVENTOS_EN_VIVO.eliminada, (aviso: AvisoDeNotificacionEliminada) => {
      setNoLeidas(aviso.noLeidas);
      eliminadas.notificar(aviso.id);
    });
    // ER3: al recuperar la conexión se vuelve a consultar, por si llegaron notificaciones mientras estaba caída
    socket.io.on('reconnect', refrescarNoLeidas);
    // ER3: en segundo plano el sistema puede cortar la conexión; al volver a primer plano se consulta de nuevo
    const suscripcionAppState = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        refrescarNoLeidas();
        refrescarFinanzasDelUsuario(usuarioId);
        refrescarActividadesDelUsuario(usuarioId);
        refrescarAmigos();
        refrescarMensajeria(usuarioId);
      }
    });

    return () => {
      vigente = false;
      desuscribirPush();
      suscripcionAppState.remove();
      socket.io.off('reconnect', refrescarNoLeidas);
      limpiarBorradores();
      desconectarMensajeria();
      desconectarChatActividad();
      desconectarFinanzas();
      desconectarActividades();
      desconectarAmigos();
      socket.disconnect();
    };
  }, [token, usuarioId, nuevas, eliminadas]);

  // Pedido puntual del contador (al abrir la pantalla), sin reabrir la conexión en tiempo real
  useEffect(() => {
    if (token === null || pedidoDeRefresco === 0) return;
    let vigente = true;
    contarNotificacionesNoLeidas()
      .then((cantidad) => {
        if (vigente) setNoLeidas(cantidad);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [token, pedidoDeRefresco]);

  const valor = useMemo(
    () => ({
      noLeidas,
      chatsSinLeer,
      actualizarNoLeidas: setNoLeidas,
      nuevas,
      eliminadas,
      refrescarNoLeidas: () => setPedidoDeRefresco((anterior) => anterior + 1),
    }),
    [noLeidas, nuevas, eliminadas, chatsSinLeer],
  );
  return <NotificacionesContexto.Provider value={valor}>{children}</NotificacionesContexto.Provider>;
}

export function useNotificaciones(): ValorNotificaciones {
  const valor = useContext(NotificacionesContexto);
  if (!valor) {
    throw new Error('useNotificaciones se usa dentro de ProveedorNotificaciones');
  }
  return valor;
}
