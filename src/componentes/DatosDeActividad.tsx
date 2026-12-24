import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import type { Deporte } from '../api/tipos';
import { formatearFechaHoraCorta } from '../comun/formato';
import { colores, fuentes } from '../comun/tema';
import { EtiquetaFaltan } from './CuposDeActividad';
import { IconoDeporte } from './IconoDeporte';

interface PropsCabecera {
  deporte: Deporte;
  /** null: no se muestra cuántos faltan (la actividad ya empezó y no admite incorporaciones). */
  cuposLibres: number | null;
}

/** Primera fila de las tarjetas de actividad, igual en Explorar (CU08) y en Mis actividades (CU14). */
export function CabeceraDeTarjeta({ deporte, cuposLibres }: PropsCabecera) {
  return (
    <View style={estilos.cabecera}>
      <View style={estilos.deporte}>
        <IconoDeporte clave={deporte.icono} tamano={18} />
        <Text style={estilos.textoDeporte} numberOfLines={1}>
          {deporte.nombre}
        </Text>
      </View>
      {cuposLibres !== null ? <EtiquetaFaltan cuposLibres={cuposLibres} /> : null}
    </View>
  );
}

/** Cuándo empieza y en qué departamento. */
export function FechaYLugar({ fechaHoraInicio, departamento }: { fechaHoraInicio: string; departamento: string }) {
  return (
    <View style={estilos.lugar}>
      <Text style={estilos.textoSuave}>{formatearFechaHoraCorta(fechaHoraInicio)}</Text>
      <Text style={estilos.textoSuave}> · </Text>
      <MaterialCommunityIcons name="map-marker-outline" size={14} color={colores.textoSuave} />
      <Text style={estilos.textoSuave}>{departamento}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  deporte: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colores.primarioClaro,
  },
  textoDeporte: { flexShrink: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.primarioOscuro },
  lugar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 15, color: colores.textoSuave },
});
