import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Finanzas, Movimiento } from '../api/finanzas';
import { obtenerGasto, type Balance, type Gasto } from '../api/gastos';
import { obtenerPago, type Pago } from '../api/pagos';
import { Boton } from '../componentes/Boton';
import { formatearFechaHora, formatearMonto } from '../comun/formato';
import { colores } from '../comun/tema';
import { useFinanzas, type ModeloFinanzas } from '../hooks/useFinanzas';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { DetalleDeGasto, DetalleDePago } from './DetalleDeMovimiento';
import { DialogoDeConfirmacion } from './DialogoDeConfirmacion';
import { EncabezadoDeSeccion } from './EncabezadoDeSeccion';
import { comunes } from './estilos';
import { FilaDeMovimiento } from './FilaDeMovimiento';
import { FormularioGasto } from './FormularioGasto';
import { FormularioPago } from './FormularioPago';
import { TarjetaDeSaldos } from './TarjetaDeSaldos';

/**
 * Una ventana a la vez y todas en el mismo Modal: en iOS no se puede abrir uno mientras otro se está cerrando.
 * Los detalles guardan el id: muestran siempre lo último que llegó de la API.
 */
type VentanaAbierta =
  | { tipo: 'formularioGasto'; gasto: Gasto | null }
  | { tipo: 'formularioPago'; pago: Pago | null; balance: Balance | null }
  | { tipo: 'detalleGasto'; id: string }
  | { tipo: 'detallePago'; id: string }
  | { tipo: 'eliminarGasto'; gasto: Gasto }
  | { tipo: 'eliminarPago'; pago: Pago };

interface Props {
  actividadId: string;
  nombreDeActividad: string;
  tieneChat: boolean;
}

