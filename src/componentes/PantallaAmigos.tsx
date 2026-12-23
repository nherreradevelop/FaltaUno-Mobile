import { router, useLocalSearchParams, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  aceptarSolicitud,
  cancelarSolicitud,
  eliminarAmigo,
  obtenerAmigos,
  obtenerSolicitudesEnviadas,
  obtenerSolicitudesRecibidas,
  rechazarSolicitud,
  type UsuarioDeLaLista,
} from '../api/amigos';
import { useSolicitudesRecibidas } from '../amigos/ProveedorAmigos';
import { refrescarAmigos, suscribirActualizacionDeAmigos } from '../comun/actualizacionesAmigos';
import {
  agregarPagina,
  clasificarErrorDeAmistad,
  etiquetaConPendientes,
  MENSAJES_AMIGOS,
  PESTANAS_DE_SOLICITUDES,
  pestanaDesdeLaUrl,
  quitarDeLaLista,
  SECCIONES_DE_AMIGOS,
  seccionDePestana,
  TEXTO_CONFIRMAR_ELIMINAR,
  type PestanaDeAmigos,
  type PestanaDeSolicitudes,
  type SeccionDeAmigos,
} from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { Boton } from './Boton';

/** Un renglón de cualquiera de las tres listas: el otro usuario y, en las solicitudes, su id. */
interface Elemento {
  clave: string;
  usuario: UsuarioDeLaLista;
  solicitudId: string | null;
}

type EstadoLista =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; elementos: Elemento[]; pagina: number; hayMas: boolean; cargandoMas: boolean };

type Aviso = { tipo: 'exito' | 'error'; mensaje: string } | null;

/** Pide una página de la pestaña y la convierte en renglones. */
async function pedirPagina(pestana: PestanaDeAmigos, pagina: number) {
  if (pestana === 'amigos') {
    const respuesta = await obtenerAmigos(pagina);
    const elementos = respuesta.amigos.map((amigo) => ({ clave: amigo.usuario.id, usuario: amigo.usuario, solicitudId: null }));
    return { elementos, hayMas: respuesta.hayMas };
  }
  const respuesta =
    pestana === 'recibidas' ? await obtenerSolicitudesRecibidas(pagina) : await obtenerSolicitudesEnviadas(pagina);
  const elementos = respuesta.solicitudes.map((solicitud) => ({
    clave: solicitud.id,
    usuario: solicitud.usuario,
    solicitudId: solicitud.id,
  }));
  return { elementos, hayMas: respuesta.hayMas };
}

/**
 * M – CU06 Gestionar lista de amigos: pantalla principal de la sección "Amigos" de la barra (CU39).
 * Dos secciones, Amigos (A3) y Solicitudes, con las pestañas Recibidas (A1 y A2) y Enviadas (A4).
 * La notificación de solicitud recibida abre "Recibidas" con ?pestana=recibidas (CU40 V3).
 * Arriba está "Buscar usuarios" (CU30), el camino para encontrar a quién agregar.
 */
