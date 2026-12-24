import { router, useLocalSearchParams, useScrollToTop } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorDeLista } from '../amigos/EstadosDeLista';
import { OpcionesDeAmigo } from '../amigos/OpcionesDeAmigo';
import { useSolicitudesRecibidas } from '../amigos/ProveedorAmigos';
import { useListaDeAmigos, type AvisoDeAmigos, type ElementoDeAmigos, type ListaDeAmigos } from '../amigos/useListaDeAmigos';
import { aceptarSolicitud, cancelarSolicitud, eliminarAmigo, rechazarSolicitud } from '../api/amigos';
import { formatearMes } from '../comun/formato';
import {
  filtrarPorNombre,
  MENSAJES_AMIGOS,
  PESTANAS_DE_SOLICITUDES,
  pestanaDesdeLaUrl,
  SECCIONES_DE_AMIGOS,
  seccionDePestana,
  type PestanaDeAmigos,
  type PestanaDeSolicitudes,
  type SeccionDeAmigos,
} from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { haceCuanto } from '../notificaciones/notificaciones';
import { Avatar } from './Avatar';
import { BarraDeBusqueda } from './BarraDeBusqueda';
import { BotonDeMensaje } from './BotonDeMensaje';
import { BotonDeRenglon } from './BotonDeRenglon';
import { BotonRedondo } from './BotonRedondo';

type AlAvisar = (aviso: AvisoDeAmigos) => void;

/**
 * M – CU06 Gestionar lista de amigos: pantalla principal de la sección "Amigos" de la barra (CU39).
 * Dos secciones, Amigos (A3) y Solicitudes, con las pestañas Recibidas (A1 y A2) y Enviadas (A4).
 * La notificación de solicitud recibida abre "Recibidas" con ?pestana=recibidas (CU40 V3).
 * El botón de arriba lleva a buscar usuarios (CU30), el camino para encontrar a quién agregar.
 */
export function PantallaAmigos() {
  const { pestana: pestanaDelEnlace } = useLocalSearchParams<{ pestana?: string }>();
  const [pestanaActiva, setPestanaActiva] = useState<PestanaDeAmigos>(() => pestanaDesdeLaUrl(pestanaDelEnlace ?? null));
  const recibidasPendientes = useSolicitudesRecibidas();
  const [aviso, setAviso] = useState<AvisoDeAmigos>(null);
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
    if (seccion === seccionDePestana(pestanaActiva)) return;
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
        <BotonRedondo
          icono="person-add-outline"
          variante="suave"
          etiqueta="Agregar amigos"
          alPresionar={() => router.push('/buscar-usuarios')}
        />
      </View>

      <View style={estilos.pestanas} accessibilityRole="tablist">
        {SECCIONES_DE_AMIGOS.map(({ seccion, etiqueta }) => (
          <Pestana
            key={seccion}
            etiqueta={etiqueta}
            pendientes={seccion === 'solicitudes' ? recibidasPendientes : 0}
            activa={seccion === seccionDePestana(pestanaActiva)}
            forma="linea"
            alPresionar={() => elegirSeccion(seccion)}
          />
        ))}
      </View>

      {aviso ? (
        <Text
          style={[estilos.aviso, aviso.tipo === 'exito' ? estilos.avisoExito : estilos.avisoError]}
          accessibilityRole={aviso.tipo === 'exito' ? 'text' : 'alert'}
          accessibilityLiveRegion="polite"
        >
          {aviso.mensaje}
        </Text>
      ) : null}

      {pestanaActiva === 'amigos' ? (
        <SeccionAmigos alAvisar={setAviso} />
      ) : (
        <>
          <View style={estilos.selector} accessibilityRole="tablist">
            {PESTANAS_DE_SOLICITUDES.map(({ pestana, etiqueta }) => (
              <Pestana
                key={pestana}
                etiqueta={etiqueta}
                pendientes={pestana === 'recibidas' ? recibidasPendientes : 0}
                activa={pestana === pestanaActiva}
                forma="pildora"
                alPresionar={() => mostrar(pestana)}
              />
            ))}
          </View>
          {/* key: al cambiar de pestaña la lista arranca de cero */}
          <SeccionSolicitudes key={pestanaActiva} pestana={pestanaActiva} alAvisar={setAviso} />
        </>
      )}
    </SafeAreaView>
  );
}

interface PropsPestana {
  etiqueta: string;
  /** RN9: solicitudes recibidas sin responder; con cero no se muestra. */
  pendientes: number;
  activa: boolean;
  forma: 'linea' | 'pildora';
  alPresionar: () => void;
}

