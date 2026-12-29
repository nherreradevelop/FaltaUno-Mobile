import { useLocalSearchParams } from 'expo-router';
import { PantallaDeChat } from '../../../../src/finanzas/PantallaDeChat';

/** M – chat grupal. Pendiente: CU16. */
export default function ChatActividad() {
  const { id, nombre = '' } = useLocalSearchParams<{ id: string; nombre?: string }>();
  return <PantallaDeChat key={id} actividadId={id} nombreDeActividad={nombre} />;
}
