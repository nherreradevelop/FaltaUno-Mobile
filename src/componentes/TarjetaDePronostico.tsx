import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ColorSemaforo, DatoDestacadoDelPronostico, HoraDeTendencia, TarjetaPronostico } from '../api/tipos';
import { colores, fuentes } from '../comun/tema';
import { EncabezadoDeHoja } from '../finanzas/EncabezadoDeHoja';
import { HojaInferior } from './HojaInferior';
import { IconoDelPronostico } from './IconoDelPronostico';

const LUCES_DEL_SEMAFORO: ColorSemaforo[] = ['rojo', 'amarillo', 'verde'];

const COLOR_DE_LUZ: Record<ColorSemaforo, string> = {
  rojo: colores.semaforoRojo,
  amarillo: colores.semaforoAmarillo,
  verde: colores.semaforoVerde,
};

interface PropsTarjetaDePronostico {
  tarjeta: TarjetaPronostico;
  /** Hora de inicio de la actividad ("20:30"): va en la cabecera y marca la columna de esa hora. */
  horaActividad: string;
  /** "Apto para nivel intermedio", o null si el informe no recomienda un nivel. */
  aptoPara: string | null;
  /** Cuándo se generó el informe, ya con formato. */
  actualizado: string;
}

/**
 * CU15: resumen del pronóstico dentro del detalle de la actividad: semáforo, datos y avisos. El resto (horas,
 * interpretación y consejo) se abre en una hoja; en la web va todo a la vista. Los datos ya vienen armados por la API
 * según el deporte. El semáforo siempre lleva su veredicto en texto (el color no es la única señal).
 */
export function TarjetaDePronostico({ tarjeta, horaActividad, aptoPara, actualizado }: PropsTarjetaDePronostico) {
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const tieneHoras = horasDe(tarjeta).length > 0;
  const textoDelBoton = tieneHoras ? 'Ver hora por hora' : 'Ver pronóstico completo';
  const hayMasParaVer =
    tieneHoras || tarjeta.mejorHorario !== null || tarjeta.interpretacion !== null || tarjeta.consejo !== null;
  return (
    <View style={estilos.resumen}>
      <View style={estilos.cabecera}>
        <Text style={estilos.subtitulo} accessibilityRole="header">
          Pronóstico
        </Text>
        <Text style={estilos.horaActividad}>a las {horaActividad}</Text>
      </View>
      <Semaforo tarjeta={tarjeta} />
      <Datos datos={tarjeta.datos} />
      {aptoPara ? <Text style={estilos.apto}>{aptoPara}</Text> : null}
      {tarjeta.avisos.length > 0 ? (
        <View style={estilos.avisos}>
          {tarjeta.avisos.map((aviso) => (
            <Text key={aviso} style={estilos.aviso}>
              • {aviso}
            </Text>
          ))}
        </View>
      ) : null}
      {hayMasParaVer ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={textoDelBoton}
          onPress={() => setHojaAbierta(true)}
          style={({ pressed }) => [estilos.verMas, pressed ? estilos.verMasPresionado : null]}
        >
          <Ionicons name={tieneHoras ? 'time-outline' : 'information-circle-outline'} size={18} color={colores.texto} />
          <Text style={estilos.textoVerMas}>{textoDelBoton}</Text>
          <Ionicons name="chevron-forward" size={16} color={colores.texto} />
        </Pressable>
      ) : (
        <Text style={estilos.nota}>Actualizado {actualizado}</Text>
      )}
      {hojaAbierta ? (
        <HojaDelPronostico
          tarjeta={tarjeta}
          horaActividad={horaActividad}
          actualizado={actualizado}
          alCerrar={() => setHojaAbierta(false)}
        />
      ) : null}
    </View>
  );
}

interface PropsHojaDelPronostico {
  tarjeta: TarjetaPronostico;
  horaActividad: string;
  actualizado: string;
  alCerrar: () => void;
}