function Pestana({ etiqueta, pendientes, activa, forma, alPresionar }: PropsPestana) {
  const esLinea = forma === 'linea';
  const estiloActiva = esLinea ? estilos.lineaActiva : estilos.pildoraActiva;
  const textoActivo = esLinea ? estilos.textoLineaActiva : estilos.textoPildoraActiva;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={pendientes > 0 ? `${etiqueta}, ${pendientes} pendientes` : etiqueta}
      accessibilityState={{ selected: activa }}
      onPress={alPresionar}
      style={[estilos.pestana, esLinea ? estilos.linea : estilos.pildora, activa ? estiloActiva : null]}
    >
      <Text style={[estilos.textoPestana, activa ? textoActivo : null]}>{etiqueta}</Text>
      {pendientes > 0 ? (
        <View style={estilos.indicador}>
          <Text style={estilos.textoIndicador}>{pendientes}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** A3: los amigos, con su búsqueda por nombre. */
function SeccionAmigos({ alAvisar }: { alAvisar: AlAvisar }) {
  const lista = useListaDeAmigos('amigos', alAvisar);
  const [busqueda, setBusqueda] = useState('');
  const [conOpciones, setConOpciones] = useState<ElementoDeAmigos | null>(null);
  const { estado } = lista;
  const estaBuscando = busqueda.trim() !== '';
  useTraerTodosAlBuscar(lista, estaBuscando);

  const encontrados = estado.tipo === 'listo' ? filtrarPorNombre(estado.elementos, busqueda) : [];
  const buscaEnLoQueFalta = estado.tipo === 'listo' && estado.hayMas && !estado.errorAlVerMas;
  const textoVacio = estaBuscando ? MENSAJES_AMIGOS.sinCoincidencias : MENSAJES_AMIGOS.vacio.amigos;

  function eliminar(amigo: ElementoDeAmigos) {
    const { id, nombre } = amigo.usuario;
    void lista.operar(amigo, () => eliminarAmigo(id), MENSAJES_AMIGOS.amigoEliminado(nombre));
  }

  return (
    <>
      <View style={estilos.busqueda}>
        <BarraDeBusqueda texto={busqueda} etiqueta="Buscar en tus amigos" alCambiar={setBusqueda} />
      </View>
      <ListaDeRenglones
        lista={lista}
        elementos={encontrados}
        textoVacio={buscaEnLoQueFalta ? null : textoVacio}
        dibujar={(amigo) => (
          <Renglon elemento={amigo} detalle={`Amigos desde ${formatearMes(amigo.fecha)}`}>
            <BotonDeMensaje usuarioId={amigo.usuario.id} nombre={amigo.usuario.nombre} />
            <BotonRedondo
              icono="ellipsis-horizontal"
              etiqueta={`Más opciones para ${amigo.usuario.nombre}`}
              alPresionar={() => setConOpciones(amigo)}
              deshabilitado={lista.ocupado !== null}
            />
          </Renglon>
        )}
      />
      {conOpciones ? <OpcionesDeAmigo amigo={conOpciones} alCerrar={() => setConOpciones(null)} alEliminar={eliminar} /> : null}
    </>
  );
}

/** Se busca sobre lo ya cargado: al escribir se traen las páginas que falten, para no dejar a nadie afuera. */
function useTraerTodosAlBuscar({ estado, verMas }: ListaDeAmigos, estaBuscando: boolean) {
  const traerSiguiente = useRef(verMas);
  traerSiguiente.current = verMas;
  const faltaTraer = estado.tipo === 'listo' && estado.hayMas && !estado.cargandoMas && !estado.errorAlVerMas;

  useEffect(() => {
    if (estaBuscando && faltaTraer) void traerSiguiente.current();
  }, [estaBuscando, faltaTraer]);
}

/** A1, A2 y A4: solicitudes recibidas o enviadas. */
function SeccionSolicitudes({ pestana, alAvisar }: { pestana: PestanaDeSolicitudes; alAvisar: AlAvisar }) {
  const lista = useListaDeAmigos(pestana, alAvisar);
  return (
    <ListaDeRenglones
      lista={lista}
      elementos={lista.estado.tipo === 'listo' ? lista.estado.elementos : []}
      textoVacio={MENSAJES_AMIGOS.vacio[pestana]}
      dibujar={(solicitud) =>
        pestana === 'recibidas' ? (
          <SolicitudRecibida solicitud={solicitud} lista={lista} />
        ) : (
          <SolicitudEnviada solicitud={solicitud} lista={lista} />
        )
      }
    />
  );
}

interface PropsSolicitud {
  solicitud: ElementoDeAmigos;
  lista: ListaDeAmigos;
}

function SolicitudRecibida({ solicitud, lista }: PropsSolicitud) {
  const { nombre } = solicitud.usuario;
  const id = solicitud.solicitudId ?? '';
  const deshabilitado = lista.ocupado !== null;
  return (
    <Renglon elemento={solicitud} detalle={haceCuanto(solicitud.fecha)}>
      <BotonRedondo
        icono="close"
        variante="borde"
        etiqueta={`Rechazar la solicitud de ${nombre}`}
        deshabilitado={deshabilitado}
        alPresionar={() => lista.operar(solicitud, () => rechazarSolicitud(id), MENSAJES_AMIGOS.solicitudRechazada(nombre))}
      />
      <BotonDeRenglon
        texto="Aceptar"
        variante="primario"
        etiqueta={`Aceptar la solicitud de ${nombre}`}
        cargando={lista.ocupado === solicitud.clave}
        deshabilitado={deshabilitado}
        alPresionar={() => lista.operar(solicitud, () => aceptarSolicitud(id), MENSAJES_AMIGOS.solicitudAceptada(nombre))}
      />
    </Renglon>
  );
}

function SolicitudEnviada({ solicitud, lista }: PropsSolicitud) {
  const { nombre } = solicitud.usuario;
  const id = solicitud.solicitudId ?? '';
  return (
    <Renglon elemento={solicitud} detalle={`Enviada ${haceCuanto(solicitud.fecha).toLowerCase()}`}>
      <BotonDeRenglon
        texto="Cancelar"
        variante="secundario"
        etiqueta={`Cancelar la solicitud a ${nombre}`}
        cargando={lista.ocupado === solicitud.clave}
        deshabilitado={lista.ocupado !== null}
        alPresionar={() => lista.operar(solicitud, () => cancelarSolicitud(id), MENSAJES_AMIGOS.solicitudCancelada(nombre))}
      />
    </Renglon>
  );
}

interface PropsListaDeRenglones {
  lista: ListaDeAmigos;
  elementos: ElementoDeAmigos[];
  /** null: todavía se están trayendo páginas, no se puede decir que no hay nada. */
  textoVacio: string | null;
  dibujar: (elemento: ElementoDeAmigos) => ReactNode;
}

/** FlatList: las listas pueden ser largas (guía, sección 7). Pide la página siguiente al llegar al final. */
function ListaDeRenglones({ lista, elementos, textoVacio, dibujar }: PropsListaDeRenglones) {
  const referencia = useRef<FlatList<ElementoDeAmigos>>(null);
  // CU39 A1 paso 2: tocar "Amigos" en la barra estando en esta pantalla sube la lista al inicio
  useScrollToTop(referencia);
  const { estado } = lista;

  if (estado.tipo === 'cargando') {
    return <ActivityIndicator color={colores.primario} style={estilos.cargando} accessibilityLabel="Cargando" />;
  }
  if (estado.tipo === 'error') {
    return (
      <View style={estilos.contenido}>
        <ErrorDeLista alReintentar={lista.reintentar} />
      </View>
    );
  }
  return (
    <FlatList
      ref={referencia}
      data={elementos}
      keyExtractor={(elemento) => elemento.clave}
      contentContainerStyle={estilos.contenido}
      keyboardShouldPersistTaps="handled"
      onEndReached={estado.errorAlVerMas ? undefined : lista.verMas}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={textoVacio !== null ? <Text style={estilos.vacio}>{textoVacio}</Text> : undefined}
      ListFooterComponent={
        <>
          {estado.cargandoMas ? <ActivityIndicator color={colores.primario} style={estilos.cargando} /> : null}
          {estado.errorAlVerMas ? <ErrorDeLista alReintentar={lista.verMas} /> : null}
        </>
      }
      renderItem={({ item }) => <>{dibujar(item)}</>}
    />
  );
}

/** Un renglón: avatar y nombre (abren el perfil), un dato y las acciones a la derecha. */
function Renglon({ elemento, detalle, children }: { elemento: ElementoDeAmigos; detalle: string; children: ReactNode }) {
  const { nombre, id, fotoUrl } = elemento.usuario;
  return (
    <View style={estilos.renglon}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Ver el perfil de ${nombre}. ${detalle}`}
        onPress={() => router.push(`/perfil/${id}`)}
        style={estilos.usuario}
      >
        <Avatar nombre={nombre} fotoUrl={fotoUrl} tamano={44} />
        <View style={estilos.datos}>
          <Text style={estilos.nombre} numberOfLines={1}>
            {nombre}
          </Text>
          <Text style={estilos.detalle} numberOfLines={1}>
            {detalle}
          </Text>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 4,
  },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 26, color: colores.texto },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colores.borde, marginHorizontal: 20 },
  pestana: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  textoPestana: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.textoSuave },
  linea: { minHeight: 48, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  lineaActiva: { borderBottomColor: colores.primario },
  textoLineaActiva: { color: colores.primario },
  // Recibidas / Enviadas: dos opciones en una píldora
  selector: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 2,
    borderRadius: 24,
    backgroundColor: colores.superficieSutil,
  },
  pildora: { minHeight: 44, borderRadius: 22 },
  pildoraActiva: { backgroundColor: colores.superficie },
  textoPildoraActiva: { color: colores.primarioOscuro },
  indicador: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  textoIndicador: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 12, color: colores.sobrePrimario },
  busqueda: { paddingHorizontal: 20, paddingTop: 12 },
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
  contenido: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 },
  cargando: { marginVertical: 24 },
  vacio: {
    textAlign: 'center',
    paddingVertical: 32,
    fontFamily: fuentes.texto,
    fontSize: 15,
    lineHeight: 22,
    color: colores.textoSuave,
  },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  usuario: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  datos: { flex: 1, minWidth: 0, gap: 2 },
  nombre: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  detalle: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
});
