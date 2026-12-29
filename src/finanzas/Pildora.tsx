import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, Text } from 'react-native';
import { colores } from '../comun/tema';
import { comunes } from './estilos';

interface Props {
  texto: string;
  alPresionar: () => void;
  /** Lo que lee el lector de pantalla, si el texto solo no alcanza. */
  etiqueta?: string;
  /** Ícono a la derecha (una flecha hacia abajo si abre opciones). */
  icono?: ComponentProps<typeof Ionicons>['name'];
  /** Fondo suave: muestra un valor elegido. */
  elegida?: boolean;
  deshabilitada?: boolean;
}

/** Botón secundario compacto, para ir al lado de un texto. */
export function Pildora({ texto, alPresionar, etiqueta, icono, elegida = false, deshabilitada = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitada }}
      disabled={deshabilitada}
      onPress={alPresionar}
      style={({ pressed }) => [
        comunes.pildora,
        elegida || pressed ? comunes.pildoraPresionada : null,
        deshabilitada ? comunes.deshabilitado : null,
      ]}
    >
      <Text style={[comunes.textoPildora, elegida ? { color: colores.primarioOscuro } : null]}>{texto}</Text>
      {icono ? <Ionicons name={icono} size={16} color={colores.primarioOscuro} /> : null}
    </Pressable>
  );
}
