import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Balance, Comprobante } from '../api/gastos';
import type { DatosPago, Pago } from '../api/pagos';
import { Boton } from '../componentes/Boton';
import { ContenidoDeHoja } from '../componentes/HojaInferior';
import { esPropia, nombreCorto } from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { leerMontoGasto, montoEditable } from '../comun/gastos';
import { maximoParaPago, validarMontoPago } from '../comun/pagos';
import type { EstadoOperacion } from '../hooks/useOperacion';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { CampoComprobante } from './CampoComprobante';
import { CampoMonto } from './CampoMonto';
import { EncabezadoDeHoja } from './EncabezadoDeHoja';
import { comunes } from './estilos';

interface Props {
  actividadId: string;
  /** null para uno nuevo (CU26); si no, el detalle con su máximo. */
  pago: Pago | null;
  /** La deuda que se paga; null al editar. */
  balance: Balance | null;
  opciones: OpcionesFinanzas;
  operacion: EstadoOperacion;
  alGuardar: (datos: DatosPago) => Promise<boolean>;
  alRevisar: () => void;
  alCerrar: () => void;
}

/** CU26 y edición de un pago (CU24), en una hoja: monto total o parcial y comprobante. */
export function FormularioPago({ actividadId, pago, balance, opciones, operacion, alGuardar, alRevisar, alCerrar }: Props) {
  const pagadorId = pago?.pagadorId ?? balance?.deudorId ?? '';
  const receptorId = pago?.receptorId ?? balance?.acreedorId ?? '';
  const pagoYo = esPropia(opciones, pagadorId);
  const otraPersona = nombreCorto(opciones, pagoYo ? receptorId : pagadorId);
  const maximo = maximoParaPago(pago, balance);

  const [monto, setMonto] = useState(() => montoEditable(pago?.montoCentesimos ?? maximo)); // FP4: sugiere el total
  const [comprobante, setComprobante] = useState<Comprobante | null>(pago?.comprobante ?? null);
  const [subiendo, setSubiendo] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const montoCentesimos = leerMontoGasto(monto);
  const problemaDelMonto = validarMontoPago(montoCentesimos, maximo);
  const exigeComprobante = opciones.comprobanteObligatorio && (pago === null || pago.comprobante !== null);
  const faltaComprobante = exigeComprobante && comprobante === null;
  const bloqueado = operacion.ocupado || operacion.estaPendiente;

  async function guardar() {
    setEnviado(true);
    if (montoCentesimos === null || problemaDelMonto || faltaComprobante) return;
    if (await alGuardar({ montoCentesimos, pagadorId, receptorId, comprobanteId: comprobante?.id ?? null })) alCerrar();
  }

  return (
    <ContenidoDeHoja alCerrar={alCerrar}>
      <EncabezadoDeHoja
        titulo={pagoYo ? `¿Cuánto le pagaste a ${otraPersona}?` : `¿Cuánto te pagó ${otraPersona}?`}
        alCerrar={alCerrar}
      />
      <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <AvisoDeOperacion operacion={operacion} alConfirmar={alCerrar} />
        {operacion.codigo === 'PAGO_MODIFICADO' ? (
          <Boton texto="Cargar versión actual" variante="secundario" alPresionar={alRevisar} />
        ) : null}
        <CampoMonto
          etiqueta="Monto pagado"
          valor={monto}
          soloLectura={bloqueado}
          ayuda={`${pagoYo ? 'Le debés' : 'Te debe'} ${formatearMonto(maximo)}. Podés registrar una parte.`}
          error={operacion.campos.montoCentesimos ?? (enviado ? (problemaDelMonto ?? undefined) : undefined)}
          alCambiar={setMonto}
        />
        <CampoComprobante
          actividadId={actividadId}
          valor={comprobante}
          obligatorio={exigeComprobante}
          deshabilitado={bloqueado}
          error={
            operacion.campos.comprobanteId ??
            (enviado && faltaComprobante ? 'Sumá el comprobante: esta actividad lo pide.' : undefined)
          }
          alSubir={setSubiendo}
          alCambiar={setComprobante}
        />
        <Boton
          texto={pago ? 'Guardar cambios' : 'Guardar pago'}
          cargando={operacion.ocupado}
          deshabilitado={bloqueado || subiendo}
          alPresionar={() => void guardar()}
        />
        <Text style={[comunes.chico, comunes.centrado]}>La plata se la pasan ustedes, como siempre. Acá queda anotado.</Text>
      </ScrollView>
    </ContenidoDeHoja>
  );
}

const estilos = StyleSheet.create({
  contenido: { gap: 16, paddingHorizontal: 8, paddingTop: 8 },
});
