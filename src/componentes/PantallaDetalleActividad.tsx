import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { obtenerDetalleDeActividad, obtenerParticipantes } from '../api/actividades';
import type { DetalleActividad, NivelActividad, ParticipanteDeActividad } from '../api/tipos';
import type { MiValoracion } from '../api/valoraciones';
import { formatearCuantoFalta, formatearFechaHora, formatearHora, formatearMonto, textoDeCuantosFaltan } from '../comun/formato';
import { MENSAJE_SALIDA } from '../comun/salida';
import { AccesosDeActividad } from '../finanzas/AccesosDeActividad';
import { SalirDeActividad } from '../finanzas/SalirDeActividad';
import { useFinanzas } from '../hooks/useFinanzas';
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
  type ErrorDeActividad,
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
import { ResumenDeValoraciones, useMisValoraciones, type EstadoMisValoraciones } from './ValoracionesDeActividad';
import { useSesion } from '../sesion/SesionContexto';
import { MapaDelRecorrido } from './MapaDelRecorrido';
import { TarjetaDePronostico } from './TarjetaDePronostico';

/** Datos con los que CU10 abre esta pantalla al terminar el alta. */
export interface ActividadRecienCreada {
  destinoProvisional: boolean;
}

type EstadoPantalla = { tipo: 'cargando' } | { tipo: 'listo'; actividad: DetalleActividad } | ErrorDeActividad;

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
  // CU09 A1: una sola llamada para la lista y los puntos de partida del mapa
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
  // CU34: una sola consulta para el saldo del acceso a Gastos y para la salida
  const tieneGastos = actividad?.opciones.includes('verGastos') ?? false;
  const tieneChat = actividad?.opciones.includes('verChat') ?? false;
  const { finanzas } = useFinanzas(actividadId, tieneGastos);
  const [saliendo, setSaliendo] = useState(false);
  const listaRef = useRef<FlatList<FilaDeParticipantes>>(null);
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

  /** CU12 paso 11: ya no participa; el detalle se recarga y se puede volver a unir si hay lugar. */
  function alSalir() {
    setSaliendo(false);
    setAviso({ tipo: 'exito', mensaje: MENSAJE_SALIDA });
    listaRef.current?.scrollToOffset({ offset: 0, animated: false }); // el aviso va arriba
    recargar();
    recargarParticipantes();
  }

  function abrirGastos() {
    if (!actividad) return;
    router.push({
      pathname: '/actividades/[id]/gastos',
      params: { id: actividad.id, nombre: actividad.nombre, conChat: tieneChat ? '1' : '0' },
    });
  }

  function abrirChat() {
    if (!actividad) return;
    router.push({ pathname: '/actividades/[id]/chat', params: { id: actividad.id, nombre: actividad.nombre } });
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

      {/* FlatList: la ficha y el mapa van en el encabezado; los participantes son la lista, que puede ser larga */}
      <FlatList
        ref={listaRef}
        data={filasDeParticipantes(participantes.lista)}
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
          return <FilaDeInvitado nombre={item.nombre} invitadoPor={item.invitadoPor} />;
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
              accesos={
                <AccesosDeActividad
                  finanzas={finanzas}
                  tieneGastos={tieneGastos}
                  tieneChat={tieneChat}
                  alAbrirGastos={abrirGastos}
                  alAbrirChat={abrirChat}
                />
              }
            />
            {valoraciones ? <ResumenDeValoraciones valoraciones={valoraciones} aviso={avisoDeValoracion} /> : null}
          </>
        }
        ListFooterComponent={
          actividad ? (
            <PieDelDetalle actividad={actividad} participantes={participantes} alPedirSalir={() => setSaliendo(true)} />
          ) : undefined
        }
      />

      {actividad ? <BarraDeAccionPrincipal actividad={actividad} /> : null}
      {saliendo && actividad && finanzas ? (
        <SalirDeActividad
          actividadId={actividadId}
          nombreDeActividad={actividad.nombre}
          opciones={finanzas.opciones}
          alSalir={alSalir}
          alIrAGastos={() => {
            setSaliendo(false);
            abrirGastos();
          }}
          alCerrar={() => setSaliendo(false)}
        />
      ) : null}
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
          {/* Pendiente: CU17, CU29, CU32 y CU13 */}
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
  /** Gastos y Chat, para quien participa. */
  accesos: ReactNode;
}

