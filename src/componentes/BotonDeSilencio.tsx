import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { cambiarSilencio, obtenerDetalleDeActividad } from '../api/actividades';
import { cambiarSilencioConVerificacion, MENSAJES_SILENCIO, type ResultadoDelSilencio } from '../comun/silencioDeActividad';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';

/** Aviso que se muestra arriba del detalle con el resultado del cambio. */
export type AvisoDeSilencio = { tipo: 'exito' | 'error'; mensaje: string };

/** listo: se ofrece la acción. guardando: esperando a la API. sinConfirmar: ER2, no se sabe qué quedó guardado. */
type EstadoDelCambio = 'listo' | 'guardando' | 'sinConfirmar';

export interface SilencioDeActividad {
  /** La preferencia confirmada por la API; null si el usuario no participa. */
  silenciada: boolean | null;
  estadoDelCambio: EstadoDelCambio;
  aviso: AvisoDeSilencio | null;
  cambiar: () => void;
}

/**
 * CU20: estado de "Silenciar actividad" / "Reactivar notificaciones" en el detalle.
 * Parte del valor que trajo el detalle (FP paso 2) y solo lo cambia con lo que confirma la API (ER2).
 */
export function useSilencioDeActividad(actividadId: string, silenciadaDelDetalle: boolean | null): SilencioDeActividad {
  const [silenciada, setSilenciada] = useState(silenciadaDelDetalle);
  const [estadoDelCambio, setEstadoDelCambio] = useState<EstadoDelCambio>('listo');
  const [aviso, setAviso] = useState<AvisoDeSilencio | null>(null);
  /** ER2: lo que el usuario pidió y no se pudo confirmar; "Reintentar" vuelve a pedir lo mismo. */
  const pedidaSinConfirmar = useRef<boolean | null>(null);
  /** Si el usuario sale de la pantalla antes de la respuesta, no se actualiza nada. */
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Al recargar el detalle (por ejemplo, después de unirse) se toma el valor guardado
  useEffect(() => {
    setSilenciada(silenciadaDelDetalle);
  }, [silenciadaDelDetalle]);

  const aplicarResultado = useCallback((resultado: ResultadoDelSilencio, pedida: boolean) => {
    pedidaSinConfirmar.current = null;
    setEstadoDelCambio('listo');
    switch (resultado.tipo) {
      case 'confirmado':
        setSilenciada(resultado.silenciada);
        setAviso({
          tipo: 'exito',
          mensaje: resultado.silenciada ? MENSAJES_SILENCIO.silenciada : MENSAJES_SILENCIO.reactivada,
        });
        return;
      case 'noAplicado':
        setSilenciada(resultado.silenciada);
        setAviso({ tipo: 'error', mensaje: MENSAJES_SILENCIO.sinConfirmar });
        return;
      case 'sinConfirmar':
        pedidaSinConfirmar.current = pedida;
        setEstadoDelCambio('sinConfirmar');
        setAviso({ tipo: 'error', mensaje: MENSAJES_SILENCIO.sinConfirmar });
        return;
      case 'rechazado':
        setAviso({ tipo: 'error', mensaje: resultado.mensaje });
        return;
      case 'noDisponible':
        // E2: se informa y se vuelve a la lista de actividades, igual que el detalle (CU09 E2)
        router.replace({ pathname: '/', params: { aviso: resultado.mensaje } });
        return;
      case 'sesionVencida':
        // E1: el cliente HTTP cerró la sesión; el layout muestra el inicio de sesión
        return;
    }
  }, []);

  const cambiar = useCallback(() => {
    if (silenciada === null || estadoDelCambio === 'guardando') return;
    const pedida = pedidaSinConfirmar.current ?? !silenciada;
    setEstadoDelCambio('guardando');
    setAviso(null);
    void cambiarSilencioConVerificacion(pedida, {
      guardar: (valor) => cambiarSilencio(actividadId, valor),
      consultarGuardada: async () => (await obtenerDetalleDeActividad(actividadId)).silenciada,
    }).then((resultado) => {
      if (montado.current) aplicarResultado(resultado, pedida);
    });
  }, [actividadId, silenciada, estadoDelCambio, aplicarResultado]);

  return { silenciada, estadoDelCambio, aviso, cambiar };
}

/** Texto visible y etiqueta de accesibilidad de la pastilla según el estado. */
function textosDeLaPastilla({ silenciada, estadoDelCambio }: SilencioDeActividad): { texto: string; etiqueta: string } {
  if (estadoDelCambio === 'sinConfirmar') {
    // ER2: mientras no se sepa el resultado no se afirma ningún estado
    return { texto: 'Reintentar', etiqueta: 'Reintentar el cambio de notificaciones' };
  }
  if (silenciada) {
    return { texto: 'Reactivar', etiqueta: 'Reactivar notificaciones' };
  }
  return { texto: 'Silenciar', etiqueta: 'Silenciar actividad' };
}

/** CU20 FP paso 3 y A1 paso 1: pastilla de la barra superior del detalle. */
export function BotonDeSilencio({ silencio }: { silencio: SilencioDeActividad }) {
  const guardando = silencio.estadoDelCambio === 'guardando';
  const { texto, etiqueta } = textosDeLaPastilla(silencio);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: guardando, busy: guardando }}
      disabled={guardando}
      onPress={silencio.cambiar}
      style={({ pressed }) => [estilos.pastilla, pressed ? estilos.presionada : null, guardando ? estilos.deshabilitada : null]}
      hitSlop={4}
    >
      {guardando ? <ActivityIndicator color={colores.texto} /> : <Text style={estilos.texto}>{texto}</Text>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  // Mismo formato que las demás acciones rápidas del detalle
  pastilla: {
    height: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    justifyContent: 'center',
    alignItems: 'center',
  },
  presionada: { backgroundColor: colores.superficieSutil },
  deshabilitada: { opacity: OPACIDAD_DESHABILITADO },
  texto: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.texto },
});
