import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BotonVolver } from '../componentes/TituloConVolver';
import type { Tono } from '../comun/finanzas';
import { colores } from '../comun/tema';
import { comunes, estiloDeTono } from './estilos';

interface Props {
  titulo: string;
  nombreDeActividad: string;
  /** Pasa directo a la otra sección (Gastos ↔ Chat); null si no corresponde. */
  atajo: {
    texto: string;
    icono: ComponentProps<typeof Ionicons>['name'];
    dato?: { texto: string; tono: Tono };
    alPresionar: () => void;
  } | null;
}

/** Encabezado de Gastos y de Chat: volver a la actividad y, a la derecha, el atajo a la otra sección. */
export function EncabezadoDeSeccion({ titulo, nombreDeActividad, atajo }: Props) {
  return (
    <View style={estilos.fila}>
      <BotonVolver etiqueta="Volver a la actividad" alVolver={() => router.back()} />
      <View style={comunes.flex}>
        <Text style={comunes.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={comunes.chico} numberOfLines={1}>
          {nombreDeActividad}
        </Text>
      </View>
      {atajo ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ir a ${atajo.texto}`}
          onPress={atajo.alPresionar}
          style={({ pressed }) => [estilos.atajo, pressed ? comunes.pildoraPresionada : null]}
        >
          <Ionicons name={atajo.icono} size={18} color={colores.primario} />
          <View>
            <Text style={comunes.textoPildora}>{atajo.texto}</Text>
            {atajo.dato ? <Text style={[estilos.dato, estiloDeTono(atajo.dato.tono)]}>{atajo.dato.texto}</Text> : null}
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  atajo: { ...StyleSheet.flatten(comunes.pildora), borderColor: colores.borde },
  dato: { ...StyleSheet.flatten(comunes.chico), fontSize: 12 },
});
