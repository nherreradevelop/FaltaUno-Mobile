import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, TextInput, View } from 'react-native';
import { colores, fuentes } from '../comun/tema';

interface PropsBarra {
  texto: string;
  /** Nombre del campo: es el placeholder y la etiqueta accesible. */
  etiqueta: string;
  alCambiar: (texto: string) => void;
  /** Tecla "Buscar" del teclado. */
  alConfirmar?: () => void;
  conError?: boolean;
}

/** Barra de búsqueda en píldora, con la lupa a la izquierda. */
export function BarraDeBusqueda({ texto, etiqueta, alCambiar, alConfirmar, conError = false }: PropsBarra) {
  return (
    <View style={[estilos.barra, conError ? estilos.conError : null]}>
      <Ionicons name="search" size={18} color={colores.textoSuave} />
      <TextInput
        style={estilos.campo}
        value={texto}
        onChangeText={alCambiar}
        onSubmitEditing={alConfirmar}
        placeholder={etiqueta}
        placeholderTextColor={colores.textoSuave}
        accessibilityLabel={etiqueta}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 24,
    backgroundColor: colores.superficie,
  },
  conError: { borderColor: colores.error },
  campo: { flex: 1, minHeight: 46, fontFamily: fuentes.texto, fontSize: 16, color: colores.texto },
});
