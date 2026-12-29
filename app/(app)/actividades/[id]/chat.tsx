import { useLocalSearchParams } from 'expo-router';
import { ChatDeActividad } from '../../../../src/componentes/ChatDeActividad';

/** CU16: acceso al chat grupal desde el detalle, con una lista propia para el historial. */
export default function ChatActividad() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChatDeActividad key={id} actividadId={id} />;
}