/** M – CU34: gastos y saldos, a pantalla completa. La usa app/(app)/actividades/[id]/gastos.tsx. */
export function PantallaDeGastos({ actividadId, nombreDeActividad, tieneChat }: Props) {
  const modelo = useFinanzas(actividadId, true);
  const [ventana, setVentana] = useState<VentanaAbierta | null>(null);
  const [errorAlAbrir, setErrorAlAbrir] = useState('');
  const { finanzas, gasto: operacionGasto, pago: operacionPago } = modelo;
  const bloqueado =
    operacionGasto.ocupado || operacionPago.ocupado || operacionGasto.estaPendiente || operacionPago.estaPendiente;

  function abrir(nueva: VentanaAbierta | null) {
    operacionGasto.limpiarError();
    operacionPago.limpiarError();
    setErrorAlAbrir('');
    setVentana(nueva);
  }

  function abrirMovimiento(movimiento: Movimiento) {
    if (movimiento.tipo === 'gasto') abrir({ tipo: 'detalleGasto', id: movimiento.gasto.id });
    if (movimiento.tipo === 'pago') abrir({ tipo: 'detallePago', id: movimiento.pago.id });
  }

  function irAlChat() {
    router.replace({ pathname: '/actividades/[id]/chat', params: { id: actividadId, nombre: nombreDeActividad } });
  }

  /** CU24 E3: trae la versión actual antes de editar o de volver a intentarlo. */
  async function editarGasto(id: string) {
    try {
      abrir({ tipo: 'formularioGasto', gasto: await obtenerGasto(actividadId, id) });
    } catch {
      abrir(null);
      setErrorAlAbrir('No pudimos abrir este gasto. Puede que lo hayan eliminado.');
    }
  }
  async function editarPago(id: string) {
    try {
      abrir({ tipo: 'formularioPago', pago: await obtenerPago(actividadId, id), balance: null });
    } catch {
      abrir(null);
      setErrorAlAbrir('No pudimos abrir este pago. Puede que lo hayan eliminado.');
    }
  }

  const contenidoDeVentana = finanzas && ventana ? renderizarVentana(ventana, finanzas) : null;

  return (
    <SafeAreaView style={comunes.pantalla}>
      <EncabezadoDeSeccion
        titulo="Gastos"
        nombreDeActividad={nombreDeActividad}
        atajo={tieneChat ? { texto: 'Chat', icono: 'chatbubble-outline', alPresionar: irAlChat } : null}
      />
      {finanzas === null ? (
        <CargaInicial modelo={modelo} />
      ) : (
        <>
          <FlatList
            data={finanzas.movimientos}
            keyExtractor={claveDelMovimiento}
            renderItem={({ item }) => (
              <FilaDeMovimiento movimiento={item} opciones={finanzas.opciones} alAbrir={abrirMovimiento} />
            )}
            contentContainerStyle={estilos.contenido}
            refreshing={modelo.cargando}
            onRefresh={() => void modelo.recargar()}
            ListHeaderComponent={
              <View style={estilos.encabezado}>
                <Avisos modelo={modelo} finanzas={finanzas} errorAlAbrir={errorAlAbrir} hayVentana={ventana !== null} />
                <TarjetaDeSaldos
                  finanzas={finanzas}
                  bloqueado={bloqueado}
                  alPagar={(balance) => abrir({ tipo: 'formularioPago', pago: null, balance })}
                />
                <View style={estilos.tituloDeMovimientos}>
                  <Text style={comunes.titulo} accessibilityRole="header">
                    Movimientos
                  </Text>
                  <Text style={comunes.chico}>
                    Se gastó {formatearMonto(finanzas.totalGastadoCentesimos)} · tu parte{' '}
                    {formatearMonto(finanzas.miParteCentesimos)}
                  </Text>
                </View>
              </View>
            }
            ListEmptyComponent={
              <Text style={[comunes.suave, comunes.centrado, estilos.vacio]}>
                {finanzas.opciones.puedeEscribir
                  ? 'Todavía no hay gastos. Agregá el primero y lo dividimos entre todos.'
                  : 'No hay gastos registrados en esta actividad.'}
              </Text>
            }
            ListFooterComponent={<PieDeMovimientos modelo={modelo} finanzas={finanzas} />}
          />
          {finanzas.opciones.puedeEscribir ? (
            <View style={comunes.barraInferior}>
              <Boton
                texto="+ Agregar gasto"
                deshabilitado={bloqueado}
                alPresionar={() => abrir({ tipo: 'formularioGasto', gasto: null })}
              />
            </View>
          ) : null}
        </>
      )}
      <Modal
        visible={contenidoDeVentana !== null}
        transparent
        animationType={ventana?.tipo === 'formularioGasto' ? 'slide' : 'fade'}
        onRequestClose={() => setVentana(null)}
      >
        {contenidoDeVentana}
      </Modal>
    </SafeAreaView>
  );

  function renderizarVentana(abierta: VentanaAbierta, { opciones, movimientos }: Finanzas) {
    const props = { actividadId, opciones, bloqueado, alCerrar: () => setVentana(null) };
    switch (abierta.tipo) {
      case 'formularioGasto':
        return (
          <FormularioGasto
            key={`${abierta.gasto?.id ?? 'nuevo'}:${abierta.gasto?.version ?? 0}`}
            {...props}
            gasto={abierta.gasto}
            operacion={operacionGasto}
            alGuardar={(datos) => modelo.guardarGasto(abierta.gasto ? 'editar' : 'registrar', datos, abierta.gasto)}
            alRevisar={() => abierta.gasto && void editarGasto(abierta.gasto.id)}
          />
        );
      case 'formularioPago':
        return (
          <FormularioPago
            key={`${abierta.pago?.id ?? 'nuevo'}:${abierta.pago?.version ?? 0}`}
            {...props}
            pago={abierta.pago}
            balance={abierta.balance}
            operacion={operacionPago}
            alGuardar={(datos) => modelo.guardarPago(abierta.pago ? 'editar' : 'registrar', datos, abierta.pago)}
            alRevisar={() => abierta.pago && void editarPago(abierta.pago.id)}
          />
        );
      case 'detalleGasto': {
        const gasto = buscarGasto(movimientos, abierta.id);
        if (gasto === null) return null; // lo eliminaron mientras se miraba
        return (
          <DetalleDeGasto
            {...props}
            gasto={gasto}
            alEditar={() => void editarGasto(gasto.id)}
            alEliminar={() => abrir({ tipo: 'eliminarGasto', gasto })}
          />
        );
      }
      case 'detallePago': {
        const pago = buscarPago(movimientos, abierta.id);
        if (pago === null) return null;
        return (
          <DetalleDePago
            {...props}
            pago={pago}
            alEditar={() => void editarPago(pago.id)}
            alEliminar={() => abrir({ tipo: 'eliminarPago', pago })}
          />
        );
      }
      case 'eliminarGasto':
        return (
          <DialogoDeConfirmacion
            titulo={`¿Eliminar “${abierta.gasto.concepto}”?`}
            detalle={`Se borra el gasto de ${formatearMonto(abierta.gasto.montoCentesimos)} y se actualizan los saldos de todos.`}
            textoConfirmar="Eliminar gasto"
            alCancelar={props.alCerrar}
            alConfirmar={() => {
              setVentana(null);
              void modelo.guardarGasto('eliminar', null, abierta.gasto);
            }}
          />
        );
      case 'eliminarPago':
        return (
          <DialogoDeConfirmacion
            titulo="¿Eliminar este pago?"
            detalle={`Se borra el pago de ${formatearMonto(abierta.pago.montoCentesimos)} y la deuda vuelve a aparecer.`}
            textoConfirmar="Eliminar pago"
            alCancelar={props.alCerrar}
            alConfirmar={() => {
              setVentana(null);
              void modelo.guardarPago('eliminar', null, abierta.pago);
            }}
          />
        );
    }
  }
}

