import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ConversacionChat } from '../api/mensajeria';
import { formatearHora } from '../comun/formato';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';
import { Boton } from './Boton';
import { AvatarDeConversacion } from './AvatarDeConversacion';
import { BotonRedondo } from './BotonRedondo';
import { NuevoMensaje } from './NuevoMensaje';
import { useConversaciones, useConversacion } from '../mensajeria/useMensajeria';
import {
  debeMostrarContador,
  fechaDeConversacion,
  filasDeMensajes,
  resumenDelMensaje,
  type FilaDeMensaje,
} from '../mensajeria/presentacion';

/** CU07 A1: las conversaciones, de a diez. */
export function PantallaMensajes() {
  const lista = useConversaciones();
  const [eligiendoAmigo, setEligiendoAmigo] = useState(false);
  const estaVacia = !lista.cargando && !lista.error && lista.conversaciones.length === 0;

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo} accessibilityRole="header">
          Mensajes
        </Text>
        <BotonRedondo
          icono="create-outline"
          variante="suave"
          etiqueta="Nuevo mensaje"
          alPresionar={() => setEligiendoAmigo(true)}
        />
      </View>
      {estaVacia ? (
        <SinMensajes alEscribir={() => setEligiendoAmigo(true)} />
      ) : (
        <FlatList
          data={lista.conversaciones}
          keyExtractor={(chat) => chat.id!}
          contentContainerStyle={estilos.contenidoLista}
          ListEmptyComponent={
            lista.cargando ? (
              <ActivityIndicator style={estilos.cargando} color={colores.primario} accessibilityLabel="Cargando conversaciones" />
            ) : undefined
          }
          renderItem={({ item }) => <FilaDeConversacion chat={item} />}
          ListFooterComponent={<PieDeConversaciones lista={lista} />}
        />
      )}
      {eligiendoAmigo ? <NuevoMensaje alCerrar={() => setEligiendoAmigo(false)} /> : null}
    </SafeAreaView>
  );
}

