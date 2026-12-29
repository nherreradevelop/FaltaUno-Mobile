import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { obtenerDetalleDeActividad, obtenerParticipantes } from '../api/actividades';
import type { DetalleActividad, NivelActividad, ParticipanteDeActividad } from '../api/tipos';
import type { MiValoracion } from '../api/valoraciones';
import { formatearFechaHora, formatearHora, formatearMonto, textoDeCuantosFaltan } from '../comun/formato';
import {
  ACCIONES_DEL_MENU,
  filasDeParticipantes,
  type FilaDeParticipantes,
  ACCIONES_RAPIDAS,
  accionesOfrecidas,
  accionPrincipal,
  clasificarErrorDeActividad,
  ETIQUETA_NIVEL,
  ETIQUETA_ROL,
  MENSAJE_FALLA_PARTICIPANTES,
  pestanasDisponibles,
  resumenDeQuienesVan,
  type ErrorDeActividad,
  type PestanaDeActividad,
} from '../comun/mensajesActividad';
import { incorporaciones } from '../comun/eventosActividad';
import { puntosDePartidaEnMapa } from '../comun/puntosDePartida';
import { ETIQUETA_ESTADO } from '../comun/mensajesPerfil';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';
import type { ResultadoDeRemocionCerrada } from '../comun/remocionDeParticipante';
import { MENSAJES_VALORACION } from '../comun/valoraciones';
import { Avatar } from './Avatar';
import { IconoDeporte } from './IconoDeporte';
import { Boton } from './Boton';
import { BotonDeMensaje } from './BotonDeMensaje';
import { BotonDeSilencio, useSilencioDeActividad, type SilencioDeActividad } from './BotonDeSilencio';
import { EstrellasDeValoracion } from './EstrellasDeValoracion';
import { DialogoDeRemocion } from './DialogoDeRemocion';
import { FormularioDeValoracion } from './FormularioDeValoracion';
import { EncabezadoDeGastos, FilaDeGastosItem, HojasDeGastos, useVistaDeGastos, type FilaDeGastos } from './GastosDeActividad';
import { ResumenDeValoraciones, useMisValoraciones, type EstadoMisValoraciones } from './ValoracionesDeActividad';
import { useSesion } from '../sesion/SesionContexto';
import { MapaDelRecorrido } from './MapaDelRecorrido';
import { TarjetaDePronostico } from './TarjetaDePronostico';

/** Datos con los que CU10 abre esta pantalla al terminar el alta. */
export interface ActividadRecienCreada {
  destinoProvisional: boolean;
}

type EstadoPantalla = { tipo: 'cargando' } | { tipo: 'listo'; actividad: DetalleActividad } | ErrorDeActividad;

/** Una fila de la lista del detalle: de la pestaña Participantes o de la pestaña Gastos (CU23–CU25). */
type FilaDelDetalle = FilaDeParticipantes | FilaDeGastos;

/** CU11 FP paso 10, E1, E2 y E3: resultado de intentar unirse, que se muestra arriba del detalle. */
type AvisoDeIncorporacion = { tipo: 'exito' | 'error'; mensaje: string } | null;

/**
 * M – CU09 Detalle de actividad. La usa app/(app)/actividades/[id]/index.tsx.
 * Sin sesión, app/_layout.tsx lleva al login y después vuelve acá (A3).
 */