export function PantallaAmigos() {
  const { pestana: pestanaDelEnlace } = useLocalSearchParams<{ pestana?: string }>();
  const [pestanaActiva, setPestanaActiva] = useState<PestanaDeAmigos>(() => pestanaDesdeLaUrl(pestanaDelEnlace ?? null));
  const seccionActiva = seccionDePestana(pestanaActiva);
  const recibidasPendientes = useSolicitudesRecibidas();
  const [aviso, setAviso] = useState<Aviso>(null);
  /** Al volver a Solicitudes se abre la última pestaña que se miró ahí. */
  const [ultimaDeSolicitudes, setUltimaDeSolicitudes] = useState<PestanaDeSolicitudes>('recibidas');

  // Si la pantalla ya estaba abierta y llega otra notificación de solicitud, se pasa a "Recibidas"
  useEffect(() => {
    if (pestanaDelEnlace) setPestanaActiva(pestanaDesdeLaUrl(pestanaDelEnlace));
  }, [pestanaDelEnlace]);

  function mostrar(pestana: PestanaDeAmigos) {
    setAviso(null);
    setPestanaActiva(pestana);
  }

  function elegirSeccion(seccion: SeccionDeAmigos) {
    if (seccion === seccionActiva) return;
    if (pestanaActiva !== 'amigos') setUltimaDeSolicitudes(pestanaActiva);
    mostrar(seccion === 'amigos' ? 'amigos' : ultimaDeSolicitudes);
  }

  return (
    // Sin el borde inferior: lo cubre la barra de navegación (CU39)
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo} accessibilityRole="header">
          Amigos
        </Text>
        {/* CU30 FP paso 1 */}
        <View style={estilos.botonBuscar}>
          <Boton texto="Buscar usuarios" variante="secundario" alPresionar={() => router.push('/buscar-usuarios')} />
        </View>
      </View>

      <View style={estilos.pestanas} accessibilityRole="tablist">
        {SECCIONES_DE_AMIGOS.map(({ seccion, etiqueta }) => {
          const activa = seccion === seccionActiva;
          return (
            <Pressable
              key={seccion}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              onPress={() => elegirSeccion(seccion)}
              style={[estilos.pestana, activa ? estilos.pestanaActiva : null]}
            >
              <Text style={[estilos.textoPestana, activa ? estilos.textoPestanaActiva : null]}>
                {etiquetaConPendientes(seccion, etiqueta, recibidasPendientes)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {seccionActiva === 'solicitudes' ? (
        <View style={estilos.pestanasSecundarias} accessibilityRole="tablist">
          {PESTANAS_DE_SOLICITUDES.map(({ pestana, etiqueta }) => {
            const activa = pestana === pestanaActiva;
            return (
              <Pressable
                key={pestana}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                onPress={() => mostrar(pestana)}
                style={[estilos.pestanaSecundaria, activa ? estilos.pestanaSecundariaActiva : null]}
              >
                <Text style={[estilos.textoPestanaSecundaria, activa ? estilos.textoPestanaSecundariaActiva : null]}>
                  {etiquetaConPendientes(pestana, etiqueta, recibidasPendientes)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {aviso ? (
        <Text
          style={[estilos.aviso, aviso.tipo === 'exito' ? estilos.avisoExito : estilos.avisoError]}
          accessibilityRole={aviso.tipo === 'exito' ? 'text' : 'alert'}
          accessibilityLiveRegion="polite"
        >
          {aviso.mensaje}
        </Text>
      ) : null}

      {/* key: al cambiar de pestaña la lista arranca de cero */}
      <ListaDeLaPestana key={pestanaActiva} pestana={pestanaActiva} alAvisar={setAviso} />
    </SafeAreaView>
  );
}

function ListaDeLaPestana({ pestana, alAvisar }: { pestana: PestanaDeAmigos; alAvisar: (aviso: Aviso) => void }) {
  const lista = useRef<FlatList<Elemento>>(null);
  // CU39 A1 paso 2: tocar "Amigos" en la barra estando en esta pantalla sube la lista al inicio
  useScrollToTop(lista);
  const [estado, setEstado] = useState<EstadoLista>({ tipo: 'cargando' });
  /** Renglón con una operación en curso: sus botones quedan deshabilitados (RNF-10). */
  const [ocupado, setOcupado] = useState<string | null>(null);

  const cargarPrimeraPagina = useCallback(() => {
    let vigente = true;
    pedirPagina(pestana, 1)
      .then(({ elementos, hayMas }) => {
        if (vigente) setEstado({ tipo: 'listo', elementos, pagina: 1, hayMas, cargandoMas: false });
      })
      .catch(() => {
        // Si ya había una lista, se conserva: el error de un refresco en segundo plano no la borra
        if (vigente) setEstado((anterior) => (anterior.tipo === 'listo' ? anterior : { tipo: 'error' }));
      });
    return () => {
      vigente = false;
    };
  }, [pestana]);

  useEffect(() => cargarPrimeraPagina(), [cargarPrimeraPagina]);

  // A1 paso 7: cuando otro usuario acepta, envía, cancela o elimina, la lista se actualiza sola
  useEffect(() => suscribirActualizacionDeAmigos(cargarPrimeraPagina), [cargarPrimeraPagina]);

  function reintentar() {
    setEstado({ tipo: 'cargando' });
    cargarPrimeraPagina();
  }

  async function verMas() {
    if (estado.tipo !== 'listo' || estado.cargandoMas || !estado.hayMas) return;
    setEstado({ ...estado, cargandoMas: true });
    try {
      const siguiente = await pedirPagina(pestana, estado.pagina + 1);
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? {
              tipo: 'listo',
              elementos: agregarPagina(anterior.elementos, siguiente.elementos, (elemento) => elemento.clave),
              pagina: anterior.pagina + 1,
              hayMas: siguiente.hayMas,
              cargandoMas: false,
            }
          : anterior,
      );
    } catch {
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false } : anterior));
      alAvisar({ tipo: 'error', mensaje: MENSAJES_AMIGOS.errorAlCargar });
    }
  }

  /** Ejecuta una operación sobre un renglón y, si sale bien, lo saca de la lista sin volver a pedirla. */
  async function operar(elemento: Elemento, operacion: () => Promise<unknown>, mensajeDeExito: string) {
    setOcupado(elemento.clave);
    alAvisar(null);
    try {
      await operacion();
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? { ...anterior, elementos: quitarDeLaLista(anterior.elementos, (otro) => otro.clave === elemento.clave) }
          : anterior,
      );
      alAvisar({ tipo: 'exito', mensaje: mensajeDeExito });
      refrescarAmigos(); // actualiza el indicador de la barra y el contador de la pestaña
    } catch (error) {
      const { mensaje, recargar } = clasificarErrorDeAmistad(error);
      alAvisar({ tipo: 'error', mensaje });
      if (recargar) cargarPrimeraPagina();
    } finally {
      setOcupado(null);
    }
  }

  /** A3 pasos 3 y 4: pide confirmación antes de eliminar. */
  function pedirEliminar(elemento: Elemento) {
    const { nombre, id } = elemento.usuario;
    Alert.alert(MENSAJES_AMIGOS.confirmarEliminar(nombre), undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: TEXTO_CONFIRMAR_ELIMINAR,
        style: 'destructive',
        onPress: () => void operar(elemento, () => eliminarAmigo(id), MENSAJES_AMIGOS.amigoEliminado(nombre)),
      },
    ]);
  }

  if (estado.tipo === 'cargando') {
    return <ActivityIndicator color={colores.primario} style={estilos.cargando} accessibilityLabel="Cargando" />;
  }

  if (estado.tipo === 'error') {
    return (
      <View style={[estilos.contenido, estilos.avisoDeFalla]} accessibilityRole="alert">
        <Text style={estilos.textoFalla}>{MENSAJES_AMIGOS.errorAlCargar}</Text>
        <Boton texto="Reintentar" variante="secundario" alPresionar={reintentar} />
      </View>
    );
  }

  return (
    // FlatList: la lista de amigos puede ser larga (guía, sección 7)
    <FlatList
      ref={lista}
      data={estado.elementos}
      keyExtractor={(elemento) => elemento.clave}
      contentContainerStyle={estilos.contenido}
      onEndReached={verMas}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={<Text style={[estilos.textoSuave, estilos.vacio]}>{MENSAJES_AMIGOS.vacio[pestana]}</Text>}
      ListFooterComponent={
        estado.cargandoMas ? <ActivityIndicator color={colores.primario} style={estilos.cargando} /> : undefined
      }
      renderItem={({ item }) => (
        <Renglon
          pestana={pestana}
          elemento={item}
          ocupado={ocupado === item.clave}
          deshabilitado={ocupado !== null}
          alOperar={operar}
          alPedirEliminar={pedirEliminar}
        />
      )}
    />
  );
}

interface PropsRenglon {
  pestana: PestanaDeAmigos;
  elemento: Elemento;
  ocupado: boolean;
  deshabilitado: boolean;
  alOperar: (elemento: Elemento, operacion: () => Promise<unknown>, mensajeDeExito: string) => Promise<void>;
  alPedirEliminar: (elemento: Elemento) => void;
}

/** Un renglón: avatar y nombre (abren el perfil) y las opciones según la pestaña. */
function Renglon({ pestana, elemento, ocupado, deshabilitado, alOperar, alPedirEliminar }: PropsRenglon) {
  const { nombre, id, fotoUrl } = elemento.usuario;
  const solicitudId = elemento.solicitudId ?? '';

  return (
    <View style={estilos.renglon}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Ver el perfil de ${nombre}`}
        onPress={() => router.push(`/perfil/${id}`)}
        style={estilos.usuario}
      >
        <Avatar nombre={nombre} fotoUrl={fotoUrl} tamano={44} />
        <Text style={estilos.nombre} numberOfLines={1}>
          {nombre}
        </Text>
      </Pressable>

      <View style={estilos.acciones}>
        {/* Pendiente: CU07 – "Enviar mensaje" desde la lista de amigos */}
        {pestana === 'amigos' ? (
          <View style={estilos.accion}>
            <Boton
              texto="Eliminar"
              variante="peligro"
              alPresionar={() => alPedirEliminar(elemento)}
              deshabilitado={deshabilitado}
            />
          </View>
        ) : null}

        {pestana === 'recibidas' ? (
          <>
            <View style={estilos.accion}>
              <Boton
                texto="Rechazar"
                variante="secundario"
                deshabilitado={deshabilitado}
                alPresionar={() =>
                  alOperar(elemento, () => rechazarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudRechazada(nombre))
                }
              />
            </View>
            <View style={estilos.accion}>
              <Boton
                texto="Aceptar"
                cargando={ocupado}
                deshabilitado={deshabilitado}
                alPresionar={() =>
                  alOperar(elemento, () => aceptarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudAceptada(nombre))
                }
              />
            </View>
          </>
        ) : null}

        {pestana === 'enviadas' ? (
          <View style={estilos.accion}>
            <Boton
              texto="Cancelar"
              variante="secundario"
              cargando={ocupado}
              deshabilitado={deshabilitado}
              alPresionar={() =>
                alOperar(elemento, () => cancelarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudCancelada(nombre))
              }
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  titulo: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
    fontFamily: fuentes.titulos,
    fontWeight: '800',
    fontSize: 26,
    color: colores.texto,
  },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingRight: 20 },
  botonBuscar: { flexShrink: 0 },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colores.borde, marginHorizontal: 20 },
  pestana: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  pestanaActiva: { borderBottomColor: colores.primario },
  textoPestana: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.textoSuave },
  textoPestanaActiva: { color: colores.primario },
  // Pestañas dentro de Solicitudes, con forma de chip: seleccionada = fondo primarioClaro, borde primario, texto primarioOscuro
  pestanasSecundarias: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  pestanaSecundaria: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 22,
    backgroundColor: colores.superficie,
  },
  pestanaSecundariaActiva: { backgroundColor: colores.primarioClaro, borderColor: colores.primario },
  textoPestanaSecundaria: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.textoSuave },
  textoPestanaSecundariaActiva: { color: colores.primarioOscuro },
  aviso: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    overflow: 'hidden',
    fontFamily: fuentes.texto,
    fontSize: 14,
    lineHeight: 20,
  },
  avisoExito: { backgroundColor: colores.exitoSuave, color: colores.exito },
  avisoError: { backgroundColor: colores.errorFondo, color: colores.error },
  contenido: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  cargando: { marginVertical: 24 },
  avisoDeFalla: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, gap: 12, margin: 20 },
  textoFalla: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
  vacio: { textAlign: 'center', paddingVertical: 32 },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.textoSuave },
  renglon: {
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  usuario: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  nombre: { flex: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  acciones: { flexDirection: 'row', gap: 10 },
  accion: { flex: 1 },
});
