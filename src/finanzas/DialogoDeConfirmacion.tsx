import { StyleSheet, Text, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import { colores } from '../comun/tema';
import { comunes } from './estilos';

interface Props {
  titulo: string;
  /** Qué cambia o se pierde. */
  detalle: string;
  textoConfirmar: string;
  alConfirmar: () => void;
  alCancelar: () => void;
}

/** Contenido de la confirmación de una acción destructiva; va dentro del Modal de la pantalla. */
export function DialogoDeConfirmacion({ titulo, detalle, textoConfirmar, alConfirmar, alCancelar }: Props) {
  return (
    <View style={estilos.fondo}>
      <View style={estilos.tarjeta} accessibilityViewIsModal>
        <Text style={comunes.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={comunes.suave}>{detalle}</Text>
        <Boton texto={textoConfirmar} variante="peligro" alPresionar={alConfirmar} />
        <Boton texto="Cancelar" variante="secundario" alPresionar={alCancelar} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colores.velo },
  tarjeta: { gap: 12, padding: 20, borderRadius: 20, backgroundColor: colores.superficie },
});
