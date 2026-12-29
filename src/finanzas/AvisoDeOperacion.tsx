import { Text, View } from 'react-native';
import { Boton } from '../componentes/Boton';
import type { EstadoOperacion } from '../hooks/useOperacion';
import { colores } from '../comun/tema';
import { comunes } from './estilos';

interface Props {
  operacion: EstadoOperacion;
  /** Se confirmó que quedó guardada: la pantalla puede cerrar el formulario. */
  alConfirmar?: () => void;
}

/** Error de un gasto o pago. Si no se sabe si se guardó, deja verificarlo antes de volver a enviarlo (RNF-23). */
export function AvisoDeOperacion({ operacion, alConfirmar }: Props) {
  if (!operacion.error && !operacion.estaPendiente) return null;

  async function resolver(accion: () => Promise<boolean>) {
    if (await accion()) alConfirmar?.();
  }

  if (!operacion.estaPendiente) {
    return (
      <View style={comunes.avisoError} accessibilityRole="alert">
        <Text style={comunes.textoAvisoError}>{operacion.error}</Text>
      </View>
    );
  }
  if (operacion.ocupado && !operacion.error) return null; // el botón ya muestra que se está guardando
  return (
    <View style={[comunes.avisoError, { backgroundColor: colores.primarioClaro }]} accessibilityRole="alert">
      <Text style={[comunes.textoAvisoError, { color: colores.primarioOscuro }]}>
        {operacion.error || 'Quedó una operación sin confirmar.'}
      </Text>
      <Boton
        texto="Verificar resultado"
        variante="secundario"
        deshabilitado={operacion.ocupado}
        alPresionar={() => void resolver(operacion.verificar)}
      />
      {operacion.puedeReintentar ? (
        <Boton
          texto="Volver a enviar"
          variante="secundario"
          deshabilitado={operacion.ocupado}
          alPresionar={() => void resolver(operacion.reintentar)}
        />
      ) : null}
    </View>
  );
}
