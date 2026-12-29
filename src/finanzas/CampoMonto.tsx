import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colores, fuentes } from '../comun/tema';
import { comunes } from './estilos';

interface Props {
  etiqueta: string;
  valor: string;
  error?: string;
  /** Aclaración debajo del monto ("Te debe $ 600…"). */
  ayuda?: string;
  soloLectura?: boolean;
  /** Abre el teclado al mostrarse. */
  enfocar?: boolean;
  alCambiar: (valor: string) => void;
  alSalir?: () => void;
}

/** Monto grande, lo primero que se completa en un gasto o un pago. */
export function CampoMonto({ etiqueta, valor, error, ayuda, soloLectura = false, enfocar = false, alCambiar, alSalir }: Props) {
  return (
    <View style={estilos.contenedor}>
      <View style={[estilos.fila, error ? estilos.filaConError : null]}>
        <Text style={estilos.simbolo} accessible={false}>
          $
        </Text>
        <TextInput
          accessibilityLabel={etiqueta}
          style={estilos.monto}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colores.textoSuave}
          autoFocus={enfocar}
          editable={!soloLectura}
          value={valor}
          onChangeText={alCambiar}
          onBlur={alSalir}
        />
      </View>
      {error ? <Text style={[comunes.error, comunes.centrado]}>{error}</Text> : null}
      {!error && ayuda ? <Text style={[comunes.suave, comunes.centrado]}>{ayuda}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: 10 },
  fila: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: colores.primario,
  },
  filaConError: { borderBottomColor: colores.error },
  simbolo: { fontFamily: fuentes.titulos, fontWeight: '700', fontSize: 28, color: colores.textoSuave },
  monto: {
    flexShrink: 1,
    minWidth: 48,
    paddingVertical: 6,
    paddingHorizontal: 0,
    fontFamily: fuentes.titulos,
    fontWeight: '800',
    fontSize: 44,
    color: colores.texto,
  },
});
