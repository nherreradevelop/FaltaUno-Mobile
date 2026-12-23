import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { colores, fuentes, OPACIDAD_DESHABILITADO, sombraSuave } from '../comun/tema';
import { Boton } from './Boton';
import { Avatar } from './Avatar';
import { useConversaciones, useConversacion } from '../mensajeria/useMensajeria';
import type { MensajeChat } from '../api/mensajeria';

/** CU07 A1: FlatList pagina de a diez conversaciones. */
export function PantallaMensajes() {
  const lista = useConversaciones();
  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <Text style={estilos.titulo} accessibilityRole="header">
        Mensajes
      </Text>
      <FlatList
        data={lista.conversaciones}
        keyExtractor={(chat) => chat.id!}
        ListHeaderComponent={<Text style={estilos.ayuda}>Conservamos los mensajes durante seis meses desde su envío.</Text>}
        ListEmptyComponent={
          <Text style={estilos.texto}>
            {lista.cargando
              ? 'Cargando conversaciones…'
              : lista.error
                ? ''
                : 'No tenés conversaciones por ahora. Podés enviar un mensaje desde el perfil de otra persona.'}
          </Text>
        }
        renderItem={({ item: chat }) => (
          <Pressable
            style={estilos.fila}
            accessibilityRole="link"
            accessibilityLabel={`${chat.interlocutor.nombre}${chat.sinLeer ? ', sin leer' : ''}`}
            onPress={() => router.push(`/mensajes/${chat.id}`)}
          >
            <Avatar nombre={chat.interlocutor.nombre} fotoUrl={chat.interlocutor.fotoUrl} tamano={44} />
            <View style={estilos.resumen}>
              <Text style={estilos.nombre}>{chat.interlocutor.nombre}</Text>
              <Text style={estilos.texto} numberOfLines={1}>
                {chat.ultimoMensaje?.contenido}
              </Text>
              <Text style={estilos.ayuda}>{chat.ultimoMensaje && new Date(chat.ultimoMensaje.enviadoEn).toLocaleString()}</Text>
            </View>
            {chat.sinLeer && <Text style={estilos.indicador}>Sin leer</Text>}
          </Pressable>
        )}
        ListFooterComponent={
          <View style={estilos.pie}>
            {lista.error && (
              <>
                <Text style={estilos.error} accessibilityRole="alert">
                  {lista.error}
                </Text>
                <Boton texto="Reintentar" variante="secundario" alPresionar={lista.reintentar} />
              </>
            )}
            {lista.hayMas && (
              <Boton texto="Ver más conversaciones" variante="secundario" cargando={lista.cargando} alPresionar={lista.verMas} />
            )}
          </View>
        }
      />
    </SafeAreaView>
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
  const alMostrar = useRef(({ viewableItems }: { viewableItems: { item: MensajeChat }[] }) => {
    visibles.current = viewableItems.map((item) => item.item.secuencia);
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
        <Avatar
          nombre={chat.chat?.interlocutor.nombre ?? 'Conversación'}
          fotoUrl={chat.chat?.interlocutor.fotoUrl ?? null}
          tamano={42}
        />
        <View style={estilos.persona}>
          <Text style={estilos.nombreConversacion} accessibilityRole="header" numberOfLines={2}>
            {chat.chat?.interlocutor.nombre ?? 'Conversación'}
          </Text>
          <Text style={estilos.subtituloConversacion}>Conversación privada</Text>
        </View>
      </View>
      <FlatList
        style={estilos.historial}
        contentContainerStyle={estilos.contenidoHistorial}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        inverted
        data={[...chat.mensajes].reverse()}
        keyExtractor={(mensaje) => mensaje.id}
        onViewableItemsChanged={alMostrar}
        viewabilityConfig={{ itemVisiblePercentThreshold: 10 }}
        ListEmptyComponent={
          <Text style={estilos.texto}>
            {chat.cargando ? 'Cargando mensajes…' : chat.chat ? 'No hay mensajes en el historial.' : ''}
          </Text>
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
        renderItem={({ item: mensaje }) => (
          <View style={[estilos.burbuja, mensaje.esPropio && estilos.propia]}>
            <Text style={estilos.texto}>{mensaje.contenido}</Text>
            <Text style={estilos.horaMensaje}>{new Date(mensaje.enviadoEn).toLocaleString()}</Text>
          </View>
        )}
      />
      {chat.error && (
        <View style={estilos.aviso}>
          <Text style={estilos.error} accessibilityRole="alert">
            {chat.error}
          </Text>
          <Boton texto="Reintentar carga" variante="secundario" alPresionar={chat.reintentar} />
        </View>
      )}
      {chat.chat?.soloLectura ? (
        <View style={[estilos.aviso, { paddingBottom: Math.max(seguro.bottom, 12) }]}>
          <Text style={estilos.texto}>Esta conversación es de solo lectura porque la cuenta fue cerrada.</Text>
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
                <ActivityIndicator color={colores.sobreAcento} />
              ) : (
                <Ionicons name="send" size={22} color={colores.sobreAcento} />
              )}
            </Pressable>
          </View>
          <Text style={[estilos.contador, caracteres > maximo && estilos.error]}>
            {caracteres} / {maximo} caracteres
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, padding: 16, gap: 12, backgroundColor: colores.fondo },
  titulo: { fontFamily: fuentes.titulos, fontSize: 26, color: colores.texto },
  texto: { fontFamily: fuentes.texto, color: colores.texto, fontSize: 16 },
  ayuda: { fontFamily: fuentes.texto, color: colores.textoSuave, fontSize: 13, paddingVertical: 4 },
  nombre: { fontFamily: fuentes.texto, color: colores.texto, fontWeight: '700', fontSize: 16 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: colores.borde,
    minHeight: 72,
  },
  resumen: { flex: 1 },
  indicador: {
    backgroundColor: colores.primario,
    color: colores.sobrePrimario,
    padding: 6,
    borderRadius: 12,
    fontFamily: fuentes.texto,
  },
  pie: { gap: 8, paddingVertical: 8 },
  conversacion: { flex: 1, backgroundColor: colores.fondo },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colores.superficie,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  volver: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  persona: { flex: 1 },
  nombreConversacion: { fontFamily: fuentes.titulos, fontSize: 19, color: colores.texto },
  subtituloConversacion: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave, marginTop: 2 },
  historial: { flex: 1 },
  contenidoHistorial: { paddingHorizontal: 16, paddingVertical: 16 },
  horaMensaje: { fontFamily: fuentes.texto, fontSize: 11, color: colores.textoSuave, textAlign: 'right', marginTop: 4 },
  compositor: {
    paddingTop: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.fondo,
  },
  barraEntrada: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  enviar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.acento,
  },
  enviarPresionado: { backgroundColor: colores.acentoClaro },
  enviarInactivo: { opacity: OPACIDAD_DESHABILITADO },
  contador: {
    fontFamily: fuentes.texto,
    fontSize: 11,
    color: colores.textoSuave,
    textAlign: 'right',
    paddingRight: 60,
    marginTop: 4,
  },
  aviso: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  burbuja: {
    padding: 12,
    marginVertical: 4,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    backgroundColor: colores.superficie,
    alignSelf: 'flex-start',
    maxWidth: '85%',
    ...sombraSuave,
  },
  propia: {
    alignSelf: 'flex-end',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 4,
    backgroundColor: colores.primarioClaro,
  },
  entrada: {
    flex: 1,
    fontFamily: fuentes.texto,
    fontSize: 16,
    lineHeight: 22,
    color: colores.texto,
    backgroundColor: colores.superficie,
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
