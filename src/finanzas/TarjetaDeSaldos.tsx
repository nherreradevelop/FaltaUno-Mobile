import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Finanzas, OpcionesFinanzas } from '../api/finanzas';
import type { Balance } from '../api/gastos';
import { Avatar } from '../componentes/Avatar';
import {
  nombreCompleto,
  nombreCorto,
  resumirSaldos,
  textoDeInvitadosEnDeuda,
  tituloDelTotal,
  tonoDelSaldo,
  type SaldoConPersona,
} from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { colores, fuentes } from '../comun/tema';
import { comunes, estiloDeTono } from './estilos';
import { Pildora } from './Pildora';

interface Props {
  finanzas: Finanzas;
  bloqueado: boolean;
  alPagar: (balance: Balance) => void;
}

/** CU34 paso 5: cuánto le deben o debe en total, y con quién. Desde cada persona se registra un pago (CU26). */
export function TarjetaDeSaldos({ finanzas, bloqueado, alPagar }: Props) {
  const { opciones } = finanzas;
  const { totalCentesimos, propios, ajenos } = resumirSaldos(finanzas.balances, opciones.participacionActualId);
  const [verAjenos, setVerAjenos] = useState(false);
  return (
    <View style={comunes.tarjeta}>
      <View>
        <Text style={[comunes.suave, estilos.encabezado]}>{tituloDelTotal(totalCentesimos)}</Text>
        <Text style={[estilos.total, estiloDeTono(tonoDelSaldo(totalCentesimos)), estilos.negrita]}>
          {formatearMonto(Math.abs(totalCentesimos))}
        </Text>
      </View>
      {propios.length === 0 ? <Text style={comunes.suave}>No tenés cuentas pendientes con nadie.</Text> : null}
      {propios.map((saldo) => (
        <FilaDeSaldo key={saldo.participacionId} saldo={saldo} opciones={opciones} bloqueado={bloqueado} alPagar={alPagar} />
      ))}
      {ajenos.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: verAjenos }}
          onPress={() => setVerAjenos(!verAjenos)}
          style={estilos.verAjenos}
        >
          <Text style={comunes.enlace}>{verAjenos ? 'Ocultar saldos entre los demás' : 'Ver saldos entre los demás'}</Text>
        </Pressable>
      ) : null}
      {verAjenos
        ? ajenos.map((balance) => (
            <View key={`${balance.deudorId}:${balance.acreedorId}`} style={estilos.ajeno}>
              <View style={comunes.flex}>
                <Text style={comunes.texto}>
                  {nombreCorto(opciones, balance.deudorId)} le debe a {nombreCorto(opciones, balance.acreedorId)}
                </Text>
                <TextoDeInvitados balance={balance} opciones={opciones} />
              </View>
              <Text style={comunes.subtitulo}>{formatearMonto(balance.montoCentesimos)}</Text>
            </View>
          ))
        : null}
    </View>
  );
}

interface PropsFila {
  saldo: SaldoConPersona;
  opciones: OpcionesFinanzas;
  bloqueado: boolean;
  alPagar: (balance: Balance) => void;
}

function FilaDeSaldo({ saldo, opciones, bloqueado, alPagar }: PropsFila) {
  const nombre = nombreCorto(opciones, saldo.participacionId);
  return (
    <View style={estilos.saldo}>
      <Avatar nombre={nombreCompleto(opciones, saldo.participacionId)} fotoUrl={null} tamano={40} />
      <View style={comunes.flex}>
        <Text style={comunes.subtitulo}>{nombre}</Text>
        <Text style={comunes.suave}>
          {saldo.debo ? 'Le debés ' : 'Te debe '}
          <Text style={estiloDeTono(saldo.debo ? 'contra' : 'favor')}>{formatearMonto(saldo.montoCentesimos)}</Text>
        </Text>
        <TextoDeInvitados balance={saldo.balance} opciones={opciones} />
      </View>
      {opciones.puedePagar ? (
        <Pildora
          texto={saldo.debo ? 'Ya pagué' : 'Ya cobré'}
          etiqueta={saldo.debo ? `Ya le pagué a ${nombre}` : `Ya me pagó ${nombre}`}
          deshabilitada={bloqueado}
          alPresionar={() => alPagar(saldo.balance)}
        />
      ) : null}
    </View>
  );
}

function TextoDeInvitados({ balance, opciones }: { balance: Balance; opciones: OpcionesFinanzas }) {
  const texto = textoDeInvitadosEnDeuda(balance, opciones);
  return texto ? <Text style={comunes.chico}>{texto}</Text> : null;
}

const estilos = StyleSheet.create({
  encabezado: { fontWeight: '600' },
  total: { fontFamily: fuentes.titulos, fontSize: 34 },
  negrita: { fontWeight: '800' },
  saldo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  verAjenos: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ajeno: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