function claveDelMovimiento(movimiento: Movimiento): string {
  if (movimiento.tipo === 'gasto') return `gasto-${movimiento.gasto.id}`;
  if (movimiento.tipo === 'pago') return `pago-${movimiento.pago.id}`;
  return `recalculo-${movimiento.recalculo.id}`;
}

function buscarGasto(movimientos: Movimiento[], id: string): Gasto | null {
  for (const movimiento of movimientos) {
    if (movimiento.tipo === 'gasto' && movimiento.gasto.id === id) return movimiento.gasto;
  }
  return null;
}

function buscarPago(movimientos: Movimiento[], id: string): Pago | null {
  for (const movimiento of movimientos) {
    if (movimiento.tipo === 'pago' && movimiento.pago.id === id) return movimiento.pago;
  }
  return null;
}

/** CU34 ER1 */
function FallaDeCarga({ modelo }: { modelo: ModeloFinanzas }) {
  return (
    <View style={comunes.avisoError} accessibilityRole="alert">
      <Text style={comunes.textoAvisoError}>{modelo.falla}</Text>
      <Boton
        texto="Reintentar"
        variante="secundario"
        deshabilitado={modelo.cargando}
        alPresionar={() => void modelo.recargar()}
      />
    </View>
  );
}

function CargaInicial({ modelo }: { modelo: ModeloFinanzas }) {
  return (
    <View style={estilos.contenido}>
      {modelo.falla ? <FallaDeCarga modelo={modelo} /> : <ActivityIndicator color={colores.primario} style={estilos.vacio} />}
    </View>
  );
}

interface PropsAvisos {
  modelo: ModeloFinanzas;
  finanzas: Finanzas;
  errorAlAbrir: string;
  /** Con una ventana abierta, los errores de la operación se muestran ahí. */
  hayVentana: boolean;
}

function Avisos({ modelo, finanzas: { opciones }, errorAlAbrir, hayVentana }: PropsAvisos) {
  const motivoPagosPropio = opciones.motivoPagos !== opciones.motivo ? opciones.motivoPagos : null;
  return (
    <>
      {modelo.aviso ? (
        <Text style={comunes.avisoInfo} accessibilityLiveRegion="polite">
          {modelo.aviso}
        </Text>
      ) : null}
      {errorAlAbrir ? (
        <View style={comunes.avisoError} accessibilityRole="alert">
          <Text style={comunes.textoAvisoError}>{errorAlAbrir}</Text>
        </View>
      ) : null}
      {!hayVentana ? <AvisoDeOperacion operacion={modelo.gasto} /> : null}
      {!hayVentana ? <AvisoDeOperacion operacion={modelo.pago} /> : null}
      {modelo.falla ? <FallaDeCarga modelo={modelo} /> : null}
      {opciones.motivo ? <Text style={comunes.avisoInfo}>{opciones.motivo}</Text> : null}
      {motivoPagosPropio ? <Text style={comunes.avisoInfo}>{motivoPagosPropio}</Text> : null}
    </>
  );
}

/** Más movimientos y, en una actividad archivada, hasta cuándo se ven los pagos (CU34 RN8). */
function PieDeMovimientos({ modelo, finanzas: { opciones, siguienteCursor } }: { modelo: ModeloFinanzas; finanzas: Finanzas }) {
  return (
    <View style={estilos.pie}>
      {siguienteCursor ? (
        <Boton
          texto="Ver más movimientos"
          variante="secundario"
          cargando={modelo.cargandoMas}
          alPresionar={() => void modelo.verMas()}
        />
      ) : null}
      {opciones.historialVencido ? (
        <Text style={comunes.chico}>Los pagos ya no se muestran: venció el plazo para conservarlos.</Text>
      ) : null}
      {opciones.historialHasta && !opciones.historialVencido ? (
        <Text style={comunes.chico}>Tus pagos se pueden consultar hasta el {formatearFechaHora(opciones.historialHasta)}.</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  encabezado: { gap: 14, paddingBottom: 6 },
  tituloDeMovimientos: { gap: 2, marginTop: 6 },
  vacio: { paddingVertical: 32 },
  pie: { gap: 12, paddingTop: 16 },
});
