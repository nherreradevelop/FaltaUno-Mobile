import { useLocalSearchParams } from 'expo-router';
import { ChatDeActividad } from '../../../../src/componentes/ChatDeActividad';

/** CU16: acceso al chat grupal desde el detalle, con una lista propia para el historial. */
export default function ChatActividad() {
  const { id, nombre = '' } = useLocalSearchParams<{ id: string; nombre?: string }>();
  return <ChatDeActividad key={id} actividadId={id} nombreDeActividad={nombre} />;
}
