import { useLocalSearchParams } from 'expo-router';
import { PantallaPerfil } from '../../../../src/componentes/PantallaPerfil';

/**
 * M – CU04 A1 desde una conversación (CU07): el perfil se apila sobre el chat y con "Atrás" se vuelve a él.
 * Está fuera de la barra de secciones, igual que la conversación.
 */
export default function PerfilDesdeMensajes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PantallaPerfil key={id} usuarioId={id} />;
}
