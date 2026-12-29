import { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { GastoPorResolver, ResolucionDeGasto, SalidaDeActividad } from '../api/salida';
import { Boton } from '../componentes/Boton';
import { esPropia, nombreCompleto, nombreCorto } from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { textoDeQuienesQuedan, tituloDeSalida } from '../comun/salida';
import { colores } from '../comun/tema';
import { useSalida } from '../hooks/useSalida';
import { comunes, estiloDeTono } from './estilos';

interface Props {
  actividadId: string;
  nombreDeActividad: string;
  opciones: OpcionesFinanzas;
  alSalir: () => void;
  /** Abre Gastos, donde se saldan las cuentas. */
  alIrAGastos: () => void;
  alCerrar: () => void;
}

/** M – CU12 V2: salir de la actividad, o qué falta resolver antes. */
export function SalirDeActividad({ actividadId, nombreDeActividad, opciones, alSalir, alIrAGastos, alCerrar }: Props) {
  const modelo = useSalida(actividadId);
  const { salida, error, ocupado } = modelo;

  async function salir() {
    if (await modelo.salir()) alSalir();
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={alCerrar}>
      <View style={estilos.fondo}>
        <View style={estilos.tarjeta} accessibilityViewIsModal>
          <Text style={comunes.titulo} accessibilityRole="header">
            {tituloDeSalida(salida, nombreDeActividad)}
          </Text>
          <ScrollView style={estilos.desplazable} contentContainerStyle={estilos.contenido}>
            {error ? (
              <View style={comunes.avisoError} accessibilityRole="alert">
                <Text style={comunes.textoAvisoError}>{error}</Text>
              </View>
            ) : null}
            {salida === null && !error ? (
              <ActivityIndicator color={colores.primario} accessibilityLabel="Revisando tus gastos" />
            ) : null}
            {salida && salida.gastosPorResolver.length > 0 ? (
              <GastosPorResolver
                gastos={salida.gastosPorResolver}
                opciones={opciones}
                ocupado={ocupado}
                alResolver={(gastoId, resolucion) => void modelo.resolverGasto(gastoId, resolucion)}
              />
            ) : null}
            {salida && salida.saldos.length > 0 ? <SaldosAbiertos salida={salida} opciones={opciones} /> : null}
            {salida?.puedeSalir ? <ConfirmacionDeSalida salida={salida} /> : null}
          </ScrollView>
          <View style={estilos.acciones}>
            {salida === null && error ? (
              <Boton texto="Reintentar" variante="secundario" cargando={ocupado} alPresionar={() => void modelo.consultar()} />
            ) : null}
            {salida && salida.saldos.length > 0 ? <Boton texto="Ir a Gastos" alPresionar={alIrAGastos} /> : null}
            {salida?.puedeSalir ? (
              <Boton texto="Salir de la actividad" variante="peligro" cargando={ocupado} alPresionar={() => void salir()} />
            ) : null}
            <Boton
              texto="Seguir en la actividad"
              variante="secundario"
              deshabilitado={ocupado && salida?.puedeSalir}
              alPresionar={alCerrar}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Paso 4: cómo quedan los gastos de todos (Programada), o que todo quedó en cero (Iniciada). */
function ConfirmacionDeSalida({ salida }: { salida: SalidaDeActividad }) {
  if (salida.estado === 'iniciada') {
    return <Text style={comunes.suave}>Tenés todo en cero. Los gastos en los que participaste quedan como están.</Text>;
  }
  if (salida.recalculo.length === 0) {
    return <Text style={comunes.suave}>Tu lugar y el de tus invitados quedan libres.</Text>;
  }
  return (
    <>
      <Text style={comunes.suave}>
        Tu lugar y el de tus invitados quedan libres. Los gastos se vuelven a dividir entre{' '}
        {textoDeQuienesQuedan(salida.personasQueQuedan)}:
      </Text>
      {salida.recalculo.map((cambio, indice) => (
        <View key={indice} style={estilos.renglon}>
          <Text style={[comunes.texto, comunes.flex]}>{cambio.concepto}</Text>
          <Text style={comunes.suave}>
            {formatearMonto(cambio.antesCentesimos)} →{' '}
            <Text style={comunes.subtitulo}>{formatearMonto(cambio.despuesCentesimos)}</Text> cada uno
          </Text>
        </View>
      ))}
    </>
  );
}

/** E2 y E3: no alcanza con que el total dé cero, tiene que estar en cero con cada persona. */
function SaldosAbiertos({ salida, opciones }: { salida: SalidaDeActividad; opciones: OpcionesFinanzas }) {
  const motivo =
    salida.estado === 'iniciada'
      ? 'La actividad ya empezó y te quedan saldos abiertos.'
      : 'Si salís ahora, te quedan saldos abiertos.';
  return (
    <>
      <Text style={comunes.suave}>{motivo} Cuando estén todos en cero, vas a poder salir.</Text>
      {salida.saldos.map((saldo) => (
        <View key={saldo.participacionId} style={estilos.renglon}>
          <Text style={[comunes.texto, comunes.flex]}>
            {saldo.debe ? 'Le debés a' : 'Te debe'} {nombreCorto(opciones, saldo.participacionId)}
          </Text>
          <Text style={[comunes.subtitulo, estiloDeTono(saldo.debe ? 'contra' : 'favor')]}>
            {formatearMonto(saldo.montoCentesimos)}
          </Text>
        </View>
      ))}
    </>
  );
}

interface PropsGastosPorResolver {
  gastos: GastoPorResolver[];
  opciones: OpcionesFinanzas;
  ocupado: boolean;
  alResolver: (gastoId: string, resolucion: ResolucionDeGasto) => void;
}

/** A2: quien pagó algo indica quién le devolvió la plata, o elimina el gasto. */
function GastosPorResolver({ gastos, opciones, ocupado, alResolver }: PropsGastosPorResolver) {
  const cuantos = gastos.length === 1 ? 'un gasto' : `${gastos.length} gastos`;
  return (
    <>
      <Text style={comunes.suave}>Pagaste {cuantos} de esta actividad. Antes de salir, contanos qué pasó con esa plata.</Text>
      {gastos.map((gasto) => (
        <GastoAResolver key={gasto.id} gasto={gasto} opciones={opciones} ocupado={ocupado} alResolver={alResolver} />
      ))}
    </>
  );
}

function GastoAResolver({
  gasto,
  opciones,
  ocupado,
  alResolver,
}: Omit<PropsGastosPorResolver, 'gastos'> & { gasto: GastoPorResolver }) {
  const [paso, setPaso] = useState<'elegir' | 'devuelto' | 'eliminar'>('elegir');
  const otrosParticipantes = opciones.personas.filter(
    (persona) => persona.invitadoId === null && persona.usuarioId !== null && !esPropia(opciones, persona.participacionId),
  );
  const { version } = gasto;
  return (
    <View style={estilos.gasto}>
      <View style={estilos.tituloDelGasto}>
        <Text style={[comunes.subtitulo, comunes.flex]}>{gasto.concepto}</Text>
        <Text style={comunes.subtitulo}>{formatearMonto(gasto.montoCentesimos)}</Text>
      </View>
      {paso === 'elegir' ? (
        <>
          {gasto.hayOtrosEnElReparto ? (
            <Boton
              texto="Me devolvieron la plata"
              variante="secundario"
              deshabilitado={ocupado}
              alPresionar={() => setPaso('devuelto')}
            />
          ) : null}
          <Boton texto="Eliminar gasto" variante="peligro" deshabilitado={ocupado} alPresionar={() => setPaso('eliminar')} />
        </>
      ) : null}
      {paso === 'devuelto' ? (
        <>
          <Text style={comunes.suave}>¿Quién te la devolvió? El gasto va a figurar como pagado por esa persona.</Text>
          {otrosParticipantes.map((persona) => (
            <Boton
              key={persona.id}
              texto={nombreCompleto(opciones, persona.participacionId)}
              variante="secundario"
              deshabilitado={ocupado}
              alPresionar={() => alResolver(gasto.id, { accion: 'devuelto', participacionId: persona.participacionId, version })}
            />
          ))}
          <Boton texto="Volver" variante="secundario" deshabilitado={ocupado} alPresionar={() => setPaso('elegir')} />
        </>
      ) : null}
      {paso === 'eliminar' ? (
        <>
          <Text style={comunes.suave}>Se borra para todos y se actualizan los saldos. ¿Lo eliminamos?</Text>
          <Boton
            texto="Sí, eliminar gasto"
            variante="peligro"
            cargando={ocupado}
            alPresionar={() => alResolver(gasto.id, { accion: 'eliminar', version })}
          />
          <Boton texto="Cancelar" variante="secundario" deshabilitado={ocupado} alPresionar={() => setPaso('elegir')} />
        </>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colores.velo },
  tarjeta: { maxHeight: '88%', gap: 12, padding: 20, borderRadius: 20, backgroundColor: colores.superficie },
  desplazable: { flexGrow: 0, flexShrink: 1 },
  contenido: { gap: 12 },
  acciones: { gap: 10 },
  renglon: { ...StyleSheet.flatten(comunes.renglon), flexWrap: 'wrap' },
  gasto: { gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colores.borde },
  tituloDelGasto: { flexDirection: 'row', gap: 12 },
});
