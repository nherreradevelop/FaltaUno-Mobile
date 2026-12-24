import { router, useScrollToTop } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { aceptarSolicitud, cancelarSolicitud, enviarSolicitud } from '../api/amigos';
import type { ActividadDelHistorial, Perfil, PerfilPublico } from '../api/tipos';
import { obtenerMiHistorial, obtenerMiPerfil, obtenerPerfilDeUsuario } from '../api/usuarios';
import {
  formatearCantidadActividades,
  formatearCantidadValoraciones,
  formatearFecha,
  formatearValoracion,
} from '../comun/formato';
import {
  clasificarErrorDePerfil,
  ETIQUETA_ESTADO,
  MENSAJE_FALLA_HISTORIAL,
  type ResultadoDeError,
} from '../comun/mensajesPerfil';
import { refrescarAmigos } from '../comun/actualizacionesAmigos';
import {
  clasificarErrorDeAmistad,
  MENSAJES_AMIGOS,
  opcionDeAmistad,
  type OpcionDeAmistad as Opcion,
} from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { Boton } from './Boton';
import { BotonDeMensaje } from './BotonDeMensaje';
import { BotonCerrarSesion } from './BotonCerrarSesion';
import { BotonVolver } from './TituloConVolver';

type EstadoPerfil = { tipo: 'cargando' } | { tipo: 'listo'; perfil: Perfil } | ResultadoDeError;

/**
 * M – CU04 Visualizar perfil de usuario. Sin usuarioId muestra el perfil propio (FP); con usuarioId,
 * el perfil público de otro usuario (A1). La usan las rutas perfil/index.tsx y perfil/[id].tsx de app/(app)/(tabs).
 * "Mi perfil" es la pantalla principal de la sección Perfil de la barra (CU39), por eso no muestra "Volver".
 */
export function PantallaPerfil({ usuarioId, mostrarVolver = true }: { usuarioId?: string; mostrarVolver?: boolean }) {
  const lista = useRef<FlatList<ActividadDelHistorial>>(null);
  // CU39 A1 paso 2: tocar "Perfil" en la barra estando en esta pantalla sube la lista al inicio
  useScrollToTop(lista);
  const { estado, reintentar } = usePerfil(usuarioId);
  const esPropio = estado.tipo === 'listo' && estado.perfil.esPropio;
  // El historial se pide solo en el perfil propio: el perfil público no lo muestra (A1)
  const historial = useHistorial(esPropio);

  return (
    // Sin el borde inferior: lo cubre la barra de navegación (CU39)
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      {mostrarVolver ? (
        <View style={estilos.volver}>
          <BotonVolver alVolver={() => router.back()} />
        </View>
      ) : null}

      {/* FlatList y no ScrollView: el historial puede tener muchas actividades */}
      <FlatList
        ref={lista}
        data={historial.actividades}
        keyExtractor={(actividad) => actividad.id}
        renderItem={({ item }) => <FilaDeActividad actividad={item} />}
        contentContainerStyle={estilos.contenido}
        ListHeaderComponent={<EncabezadoDelPerfil estado={estado} reintentar={reintentar} />}
        ListFooterComponent={esPropio ? <PieDelHistorial historial={historial} /> : undefined}
      />
    </SafeAreaView>
  );
}

function usePerfil(usuarioId?: string) {
  const [estado, setEstado] = useState<EstadoPerfil>({ tipo: 'cargando' });
  /** Se incrementa al tocar "Reintentar" (CU04 ER1, RNF-10). */
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    // Si el usuario sale de la pantalla antes de que llegue la respuesta, se descarta
    let vigente = true;
    setEstado({ tipo: 'cargando' });

    const pedido = usuarioId ? obtenerPerfilDeUsuario(usuarioId) : obtenerMiPerfil();
    pedido
      .then((perfil) => {
        if (vigente) setEstado({ tipo: 'listo', perfil });
      })
      .catch((error: unknown) => {
        if (vigente) setEstado(clasificarErrorDePerfil(error));
      });

    return () => {
      vigente = false;
    };
  }, [usuarioId, intento]);

  return { estado, reintentar: () => setIntento((anterior) => anterior + 1) };
}

interface EstadoHistorial {
  actividades: ActividadDelHistorial[];
  hayMas: boolean;
  cargando: boolean;
  hayError: boolean;
  verMas: () => void;
  reintentar: () => void;
}

