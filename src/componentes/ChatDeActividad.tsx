import { router } from 'expo-router';
import { useRef } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MensajeDeActividad } from '../api/chatActividad';
import { textoDeSaldo } from '../comun/finanzas';
import { formatearFechaHora } from '../comun/formato';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';
import { EncabezadoDeSeccion } from '../finanzas/EncabezadoDeSeccion';
import { useFinanzas } from '../hooks/useFinanzas';
import { useChatActividad } from '../mensajeria/useChatActividad';
import { Boton } from './Boton';

interface PropsChatDeActividad {
  actividadId: string;
  /** Se muestra hasta que carga el chat, que trae el nombre actual. */
  nombreDeActividad: string;
}

/** CU16: el acceso del detalle abre una lista virtualizada con el compositor sobre el teclado. */
export function ChatDeActividad({ actividadId, nombreDeActividad }: PropsChatDeActividad) {
  const chat = useChatActividad(actividadId);
  const { finanzas } = useFinanzas(actividadId, true);
  const lista = useRef<FlatList<MensajeDeActividad>>(null);
  const seguirFinal = useRef(true);
  const maximo = chat.chat?.maxCaracteres ?? 0;
  const caracteres = Array.from(chat.texto).length;
  const envioInactivo = !chat.chat || chat.enviando || !chat.texto.trim() || caracteres > maximo;

  function irAGastos() {
    router.replace({
      pathname: '/actividades/[id]/gastos',
      params: { id: actividadId, nombre: chat.chat?.nombre ?? nombreDeActividad, conChat: '1' },
    });
  }

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView style={estilos.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <EncabezadoDeSeccion
          titulo="Chat"
          nombreDeActividad={chat.chat?.nombre ?? nombreDeActividad}
          atajo={
            chat.sinAcceso
              ? null
              : {
                  texto: 'Gastos',
                  icono: 'wallet-outline',
                  dato: finanzas ? textoDeSaldo(finanzas) : undefined,
                  alPresionar: irAGastos,
                }
          }
        />
        <FlatList
          ref={lista}
          data={chat.mensajes}
          keyExtractor={(mensaje) => mensaje.id}
          contentContainerStyle={estilos.historial}
          keyboardShouldPersistTaps="handled"
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            seguirFinal.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 100;
          }}
          onContentSizeChange={() => {
            if (seguirFinal.current) lista.current?.scrollToEnd({ animated: false });
          }}
          ListHeaderComponent={
            chat.hayMas ? (
              <Boton
                texto="Ver mensajes anteriores"
                variante="secundario"
                cargando={chat.cargando}
                alPresionar={() => {
                  seguirFinal.current = false;
                  chat.verAnteriores();
                }}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <Text style={estilos.ayuda} accessibilityRole="text">
              {chat.cargando
                ? 'Cargando mensajes…'
                : chat.chat?.historialVencido
                  ? 'El período de conservación del historial terminó.'
                  : chat.chat
                    ? 'Todavía no hay mensajes en el chat de la actividad.'
                    : ''}
            </Text>
          }
          renderItem={({ item }) => (
            <View style={[estilos.mensaje, item.esPropio && estilos.propio]}>
              <Text style={estilos.autor}>{item.esPropio ? 'Vos' : (item.emisor?.nombre ?? 'Usuario eliminado')}</Text>
              <Text style={estilos.texto}>{item.contenido}</Text>
              <Text style={estilos.fecha}>{formatearFechaHora(item.enviadoEn)}</Text>
            </View>
          )}
        />
        {chat.error && (
          <View style={estilos.aviso} accessibilityRole="alert">
            <Text style={estilos.error}>{chat.error}</Text>
            {!chat.sinAcceso && (
              <Boton texto="Reintentar carga" variante="secundario" cargando={chat.cargando} alPresionar={chat.reintentar} />
            )}
          </View>
        )}
        {chat.chat?.soloLectura && <Text style={estilos.aviso}>El chat de la actividad está en modo solo lectura.</Text>}
        {!chat.sinAcceso && !chat.chat?.soloLectura && (
          <View style={estilos.compositor}>
            <Text style={estilos.etiqueta}>Mensaje al grupo</Text>
            <View style={[estilos.barraEntrada, maximo > 0 && caracteres > maximo && estilos.entradaInvalida]}>
              <TextInput
                accessibilityLabel="Mensaje al grupo"
                accessibilityHint={maximo > 0 ? `Hasta ${maximo} caracteres` : 'Cargando chat'}
                editable={chat.chat !== null && !chat.enviando}
                multiline
                placeholder="Escribí tu mensaje"
                placeholderTextColor={colores.textoSuave}
                value={chat.texto}
                onChangeText={chat.setTexto}
                style={estilos.entrada}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={chat.enviando ? 'Enviando mensaje' : 'Enviar mensaje'}
                accessibilityState={{ disabled: envioInactivo, busy: chat.enviando }}
                disabled={envioInactivo}
                onPress={() => {
                  seguirFinal.current = true;
                  void chat.enviar();
                }}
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
            <Text style={estilos.contador}>{maximo > 0 ? `${caracteres} / ${maximo}` : 'Cargando…'}</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  historial: { padding: 16, gap: 12, flexGrow: 1 },
  mensaje: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    padding: 12,
    gap: 5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  propio: { alignSelf: 'flex-end', backgroundColor: colores.primarioClaro },
  autor: { fontFamily: fuentes.texto, fontWeight: '700', color: colores.primario, fontSize: 14 },
  texto: { fontFamily: fuentes.texto, color: colores.texto, fontSize: 16 },
  fecha: { fontFamily: fuentes.texto, color: colores.textoSuave, fontSize: 12 },
  ayuda: { fontFamily: fuentes.texto, color: colores.textoSuave, fontSize: 13 },
  aviso: { padding: 12, gap: 8, color: colores.textoSuave },
  error: { fontFamily: fuentes.texto, color: colores.error, fontSize: 14 },
  compositor: { padding: 16, gap: 8, borderTopWidth: 1, borderColor: colores.borde, backgroundColor: colores.superficie },
  etiqueta: { fontFamily: fuentes.texto, fontWeight: '700', color: colores.texto },
  barraEntrada: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 24,
  },
  entrada: {
    flex: 1,
    minWidth: 0,
    fontFamily: fuentes.texto,
    fontSize: 16,
    color: colores.texto,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 48,
    maxHeight: 128,
    textAlignVertical: 'top',
  },
  entradaInvalida: { borderColor: colores.error },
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
  contador: { fontFamily: fuentes.texto, color: colores.textoSuave, fontSize: 13, textAlign: 'right' },
});
