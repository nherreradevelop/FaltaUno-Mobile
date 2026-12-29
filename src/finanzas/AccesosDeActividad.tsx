import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Finanzas } from '../api/finanzas';
import { textoDeSaldo } from '../comun/finanzas';
import { colores } from '../comun/tema';
import { comunes, estiloDeTono } from './estilos';

interface Props {
  /** null mientras carga o si falló: el acceso funciona igual. */
  finanzas: Finanzas | null;
  tieneGastos: boolean;
  tieneChat: boolean;
  alAbrirGastos: () => void;
  alAbrirChat: () => void;
}

/** Portada del detalle: los dos accesos que más se usan, con el saldo a la vista. Solo para quien participa (RN2). */
export function AccesosDeActividad({ finanzas, tieneGastos, tieneChat, alAbrirGastos, alAbrirChat }: Props) {
  if (!tieneGastos && !tieneChat) return null;
  const saldo = finanzas ? textoDeSaldo(finanzas) : null;
  return (
    <View style={estilos.fila}>
      {tieneGastos ? (
        <Acceso
          titulo="Gastos"
          icono="wallet-outline"
          detalle={saldo?.texto ?? 'Ver gastos'}
          estiloDelDetalle={saldo ? estiloDeTono(saldo.tono) : undefined}
          alPresionar={alAbrirGastos}
        />
      ) : null}
      {/* Pendiente: CU16 (mensajes nuevos) */}
      {tieneChat ? <Acceso titulo="Chat" icono="chatbubble-outline" detalle="Próximamente" alPresionar={alAbrirChat} /> : null}
    </View>
  );
}

interface PropsAcceso {
  titulo: string;
  icono: ComponentProps<typeof Ionicons>['name'];
  detalle: string;
  estiloDelDetalle?: ReturnType<typeof estiloDeTono>;
  alPresionar: () => void;
}

function Acceso({ titulo, icono, detalle, estiloDelDetalle, alPresionar }: PropsAcceso) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${detalle}`}
      onPress={alPresionar}
      style={({ pressed }) => [estilos.acceso, pressed ? estilos.presionado : null]}
    >
      <View style={estilos.iconos}>
        <View style={estilos.icono}>
          <Ionicons name={icono} size={20} color={colores.primarioOscuro} />
        </View>
        <Ionicons name="chevron-forward" size={18} color={colores.textoSuave} />
      </View>
      <View>
        <Text style={comunes.subtitulo}>{titulo}</Text>
        <Text style={[comunes.suave, estiloDelDetalle]}>{detalle}</Text>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 12 },
  acceso: { ...StyleSheet.flatten(comunes.tarjeta), flex: 1, padding: 14 },
  presionado: { borderColor: colores.primario },
  iconos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  icono: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colores.primarioClaro,
  },
});
