import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';

interface PropsBotonDeRenglon {
  texto: string;
  etiqueta: string;
  alPresionar: () => void;
  variante: 'primario' | 'secundario';
  cargando: boolean;
  deshabilitado: boolean;
}

/** Botón compacto para la acción de un renglón. El naranja queda para la acción principal de la pantalla. */
export function BotonDeRenglon({ texto, etiqueta, alPresionar, variante, cargando, deshabilitado }: PropsBotonDeRenglon) {
  const esPrimario = variante === 'primario';
  const colorDelTexto = esPrimario ? colores.sobrePrimario : colores.primario;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado, busy: cargando }}
      disabled={deshabilitado}
      onPress={alPresionar}
      style={({ pressed }) => [
        estilos.boton,
        esPrimario ? estilos.primario : null,
        pressed && esPrimario ? estilos.primarioPresionado : null,
        deshabilitado ? estilos.deshabilitado : null,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={colorDelTexto} />
      ) : (
        <Text style={[estilos.texto, { color: colorDelTexto }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: 44,
    minWidth: 88,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.primario,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primario: { backgroundColor: colores.primario },
  primarioPresionado: { backgroundColor: colores.primarioOscuro },
  deshabilitado: { opacity: OPACIDAD_DESHABILITADO },
  texto: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15 },
});
