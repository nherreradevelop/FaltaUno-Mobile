import Ionicons from '@expo/vector-icons/Ionicons';
import * as SelectorDeFotos from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ErrorApi } from '../api/cliente';
import { subirComprobante } from '../api/comprobantes';
import type { Comprobante } from '../api/gastos';
import { TAMANO_MAXIMO_COMPROBANTE, tamanoDeBase64 } from '../comun/comprobantes';
import { colores } from '../comun/tema';
import { comunes } from './estilos';
import { VisorDeComprobante } from './VisorDeComprobante';

/** base64: es lo único que en iOS sale siempre como JPG, aunque la foto original sea HEIC. */
const OPCIONES_DE_FOTO: SelectorDeFotos.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: true };

interface Props {
  actividadId: string;
  valor: Comprobante | null;
  obligatorio: boolean;
  deshabilitado: boolean;
  error?: string;
  alCambiar: (comprobante: Comprobante | null) => void;
  /** Mientras sube no se puede guardar el gasto. */
  alSubir: (estaSubiendo: boolean) => void;
}

/** CU23 paso 7 y CU26 paso 5: foto de la cámara o la galería. Se sube al elegirla, así al guardar solo falta el gasto. */
export function CampoComprobante({ actividadId, valor, obligatorio, deshabilitado, error, alCambiar, alSubir }: Props) {
  const [subiendo, setSubiendo] = useState(false);
  const [falla, setFalla] = useState('');
  const [viendo, setViendo] = useState(false);
  const mensaje = falla || error;

  function elegirOrigen() {
    Alert.alert('Agregar comprobante', undefined, [
      { text: 'Sacar una foto', onPress: () => void agregar(sacarFoto) },
      { text: 'Elegir de la galería', onPress: () => void agregar(elegirDeLaGaleria) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function agregar(obtenerFoto: () => Promise<string | null>) {
    setFalla('');
    try {
      const foto = await obtenerFoto();
      if (foto === null) return; // canceló
      if (tamanoDeBase64(foto) > TAMANO_MAXIMO_COMPROBANTE) {
        setFalla('La foto pesa más de 5 MB. Elegí una más liviana.');
        return;
      }
      setSubiendo(true);
      alSubir(true);
      alCambiar(await subirComprobante(actividadId, foto));
    } catch (fallo) {
      const esConocido = fallo instanceof ErrorApi || fallo instanceof SinPermisoDeCamara;
      setFalla(esConocido ? fallo.message : 'No pudimos agregar el comprobante. Probá de nuevo.');
    } finally {
      setSubiendo(false);
      alSubir(false);
    }
  }

  return (
    <View style={estilos.contenedor}>
      {valor && !subiendo ? (
        <View style={[estilos.caja, estilos.adjunto]}>
          <Ionicons name="attach" size={22} color={colores.primario} />
          <Text style={[comunes.subtitulo, comunes.flex]}>Comprobante adjunto</Text>
          <Enlace texto="Ver" alPresionar={() => setViendo(true)} />
          <Enlace texto="Cambiar" deshabilitado={deshabilitado} alPresionar={elegirOrigen} />
          {!obligatorio ? <Enlace texto="Quitar" deshabilitado={deshabilitado} alPresionar={() => alCambiar(null)} /> : null}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: deshabilitado || subiendo, busy: subiendo }}
          disabled={deshabilitado || subiendo}
          onPress={elegirOrigen}
          style={[estilos.caja, mensaje ? estilos.cajaConError : null]}
        >
          {subiendo ? (
            <ActivityIndicator color={colores.primario} />
          ) : (
            <Ionicons name="attach" size={22} color={colores.primario} />
          )}
          <View style={comunes.flex}>
            <Text style={comunes.subtitulo}>{subiendo ? 'Subiendo comprobante…' : 'Agregar comprobante'}</Text>
            <Text style={comunes.chico}>{obligatorio ? 'Lo pide quien organiza' : 'Opcional'}</Text>
          </View>
        </Pressable>
      )}
      {mensaje ? (
        <Text style={comunes.error} accessibilityRole="alert">
          {mensaje}
        </Text>
      ) : null}
      {viendo && valor ? (
        <VisorDeComprobante actividadId={actividadId} comprobante={valor} alCerrar={() => setViendo(false)} />
      ) : null}
    </View>
  );
}

class SinPermisoDeCamara extends Error {
  constructor() {
    super('Para sacar la foto, habilitá la cámara para FaltaUno en los ajustes del celular.');
  }
}

/** La foto en base64, o null si canceló. */
async function sacarFoto(): Promise<string | null> {
  const permiso = await SelectorDeFotos.requestCameraPermissionsAsync();
  if (!permiso.granted) throw new SinPermisoDeCamara();
  return fotoElegida(await SelectorDeFotos.launchCameraAsync(OPCIONES_DE_FOTO));
}

async function elegirDeLaGaleria(): Promise<string | null> {
  return fotoElegida(await SelectorDeFotos.launchImageLibraryAsync(OPCIONES_DE_FOTO));
}

function fotoElegida(resultado: SelectorDeFotos.ImagePickerResult): string | null {
  if (resultado.canceled) return null;
  const { base64 } = resultado.assets[0];
  if (!base64) throw new Error('El selector no devolvió la imagen');
  return base64;
}

function Enlace({
  texto,
  alPresionar,
  deshabilitado = false,
}: {
  texto: string;
  alPresionar: () => void;
  deshabilitado?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" disabled={deshabilitado} onPress={alPresionar} hitSlop={12}>
      <Text style={comunes.enlace}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: 6 },
  caja: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colores.textoSuave,
  },
  cajaConError: { borderColor: colores.error },
  adjunto: { borderStyle: 'solid', borderColor: colores.borde, flexWrap: 'wrap' },
});
