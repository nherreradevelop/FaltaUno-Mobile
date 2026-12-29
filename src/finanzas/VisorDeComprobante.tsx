import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { fuenteDelComprobante } from '../api/comprobantes';
import type { Comprobante } from '../api/gastos';
import { Boton } from '../componentes/Boton';
import { HojaInferior } from '../componentes/HojaInferior';
import { colores } from '../comun/tema';
import { EncabezadoDeHoja } from './EncabezadoDeHoja';
import { comunes } from './estilos';

interface Props {
  actividadId: string;
  comprobante: Comprobante;
  alCerrar: () => void;
}

/** Muestra la foto del comprobante. Los PDF solo se pueden adjuntar y abrir desde la web. */
export function VisorDeComprobante({ actividadId, comprobante, alCerrar }: Props) {
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'falla'>('cargando');
  const [intento, setIntento] = useState(0);
  const fuente = useMemo(() => fuenteDelComprobante(actividadId, comprobante.id), [actividadId, comprobante.id]);

  if (comprobante.tipo === 'application/pdf') {
    return (
      <HojaInferior alCerrar={alCerrar}>
        <EncabezadoDeHoja titulo="Comprobante" alCerrar={alCerrar} />
        <Text style={[comunes.suave, estilos.mensaje]}>Este comprobante es un PDF. Podés abrirlo desde la web de FaltaUno.</Text>
      </HojaInferior>
    );
  }
  return (
    <HojaInferior alCerrar={alCerrar} alta>
      <EncabezadoDeHoja titulo="Comprobante" alCerrar={alCerrar} />
      <View style={estilos.marco}>
        {estado === 'cargando' ? <ActivityIndicator color={colores.primario} style={estilos.indicador} /> : null}
        {estado === 'falla' ? (
          <View style={estilos.falla}>
            <Text style={[comunes.suave, comunes.centrado]} accessibilityRole="alert">
              No pudimos abrir el comprobante.
            </Text>
            <Boton
              texto="Reintentar"
              variante="secundario"
              alPresionar={() => {
                setEstado('cargando');
                setIntento((anterior) => anterior + 1);
              }}
            />
          </View>
        ) : (
          <Image
            key={intento}
            source={fuente}
            style={comunes.flex}
            resizeMode="contain"
            accessibilityLabel="Comprobante"
            onLoad={() => setEstado('listo')}
            onError={() => setEstado('falla')}
          />
        )}
      </View>
    </HojaInferior>
  );
}

const estilos = StyleSheet.create({
  mensaje: { paddingHorizontal: 8, paddingVertical: 20 },
  marco: { flex: 1, marginTop: 12 },
  indicador: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  falla: { flex: 1, justifyContent: 'center', gap: 16, paddingHorizontal: 20 },
});