/** El pronóstico completo. */
function HojaDelPronostico({ tarjeta, horaActividad, actualizado, alCerrar }: PropsHojaDelPronostico) {
  return (
    <HojaInferior alCerrar={alCerrar} colorDeFondo={colores.pronostico}>
      <EncabezadoDeHoja titulo="Pronóstico" alCerrar={alCerrar} />
      <ScrollView style={estilos.desplazamiento} contentContainerStyle={estilos.completo}>
        <Semaforo tarjeta={tarjeta} />
        <Datos datos={tarjeta.datos} />
        <HoraPorHora tarjeta={tarjeta} horaActividad={horaActividad} />
        {tarjeta.interpretacion ? <Text style={estilos.texto}>{tarjeta.interpretacion}</Text> : null}
        {tarjeta.consejo ? (
          <Text style={estilos.texto}>
            <Text style={estilos.negrita}>Consejo:</Text> {tarjeta.consejo}
          </Text>
        ) : null}
        <Text style={estilos.nota}>Actualizado {actualizado}</Text>
      </ScrollView>
    </HojaInferior>
  );
}

/** Todos los datos pesan lo mismo. Tres van en una fila; cuatro, en dos filas de dos. */
function Datos({ datos }: { datos: DatoDestacadoDelPronostico[] }) {
  if (datos.length === 0) return null;
  const estiloDeColumna = datos.length === 3 ? estilos.tercio : estilos.mitad;
  return (
    <View style={estilos.datos}>
      {datos.map((dato) => (
        <View key={dato.etiqueta} style={[estilos.dato, estiloDeColumna]} accessible accessibilityLabel={describirDato(dato)}>
          <View style={estilos.datoFila}>
            <IconoDelPronostico emoji={dato.icono} />
            <Text style={estilos.datoValor}>{valorConUnidad(dato)}</Text>
          </View>
          <Text style={estilos.datoEtiqueta}>{dato.etiqueta}</Text>
        </View>
      ))}
    </View>
  );
}

/** "18 °C", con espacio que no se corta; el índice UV viene sin unidad. */
function valorConUnidad({ valor, unidad }: DatoDestacadoDelPronostico): string {
  return unidad ? `${valor}\u00a0${unidad}` : valor;
}

function describirDato(dato: DatoDestacadoDelPronostico): string {
  return `${dato.etiqueta.toLowerCase()} ${valorConUnidad(dato)}`;
}

/** Las tres luces son decorativas: el veredicto en texto es lo que se lee (y lo que anuncia el lector de pantalla). */
function Semaforo({ tarjeta }: { tarjeta: TarjetaPronostico }) {
  return (
    <View style={estilos.semaforo}>
      <View style={estilos.luces} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {LUCES_DEL_SEMAFORO.map((color) => (
          <View
            key={color}
            style={color === tarjeta.semaforo ? [estilos.luzEncendida, { backgroundColor: COLOR_DE_LUZ[color] }] : estilos.luz}
          />
        ))}
      </View>
      <View style={estilos.semaforoTextos}>
        <Text style={estilos.veredicto}>{tarjeta.veredicto}</Text>
        {tarjeta.titular ? <Text style={estilos.titular}>{tarjeta.titular}</Text> : null}
      </View>
    </View>
  );
}

/** Las horas del pronóstico; una API anterior solo las mandaba junto con el horario sugerido. */
function horasDe(tarjeta: TarjetaPronostico): HoraDeTendencia[] {
  return tarjeta.horas ?? tarjeta.mejorHorario?.horas ?? [];
}

/** Las horas van siempre; arriba, el horario sugerido si la IA encontró uno mejor. */
function HoraPorHora({ tarjeta, horaActividad }: { tarjeta: TarjetaPronostico; horaActividad: string }) {
  const horas = horasDe(tarjeta);
  if (horas.length === 0 && tarjeta.mejorHorario === null) return null;
  const estaLaDeLaActividad = horas.some(({ hora }) => esLaMismaHora(hora, horaActividad));
  return (
    <View style={estilos.tendencia}>
      <Text style={[estilos.texto, estilos.negrita]}>{tarjeta.mejorHorario?.texto ?? 'Hora por hora'}</Text>
      {horas.length > 0 ? (
        <>
          <View style={estilos.horas}>
            {horas.map((hora) => (
              <ColumnaDeHora key={hora.hora} hora={hora} esLaDeLaActividad={esLaMismaHora(hora.hora, horaActividad)} />
            ))}
          </View>
          <Text style={estilos.nota}>
            Viento y probabilidad de lluvia.{estaLaDeLaActividad ? ' La hora marcada es la de la actividad.' : ''}
          </Text>
        </>
      ) : null}
    </View>
  );
}

