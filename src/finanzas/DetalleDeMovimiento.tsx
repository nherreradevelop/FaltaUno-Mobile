import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Comprobante, Gasto } from '../api/gastos';
import type { Pago } from '../api/pagos';
import { Avatar } from '../componentes/Avatar';
import { Boton } from '../componentes/Boton';
import { ContenidoDeHoja } from '../componentes/HojaInferior';
import {
  agruparPartes,
  describirMovimiento,
  esPropia,
  formatearDiaYMes,
  nombreCompleto,
  textoDelReparto,
  textoDeQuienPago,
} from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { colores, fuentes } from '../comun/tema';
import { EncabezadoDeHoja } from './EncabezadoDeHoja';
import { comunes } from './estilos';
import { VisorDeComprobante } from './VisorDeComprobante';

interface PropsComunes {
  actividadId: string;
  opciones: OpcionesFinanzas;
  bloqueado: boolean;
  alEditar: () => void;
  alEliminar: () => void;
  alCerrar: () => void;
}

/** CU34 A1: detalle de un gasto, con la parte de cada uno y la de sus invitados. */
export function DetalleDeGasto({ gasto, ...comunesDelDetalle }: PropsComunes & { gasto: Gasto }) {
  const { opciones, alCerrar } = comunesDelDetalle;
  const esMio = gasto.registradoPorId === opciones.participacionActualId;
  return (
    <ContenidoDeHoja alCerrar={alCerrar}>
      <EncabezadoDeHoja titulo={gasto.concepto} alCerrar={alCerrar} />
      <ScrollView contentContainerStyle={estilos.contenido}>
        <View>
          <Text style={estilos.monto}>{formatearMonto(gasto.montoCentesimos)}</Text>
          <Text style={comunes.suave}>
            {textoDeQuienPago(gasto, opciones)} · {formatearDiaYMes(gasto.fechaRegistro)}
          </Text>
        </View>
        <Text style={comunes.subtitulo}>{textoDelReparto(gasto)}</Text>
        <View>
          {agruparPartes(gasto.partes, opciones).map((parte) => {
            const nombre = nombreCompleto(opciones, parte.participacionId);
            return (
              <View key={parte.participacionId} style={comunes.renglon}>
                <Avatar nombre={nombre} fotoUrl={null} tamano={38} />
                <View style={comunes.flex}>
                  <Text style={comunes.subtitulo}>{esPropia(opciones, parte.participacionId) ? 'Vos' : nombre}</Text>
                  {parte.detalle ? <Text style={comunes.chico}>{parte.detalle}</Text> : null}
                </View>
                <Text style={comunes.subtitulo}>{formatearMonto(parte.montoCentesimos)}</Text>
              </View>
            );
          })}
        </View>
        {/* CU24 RN11: con alguien que ya salió no se elimina, porque reabriría su cuenta */}
        <PieDelDetalle
          {...comunesDelDetalle}
          comprobante={gasto.comprobante}
          puedeEditar={esMio && opciones.puedeEscribir}
          puedeEliminar={esMio && opciones.puedeEscribir && !gasto.cerrado}
        >
          {gasto.cerrado ? (
            <Text style={comunes.suave}>Alguien de este gasto ya salió de la actividad: los montos quedan como están.</Text>
          ) : null}
          {!esMio ? <Text style={comunes.suave}>Solo quien lo cargó puede cambiarlo.</Text> : null}
        </PieDelDetalle>
      </ScrollView>
    </ContenidoDeHoja>
  );
}

/** CU34 A2: detalle de un pago propio. */
export function DetalleDePago({ pago, ...comunesDelDetalle }: PropsComunes & { pago: Pago }) {
  const { opciones, alCerrar } = comunesDelDetalle;
  const esMio = pago.registradoPorId === opciones.participacionActualId;
  const puedeCambiar = esMio && opciones.puedePagar && !pago.cerrado;
  return (
    <ContenidoDeHoja alCerrar={alCerrar}>
      <EncabezadoDeHoja titulo={describirMovimiento({ tipo: 'pago', pago }, opciones).titulo} alCerrar={alCerrar} />
      <ScrollView contentContainerStyle={estilos.contenido}>
        <View>
          <Text style={estilos.monto}>{formatearMonto(pago.montoCentesimos)}</Text>
          <Text style={comunes.suave}>{formatearDiaYMes(pago.fechaRegistro)} · Solo lo ven ustedes dos</Text>
        </View>
        <PieDelDetalle
          {...comunesDelDetalle}
          comprobante={pago.comprobante}
          puedeEditar={puedeCambiar}
          puedeEliminar={puedeCambiar}
        >
          {!esMio ? <Text style={comunes.suave}>Solo quien lo cargó puede cambiarlo.</Text> : null}
        </PieDelDetalle>
      </ScrollView>
    </ContenidoDeHoja>
  );
}

interface PropsPie extends PropsComunes {
  comprobante: Comprobante | null;
  puedeEditar: boolean;
  puedeEliminar: boolean;
  children: ReactNode;
}

function PieDelDetalle(props: PropsPie) {
  const { actividadId, comprobante, puedeEditar, puedeEliminar, bloqueado, alEditar, alEliminar, children } = props;
  const [viendoComprobante, setViendoComprobante] = useState(false);
  return (
    <>
      {comprobante ? (
        <Pressable accessibilityRole="button" onPress={() => setViendoComprobante(true)} style={estilos.comprobante}>
          <Ionicons name="attach" size={22} color={colores.primario} />
          <Text style={[comunes.subtitulo, comunes.flex]}>Ver comprobante</Text>
          <Ionicons name="chevron-forward" size={18} color={colores.textoSuave} />
        </Pressable>
      ) : null}
      {children}
      {puedeEditar || puedeEliminar ? (
        <View style={estilos.acciones}>
          {puedeEditar ? (
            <View style={comunes.flex}>
              <Boton texto="Editar" variante="secundario" deshabilitado={bloqueado} alPresionar={alEditar} />
            </View>
          ) : null}
          {puedeEliminar ? (
            <View style={comunes.flex}>
              <Boton texto="Eliminar" variante="peligro" deshabilitado={bloqueado} alPresionar={alEliminar} />
            </View>
          ) : null}
        </View>
      ) : null}
      {viendoComprobante && comprobante ? (
        <VisorDeComprobante actividadId={actividadId} comprobante={comprobante} alCerrar={() => setViendoComprobante(false)} />
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  contenido: { gap: 14, paddingHorizontal: 8, paddingTop: 4 },
  monto: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 34, color: colores.texto },
  comprobante: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  acciones: { flexDirection: 'row', gap: 10 },
});