/** Orden: qué es, los accesos más usados, cuándo y dónde, pronóstico y quiénes van (la lista sigue debajo). */
function DetalleDeLaActividad({ actividad, participantes, accesos }: PropsDetalle) {
  const etiquetaRol = ETIQUETA_ROL[actividad.miRol];
  // Memo: el mapa vuelve a encuadrar solo cuando cambia la lista, no en cada render
  const puntosDePartida = useMemo(() => puntosDePartidaEnMapa(participantes.lista), [participantes.lista]);

  return (
    <View style={estilos.encabezado}>
      <View style={estilos.cabecera}>
        <View style={estilos.etiquetas}>
          {/* CU09 RN4: estado de la actividad */}
          <Text style={[estilos.etiqueta, estiloDeEstado(actividad.estado)]}>{ETIQUETA_ESTADO[actividad.estado]}</Text>
          <View style={[estilos.etiquetaNeutra, estilos.etiquetaDeporte]}>
            <IconoDeporte clave={actividad.deporte.icono} tamano={16} />
            <Text style={estilos.textoEtiquetaDeporte}>{actividad.deporte.nombre}</Text>
          </View>
          <Text style={[estilos.etiqueta, estilos.etiquetaNeutra]}>{ETIQUETA_NIVEL[actividad.nivel]}</Text>
          {/* CU09 FP paso 3: relación del usuario con la actividad */}
          {etiquetaRol ? <Text style={[estilos.etiqueta, estilos.etiquetaRol]}>✓ {etiquetaRol}</Text> : null}
        </View>
        <Text style={estilos.titulo}>{actividad.nombre}</Text>
        {/* Si el organizador es el propio usuario, ya lo dice la etiqueta "Sos el organizador" */}
        {actividad.miRol !== 'organizador' ? <Organizador organizador={actividad.organizador} /> : null}
        <AvisoDeEstado actividad={actividad} />
      </View>

      {accesos}

      {actividad.descripcion ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.texto}>{actividad.descripcion}</Text>
        </View>
      ) : null}

      {/* CU09 A2: cuándo, salida, destino y mapa juntos */}
      {actividad.opciones.includes('verMapa') ? (
        <MapaDelRecorrido origen={actividad.origen} destino={actividad.destino} puntosDePartida={puntosDePartida}>
          <Cuando actividad={actividad} />
        </MapaDelRecorrido>
      ) : (
        <View style={estilos.tarjeta}>
          <Cuando actividad={actividad} />
        </View>
      )}

      <Pronostico actividad={actividad} />

      {/* CU09 A1: la lista de participantes sigue debajo de este encabezado */}
      <LugaresDeLaActividad actividad={actividad} />
    </View>
  );
}

/** Fecha, cuánto falta y cuánto sale el traslado. */
function Cuando({ actividad }: { actividad: DetalleActividad }) {
  return (
    <View style={estilos.cuando}>
      <Ionicons name="calendar-outline" size={20} color={colores.primario} />
      <View style={estilos.textoParticipante}>
        <Text style={estilos.datoValor}>{conMayuscula(formatearFechaHora(actividad.fechaHoraInicio))}</Text>
        <Text style={estilos.textoSuave}>{formatearCuantoFalta(actividad.fechaHoraInicio)}</Text>
        {actividad.costoEstimadoCentesimos !== null ? (
          <Text style={estilos.textoSuave}>Traslado estimado: {formatearMonto(actividad.costoEstimadoCentesimos)}</Text>
        ) : null}
      </View>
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
    <View style={estilos.lugares}>
      <View style={estilos.lugaresCabecera}>
        <Text style={estilos.tituloSeccion} accessibilityRole="header">
          Van {cuposOcupados} de {cupoMaximo}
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
        <Text style={estilos.subtituloPronostico}>Pronóstico</Text>
        <Text style={estilos.texto}>
          Todavía no hay pronóstico para este día. Aparecerá <Text style={estilos.negrita}>una semana antes</Text> de la fecha de
          inicio.
        </Text>
      </View>
    );
  }
  if (pronostico.tarjeta) {
    return (
      <View style={[estilos.tarjeta, estilos.pronostico, estilos.pronosticoConTarjeta]}>
        <TarjetaDePronostico
          tarjeta={pronostico.tarjeta}
          horaActividad={formatearHora(actividad.fechaHoraInicio)}
          aptoPara={textoAptoPara(pronostico.nivelRecomendado)}
          actualizado={formatearFechaHora(pronostico.fechaGeneracion)}
        />
      </View>
    );
  }
  // Informes viejos: solo texto
  return (
    <View style={[estilos.tarjeta, estilos.pronostico]}>
      <Text style={estilos.subtituloPronostico}>Pronóstico</Text>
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

interface PropsPie {
  actividad: DetalleActividad;
  participantes: EstadoParticipantes;
  alPedirSalir: () => void;
}

/** Debajo de los participantes: la carga y "Ver más" (A1) y, para quien participa, salir (CU12). */
function PieDelDetalle({ actividad, participantes, alPedirSalir }: PropsPie) {
  return (
    <View style={estilos.pie}>
      {participantes.cargando ? <ActivityIndicator color={colores.primario} style={estilos.cargando} /> : null}
      {participantes.hayFalla ? (
        <AvisoDeError mensaje={MENSAJE_FALLA_PARTICIPANTES} reintentar={participantes.reintentar} />
      ) : null}
      {participantes.hayMas && !participantes.cargando && !participantes.hayFalla ? (
        <Boton texto="Ver más" variante="secundario" alPresionar={participantes.verMas} />
      ) : null}
      {actividad.opciones.includes('abandonar') ? (
        <Pressable accessibilityRole="button" onPress={alPedirSalir} style={estilos.salir}>
          <Text style={estilos.textoSalir}>Salir de la actividad</Text>
        </Pressable>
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
  lugares: { gap: 10, marginVertical: 8 },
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
  nombreOrganizador: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  datoValor: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  pronostico: { backgroundColor: colores.pronostico, borderColor: colores.pronostico, gap: 8 },
  pronosticoConTarjeta: { paddingVertical: 14, paddingHorizontal: 16 },
  subtituloPronostico: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  // Sobre el celeste solo va colores.texto: textoSuave y exito no llegan a 4.5:1 de forma segura
  textoSobrePronostico: { fontFamily: fuentes.texto, fontSize: 14, color: colores.texto },
  nivelSobrePronostico: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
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
  tituloSeccion: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 20, color: colores.texto },
  cuando: { flexDirection: 'row', gap: 12 },
  etiquetaDeporte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
  },
  textoEtiquetaDeporte: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.texto },
  salir: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  textoSalir: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.error },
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