/** CU04 FP paso 2: historial de a 10; "Ver más" agrega la página siguiente. */
function useHistorial(habilitado: boolean): EstadoHistorial {
  const [actividades, setActividades] = useState<ActividadDelHistorial[]>([]);
  const [paginaCargada, setPaginaCargada] = useState(0);
  const [paginaPedida, setPaginaPedida] = useState(1);
  const [intento, setIntento] = useState(0);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [hayError, setHayError] = useState(false);

  useEffect(() => {
    if (!habilitado) {
      return;
    }
    let vigente = true;
    setCargando(true);
    setHayError(false);

    obtenerMiHistorial(paginaPedida)
      .then((historial) => {
        if (!vigente) return;
        setActividades((anteriores) => [...anteriores, ...historial.actividades]);
        setPaginaCargada(historial.pagina);
        setHayMas(historial.hayMas);
      })
      .catch(() => {
        if (vigente) setHayError(true); // CU04 ER1
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [habilitado, paginaPedida, intento]);

  // Entre que se habilita y arranca el pedido de la primera página, ya se considera "cargando"
  const esperandoPrimeraPagina = habilitado && paginaCargada === 0 && !hayError;

  return {
    actividades,
    hayMas,
    cargando: cargando || esperandoPrimeraPagina,
    hayError,
    verMas: () => setPaginaPedida(paginaCargada + 1),
    // RNF-10: vuelve a pedir la página que falló; las ya cargadas no se piden de nuevo ni se duplican
    reintentar: () => setIntento((anterior) => anterior + 1),
  };
}

function EncabezadoDelPerfil({ estado, reintentar }: { estado: EstadoPerfil; reintentar: () => void }) {
  if (estado.tipo === 'cargando') {
    return <ActivityIndicator color={colores.primario} style={estilos.cargando} />;
  }
  if (estado.tipo === 'noDisponible') {
    return <Text style={[estilos.tarjeta, estilos.textoSuave]}>{estado.mensaje}</Text>; // CU04 E1
  }
  if (estado.tipo === 'falla') {
    return <AvisoDeError mensaje={estado.mensaje} reintentar={reintentar} />; // CU04 ER1
  }
  return <DatosDelPerfil perfil={estado.perfil} />;
}

function DatosDelPerfil({ perfil }: { perfil: Perfil }) {
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.cabecera}>
        <Avatar nombre={perfil.nombre} fotoUrl={perfil.fotoUrl} tamano={80} />
        <View style={estilos.identidad}>
          <Text style={estilos.nombre}>{perfil.nombre}</Text>
          {perfil.esPropio ? <Text style={estilos.textoSuave}>{perfil.email}</Text> : null}
          <Text>
            <Valoracion valoracionPromedio={perfil.valoracionPromedio} />
            {/* CU04 FP: en el perfil propio se indica cuántas valoraciones recibió */}
            {perfil.esPropio && perfil.cantidadValoraciones > 0 ? (
              <Text style={estilos.textoSuave}> · {formatearCantidadValoraciones(perfil.cantidadValoraciones)}</Text>
            ) : null}
            {/* CU04 A1: en el perfil de otro usuario se muestra cuántas actividades tiene, no cuáles */}
            {!perfil.esPropio ? (
              <Text style={estilos.textoSuave}> · {formatearCantidadActividades(perfil.cantidadActividades)}</Text>
            ) : null}
          </Text>
        </View>
      </View>

      {perfil.biografia ? <Text style={estilos.biografia}>{perfil.biografia}</Text> : null}

      {perfil.deportes.length > 0 ? (
        <View style={estilos.deportes} accessibilityLabel="Deportes que practica">
          {perfil.deportes.map((deporte) => (
            <Text key={deporte.id} style={estilos.etiqueta}>
              {deporte.nombre}
            </Text>
          ))}
        </View>
      ) : null}

      {/* CU04 RN2: "Editar perfil" y "Cerrar sesión" solo en el perfil propio. Pendiente: CU05 – Editar perfil de usuario (A2) */}
      {perfil.esPropio ? <Boton texto="Editar perfil" variante="secundario" alPresionar={() => {}} deshabilitado /> : null}
      {/* CU37 – Cierre de sesión */}
      {perfil.esPropio ? <BotonCerrarSesion /> : null}

      {/* CU04 V4 A1 paso 3: opción de amistad según la relación (CU06 RN6) y mensaje privado (CU07) */}
      {!perfil.esPropio ? (
        <View style={estilos.accionesDeOtro}>
          <View style={estilos.opcionDeAmistad}>
            <OpcionDeAmistad perfil={perfil} />
          </View>
          <BotonDeMensaje usuarioId={perfil.id} nombre={perfil.nombre} />
        </View>
      ) : null}

      {perfil.esPropio ? <Text style={estilos.subtitulo}>Actividades en las que participé</Text> : null}
    </View>
  );
}

type AvisoDeAmistad = { tipo: 'exito' | 'error'; mensaje: string } | null;

/**
 * CU06 RN6: "Agregar amigo" (FP), "Solicitud enviada" con cancelar (A4), "<nombre> quiere ser tu amigo" con aceptar (A1)
 * o "Amigos". Cada operación actualiza la opción con lo que respondió la API, sin recargar todo el perfil.
 */
function OpcionDeAmistad({ perfil }: { perfil: PerfilPublico }) {
  const [opcion, setOpcion] = useState<Opcion>(() => opcionDeAmistad(perfil.amistad.relacion, perfil.amistad.solicitudId));
  const [enCurso, setEnCurso] = useState(false);
  const [aviso, setAviso] = useState<AvisoDeAmistad>(null);

  async function operar(operacion: () => Promise<Opcion>, mensajeDeExito: string) {
    setEnCurso(true);
    setAviso(null);
    try {
      setOpcion(await operacion());
      setAviso({ tipo: 'exito', mensaje: mensajeDeExito });
      refrescarAmigos();
    } catch (error) {
      const { mensaje, recargar } = clasificarErrorDeAmistad(error);
      setAviso({ tipo: 'error', mensaje });
      // E1 V2: la relación cambió (por ejemplo, el otro ya le había enviado una): se vuelve a pedir para mostrar "Aceptar"
      if (recargar) await actualizarRelacion();
    } finally {
      setEnCurso(false);
    }
  }

  async function actualizarRelacion() {
    try {
      const actualizado = await obtenerPerfilDeUsuario(perfil.id);
      if (!actualizado.esPropio) setOpcion(opcionDeAmistad(actualizado.amistad.relacion, actualizado.amistad.solicitudId));
    } catch {
      // Se mantiene la opción que había; el aviso de error ya está a la vista
    }
  }

  const enviar = async (): Promise<Opcion> => ({ tipo: 'enviada', solicitudId: (await enviarSolicitud(perfil.id)).id });
  const cancelar = async (solicitudId: string): Promise<Opcion> => {
    await cancelarSolicitud(solicitudId);
    return { tipo: 'agregar' };
  };
  const aceptar = async (solicitudId: string): Promise<Opcion> => {
    await aceptarSolicitud(solicitudId);
    return { tipo: 'amigos' };
  };

  return (
    <View style={estilos.amistad}>
      {opcion.tipo === 'agregar' ? (
        <Boton
          texto="Agregar amigo"
          variante="secundario"
          cargando={enCurso}
          alPresionar={() => operar(enviar, MENSAJES_AMIGOS.solicitudEnviada(perfil.nombre))}
        />
      ) : null}

      {opcion.tipo === 'enviada' ? (
        <View style={estilos.filaAmistad}>
          <Text style={estilos.etiqueta}>Solicitud enviada</Text>
          <Pressable
            accessibilityRole="button"
            disabled={enCurso}
            hitSlop={12}
            onPress={() => operar(() => cancelar(opcion.solicitudId), MENSAJES_AMIGOS.solicitudCancelada(perfil.nombre))}
          >
            <Text style={estilos.enlace}>Cancelar solicitud</Text>
          </Pressable>
        </View>
      ) : null}

      {opcion.tipo === 'recibida' ? (
        <>
          <Text style={estilos.textoAmistad}>{MENSAJES_AMIGOS.quiereSerTuAmigo(perfil.nombre)}</Text>
          <Boton
            texto="Aceptar"
            cargando={enCurso}
            alPresionar={() => operar(() => aceptar(opcion.solicitudId), MENSAJES_AMIGOS.solicitudAceptada(perfil.nombre))}
          />
        </>
      ) : null}

      {opcion.tipo === 'amigos' ? (
        <Text style={[estilos.etiqueta, estilos.etiquetaArchivada, estilos.etiquetaSola]}>✓ Amigos</Text>
      ) : null}

      {aviso ? (
        <Text
          style={[estilos.avisoAmistad, aviso.tipo === 'exito' ? estilos.avisoExito : estilos.avisoErrorAmistad]}
          accessibilityRole={aviso.tipo === 'exito' ? 'text' : 'alert'}
          accessibilityLiveRegion="polite"
        >
          {aviso.mensaje}
        </Text>
      ) : null}
    </View>
  );
}

/** CU04 RN3: promedio con 2 decimales, o "Sin valoraciones". */
function Valoracion({ valoracionPromedio }: { valoracionPromedio: number | null }) {
  if (valoracionPromedio === null) {
    return <Text style={estilos.textoSuave}>Sin valoraciones</Text>;
  }
  return (
    <Text style={estilos.valoracion} accessibilityLabel={`Valoración promedio ${formatearValoracion(valoracionPromedio)} de 5`}>
      ★ {formatearValoracion(valoracionPromedio)}
    </Text>
  );
}

function FilaDeActividad({ actividad }: { actividad: ActividadDelHistorial }) {
  const esCancelada = actividad.estado === 'cancelada';
  return (
    // CU09 trigger: el usuario selecciona una actividad desde sus actividades
    <Pressable accessibilityRole="link" onPress={() => router.push(`/actividades/${actividad.id}`)} style={estilos.fila}>
      <View style={estilos.datosFila}>
        <Text style={estilos.nombreActividad}>{actividad.nombre}</Text>
        <Text style={estilos.textoSuave}>
          {actividad.deporte} · {formatearFecha(actividad.fechaHoraInicio)}
        </Text>
      </View>
      <Text style={[estilos.etiqueta, esCancelada ? estilos.etiquetaCancelada : estilos.etiquetaArchivada]}>
        {ETIQUETA_ESTADO[actividad.estado]}
      </Text>
    </Pressable>
  );
}

function PieDelHistorial({ historial }: { historial: EstadoHistorial }) {
  if (historial.cargando) {
    return <ActivityIndicator color={colores.primario} style={estilos.cargando} />;
  }
  if (historial.hayError) {
    return <AvisoDeError mensaje={MENSAJE_FALLA_HISTORIAL} reintentar={historial.reintentar} />;
  }
  if (historial.actividades.length === 0) {
    return <Text style={estilos.textoSuave}>Todavía no tenés actividades archivadas o canceladas.</Text>;
  }
  if (historial.hayMas) {
    return <Boton texto="Ver más" variante="secundario" alPresionar={historial.verMas} />;
  }
  return null;
}

function AvisoDeError({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return (
    <View style={estilos.aviso} accessibilityRole="alert">
      <Text style={estilos.textoAviso}>{mensaje}</Text>
      <Boton texto="Reintentar" variante="secundario" alPresionar={reintentar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  volver: { paddingHorizontal: 20, paddingVertical: 8 },
  contenido: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  cargando: { marginVertical: 24 },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    gap: 14,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  identidad: { flex: 1, gap: 4 },
  nombre: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 24, color: colores.texto },
  valoracion: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  biografia: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  deportes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  etiqueta: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colores.primarioClaro,
    color: colores.primarioOscuro,
    fontFamily: fuentes.texto,
    fontWeight: '600',
    fontSize: 14,
  },
  etiquetaArchivada: { backgroundColor: colores.exitoSuave, color: colores.exito },
  etiquetaCancelada: { backgroundColor: colores.errorFondo, color: colores.error },
  accionesDeOtro: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  opcionDeAmistad: { flex: 1 },
  amistad: { gap: 10 },
  filaAmistad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  textoAmistad: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 15, color: colores.texto },
  enlace: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.primario },
  avisoAmistad: { padding: 12, borderRadius: 14, overflow: 'hidden', fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20 },
  avisoExito: { backgroundColor: colores.exitoSuave, color: colores.exito },
  avisoErrorAmistad: { backgroundColor: colores.errorFondo, color: colores.error },
  etiquetaSola: { alignSelf: 'flex-start' },
  subtitulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 18, color: colores.texto, marginTop: 6 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  datosFila: { flex: 1, gap: 2 },
  nombreActividad: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  aviso: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, gap: 12 },
  textoAviso: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
});
