import { StyleSheet, Text, View } from 'react-native';
import { BotonRedondo } from '../componentes/BotonRedondo';
import { comunes } from './estilos';

/** Título de una hoja con la cruz para cerrarla. */
export function EncabezadoDeHoja({ titulo, alCerrar }: { titulo: string; alCerrar: () => void }) {
  return (
    <View style={estilos.fila}>
      <Text style={[comunes.titulo, comunes.flex]} accessibilityRole="header">
        {titulo}
      </Text>
      <BotonRedondo icono="close" etiqueta="Cerrar" alPresionar={alCerrar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8 },
});
