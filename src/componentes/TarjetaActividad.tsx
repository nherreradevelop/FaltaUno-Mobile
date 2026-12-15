import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ActividadEncontrada } from '../api/tipos';
import { formatearCuposLibres, formatearFechaHoraCorta, formatearValoracionCorta, textoDeCuantosFaltan } from '../comun/formato';
import { ETIQUETA_NIVEL } from '../comun/mensajesExplorar';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { IconoDeporte } from './IconoDeporte';

/** Desde cuántos lugares libres el "Faltan" se pinta fuerte (1 o 2, como en el detalle). */
const LUGARES_PARA_URGENCIA = 2;

/**
 * CU08: una actividad de la búsqueda (mockup M02, con mis recomendaciones).
 * Toda la tarjeta lleva al detalle (CU09); «Ver actividad» es el mismo gesto, con la acción a la vista.
 * memo: la lista puede ser larga y al agregar una página no hace falta volver a dibujar las tarjetas que ya estaban.
 */
export const TarjetaActividad = memo(function TarjetaActividad({ actividad }: { actividad: ActividadEncontrada }) {
  const { cuposLibres, cupoMaximo, cuposOcupados } = actividad;
  const ocupados = cuposOcupados;
  const urgente = cuposLibres > 0 && cuposLibres <= LUGARES_PARA_URGENCIA;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${actividad.nombre}. ${formatearCuposLibres(cuposLibres)}. Ver actividad`}
      onPress={() => router.push(`/actividades/${actividad.id}`)}
      style={({ pressed }) => [estilos.tarjeta, pressed ? estilos.tarjetaPresionada : null]}
    >
      <View style={estilos.cabecera}>
        <View style={estilos.deporte}>
          <IconoDeporte clave={actividad.deporte.icono} tamano={18} />
          <Text style={estilos.textoDeporte}>{actividad.deporte.nombre}</Text>
        </View>
        {cuposLibres > 0 ? (
          <Text style={[estilos.faltan, urgente ? estilos.faltanUrgente : null]}>{textoDeCuantosFaltan(cuposLibres)}</Text>
        ) : null}
      </View>

      <Text style={estilos.nombre}>{actividad.nombre}</Text>

      <View style={estilos.lugar}>
        <Text style={estilos.textoSuave}>{formatearFechaHoraCorta(actividad.fechaHoraInicio)}</Text>
        <Text style={estilos.textoSuave}> · </Text>
        <MaterialCommunityIcons name="map-marker-outline" size={14} color={colores.textoSuave} />
        <Text style={estilos.textoSuave}>{actividad.departamento}</Text>
      </View>

      <View style={estilos.etiquetas}>
        <Text style={estilos.dato}>{ETIQUETA_NIVEL[actividad.nivel]}</Text>
        {actividad.esOrganizador ? <Text style={[estilos.etiqueta, estilos.organizadorEtiqueta]}>Organizada por vos</Text> : null}
        {actividad.requiereVehiculo ? <Text style={estilos.etiqueta}>Buscando traslado</Text> : null}
        {actividad.tieneVehiculo ? (
          <Text
            style={estilos.etiqueta}
            accessibilityLabel="Con locomoción. El organizador indicó que tiene vehículo; no garantiza asientos disponibles."
          >
            Con locomoción
          </Text>
        ) : null}
      </View>

      <View style={estilos.lugares} accessibilityLabel={`${ocupados} de ${cupoMaximo} lugares ocupados`}>
        <View style={estilos.puntos} accessible={false} importantForAccessibility="no-hide-descendants">
          {Array.from({ length: cupoMaximo }, (_, indice) => (
            <View key={indice} style={indice < ocupados ? estilos.punto : [estilos.punto, estilos.puntoLibre]} />
          ))}
        </View>
        <Text style={estilos.textoSuave}>
          {ocupados} de {cupoMaximo} van
        </Text>
      </View>

      <View style={estilos.pie}>
        {actividad.organizador ? (
          <View style={estilos.organizador}>
            <Avatar nombre={actividad.organizador.nombre} fotoUrl={null} tamano={32} />
            <Text style={estilos.nombreOrganizador}>{actividad.organizador.nombre}</Text>
            {actividad.organizador.valoracionPromedio !== null ? (
              <Text style={estilos.textoSuave}>★ {formatearValoracionCorta(actividad.organizador.valoracionPromedio)}</Text>
            ) : null}
          </View>
        ) : (
          <View />
        )}
        <View style={estilos.verActividad}>
          <Text style={estilos.textoVerActividad}>Ver actividad</Text>
        </View>
      </View>
    </Pressable>
  );
});

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    gap: 12,
  },
  tarjetaPresionada: { borderColor: colores.primario },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  deporte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colores.primarioClaro,
  },
  textoDeporte: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.primarioOscuro },
  faltan: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colores.acentoSuave,
    color: colores.acentoTexto,
    fontFamily: fuentes.texto,
    fontWeight: '700',
    fontSize: 14,
  },
  faltanUrgente: { backgroundColor: colores.acento, color: colores.sobreAcento },
  nombre: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  lugar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 15, color: colores.textoSuave },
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
  organizadorEtiqueta: { backgroundColor: colores.acentoSuave, color: colores.acentoTexto },
  dato: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colores.fondo,
    color: colores.texto,
    fontFamily: fuentes.texto,
    fontWeight: '600',
    fontSize: 14,
  },
  lugares: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  puntos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  punto: { width: 14, height: 14, borderRadius: 7, backgroundColor: colores.texto },
  puntoLibre: { borderWidth: 2, borderStyle: 'dashed', borderColor: colores.acento, backgroundColor: 'transparent' },
  pie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  organizador: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  nombreOrganizador: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  verActividad: {
    height: 40,
    paddingHorizontal: 22,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  textoVerActividad: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.sobrePrimario },
});