function ColumnaDeHora({ hora, esLaDeLaActividad }: { hora: HoraDeTendencia; esLaDeLaActividad: boolean }) {
  return (
    <View
      style={[estilos.hora, esLaDeLaActividad ? estilos.horaDeLaActividad : null]}
      accessible
      accessibilityLabel={`${hora.hora}: viento ${hora.viento} ${hora.unidadViento}, ${hora.probabilidadLluvia} % de lluvia`}
    >
      <Text style={estilos.horaTexto}>{soloLaHora(hora.hora)}</Text>
      <Text style={estilos.horaViento}>
        {hora.viento} {hora.unidadViento}
      </Text>
      <Text style={estilos.horaTexto}>{hora.probabilidadLluvia} %</Text>
    </View>
  );
}

/** "20:00" → "20 h". */
function soloLaHora(hora: string): string {
  return `${hora.slice(0, 2)} h`;
}

/** La columna de la tendencia ("20:00") que corresponde a la hora de inicio de la actividad ("20:30"). */
function esLaMismaHora(horaDeTendencia: string, horaActividad: string): boolean {
  return horaDeTendencia.slice(0, 2) === horaActividad.slice(0, 2);
}

// Sobre el celeste solo va colores.texto: textoSuave, primarioOscuro y exito no llegan a 4.5:1 de forma segura
const estilos = StyleSheet.create({
  resumen: { gap: 14 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 },
  subtitulo: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  horaActividad: { fontFamily: fuentes.texto, fontSize: 13.5, color: colores.texto },
  semaforo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  luces: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: colores.semaforoFondo,
  },
  // Apagadas: gris, sin su color. Encendida: más grande y en su color brillante
  luz: { width: 12, height: 12, borderRadius: 6, backgroundColor: colores.semaforoApagada },
  luzEncendida: { width: 18, height: 18, borderRadius: 9 },
  semaforoTextos: { flex: 1, gap: 1 },
  veredicto: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  titular: { fontFamily: fuentes.texto, fontSize: 13.5, lineHeight: 18, color: colores.texto },
  datos: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  dato: { gap: 2, paddingRight: 10 },
  mitad: { width: '50%' },
  tercio: { width: '33.33%' },
  datoFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  datoValor: { flexShrink: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 17, color: colores.texto },
  datoEtiqueta: { fontFamily: fuentes.texto, fontSize: 13, lineHeight: 17, color: colores.texto },
  verMas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colores.superficieTranslucida,
  },
  verMasPresionado: { opacity: 0.7 },
  textoVerMas: { flexShrink: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  desplazamiento: { flexGrow: 0, flexShrink: 1 },
  completo: { gap: 16, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 8 },
  texto: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  negrita: { fontWeight: '700' },
  nota: { fontFamily: fuentes.texto, fontSize: 13, lineHeight: 18, color: colores.texto },
  tendencia: { gap: 8 },
  horas: { flexDirection: 'row', gap: 6 },
  hora: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 10, paddingHorizontal: 2, borderRadius: 12 },
  horaDeLaActividad: { backgroundColor: colores.superficieTranslucida },
  horaTexto: { fontFamily: fuentes.texto, fontSize: 13, color: colores.texto, textAlign: 'center' },
  horaViento: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.texto, textAlign: 'center' },
  apto: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colores.acento,
    color: colores.sobreAcento,
    fontFamily: fuentes.texto,
    fontWeight: '700',
    fontSize: 15,
  },
  avisos: { gap: 4, padding: 10, borderRadius: 12, backgroundColor: colores.advertenciaSuave },
  aviso: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.advertencia },
});