export function PantallaDetalleActividad({
  actividadId,
  actividadCreada = null,
}: {
  actividadId: string;
  actividadCreada?: ActividadRecienCreada | null;
}) {
  const { estado, reintentar, recargar } = useDetalle(actividadId);
  const actividad = estado.tipo === 'listo' ? estado.actividad : null;
  // CU09 A1: una sola llamada para los avatares de la cabecera y la pestaña Participantes
  const participantes = useParticipantes(actividadId, actividad?.opciones.includes('verParticipantes') ?? false);
  const puedeRemover = actividad?.opciones.includes('removerParticipantes') ?? false;
  // RN5 / CU21: la API ofrece valorar cuando la actividad está iniciada o archivada y el usuario forma parte
  const puedeValorar = actividad?.opciones.includes('valorar') ?? false;
  const misValoraciones = useMisValoraciones(actividadId, puedeValorar);
  const valoraciones = puedeValorar ? misValoraciones : null;
  // CU21 FP paso 3: el participante que se está valorando (el formulario está abierto)
  const [valorando, setValorando] = useState<ParticipanteAValorar | null>(null);
  const [avisoDeValoracion, setAvisoDeValoracion] = useState<string | null>(null);
  const { sesion } = useSesion();
  const usuarioActualId = sesion?.usuario.id ?? null;
  const [pestanaActiva, setPestanaActiva] = useState<PestanaDeActividad>('participantes');
  // CU23–CU25: los gastos se piden la primera vez que se abre su pestaña y se conservan al cambiar de pestaña
  const [gastosAbiertos, setGastosAbiertos] = useState(false);
  const puedeVerGastos = actividad?.opciones.includes('verGastos') ?? false;
  const gastos = useVistaDeGastos(actividadId, gastosAbiertos && puedeVerGastos);
  const enGastos = pestanaActiva === 'gastos' && puedeVerGastos;
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [aviso, setAviso] = useState<AvisoDeIncorporacion>(null);
  // CU20: silenciar o reactivar las notificaciones, a partir de lo que trajo el detalle (FP paso 2)
  const silencio = useSilencioDeActividad(actividadId, actividad?.silenciada ?? null);
  const recargarParticipantes = participantes.recargar;
  // CU31 paso 3: la confirmación abierta para este participante
  const [removiendo, setRemoviendo] = useState<ParticipanteARemover | null>(null);

  /** CU31 paso 9, E1 y E2: avisa el resultado y recarga el detalle y la lista, con los cupos actualizados. */
  function alTerminarRemocion(resultado: ResultadoDeRemocionCerrada) {
    setRemoviendo(null);
    if (resultado.tipo === 'sesionVencida') return; // el cliente HTTP ya cerró la sesión y el layout lleva al login
    setAviso({ tipo: resultado.tipo === 'removido' ? 'exito' : 'error', mensaje: resultado.mensaje });
    recargar();
    recargarParticipantes();
  }

  // CU11 FP paso 10: al volver del formulario se avisa el resultado y se recarga sin mostrar la carga inicial,
  // así se ve "Ya estás anotado", los cupos (FP paso 8) y la lista de participantes actualizados
  useEffect(() => {
    const desuscribir = incorporaciones.suscribir((incorporacion) => {
      if (incorporacion.actividadId !== actividadId) return;
      setAviso({ tipo: incorporacion.tipo === 'unido' ? 'exito' : 'error', mensaje: incorporacion.mensaje });
      recargar();
      recargarParticipantes();
    });
    return desuscribir;
  }, [actividadId, recargar, recargarParticipantes]);
  // Una sola lista para las dos pestañas con contenido; lo cargado de cada una se conserva al cambiar de pestaña.
  // CU09 A1: los invitados externos tienen fila propia, debajo de quien los trae
  const filasVisibles: FilaDelDetalle[] = filasDePestana(pestanaActiva, participantes.lista, enGastos ? gastos.filas : []);

  function elegirPestana(pestana: PestanaDeActividad) {
    if (pestana === 'gastos') setGastosAbiertos(true);
    setPestanaActiva(pestana);
  }

  // "Ver todos": abre la pestaña Participantes y baja hasta ella
  const listaRef = useRef<FlatList<FilaDelDetalle>>(null);
  const posicionDePestanas = useRef(0);
  function verTodosLosParticipantes() {
    setPestanaActiva('participantes');
    listaRef.current?.scrollToOffset({ offset: posicionDePestanas.current, animated: true });
  }

  function abrirValoracion(participante: ParticipanteAValorar) {
    setAvisoDeValoracion(null);
    setValorando(participante);
  }

  function alGuardarValoracion(valoracion: MiValoracion) {
    if (valorando === null) return;
    misValoraciones.registrar(valorando.id, valoracion);
    setValorando(null);
    setAvisoDeValoracion(MENSAJES_VALORACION.guardada); // FP paso 10
  }

  // CU09 E2: se informa que la actividad no está disponible y se vuelve al inicio
  useEffect(() => {
    if (estado.tipo === 'noDisponible') {
      router.replace({ pathname: '/', params: { aviso: estado.mensaje } });
    }
  }, [estado]);

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <BarraSuperior actividad={actividad} silencio={silencio} alAbrirMenu={() => setMenuAbierto(true)} />

      {/* FlatList: la ficha, el mapa y las pestañas van en el encabezado; los participantes son la lista, que puede ser larga */}
      <FlatList
        ref={listaRef}
        data={filasVisibles}
        keyExtractor={(fila) => fila.clave}
        renderItem={({ item }) => {
          if (item.tipo === 'usuario') {
            return (
              <FilaDeParticipante
                participante={item.participante}
                puedeRemover={puedeRemover}
                valoraciones={valoraciones}
                usuarioActualId={usuarioActualId}
                alValorar={abrirValoracion}
                alRemover={setRemoviendo}
              />
            );
          }
          if (item.tipo === 'invitado') {
            return <FilaDeInvitado nombre={item.nombre} invitadoPor={item.invitadoPor} />;
          }
          return <FilaDeGastosItem fila={item} vista={gastos} />;
        }}
        contentContainerStyle={estilos.contenido}
        ListHeaderComponent={
          <>
            {actividadCreada && <AvisoDeActividadCreada actividadCreada={actividadCreada} />}
            {aviso && <AvisoDeResultado aviso={aviso} />}
            {silencio.aviso && <AvisoDeResultado aviso={silencio.aviso} />}
            <EncabezadoDelDetalle
              estado={estado}
              reintentar={reintentar}
              participantes={participantes}
              pestanaActiva={pestanaActiva}
              alElegirPestana={elegirPestana}
              alVerTodos={verTodosLosParticipantes}
              alUbicarPestanas={(y) => {
                posicionDePestanas.current = y;
              }}
            />
            {valoraciones && pestanaActiva === 'participantes' ? (
              <ResumenDeValoraciones valoraciones={valoraciones} aviso={avisoDeValoracion} />
            ) : null}
            {enGastos ? <EncabezadoDeGastos vista={gastos} /> : null}
          </>
        }
        ListFooterComponent={
          actividad ? (
            <PieDelDetalle actividad={actividad} pestanaActiva={pestanaActiva} participantes={participantes} />
          ) : undefined
        }
      />

      {actividad ? <BarraDeAccionPrincipal actividad={actividad} /> : null}
      {enGastos ? <HojasDeGastos vista={gastos} /> : null}
      {actividad ? <MenuDeOpciones actividad={actividad} visible={menuAbierto} alCerrar={() => setMenuAbierto(false)} /> : null}
      {valorando ? (
        <FormularioDeValoracion
          key={valorando.id}
          actividadId={actividadId}
          participante={valorando}
          valoracionActual={misValoraciones.porUsuario.get(valorando.id) ?? null}
          alGuardar={alGuardarValoracion}
          alCerrar={() => setValorando(null)}
        />
      ) : null}
      {removiendo ? (
        <DialogoDeRemocion
          key={removiendo.id}
          actividadId={actividadId}
          participante={removiendo}
          alCancelar={() => setRemoviendo(null)} // A1: sigue en la actividad
          alTerminar={alTerminarRemocion}
        />
      ) : null}
    </SafeAreaView>
  );
}

interface PropsBarraSuperior {
  actividad: DetalleActividad | null;
  silencio: SilencioDeActividad;
  alAbrirMenu: () => void;
}

