import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores } from '../comun/tema';

interface PropsHoja {
  alCerrar: () => void;
  /** Ocupa buena parte de la pantalla: para listas largas. */
  alta?: boolean;
  children: ReactNode;
}

/** Hoja que sube desde abajo. Se cierra tocando afuera o con "Atrás". */
export function HojaInferior({ alCerrar, alta = false, children }: PropsHoja) {
  const margenInferior = useSafeAreaInsets().bottom;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={alCerrar}>
      <View style={estilos.fondo}>
        <Pressable style={estilos.afuera} onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar" />
        <View
          style={[estilos.hoja, alta ? estilos.alta : null, { paddingBottom: Math.max(margenInferior, 20) }]}
          accessibilityViewIsModal
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.velo },
  afuera: { flex: 1 },
  hoja: {
    paddingTop: 16,
    paddingHorizontal: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colores.superficie,
  },
  alta: { height: '74%' },
});