function FilaDeConversacion({ chat }: { chat: ConversacionChat }) {
  const { interlocutor, ultimoMensaje, sinLeer } = chat;
  const resumen = resumenDelMensaje(ultimoMensaje);
  const fecha = ultimoMensaje ? fechaDeConversacion(ultimoMensaje.enviadoEn) : '';
  return (
    <Pressable
      style={({ pressed }) => [estilos.fila, pressed ? estilos.filaPresionada : null]}
      accessibilityRole="link"
      accessibilityLabel={`${interlocutor.nombre}${sinLeer ? ', sin leer' : ''}. ${resumen}. ${fecha}`}
      onPress={() => router.push(`/mensajes/${chat.id}`)}
    >
      <AvatarDeConversacion interlocutor={interlocutor} tamano={48} />
      <View style={estilos.datos}>
        <View style={estilos.renglon}>
          <Text style={estilos.nombre} numberOfLines={1}>
            {interlocutor.nombre}
          </Text>
          <Text style={[estilos.fecha, sinLeer ? estilos.fechaSinLeer : null]}>{fecha}</Text>
        </View>
        <View style={estilos.renglon}>
          <Text style={[estilos.resumen, sinLeer ? estilos.resumenSinLeer : null]} numberOfLines={1}>
            {resumen}
          </Text>
          {sinLeer ? <View style={estilos.punto} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function PieDeConversaciones({ lista }: { lista: ReturnType<typeof useConversaciones> }) {
  return (
    <View style={estilos.pie}>
      {lista.error ? (
        <>
          <Text style={estilos.error} accessibilityRole="alert">
            {lista.error}
          </Text>
          <Boton texto="Reintentar" variante="secundario" alPresionar={lista.reintentar} />
        </>
      ) : null}
      {lista.hayMas ? (
        <Boton texto="Ver más conversaciones" variante="secundario" cargando={lista.cargando} alPresionar={lista.verMas} />
      ) : null}
      {lista.conversaciones.length > 0 ? (
        <Text style={estilos.retencion}>Conservamos los mensajes durante seis meses desde su envío.</Text>
      ) : null}
    </View>
  );
}

function SinMensajes({ alEscribir }: { alEscribir: () => void }) {
  return (
    <View style={estilos.sinMensajes}>
      <DibujoDeGlobos />
      <Text style={estilos.tituloVacio}>Todavía no tenés mensajes</Text>
      <Text style={estilos.textoVacio}>Escribile a un amigo o a alguien con quien compartas una actividad.</Text>
      <Boton texto="Escribirle a un amigo" alPresionar={alEscribir} />
    </View>
  );
}

/** Un globo escrito y otro punteado, como el "lugar vacío" de la marca. */
function DibujoDeGlobos() {
  return (
    <View style={estilos.dibujo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={estilos.globo}>
        <View style={estilos.globoPunto} />
        <View style={estilos.globoPunto} />
        <View style={estilos.globoPunto} />
      </View>
      <View style={estilos.globoVacio} />
    </View>
  );
}

export function PantallaConversacion() {
  const { id, usuarioId } = useLocalSearchParams<{ id?: string; usuarioId?: string }>();
  return <Conversacion key={id ?? usuarioId} id={id} usuarioId={usuarioId} />;
}

function Conversacion({ id, usuarioId }: { id?: string; usuarioId?: string }) {
  const chat = useConversacion(id, usuarioId);
  const seguro = useSafeAreaInsets();
  const [altoEntrada, setAltoEntrada] = useState(48);
  const [tecladoVisible, setTecladoVisible] = useState(false);
  const caracteres = Array.from(chat.texto).length;
  const maximo = chat.chat?.maxCaracteres ?? 2200;
  const mostrarContador = debeMostrarContador(caracteres, maximo);
  // Al revés: la FlatList está invertida para arrancar en el último mensaje
  const filas = useMemo(() => filasDeMensajes(chat.mensajes).reverse(), [chat.mensajes]);
  const envioInactivo = chat.enviando || !chat.chat || !chat.texto.trim() || caracteres > maximo;

  useEffect(() => {
    const mostrar = Keyboard.addListener('keyboardDidShow', (evento) =>
      setTecladoVisible(evento.endCoordinates.height > seguro.bottom),
    );
    const ocultar = Keyboard.addListener('keyboardDidHide', () => setTecladoVisible(false));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, [seguro.bottom]);

  useEffect(() => {
    if (!chat.texto) setAltoEntrada(48);
  }, [chat.texto]);
  const activo = useRef(false);
  const visibles = useRef<number[]>([]);
  const marcar = useRef(chat.marcarVisible);
  marcar.current = chat.marcarVisible;
  const confirmar = useCallback(() => {
    if (activo.current && AppState.currentState === 'active' && visibles.current.length)
      void marcar.current(Math.max(...visibles.current));
  }, []);
  useFocusEffect(
    useCallback(() => {
      activo.current = true;
      confirmar();
      return () => {
        activo.current = false;
      };
    }, [confirmar]),
  );
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') confirmar();
    });
    return () => suscripcion.remove();
  }, [confirmar]);
  const alMostrar = useRef(({ viewableItems }: { viewableItems: { item: FilaDeMensaje }[] }) => {
    visibles.current = viewableItems.map((item) => item.item.mensaje.secuencia);
    confirmar();
  }).current;
  return (
    <KeyboardAvoidingView
      style={[estilos.conversacion, { paddingTop: seguro.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={estilos.cabecera}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a mensajes"
          onPress={() => router.replace('/mensajes')}
          style={estilos.volver}
        >
          <Ionicons name="arrow-back" size={24} color={colores.texto} />
        </Pressable>
        {chat.chat ? <Interlocutor interlocutor={chat.chat.interlocutor} /> : null}
      </View>
      <FlatList
        style={estilos.historial}
        contentContainerStyle={estilos.contenidoHistorial}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        inverted
        data={filas}
        keyExtractor={(fila) => fila.mensaje.id}
        onViewableItemsChanged={alMostrar}
        viewabilityConfig={{ itemVisiblePercentThreshold: 10 }}
        ListEmptyComponent={
          <Text style={[estilos.textoVacio, estilos.historialVacio]}>{textoDelHistorialVacio(chat.cargando, chat.chat)}</Text>
        }
        ListFooterComponent={
          chat.hayMas ? (
            <Boton
              texto="Ver mensajes anteriores"
              variante="secundario"
              cargando={chat.cargando}
              alPresionar={chat.verAnteriores}
            />
          ) : undefined
        }
        renderItem={({ item }) => <Mensaje fila={item} />}
      />
      {chat.error && (
        <View style={estilos.aviso}>
          <Text style={estilos.error} accessibilityRole="alert">
            {chat.error}
          </Text>
          <Boton texto="Reintentar carga" variante="secundario" alPresionar={chat.reintentar} />
        </View>
      )}
      {chat.falloDeEnvio ? (
        <View style={estilos.fallo} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={20} color={colores.error} />
          <Text style={estilos.textoFallo}>{chat.falloDeEnvio.mensaje}</Text>
          {chat.falloDeEnvio.sePuedeReintentar ? (
            <Pressable accessibilityRole="button" onPress={() => void chat.enviar()} style={estilos.reintentar}>
              <Text style={estilos.textoReintentar}>Reintentar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {chat.chat?.soloLectura ? (
        <View style={[estilos.soloLectura, { paddingBottom: Math.max(seguro.bottom, 12) }]}>
          <Ionicons name="lock-closed-outline" size={20} color={colores.textoSuave} />
          <Text style={estilos.textoSoloLectura}>Esta conversación es de solo lectura porque la cuenta fue cerrada.</Text>
        </View>
      ) : (
        <View style={[estilos.compositor, { paddingBottom: tecladoVisible ? 8 : Math.max(seguro.bottom, 12) }]}>
          <View style={estilos.barraEntrada}>
            <TextInput
              accessibilityLabel="Mensaje"
              accessibilityHint={`Hasta ${maximo} caracteres`}
              placeholder="Escribí tu mensaje"
              placeholderTextColor={colores.textoSuave}
              multiline
              scrollEnabled={altoEntrada >= 128}
              style={[estilos.entrada, { height: altoEntrada }, caracteres > maximo && estilos.entradaExcedida]}
              value={chat.texto}
              onChangeText={chat.setTexto}
              onContentSizeChange={({ nativeEvent }) =>
                setAltoEntrada(Math.min(128, Math.max(48, nativeEvent.contentSize.height)))
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={chat.enviando ? 'Enviando mensaje' : 'Enviar mensaje'}
              accessibilityState={{ disabled: envioInactivo, busy: chat.enviando }}
              disabled={envioInactivo}
              onPress={() => void chat.enviar()}
              style={({ pressed }) => [
                estilos.enviar,
                pressed && estilos.enviarPresionado,
                envioInactivo && estilos.enviarInactivo,
              ]}
            >
              {chat.enviando ? (
                <ActivityIndicator color={colores.sobrePrimario} />
              ) : (
                <Ionicons name="paper-plane-outline" size={22} color={colores.sobrePrimario} />
              )}
            </Pressable>
          </View>
          {mostrarContador ? (
            <Text style={[estilos.contador, caracteres > maximo ? estilos.error : null]}>
              {caracteres} / {maximo}
            </Text>
          ) : null}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function textoDelHistorialVacio(cargando: boolean, chat: ConversacionChat | null): string {
  if (cargando) return 'Cargando mensajes…';
  if (chat === null) return '';
  return chat.soloLectura ? 'No hay mensajes en el historial.' : 'Escribí para iniciar la conversación.';
}

/** El nombre y la foto llevan al perfil del otro usuario, salvo que haya cerrado su cuenta. */
function Interlocutor({ interlocutor }: { interlocutor: ConversacionChat['interlocutor'] }) {
  const { id, nombre } = interlocutor;
  if (id === null) {
    return (
      <View style={estilos.persona}>
        <AvatarDeConversacion interlocutor={interlocutor} tamano={42} />
        <Text style={[estilos.nombreConversacion, estilos.datos]} accessibilityRole="header" numberOfLines={2}>
          {nombre}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      style={estilos.persona}
      accessibilityRole="link"
      accessibilityLabel={`${nombre}. Ver perfil`}
      onPress={() => router.push(`/mensajes/perfil/${id}`)}
    >
      <AvatarDeConversacion interlocutor={interlocutor} tamano={42} />
      <View style={estilos.datos}>
        <Text style={estilos.nombreConversacion} numberOfLines={2}>
          {nombre}
        </Text>
        <Text style={estilos.subtituloConversacion}>Ver perfil</Text>
      </View>
    </Pressable>
  );
}

function Mensaje({ fila }: { fila: FilaDeMensaje }) {
  const { mensaje, separador, cierraTanda } = fila;
  const { esPropio } = mensaje;
  const puntaDeLaBurbuja = esPropio ? estilos.puntaPropia : estilos.puntaAjena;
  return (
    <View>
      {separador !== null ? <Text style={estilos.dia}>{separador}</Text> : null}
      <View style={[estilos.mensaje, esPropio ? estilos.mensajePropio : null, cierraTanda ? estilos.cierraTanda : null]}>
        <View style={[estilos.burbuja, esPropio ? estilos.burbujaPropia : null, cierraTanda ? puntaDeLaBurbuja : null]}>
          <Text style={estilos.textoMensaje}>{mensaje.contenido}</Text>
        </View>
        {cierraTanda ? <Text style={estilos.horaMensaje}>{formatearHora(mensaje.enviadoEn)}</Text> : null}
      </View>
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
    paddingBottom: 8,
  },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 26, color: colores.texto },
  contenidoLista: { paddingBottom: 16 },
  cargando: { marginVertical: 24 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 76,
    marginHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  filaPresionada: { backgroundColor: colores.superficieSutil },
  datos: { flex: 1, minWidth: 0, gap: 3 },
  renglon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: { flex: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  fecha: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  resumen: { flex: 1, fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  // Sin leer: punto, negrita y color; el color no es la única señal
  fechaSinLeer: { fontWeight: '700', color: colores.primario },
  resumenSinLeer: { fontWeight: '700', color: colores.texto },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: colores.primario },
  pie: { gap: 8, paddingVertical: 16, paddingHorizontal: 20 },
  retencion: { fontFamily: fuentes.texto, fontSize: 13, lineHeight: 19, color: colores.textoSuave, textAlign: 'center' },
  sinMensajes: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
  tituloVacio: { marginTop: 8, fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  textoVacio: {
    maxWidth: 300,
    marginBottom: 8,
    fontFamily: fuentes.texto,
    fontSize: 15,
    lineHeight: 22,
    color: colores.textoSuave,
    textAlign: 'center',
  },
  dibujo: { width: 132, height: 76 },
  globo: {
    width: 82,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    backgroundColor: colores.primarioClaro,
  },
  globoPunto: { width: 9, height: 9, borderRadius: 5, backgroundColor: colores.primario },
  globoVacio: {
    position: 'absolute',
    right: 4,
    bottom: 2,
    width: 72,
    height: 40,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colores.acento,
    borderRadius: 14,
    backgroundColor: colores.superficie,
  },
  conversacion: { flex: 1, backgroundColor: colores.fondo },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 16,
    paddingVertical: 8,
    backgroundColor: colores.superficie,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  volver: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  persona: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  nombreConversacion: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 19, color: colores.texto },
  subtituloConversacion: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  historial: { flex: 1 },
  contenidoHistorial: { paddingHorizontal: 16, paddingVertical: 12 },
  historialVacio: { alignSelf: 'center', paddingVertical: 32 },
  dia: {
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colores.superficieSutil,
    color: colores.texto,
    fontFamily: fuentes.texto,
    fontWeight: '600',
    fontSize: 13,
  },
  mensaje: { alignSelf: 'flex-start', alignItems: 'flex-start', maxWidth: '78%', gap: 4, marginBottom: 4 },
  mensajePropio: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  cierraTanda: { marginBottom: 12 },
  burbuja: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 18,
    backgroundColor: colores.superficie,
  },
  burbujaPropia: { borderColor: colores.primarioClaro, backgroundColor: colores.primarioClaro },
  puntaAjena: { borderBottomLeftRadius: 4 },
  puntaPropia: { borderBottomRightRadius: 4 },
  textoMensaje: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  horaMensaje: { paddingHorizontal: 4, fontFamily: fuentes.texto, fontSize: 12, color: colores.textoSuave },
  fallo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colores.errorFondo,
  },
  textoFallo: { flex: 1, fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, lineHeight: 20, color: colores.error },
  reintentar: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colores.error,
    borderRadius: 22,
  },
  textoReintentar: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.error },
  soloLectura: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  textoSoloLectura: { flex: 1, fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.textoSuave },
  compositor: {
    gap: 4,
    paddingTop: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  barraEntrada: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  enviar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  enviarPresionado: { backgroundColor: colores.primarioOscuro },
  enviarInactivo: { opacity: OPACIDAD_DESHABILITADO },
  contador: { paddingRight: 60, fontFamily: fuentes.texto, fontSize: 12, color: colores.textoSuave, textAlign: 'right' },
  aviso: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  entrada: {
    flex: 1,
    fontFamily: fuentes.texto,
    fontSize: 16,
    lineHeight: 22,
    color: colores.texto,
    backgroundColor: colores.fondo,
    borderColor: colores.borde,
    borderWidth: 1,
    borderRadius: 24,
    minHeight: 48,
    maxHeight: 128,
    paddingHorizontal: 16,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  entradaExcedida: { borderColor: colores.error },
  error: { color: colores.error, fontFamily: fuentes.texto },
});