/** Volver, y a la derecha las acciones de un toque (Compartir, Silenciar) y "Más opciones" (⋯). */
function BarraSuperior({ actividad, silencio, alAbrirMenu }: PropsBarraSuperior) {
  const rapidas = actividad ? accionesOfrecidas(ACCIONES_RAPIDAS, actividad.opciones) : [];
  const hayMenu = actividad ? accionesOfrecidas(ACCIONES_DEL_MENU, actividad.opciones).length > 0 : false;
  return (
    <View style={estilos.barraSuperior}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={() => router.back()}
        style={estilos.botonRedondo}
        hitSlop={8}
      >
        <Text style={estilos.textoBotonRedondo}>‹</Text>
      </Pressable>
      <View style={estilos.accionesRapidas}>
        {/* Pendiente: CU19 (compartir) */}
        {rapidas.map((accion) =>
          accion.opcion === 'silenciar' ? (
            <BotonDeSilencio key={accion.opcion} silencio={silencio} />
          ) : (
            <Pressable
              key={accion.opcion}
              accessibilityRole="button"
              accessibilityState={{ disabled: true }}
              disabled
              style={[estilos.pastilla, estilos.deshabilitado]}
            >
              <Text style={estilos.textoPastilla}>{accion.etiqueta}</Text>
            </Pressable>
          ),
        )}
        {hayMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Más opciones"
            onPress={alAbrirMenu}
            style={estilos.botonRedondo}
            hitSlop={8}
          >
            <Text style={estilos.textoBotonRedondo}>⋯</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** La acción principal fija abajo: unirse, si no participa y hay lugar (CU09 FP paso 4, CU11 FP paso 3). */
function BarraDeAccionPrincipal({ actividad }: { actividad: DetalleActividad }) {
  const principal = accionPrincipal(actividad.opciones);
  if (principal === null) {
    return null;
  }
  function abrirFormularioParaUnirse() {
    router.push({
      pathname: '/actividades/[id]/unirse',
      params: {
        id: actividad.id,
        nombre: actividad.nombre,
        cuposLibres: String(actividad.cupoMaximo - actividad.cuposOcupados),
        destinoLat: String(actividad.destino.lat),
        destinoLng: String(actividad.destino.lng),
      },
    });
  }
  return (
    // Sin margen seguro inferior: queda arriba de la barra de navegación, que ya lo tiene (CU39)
    <View style={estilos.barraInferior}>
      <Boton texto={principal.etiqueta} alPresionar={abrirFormularioParaUnirse} />
    </View>
  );
}

/** Resultado de una acción del detalle: CU11 FP paso 10, E1/E2/E3 (unirse) y CU20 FP paso 7, A1 y ER2 (silencio). */
function AvisoDeResultado({ aviso }: { aviso: NonNullable<AvisoDeIncorporacion> }) {
  if (aviso.tipo === 'exito') {
    return (
      <Text accessibilityRole="alert" style={[estilos.avisoInfo, estilos.avisoDeIncorporacion]}>
        {aviso.mensaje}
      </Text>
    );
  }
  return (
    <View accessibilityRole="alert" style={[estilos.aviso, estilos.avisoDeIncorporacion]}>
      <Text style={estilos.textoAviso}>{aviso.mensaje}</Text>
    </View>
  );
}

interface PropsMenu {
  actividad: DetalleActividad;
  visible: boolean;
  alCerrar: () => void;
}

/** "Más opciones": acciones menos frecuentes; las que sacan al usuario o terminan la actividad, al final y en rojo. */
function MenuDeOpciones({ actividad, visible, alCerrar }: PropsMenu) {
  const acciones = accionesOfrecidas(ACCIONES_DEL_MENU, actividad.opciones);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={alCerrar}>
      <Pressable style={estilos.fondoMenu} onPress={alCerrar} accessibilityLabel="Cerrar menú">
        <View style={estilos.menu} accessibilityRole="menu">
          <Text style={[estilos.proximamente, estilos.encabezadoMenu]}>Disponibles próximamente</Text>
          {/* Pendiente: CU17, CU29, CU32, CU13 y CU12 */}
          {acciones.map((accion) => (
            <View
              key={accion.opcion}
              style={[estilos.itemMenu, estilos.deshabilitado]}
              accessibilityRole="menuitem"
              accessibilityState={{ disabled: true }}
            >
              <Text style={[estilos.textoItemMenu, accion.esPeligrosa ? estilos.textoPeligro : null]}>{accion.etiqueta}</Text>
            </View>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

function useDetalle(actividadId: string) {
  const [estado, setEstado] = useState<EstadoPantalla>({ tipo: 'cargando' });
  /** Se incrementa al tocar "Reintentar" (CU09 ER1, RNF-10). */
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    // Si el usuario sale de la pantalla antes de que llegue la respuesta, se descarta
    let vigente = true;
    setEstado({ tipo: 'cargando' });

    obtenerDetalleDeActividad(actividadId)
      .then((actividad) => {
        if (vigente) setEstado({ tipo: 'listo', actividad });
      })
      .catch((error: unknown) => {
        if (vigente) setEstado(clasificarErrorDeActividad(error));
      });

    return () => {
      vigente = false;
    };
  }, [actividadId, intento]);

  /** CU11: vuelve a pedir el detalle sin pasar por "cargando", para que la pantalla no salte. */
  const recargar = useCallback(() => {
    obtenerDetalleDeActividad(actividadId)
      .then((actividad) => setEstado({ tipo: 'listo', actividad }))
      .catch((error: unknown) => setEstado(clasificarErrorDeActividad(error)));
  }, [actividadId]);

  return { estado, reintentar: () => setIntento((anterior) => anterior + 1), recargar };
}

interface EstadoParticipantes {
  lista: ParticipanteDeActividad[];
  hayMas: boolean;
  cargando: boolean;
  hayFalla: boolean;
  verMas: () => void;
  reintentar: () => void;
  /** CU11: vuelve a empezar desde la primera página (después de unirse cambia la lista). */
  recargar: () => void;
}

/** CU09 A1: participantes de a 20; "Ver más" agrega la página siguiente. */
function useParticipantes(actividadId: string, habilitado: boolean): EstadoParticipantes {
  const [lista, setLista] = useState<ParticipanteDeActividad[]>([]);
  const [paginaCargada, setPaginaCargada] = useState(0);
  const [paginaPedida, setPaginaPedida] = useState(1);
  const [intento, setIntento] = useState(0);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [hayFalla, setHayFalla] = useState(false);

  const recargar = useCallback(() => {
    setPaginaPedida(1);
    setIntento((anterior) => anterior + 1);
  }, []);

  useEffect(() => {
    if (!habilitado) {
      return;
    }
    let vigente = true;
    setCargando(true);
    setHayFalla(false);

    obtenerParticipantes(actividadId, paginaPedida)
      .then((pagina) => {
        if (!vigente) return;
        // La página 1 reemplaza la lista: si el efecto corre de nuevo (recarga en desarrollo) no se duplican filas
        setLista((anteriores) => (pagina.pagina === 1 ? pagina.participantes : [...anteriores, ...pagina.participantes]));
        setPaginaCargada(pagina.pagina);
        setHayMas(pagina.hayMas);
      })
      .catch(() => {
        if (vigente) setHayFalla(true); // CU09 ER1
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [actividadId, habilitado, paginaPedida, intento]);

  return {
    lista,
    hayMas,
    cargando,
    hayFalla,
    verMas: () => setPaginaPedida(paginaCargada + 1),
    // RNF-10: vuelve a pedir la página que falló; las ya cargadas no se piden de nuevo ni se duplican
    reintentar: () => setIntento((anterior) => anterior + 1),
    recargar,
  };
}

interface PropsEncabezado extends Omit<PropsDetalle, 'actividad'> {
  estado: EstadoPantalla;
  reintentar: () => void;
}

/** CU10 FP paso 11: confirma el alta cuando se llega desde la creación de la actividad. */
function AvisoDeActividadCreada({ actividadCreada }: { actividadCreada: ActividadRecienCreada }) {
  return (
    <View style={estilos.avisosDeCreacion}>
      <Text accessibilityRole="alert" style={estilos.avisoInfo}>
        ¡Actividad creada! Ya estás registrado como organizador y participante.
      </Text>
      {actividadCreada.destinoProvisional && (
        <View style={estilos.aviso}>
          <Text style={estilos.textoAviso}>
            Usamos una ubicación por defecto como destino. Como organizador, tenés que editarla más adelante.
          </Text>
        </View>
      )}
    </View>
  );
}

function EncabezadoDelDetalle({ estado, reintentar, ...props }: PropsEncabezado) {
  if (estado.tipo === 'cargando') {
    return <ActivityIndicator color={colores.primario} style={estilos.cargando} />;
  }
  if (estado.tipo === 'falla') {
    return <AvisoDeError mensaje={estado.mensaje} reintentar={reintentar} />; // CU09 ER1
  }
  if (estado.tipo === 'listo') {
    return <DetalleDeLaActividad actividad={estado.actividad} {...props} />;
  }
  return null;
}

interface PropsDetalle {
  actividad: DetalleActividad;
  participantes: EstadoParticipantes;
  pestanaActiva: PestanaDeActividad;
  alElegirPestana: (pestana: PestanaDeActividad) => void;
  alVerTodos: () => void;
  /** Posición vertical de las pestañas dentro de la lista, para que "Ver todos" baje hasta ellas. */
  alUbicarPestanas: (y: number) => void;
}

/** Orden: qué es, si me conviene (cuándo, lugares, costo, quién va), pronóstico, cómo llegar y las pestañas. */
function DetalleDeLaActividad(props: PropsDetalle) {
  const { actividad, participantes, alVerTodos, alUbicarPestanas } = props;
  const etiquetaRol = ETIQUETA_ROL[actividad.miRol];
  // Memo: el mapa vuelve a encuadrar solo cuando cambia la lista, no en cada render
  const puntosDePartida = useMemo(() => puntosDePartidaEnMapa(participantes.lista), [participantes.lista]);

  return (
    <View style={estilos.encabezado}>
      <View style={estilos.cabecera}>
        <View style={estilos.etiquetas}>
          {/* CU09 RN4: estado de la actividad */}
          <Text style={[estilos.etiqueta, estiloDeEstado(actividad.estado)]}>{ETIQUETA_ESTADO[actividad.estado]}</Text>
          <Text style={[estilos.etiqueta, estilos.etiquetaNeutra]}>{ETIQUETA_NIVEL[actividad.nivel]}</Text>
          {/* CU09 FP paso 3: relación del usuario con la actividad */}
          {etiquetaRol ? <Text style={[estilos.etiqueta, estilos.etiquetaRol]}>✓ {etiquetaRol}</Text> : null}
        </View>
        <Text style={estilos.titulo}>{actividad.nombre}</Text>
        {/* Si el organizador es el propio usuario, ya lo dice la etiqueta "Sos el organizador" */}
        {/* Organizador a la izquierda y deporte a la derecha, en la misma fila */}
        <View style={estilos.filaOrganizador}>
          {actividad.miRol !== 'organizador' ? <Organizador organizador={actividad.organizador} /> : <View />}
          <View style={estilos.deporteDetalle}>
            <IconoDeporte clave={actividad.deporte.icono} tamano={20} />
            <Text style={estilos.textoDeporteDetalle}>{actividad.deporte.nombre}</Text>
          </View>
        </View>
        <AvisoDeEstado actividad={actividad} />
      </View>

      <Resumen actividad={actividad} />
      <QuienesVan actividad={actividad} participantes={participantes} alVerTodos={alVerTodos} />

      {actividad.descripcion ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.texto}>{actividad.descripcion}</Text>
        </View>
      ) : null}

      <Pronostico actividad={actividad} />

      {/* CU09 A2: salida, destino y mapa juntos */}
      {actividad.opciones.includes('verMapa') ? (
        <MapaDelRecorrido origen={actividad.origen} destino={actividad.destino} puntosDePartida={puntosDePartida} />
      ) : null}

      {/* Participantes (A1), Chat y Gastos; la lista de participantes sigue debajo de este encabezado */}
      <View onLayout={(evento) => alUbicarPestanas(evento.nativeEvent.layout.y)}>
        <BarraDePestanas {...props} />
      </View>
    </View>
  );
}

/** Lo que decide si me uno: cuándo, si hay lugar y cuánto sale el traslado. */
function Resumen({ actividad }: { actividad: DetalleActividad }) {
  return (
    <View style={estilos.resumen}>
      {/* "Cuándo" ocupa todo el ancho: en una tarjeta angosta "domingo 15 de noviembre" se partía en cuatro renglones */}
      <View style={[estilos.tarjeta, estilos.datoResumen, estilos.datoCuando]}>
        <Text style={estilos.datoTitulo}>Cuándo</Text>
        <Text style={estilos.datoValor}>{conMayuscula(formatearFechaHora(actividad.fechaHoraInicio))}</Text>
      </View>
      <LugaresDeLaActividad actividad={actividad} />
      {actividad.costoEstimadoCentesimos !== null ? (
        <View style={[estilos.tarjeta, estilos.datoResumen]}>
          <Text style={estilos.datoTitulo}>Traslado</Text>
          <Text style={estilos.datoValor}>{formatearMonto(actividad.costoEstimadoCentesimos)}</Text>
          <Text style={estilos.datoTitulo}>estimado</Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Cuántos van y cuántos lugares quedan: un punto lleno por lugar ocupado y uno punteado por lugar libre.
 * Glosario: solo una actividad Programada admite incorporaciones; después importa cuántos fueron, no cuántos faltan.
 */
function LugaresDeLaActividad({ actividad }: { actividad: DetalleActividad }) {
  const { cuposOcupados, cupoMaximo } = actividad;
  const ocupados = Math.min(cuposOcupados, cupoMaximo);
  const libres = cupoMaximo - ocupados;
  const mostrarCuantosFaltan = actividad.estado === 'programada' && libres > 0;
  return (
    <View style={[estilos.tarjeta, estilos.lugares]}>
      <View style={estilos.lugaresCabecera}>
        <Text style={estilos.datoValor}>
          Participantes · {cuposOcupados} de {cupoMaximo}
        </Text>
        {mostrarCuantosFaltan ? <Text style={estilos.faltan}>{textoDeCuantosFaltan(libres)}</Text> : null}
      </View>
      <View
        style={estilos.puntos}
        accessibilityRole="progressbar"
        accessibilityLabel="Lugares ocupados"
        accessibilityValue={{ min: 0, max: cupoMaximo, now: cuposOcupados }}
      >
        {Array.from({ length: cupoMaximo }, (_, indice) => (
          <View key={indice} style={indice < ocupados ? estilos.punto : [estilos.punto, estilos.puntoLibre]} />
        ))}
      </View>
    </View>
  );
}

/** CU09 A1: quién va, con avatares, sin tener que bajar hasta las pestañas. */
function QuienesVan({ actividad, participantes, alVerTodos }: Pick<PropsDetalle, 'actividad' | 'participantes' | 'alVerTodos'>) {
  const conCuenta = participantes.lista.filter(({ usuario }) => usuario !== null).slice(0, 3);
  if (!actividad.opciones.includes('verParticipantes') || conCuenta.length === 0) {
    return null;
  }
  const sinMostrar = actividad.cuposOcupados - conCuenta.length;
  return (
    <View style={estilos.quienesVan}>
      <View style={estilos.avatares}>
        {conCuenta.map(({ usuario }, indice) =>
          usuario ? (
            <View key={usuario.id} style={[estilos.anilloAvatar, indice > 0 ? estilos.avatarSuperpuesto : null]}>
              <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={32} />
            </View>
          ) : null,
        )}
        {sinMostrar > 0 ? (
          <View style={[estilos.anilloAvatar, estilos.avatarSuperpuesto, estilos.avatarMas]}>
            <Text style={estilos.textoAvatarMas}>+{sinMostrar}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[estilos.textoSuave, estilos.textoQuienesVan]} numberOfLines={1}>
        {resumenDeQuienesVan(participantes.lista, actividad.cuposOcupados)}
      </Text>
      <Pressable accessibilityRole="button" onPress={alVerTodos} hitSlop={8}>
        <Text style={estilos.enlace}>Ver todos</Text>
      </Pressable>
    </View>
  );
}

function estiloDeEstado(estado: DetalleActividad['estado']) {
  if (estado === 'cancelada') return estilos.etiquetaCancelada;
  if (estado === 'iniciada') return estilos.etiquetaIniciada;
  return estilos.etiquetaVerde;
}

function Organizador({ organizador }: { organizador: DetalleActividad['organizador'] }) {
  if (organizador === null) {
    return <Text style={estilos.textoSuave}>Organiza: usuario eliminado</Text>;
  }
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/perfil/${organizador.id}`)}
      style={estilos.organizador}
      hitSlop={8}
    >
      <Avatar nombre={organizador.nombre} fotoUrl={organizador.fotoUrl} tamano={40} />
      <Text style={estilos.nombreOrganizador}>Organiza {organizador.nombre}</Text>
    </Pressable>
  );
}

/** CU09 E1 (cancelada), RN4 (iniciada: fecha límite de gastos) y RN5 (archivada: solo lectura). */
function AvisoDeEstado({ actividad }: { actividad: DetalleActividad }) {
  if (actividad.estado === 'cancelada') {
    return <Text style={[estilos.aviso, estilos.textoAviso]}>Esta actividad fue cancelada.</Text>;
  }
  if (actividad.estado === 'iniciada' && actividad.fechaLimiteGastos) {
    return (
      <Text style={estilos.avisoInfo}>
        La actividad ya comenzó. Se pueden registrar gastos y pagos hasta el {formatearFechaHora(actividad.fechaLimiteGastos)}.
      </Text>
    );
  }
  if (actividad.estado === 'archivada') {
    return <Text style={estilos.avisoInfo}>Esta actividad está archivada: se puede consultar en modo solo lectura.</Text>;
  }
  return null;
}

/** CU15: el workflow C de n8n pide el pronóstico de las actividades programadas que empiezan dentro de una semana. */
const DIAS_ANTES_DEL_PRONOSTICO = 7;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** CU15: la actividad está programada y todavía no entró en el plazo en que n8n pide su pronóstico. */
function faltaParaElPronostico(actividad: DetalleActividad, ahora: Date = new Date()): boolean {
  const milisegundosHastaElInicio = new Date(actividad.fechaHoraInicio).getTime() - ahora.getTime();
  return actividad.estado === 'programada' && milisegundosHastaElInicio > DIAS_ANTES_DEL_PRONOSTICO * MS_POR_DIA;
}

/**
 * CU09 FP paso 2 y CU15: información ambiental disponible. Si la actividad empieza en más de una semana, avisa cuándo
 * va a aparecer; si no, sin información no se muestra nada (aparece cuando n8n termina de generarlo). Con tarjeta
 * muestra semáforo, datos y consejo; los informes viejos siguen como texto.
 */
function Pronostico({ actividad }: { actividad: DetalleActividad }) {
  const { pronostico } = actividad;
  if (pronostico === null) {
    if (!faltaParaElPronostico(actividad)) return null;
    return (
      <View style={[estilos.tarjeta, estilos.pronostico]}>
        <Text style={estilos.subtituloPronostico}>Pronóstico para la actividad</Text>
        <Text style={estilos.texto}>
          Todavía no hay pronóstico para este día. Aparecerá <Text style={estilos.negrita}>una semana antes</Text> de la fecha de
          inicio.
        </Text>
      </View>
    );
  }
  if (pronostico.tarjeta) {
    return (
      <View style={[estilos.tarjeta, estilos.pronostico]}>
        <TarjetaDePronostico
          tarjeta={pronostico.tarjeta}
          horaActividad={formatearHora(actividad.fechaHoraInicio)}
          aptoPara={textoAptoPara(pronostico.nivelRecomendado)}
        />
        <Text style={estilos.textoSobrePronostico}>Actualizado {formatearFechaHora(pronostico.fechaGeneracion)}</Text>
      </View>
    );
  }
  // Informes viejos: solo texto
  return (
    <View style={[estilos.tarjeta, estilos.pronostico]}>
      <Text style={estilos.subtituloPronostico}>Pronóstico para la actividad</Text>
      {pronostico.nivelRecomendado ? (
        <Text style={estilos.nivelSobrePronostico}>{textoAptoPara(pronostico.nivelRecomendado)}.</Text>
      ) : null}
      <Text style={estilos.texto}>{pronostico.resumen}</Text>
      <Text style={estilos.textoSobrePronostico}>Actualizado {formatearFechaHora(pronostico.fechaGeneracion)}</Text>
    </View>
  );
}

/** "Apto para nivel intermedio", o null si el informe no recomienda un nivel. */
function textoAptoPara(nivel: NivelActividad | null): string | null {
  if (nivel === null) return null;
  return `Apto para nivel ${ETIQUETA_NIVEL[nivel].toLowerCase()}`;
}

/** Ícono decorativo de cada pestaña: el nombre va siempre debajo. */
const ICONO_DE_PESTANA: Record<PestanaDeActividad, ComponentProps<typeof Ionicons>['name']> = {
  participantes: 'people-outline',
  chat: 'chatbubble-outline',
  gastos: 'wallet-outline',
};

function BarraDePestanas({
  actividad,
  pestanaActiva,
  alElegirPestana,
}: Pick<PropsDetalle, 'actividad' | 'pestanaActiva' | 'alElegirPestana'>) {
  const pestanas = pestanasDisponibles(actividad.opciones);
  if (pestanas.length === 0) {
    return null;
  }
  // Una sola pestaña no se muestra como pestaña: queda como título de la sección
  if (pestanas.length === 1) {
    return (
      <Text style={estilos.tituloSeccionUnica} accessibilityRole="header">
        {tituloDePestana(pestanas[0].pestana, pestanas[0].etiqueta, actividad)}
      </Text>
    );
  }
  return (
    <View style={estilos.pestanas} accessibilityRole="tablist">
      {pestanas.map(({ pestana, etiqueta }) => {
        const activa = pestana === pestanaActiva;
        return (
          <Pressable
            key={pestana}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            onPress={() => alElegirPestana(pestana)}
            style={[estilos.pestana, activa ? estilos.pestanaActiva : null]}
          >
            <Ionicons
              name={ICONO_DE_PESTANA[pestana]}
              size={20}
              color={activa ? colores.primario : colores.textoSuave}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <Text style={[estilos.textoPestana, activa ? estilos.textoPestanaActiva : null]}>
              {tituloDePestana(pestana, etiqueta, actividad)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Participantes muestra cuántos lugares están ocupados (incluye invitados externos, que tienen fila propia). */
function tituloDePestana(pestana: PestanaDeActividad, etiqueta: string, actividad: DetalleActividad): string {
  return pestana === 'participantes' ? `${etiqueta} (${actividad.cuposOcupados})` : etiqueta;
}

interface PropsPie {
  actividad: DetalleActividad;
  pestanaActiva: PestanaDeActividad;
  participantes: EstadoParticipantes;
}

/**
 * Filas de la pestaña activa. Participantes y Gastos comparten la FlatList del detalle (una sola lista virtualizada);
 * Chat no tiene filas todavía.
 */
function filasDePestana(
  pestana: PestanaDeActividad,
  listaDeParticipantes: ParticipanteDeActividad[],
  filasDeGastos: FilaDeGastos[],
): FilaDelDetalle[] {
  if (pestana === 'participantes') return filasDeParticipantes(listaDeParticipantes);
  if (pestana === 'gastos') return filasDeGastos;
  return [];
}

/** Debajo de la lista: en "Participantes", la carga y "Ver más" (A1); en Chat, su caso de uso pendiente. */
function PieDelDetalle({ actividad, pestanaActiva, participantes }: PropsPie) {
  // Gastos resuelve su carga y "Ver más gastos" dentro de sus propias filas
  if (pestanaActiva === 'gastos') {
    return null;
  }
  const definicion = pestanasDisponibles(actividad.opciones).find(({ pestana }) => pestana === pestanaActiva);
  if (definicion === undefined) {
    return null;
  }
  // Pendiente: CU16 (chat grupal) y CU34 (gastos y balances)
  if (definicion.casoDeUsoPendiente !== null) {
    return <Text style={[estilos.textoSuave, estilos.pie]}>Disponible próximamente.</Text>;
  }
  return (
    <View style={estilos.pie}>
      {participantes.cargando ? <ActivityIndicator color={colores.primario} style={estilos.cargando} /> : null}
      {participantes.hayFalla ? (
        <AvisoDeError mensaje={MENSAJE_FALLA_PARTICIPANTES} reintentar={participantes.reintentar} />
      ) : null}
      {participantes.hayMas && !participantes.cargando && !participantes.hayFalla ? (
        <Boton texto="Ver más" variante="secundario" alPresionar={participantes.verMas} />
      ) : null}
    </View>
  );
}

interface ParticipanteAValorar {
  id: string;
  nombre: string;
}

/** CU31 paso 3: a quién se está por remover, con sus invitados externos (RN4). */
interface ParticipanteARemover {
  id: string;
  nombre: string;
  invitadosExternos: string[];
}

interface PropsFila {
  participante: ParticipanteDeActividad;
  puedeRemover: boolean;
  /** CU21: valoraciones del usuario, o null si la API no ofrece valorar (CU09 RN5). */
  valoraciones: EstadoMisValoraciones | null;
  usuarioActualId: string | null;
  alValorar: (participante: ParticipanteAValorar) => void;
  alRemover: (participante: ParticipanteARemover) => void;
}

function FilaDeParticipante({ participante, puedeRemover, valoraciones, usuarioActualId, alValorar, alRemover }: PropsFila) {
  const { usuario } = participante;
  const esElUsuarioActual = usuario !== null && usuario.id === usuarioActualId;
  // CU21 RN1 y RN5: se valora a los demás participantes registrados, no a uno mismo ni a una cuenta cerrada.
  // Las estrellas aparecen cuando llegaron las valoraciones, así muestran si ya lo valoraste y con cuánto.
  const puedeValorarlo =
    valoraciones !== null && usuario !== null && !esElUsuarioActual && valoraciones.porUsuario.has(usuario.id);
  return (
    <View style={estilos.fila}>
      <View style={estilos.persona}>
        {usuario ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/perfil/${usuario.id}`)}
            style={estilos.usuario}
            hitSlop={6}
          >
            <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={40} />
            <View style={estilos.textoParticipante}>
              <Text style={estilos.nombreParticipante} numberOfLines={1}>
                {usuario.nombre}
                {esElUsuarioActual ? <Text style={estilos.vos}> (vos)</Text> : null}
              </Text>
              {participante.esOrganizador ? <Text style={estilos.rolParticipante}>Organizador</Text> : null}
              {/* CU11 paso 5: solo llega si quien mira forma parte de la actividad */}
              {participante.puntoPartida ? (
                <Text style={estilos.puntoPartidaParticipante} numberOfLines={1}>
                  Sale desde {participante.puntoPartida.direccion}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ) : (
          <Text style={[estilos.textoSuave, estilos.usuario]}>Usuario eliminado</Text>
        )}
        {puedeValorarlo ? (
          <EstrellasDeValoracion
            nombre={usuario.nombre}
            valoracion={valoraciones.porUsuario.get(usuario.id) ?? null}
            alPresionar={() => alValorar({ id: usuario.id, nombre: usuario.nombre })}
          />
        ) : null}
        {usuario && !esElUsuarioActual ? <BotonDeMensaje usuarioId={usuario.id} nombre={usuario.nombre} /> : null}
        {/* CU09 A1 paso 3 y CU31 paso 2. E3: nunca sobre el organizador. Una cuenta cerrada no se puede remover (decisión del equipo) */}
        {puedeRemover && !participante.esOrganizador && usuario !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remover a ${usuario.nombre}`}
            onPress={() =>
              alRemover({ id: usuario.id, nombre: usuario.nombre, invitadosExternos: participante.invitadosExternos })
            }
            style={({ pressed }) => [estilos.botonRemover, pressed ? estilos.botonRemoverPresionado : null]}
          >
            <IconoRemover />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** CU31: círculo rojo con un menos, dibujado con vistas. Decorativo: el botón lleva la etiqueta accesible. */
function IconoRemover() {
  return (
    <View style={estilos.iconoRemover} accessibilityElementsHidden importantForAccessibility="no">
      <View style={estilos.iconoRemoverMenos} />
    </View>
  );
}

/** CU09 A1: un invitado externo, con quién lo trae. No tiene perfil ni se valora (no es un usuario registrado). */
function FilaDeInvitado({ nombre, invitadoPor }: { nombre: string; invitadoPor: string | null }) {
  return (
    <View style={[estilos.fila, estilos.persona]}>
      <View style={estilos.avatarInvitado} accessibilityElementsHidden importantForAccessibility="no">
        <Text style={estilos.textoAvatarInvitado}>+</Text>
      </View>
      <View style={estilos.textoParticipante}>
        <Text style={estilos.nombreParticipante} numberOfLines={1}>
          {nombre}
        </Text>
        <Text style={estilos.textoSuave}>{invitadoPor ? `Invitado por ${invitadoPor}` : 'Invitado externo'}</Text>
      </View>
    </View>
  );
}

function AvisoDeError({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return (
    <View style={[estilos.aviso, estilos.avisoConBoton]} accessibilityRole="alert">
      <Text style={estilos.textoAviso}>{mensaje}</Text>
      <Boton texto="Reintentar" variante="secundario" alPresionar={reintentar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  barraSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  // CU31: área táctil de 44x44 alrededor del ícono
  botonRemover: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  botonRemoverPresionado: { backgroundColor: colores.errorFondo },
  iconoRemover: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colores.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconoRemoverMenos: { width: 10, height: 2, borderRadius: 1, backgroundColor: colores.error },
  botonRedondo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotonRedondo: { fontSize: 22, lineHeight: 26, color: colores.texto, fontWeight: '700' },
  accionesRapidas: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pastilla: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    justifyContent: 'center',
  },
  textoPastilla: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.texto },
  deshabilitado: { opacity: OPACIDAD_DESHABILITADO },
  barraInferior: {
    backgroundColor: colores.superficie,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  fondoMenu: { flex: 1, backgroundColor: colores.velo, alignItems: 'flex-end', paddingTop: 110, paddingRight: 16 },
  menu: { width: 250, backgroundColor: colores.superficie, borderRadius: 16, padding: 8 },
  itemMenu: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  textoItemMenu: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 15, color: colores.texto },
  textoPeligro: { color: colores.error, fontWeight: '700' },
  contenido: { paddingHorizontal: 20, paddingBottom: 32 },
  cabecera: { gap: 12, paddingTop: 4 },
  etiquetaRol: { backgroundColor: colores.primario, color: colores.sobrePrimario, fontWeight: '700' },
  resumen: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  datoCuando: { flexBasis: '100%' },
  datoResumen: { flex: 1, padding: 12, gap: 4 },
  // Lugares: la tarjeta ocupa todo el ancho para que entren los puntos
  lugares: { flexBasis: '100%', gap: 10 },
  lugaresCabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  faltan: {
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colores.acentoSuave,
    color: colores.acentoTexto,
    fontFamily: fuentes.texto,
    fontWeight: '700',
    fontSize: 14,
  },
  puntos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  punto: { width: 14, height: 14, borderRadius: 7, backgroundColor: colores.texto },
  puntoLibre: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colores.texto },
  quienesVan: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatares: { flexDirection: 'row', alignItems: 'center' },
  anilloAvatar: { borderRadius: 18, borderWidth: 2, borderColor: colores.fondo },
  avatarSuperpuesto: { marginLeft: -8 },
  avatarMas: { width: 36, height: 36, backgroundColor: colores.superficie, alignItems: 'center', justifyContent: 'center' },
  textoAvatarMas: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 12, color: colores.textoSuave },
  textoQuienesVan: { flex: 1 },
  enlace: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.primario },
  cargando: { marginVertical: 24 },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    gap: 12,
  },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  etiquetaVerde: { backgroundColor: colores.exitoSuave, color: colores.exito },
  etiquetaIniciada: { backgroundColor: colores.advertenciaSuave, color: colores.advertencia },
  etiquetaCancelada: { backgroundColor: colores.errorFondo, color: colores.error },
  etiquetaNeutra: { backgroundColor: colores.superficie, color: colores.texto, borderWidth: 1, borderColor: colores.borde },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 26, color: colores.texto },
  organizador: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filaOrganizador: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  deporteDetalle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colores.primarioClaro,
  },
  textoDeporteDetalle: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.primarioOscuro },
  nombreOrganizador: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  datoTitulo: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  datoValor: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  pronostico: { backgroundColor: colores.pronostico, borderColor: colores.pronostico, gap: 8 },
  subtituloPronostico: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 17, color: colores.texto },
  // Sobre el celeste solo va colores.texto: textoSuave y exito no llegan a 4.5:1 de forma segura
  textoSobrePronostico: { fontFamily: fuentes.texto, fontSize: 14, color: colores.texto },
  nivelSobrePronostico: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colores.borde, marginTop: 4 },
  // El ancho parte del texto: «Participantes (12)» entra en un renglón
  pestana: {
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  pestanaActiva: { borderBottomColor: colores.primario },
  textoPestana: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.textoSuave },
  textoPestanaActiva: { color: colores.primario },
  encabezado: { gap: 12 },
  pie: { gap: 12, marginTop: 12 },
  fila: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colores.borde, gap: 8 },
  // Una sola línea por participante: avatar y nombre a la izquierda; estrellas o Remover (CU31) a la derecha
  persona: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  usuario: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  textoParticipante: { flex: 1, minWidth: 0 },
  rolParticipante: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 13, color: colores.primarioOscuro },
  puntoPartidaParticipante: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  nombreParticipante: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  vos: { fontWeight: '400', color: colores.textoSuave },
  avatarInvitado: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAvatarInvitado: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 18, color: colores.textoSuave },
  proximamente: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave, textAlign: 'center', marginTop: 6 },
  encabezadoMenu: { marginTop: 4, marginBottom: 4 },
  negrita: { fontWeight: '700' },
  tituloSeccionUnica: {
    fontFamily: fuentes.texto,
    fontWeight: '700',
    fontSize: 15,
    color: colores.texto,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
    marginTop: 4,
  },
  texto: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  aviso: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, overflow: 'hidden' },
  avisoConBoton: { gap: 12 },
  avisosDeCreacion: { gap: 12, marginBottom: 16 },
  avisoDeIncorporacion: { marginBottom: 16 },
  textoAviso: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
  avisoInfo: {
    backgroundColor: colores.primarioClaro,
    borderRadius: 14,
    padding: 14,
    overflow: 'hidden',
    fontFamily: fuentes.texto,
    fontSize: 14,
    lineHeight: 20,
    color: colores.primarioOscuro,
  },
});

/** El día va al principio de la línea: "Sábado 14 de noviembre" (textTransform 'capitalize' pondría mayúscula en cada palabra). */
function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
