import { useLocalSearchParams } from 'expo-router';
import { PantallaDeGastos } from '../../../../src/finanzas/PantallaDeGastos';

/** M – CU34: va fuera de (tabs) para ocupar toda la pantalla. */
export default function GastosActividad() {
  const { id, nombre = '', conChat } = useLocalSearchParams<{ id: string; nombre?: string; conChat?: string }>();
  return <PantallaDeGastos key={id} actividadId={id} nombreDeActividad={nombre} tieneChat={conChat === '1'} />;
}
