import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Movimiento, OpcionesFinanzas } from '../api/finanzas';
import { describirMovimiento, diaYMes } from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { colores } from '../comun/tema';
import { comunes, estiloDeTono } from './estilos';

interface Props {
  movimiento: Movimiento;
  opciones: OpcionesFinanzas;
  alAbrir: (movimiento: Movimiento) => void;
}

/** CU34 paso 4: un gasto, un pago propio o un recálculo. Los recálculos solo informan: no tienen detalle. */
export function FilaDeMovimiento({ movimiento, opciones, alAbrir }: Props) {
  const vista = describirMovimiento(movimiento, opciones);
  const seAbre = movimiento.tipo !== 'recalculo';
  return (
    <Pressable
      accessible
      accessibilityRole={seAbre ? 'button' : 'text'}
      disabled={!seAbre}
      onPress={() => alAbrir(movimiento)}
      style={({ pressed }) => [comunes.renglon, pressed ? estilos.presionada : null]}
    >
      <MarcaDelMovimiento tipo={movimiento.tipo} fecha={vista.fecha} />
      <View style={comunes.flex}>
        <View style={estilos.titulo}>
          <Text style={[comunes.subtitulo, estilos.concepto]}>{vista.titulo}</Text>
          {vista.tieneComprobante ? (
            <Ionicons name="attach" size={16} color={colores.textoSuave} accessibilityLabel="Con comprobante" />
          ) : null}
        </View>
        <Text style={comunes.chico}>{vista.detalle}</Text>
      </View>
      {vista.importe ? (
        <View style={estilos.importe}>
          <Text style={comunes.chico}>{vista.importe.etiqueta}</Text>
          <Text style={[comunes.subtitulo, estiloDeTono(vista.importe.tono)]}>
            {formatearMonto(vista.importe.montoCentesimos)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function MarcaDelMovimiento({ tipo, fecha }: { tipo: Movimiento['tipo']; fecha: string }) {
  if (tipo === 'gasto') {
    const { dia, mes } = diaYMes(fecha);
    return (
      <View style={estilos.marca}>
        <Text style={estilos.dia}>{dia}</Text>
        <Text style={estilos.mes}>{mes}</Text>
      </View>
    );
  }
  const esPago = tipo === 'pago';
  return (
    <View style={[estilos.marca, esPago ? estilos.marcaDePago : null]}>
      <Ionicons name={esPago ? 'swap-horizontal' : 'refresh'} size={20} color={esPago ? colores.primarioOscuro : colores.texto} />
    </View>
  );
}

const estilos = StyleSheet.create({
  presionada: { backgroundColor: colores.superficieSutil },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  concepto: { flexShrink: 1 },
  importe: { alignItems: 'flex-end' },
  marca: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colores.superficieSutil,
  },
  marcaDePago: { backgroundColor: colores.primarioClaro },
  dia: { ...StyleSheet.flatten(comunes.subtitulo), lineHeight: 18 },
  mes: { ...StyleSheet.flatten(comunes.chico), fontSize: 12, lineHeight: 14, color: colores.texto },
});
