import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ActividadEncontrada } from '../api/tipos';
import { formatearCuposLibres, formatearValoracionCorta } from '../comun/formato';
import { ETIQUETA_NIVEL } from '../comun/mensajesExplorar';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { LugaresDeActividad } from './CuposDeActividad';
import { CabeceraDeTarjeta, FechaYLugar } from './DatosDeActividad';

/**
 * CU08: una actividad de la búsqueda (mockup M02, con mis recomendaciones).
 * Toda la tarjeta lleva al detalle (CU09); «Ver actividad» es el mismo gesto, con la acción a la vista.
 * memo: la lista puede ser larga y al agregar una página no hace falta volver a dibujar las tarjetas que ya estaban.
 */
export const TarjetaActividad = memo(function TarjetaActividad({ actividad }: { actividad: ActividadEncontrada }) {
  const { cuposLibres, cupoMaximo, cuposOcupados } = actividad;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${actividad.nombre}. ${formatearCuposLibres(cuposLibres)}. Ver actividad`}
      onPress={() => router.push(`/actividades/${actividad.id}`)}
      style={({ pressed }) => [estilos.tarjeta, pressed ? estilos.tarjetaPresionada : null]}
    >
      <CabeceraDeTarjeta deporte={actividad.deporte} cuposLibres={cuposLibres} />

      <Text style={estilos.nombre} numberOfLines={2}>
        {actividad.nombre}
      </Text>

      <FechaYLugar fechaHoraInicio={actividad.fechaHoraInicio} departamento={actividad.departamento} />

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

      <LugaresDeActividad cupoMaximo={cupoMaximo} cuposOcupados={cuposOcupados} />

      <View style={estilos.pie}>
        {actividad.organizador ? (
          <View style={estilos.organizador}>
            <Avatar nombre={actividad.organizador.nombre} fotoUrl={null} tamano={32} />
            <Text style={estilos.nombreOrganizador} numberOfLines={1}>
              {actividad.organizador.nombre}
            </Text>
            {actividad.organizador.valoracionPromedio !== null ? (
              <Text style={estilos.textoSuave}>★ {formatearValoracionCorta(actividad.organizador.valoracionPromedio)}</Text>
            ) : null}
          </View>
        ) : null}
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
  nombre: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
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
  // El botón va siempre debajo del organizador: al lado, cambiaba de lugar según el largo del nombre
  pie: {
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  organizador: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombreOrganizador: { flex: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  verActividad: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  textoVerActividad: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.sobrePrimario },
});
