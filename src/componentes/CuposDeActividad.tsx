import { StyleSheet, Text, View } from 'react-native';
import { textoDeCuantosFaltan } from '../comun/formato';
import { colores, fuentes } from '../comun/tema';

/** Desde cuántos lugares libres el "Faltan" se pinta fuerte (1 o 2, como en el detalle). */
const LUGARES_PARA_URGENCIA = 2;

interface PropsCupos {
  cupoMaximo: number;
  cuposOcupados: number;
}

/** CU08: etiqueta "Faltan N" de las tarjetas (no se muestra si la actividad está completa). */
export function EtiquetaFaltan({ cuposLibres }: { cuposLibres: number }) {
  if (cuposLibres <= 0) return null;
  const urgente = cuposLibres <= LUGARES_PARA_URGENCIA;
  return <Text style={[estilos.faltan, urgente ? estilos.faltanUrgente : null]}>{textoDeCuantosFaltan(cuposLibres)}</Text>;
}

/** CU08: un punto por lugar (lleno = ocupado, punteado = libre) y "X de Y van", igual en Explorar y en Mis actividades. */
export function LugaresDeActividad({ cupoMaximo, cuposOcupados }: PropsCupos) {
  return (
    <View style={estilos.lugares} accessibilityLabel={`${cuposOcupados} de ${cupoMaximo} lugares ocupados`}>
      <View style={estilos.puntos} accessible={false} importantForAccessibility="no-hide-descendants">
        {Array.from({ length: cupoMaximo }, (_, indice) => (
          <View key={indice} style={indice < cuposOcupados ? estilos.punto : [estilos.punto, estilos.puntoLibre]} />
        ))}
      </View>
      <Text style={estilos.textoSuave}>
        {cuposOcupados} de {cupoMaximo} van
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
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
  lugares: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  puntos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  punto: { width: 14, height: 14, borderRadius: 7, backgroundColor: colores.texto },
  puntoLibre: { borderWidth: 2, borderStyle: 'dashed', borderColor: colores.acento, backgroundColor: 'transparent' },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 15, color: colores.textoSuave },
});
