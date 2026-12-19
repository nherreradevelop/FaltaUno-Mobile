import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { colores } from '../comun/tema';

type NombreDeIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * La clave es la columna `deporte.icono` de la API. Para un deporte nuevo: agregar su clave acá;
 * sin entrada, o con icono NULL en la base, se usa el genérico.
 */
const NOMBRE_POR_CLAVE: Record<string, NombreDeIcono> = {
  surf: 'surfing',
  trekking: 'terrain',
  ciclismo: 'bike',
  basquet: 'basketball',
  voley: 'volleyball',
  futbol: 'soccer',
  running: 'run',
};

/** Ícono decorativo del deporte: el nombre ya va en el texto que lo acompaña. */
export function IconoDeporte({
  clave,
  tamano = 16,
  color = colores.primarioOscuro,
}: {
  clave: string | null | undefined;
  tamano?: number;
  color?: string;
}) {
  const nombre = (clave && NOMBRE_POR_CLAVE[clave]) || 'circle-outline';
  return (
    <MaterialCommunityIcons
      name={nombre}
      size={tamano}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
