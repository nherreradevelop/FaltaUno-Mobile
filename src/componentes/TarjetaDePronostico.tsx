import { StyleSheet, Text, View } from 'react-native';
import type { ColorSemaforo, TarjetaPronostico } from '../api/tipos';
import { colores, fuentes } from '../comun/tema';

const COLORES_SEMAFORO: Record<ColorSemaforo, { fondo: string; texto: string }> = {
  verde: { fondo: colores.exitoSuave, texto: colores.exito },
  amarillo: { fondo: colores.advertenciaSuave, texto: colores.advertencia },
  rojo: { fondo: colores.errorFondo, texto: colores.error },
};

/**
 * CU15: tarjeta del pronóstico dentro del detalle de la actividad (igual que en la web). Los datos ya vienen armados
 * por la API según el deporte. El semáforo siempre lleva su veredicto en texto (el color no es la única señal).
 * Con IA suma titular, interpretación, mejor horario y consejo; sin IA muestra solo datos y avisos objetivos.
 */
export function TarjetaDePronostico({ tarjeta }: { tarjeta: TarjetaPronostico }) {
  const semaforo = COLORES_SEMAFORO[tarjeta.semaforo];
  return (
    <View style={estilos.contenido}>
      <View style={estilos.cabecera}>
        <Text style={estilos.subtitulo} accessibilityRole="header">
          Pronóstico para la actividad
        </Text>
        <View style={[estilos.semaforo, { backgroundColor: semaforo.fondo }]}>
          <View style={[estilos.punto, { backgroundColor: semaforo.texto }]} />
          <Text style={[estilos.veredicto, { color: semaforo.texto }]}>{tarjeta.veredicto}</Text>
        </View>
      </View>
      {tarjeta.titular ? <Text style={estilos.titular}>{tarjeta.titular}</Text> : null}
      {tarjeta.datos.length > 0 ? (
        <View style={estilos.datos}>
          {tarjeta.datos.map((dato) => (
            <View
              key={dato.etiqueta}
              style={estilos.dato}
              accessible
              accessibilityLabel={`${dato.etiqueta}: ${dato.valor} ${dato.unidad}`}
            >
              <Text style={estilos.valor}>
                <Text accessible={false}>{dato.icono} </Text>
                {dato.valor}
                {dato.unidad ? <Text style={estilos.unidad}> {dato.unidad}</Text> : null}
              </Text>
              <Text style={estilos.etiqueta}>{dato.etiqueta}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {tarjeta.avisos.length > 0 ? (
        <View style={estilos.avisos}>
          {tarjeta.avisos.map((aviso) => (
            <Text key={aviso} style={estilos.aviso}>
              • {aviso}
            </Text>
          ))}
        </View>
      ) : null}
      {tarjeta.interpretacion ? <Text style={estilos.texto}>{tarjeta.interpretacion}</Text> : null}
      {tarjeta.mejorHorario ? <MejorHorarioSugerido mejorHorario={tarjeta.mejorHorario} /> : null}
      {tarjeta.consejo ? (
        <Text style={[estilos.texto, estilos.consejo]}>
          <Text style={estilos.consejoEtiqueta}>Consejo:</Text> {tarjeta.consejo}
        </Text>
      ) : null}
    </View>
  );
}

function MejorHorarioSugerido({ mejorHorario }: { mejorHorario: NonNullable<TarjetaPronostico['mejorHorario']> }) {
  return (
    <View style={estilos.tendencia}>
      <Text style={[estilos.texto, estilos.negrita]}>{mejorHorario.texto}</Text>
      {mejorHorario.horas.length > 0 ? (
        <View style={estilos.horas}>
          {mejorHorario.horas.map((hora) => (
            <View
              key={hora.hora}
              style={estilos.hora}
              accessible
              accessibilityLabel={`${hora.hora}: ${hora.probabilidadLluvia} % de lluvia, viento ${hora.viento} ${hora.unidadViento}`}
            >
              <Text style={estilos.horaTitulo}>{hora.hora}</Text>
              <View style={estilos.barraCaja}>
                <View style={[estilos.barra, { height: `${Math.max(6, hora.probabilidadLluvia)}%` }]} />
              </View>
              <Text style={estilos.horaTexto}>{hora.probabilidadLluvia} % lluvia</Text>
              <Text style={estilos.horaTexto}>
                {hora.viento} {hora.unidadViento}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { gap: 10 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  subtitulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 17, color: colores.primarioOscuro },
  semaforo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999 },
  punto: { width: 13, height: 13, borderRadius: 7 },
  veredicto: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15 },
  titular: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 21, lineHeight: 25, color: colores.primarioOscuro },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dato: { flexGrow: 1, flexBasis: '45%', padding: 10, borderRadius: 12, backgroundColor: colores.superficie },
  valor: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  unidad: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.textoSuave },
  etiqueta: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave, marginTop: 2 },
  texto: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  negrita: { fontWeight: '700' },
  tendencia: { gap: 10, padding: 12, borderRadius: 12, backgroundColor: colores.superficie },
  horas: { flexDirection: 'row', gap: 6 },
  hora: { flex: 1, alignItems: 'center' },
  horaTitulo: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.texto },
  barraCaja: { height: 40, width: '100%', justifyContent: 'flex-end', alignItems: 'center', marginVertical: 4 },
  barra: { width: '55%', borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: colores.primario },
  horaTexto: { fontFamily: fuentes.texto, fontSize: 12, color: colores.textoSuave, textAlign: 'center' },
  avisos: { gap: 4, padding: 10, borderRadius: 12, backgroundColor: colores.advertenciaSuave },
  aviso: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.advertencia },
  consejo: { paddingTop: 10, borderTopWidth: 1, borderTopColor: colores.borde },
  consejoEtiqueta: { fontWeight: '700', color: colores.primarioOscuro },
});
