import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colores, OPACIDAD_DESHABILITADO } from '../comun/tema';

interface PropsBotonRedondo {
  icono: ComponentProps<typeof Ionicons>['name'];
  /** Nombre de la acción para el lector de pantalla. */
  etiqueta: string;
  alPresionar: () => void;
  /** suave: fondo primarioClaro. borde: contorno neutro. simple: solo el ícono. */
  variante?: 'simple' | 'suave' | 'borde';
  deshabilitado?: boolean;
}

const COLOR_DEL_ICONO = { simple: colores.textoSuave, suave: colores.primarioOscuro, borde: colores.textoSuave };

/** Botón de un ícono, de 44×44. */
export function BotonRedondo({ icono, etiqueta, alPresionar, variante = 'simple', deshabilitado = false }: PropsBotonRedondo) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={alPresionar}
      style={({ pressed }) => [
        estilos.boton,
        variante === 'suave' ? estilos.suave : null,
        variante === 'borde' ? estilos.borde : null,
        pressed ? estilos.presionado : null,
        deshabilitado ? estilos.deshabilitado : null,
      ]}
    >
      <Ionicons name={icono} size={20} color={COLOR_DEL_ICONO[variante]} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suave: { backgroundColor: colores.primarioClaro },
  borde: { borderColor: colores.borde },
  presionado: { backgroundColor: colores.superficieSutil },
  deshabilitado: { opacity: OPACIDAD_DESHABILITADO },
});
