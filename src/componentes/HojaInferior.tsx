import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores } from '../comun/tema';

interface PropsHoja {
  alCerrar: () => void;
  /** Ocupa buena parte de la pantalla: para listas largas. */
  alta?: boolean;
  /** Color de la paleta para el fondo; si no se indica, el de las tarjetas. */
  colorDeFondo?: string;
  children: ReactNode;
}

/** Hoja que sube desde abajo. Se cierra tocando afuera o con "Atrás". */
export function HojaInferior(props: PropsHoja) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.alCerrar}>
      <ContenidoDeHoja {...props} />
    </Modal>
  );
}

/**
 * La hoja sin su Modal, para una pantalla que alterna varias ventanas dentro de uno solo: en iOS no se puede abrir un
 * Modal mientras otro se está cerrando.
 */
export function ContenidoDeHoja({ alCerrar, alta = false, colorDeFondo = colores.superficie, children }: PropsHoja) {
  const margenInferior = useSafeAreaInsets().bottom;
  return (
    <KeyboardAvoidingView style={estilos.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={estilos.fondo}>
        <Pressable style={estilos.afuera} onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar" />
        <View
          style={[
            estilos.hoja,
            alta ? estilos.alta : estilos.hojaCorta,
            { paddingBottom: Math.max(margenInferior, 20), backgroundColor: colorDeFondo },
          ]}
          accessibilityViewIsModal
        >
          {children}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  fondo: { flex: 1, backgroundColor: colores.velo },
  afuera: { flexGrow: 1, flexShrink: 1, minHeight: 44 },
  hoja: {
    paddingTop: 16,
    paddingHorizontal: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  hojaCorta: { maxHeight: '88%' },
  alta: { height: '74%' },
});
