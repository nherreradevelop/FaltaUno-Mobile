import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { textoDeSaldo } from '../comun/finanzas';
import { useFinanzas } from '../hooks/useFinanzas';
import { EncabezadoDeSeccion } from './EncabezadoDeSeccion';
import { comunes } from './estilos';

/** M – lugar del chat grupal, con el atajo a Gastos. Pendiente: CU16 (mensajes de la actividad). */
export function PantallaDeChat({ actividadId, nombreDeActividad }: { actividadId: string; nombreDeActividad: string }) {
  const { finanzas } = useFinanzas(actividadId, true);

  function irAGastos() {
    router.replace({
      pathname: '/actividades/[id]/gastos',
      params: { id: actividadId, nombre: nombreDeActividad, conChat: '1' },
    });
  }

  return (
    <SafeAreaView style={comunes.pantalla}>
      <EncabezadoDeSeccion
        titulo="Chat"
        nombreDeActividad={nombreDeActividad}
        atajo={{
          texto: 'Gastos',
          icono: 'wallet-outline',
          dato: finanzas ? textoDeSaldo(finanzas) : undefined,
          alPresionar: irAGastos,
        }}
      />
      <Text style={[comunes.suave, comunes.centrado, estilos.pendiente]}>Disponible próximamente.</Text>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({ pendiente: { padding: 40 } });
