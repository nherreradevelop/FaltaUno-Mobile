import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Text } from 'react-native';
import { colores } from '../comun/tema';

type NombreDeIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** La API manda un emoji por dato (CU15): acá se traduce a un ícono de línea. */
const NOMBRE_POR_EMOJI: Record<string, NombreDeIcono> = {
  '🌊': 'waves',
  '🌬️': 'weather-windy',
  '💧': 'water-outline',
  '🌡️': 'thermometer',
  '🔆': 'white-balance-sunny',
  '☀️': 'weather-sunny',
  '🌙': 'weather-night',
  '⛅': 'weather-partly-cloudy',
  '☁️': 'weather-cloudy',
  '🌫️': 'weather-fog',
  '🌧️': 'weather-rainy',
  '⛈️': 'weather-lightning',
};

/** Ícono decorativo de un dato del pronóstico; un emoji que no está en el mapa se muestra tal cual. */
export function IconoDelPronostico({ emoji }: { emoji: string }) {
  const nombre = NOMBRE_POR_EMOJI[emoji];
  if (!nombre) {
    return <Text accessible={false}>{emoji}</Text>;
  }
  return <MaterialCommunityIcons name={nombre} size={18} color={colores.texto} />;
}
