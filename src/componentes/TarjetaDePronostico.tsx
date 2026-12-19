import { StyleSheet, Text, View } from 'react-native';
import type { ColorSemaforo, DatoDestacadoDelPronostico, HoraDeTendencia, TarjetaPronostico } from '../api/tipos';
import { colores, fuentes } from '../comun/tema';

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
}

/**
 * CU15: tarjeta del pronóstico dentro del detalle de la actividad (igual que en la web). Los datos ya vienen armados
 * por la API según el deporte. El semáforo siempre lleva su veredicto en texto (el color no es la única señal).
 * Con IA suma titular, interpretación, mejor horario y consejo; sin IA muestra solo datos y avisos objetivos.
 */
export function TarjetaDePronostico({ tarjeta, horaActividad, aptoPara }: PropsTarjetaDePronostico) {
  const [datoPrincipal, ...otrosDatos] = tarjeta.datos;
  return (
    <View style={estilos.contenido}>
      <View style={estilos.cabecera}>
        <Text style={estilos.subtitulo} accessibilityRole="header">
          Pronóstico para la actividad
        </Text>
        <Text style={estilos.horaActividad}>a las {horaActividad}</Text>
      </View>
      <Semaforo tarjeta={tarjeta} />
      {datoPrincipal ? <DatoPrincipal dato={datoPrincipal} otrosDatos={otrosDatos} /> : null}
      {tarjeta.mejorHorario ? <MejorHorarioSugerido mejorHorario={tarjeta.mejorHorario} horaActividad={horaActividad} /> : null}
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
      {tarjeta.interpretacion ? <Text style={estilos.texto}>{tarjeta.interpretacion}</Text> : null}
      {tarjeta.consejo ? (
        <Text style={[estilos.texto, estilos.consejo]}>
          <Text style={estilos.consejoEtiqueta}>Consejo:</Text> {tarjeta.consejo}
        </Text>
      ) : null}
    </View>
  );
}

/** El primer dato que manda la API va grande, como titular; los demás, cada uno en su recuadro. */
function DatoPrincipal({ dato, otrosDatos }: { dato: DatoDestacadoDelPronostico; otrosDatos: DatoDestacadoDelPronostico[] }) {
  return (
    <>
      <View style={estilos.principal} accessible accessibilityLabel={`${dato.valor} ${dato.unidad}. ${dato.etiqueta}`}>
        <Text style={estilos.icono} accessible={false}>
          {dato.icono}
        </Text>
        <View style={estilos.principalTextos}>
          <Text style={estilos.valor}>
            {dato.valor}
            {dato.unidad ? <Text style={estilos.unidad}>{dato.unidad}</Text> : null}
          </Text>
          <Text style={estilos.descripcion}>{dato.etiqueta}</Text>
        </View>
      </View>
      {otrosDatos.length > 0 ? (
        <View style={estilos.datos}>
          {otrosDatos.map((otro) => (
            <View key={otro.etiqueta} style={estilos.dato} accessible accessibilityLabel={describirDato(otro)}>
              <Text style={estilos.datoValor}>
                <Text accessible={false}>{otro.icono} </Text>
                {otro.valor}
                {otro.unidad ? <Text style={estilos.datoUnidad}> {otro.unidad}</Text> : null}
              </Text>
              <Text style={estilos.datoEtiqueta}>{otro.etiqueta}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

function describirDato(dato: DatoDestacadoDelPronostico): string {
  const valorConUnidad = dato.unidad ? `${dato.valor} ${dato.unidad}` : dato.valor;
  return `${dato.etiqueta.toLowerCase()} ${valorConUnidad}`;
}

/** Las tres luces son decorativas: el veredicto en texto es lo que se lee (y lo que anuncia el lector de pantalla). */
function Semaforo({ tarjeta }: { tarjeta: TarjetaPronostico }) {
  return (
    <View style={estilos.semaforo}>
      <View style={estilos.luces} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {LUCES_DEL_SEMAFORO.map((color) =>
          color === tarjeta.semaforo ? (
            <LuzEncendida key={color} color={COLOR_DE_LUZ[color]} />
          ) : (
            <View key={color} style={estilos.luz} />
          ),
        )}
      </View>
      <View style={estilos.semaforoTextos}>
        <Text style={estilos.veredicto}>{tarjeta.veredicto}</Text>
        {tarjeta.titular ? <Text style={estilos.titular}>{tarjeta.titular}</Text> : null}
      </View>
    </View>
  );
}

/** Brilla: el color pleno con un halo del mismo color alrededor (en Android la sombra no toma color). */
function LuzEncendida({ color }: { color: string }) {
  return (
    <View style={estilos.halo}>
      <View style={[estilos.haloFondo, { backgroundColor: color }]} />
      <View style={[estilos.luzEncendida, { backgroundColor: color, shadowColor: color }]} />
    </View>
  );
}

function MejorHorarioSugerido({
  mejorHorario,
  horaActividad,
}: {
  mejorHorario: NonNullable<TarjetaPronostico['mejorHorario']>;
  horaActividad: string;
}) {
  return (
    <View style={estilos.tendencia}>
      <Text style={[estilos.texto, estilos.negrita]}>{mejorHorario.texto}</Text>
      {mejorHorario.horas.length > 0 ? (
        <View style={estilos.horas}>
          {mejorHorario.horas.map((hora) => (
            <ColumnaDeHora key={hora.hora} hora={hora} esLaDeLaActividad={esLaMismaHora(hora.hora, horaActividad)} />
          ))}
        </View>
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
      <View style={estilos.barraCaja}>
        <View style={[estilos.barra, { height: `${Math.max(6, hora.probabilidadLluvia)}%` }]} />
      </View>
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
  contenido: { gap: 14 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 },
  subtitulo: {
    fontFamily: fuentes.texto,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colores.pronosticoEtiqueta,
  },
  horaActividad: { fontFamily: fuentes.texto, fontSize: 13, color: colores.texto },
  principal: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icono: { fontSize: 48 },
  principalTextos: { flex: 1 },
  valor: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 60, lineHeight: 64, color: colores.texto },
  unidad: { fontSize: 22 },
  descripcion: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 17, lineHeight: 22, color: colores.texto },
  // Los demás datos, cada uno en su recuadro blanco (ahí sí va textoSuave: 5,9:1 sobre blanco)
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dato: { flexGrow: 1, flexBasis: '45%', padding: 10, borderRadius: 12, backgroundColor: colores.superficie },
  datoValor: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  datoUnidad: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 14, color: colores.textoSuave },
  datoEtiqueta: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave, marginTop: 2 },
  semaforo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colores.superficieTranslucida,
  },
  luces: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: colores.semaforoFondo,
  },
  // Apagadas: gris, sin su color. Encendida: más grande, en su color brillante y con halo
  luz: { width: 16, height: 16, borderRadius: 8, backgroundColor: colores.semaforoApagada },
  halo: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  haloFondo: { position: 'absolute', width: 30, height: 30, borderRadius: 15, opacity: 0.35 },
  luzEncendida: {
    width: 20,
    height: 20,
    borderRadius: 10,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  semaforoTextos: { flex: 1 },
  veredicto: { fontFamily: fuentes.texto, fontWeight: '800', fontSize: 17, color: colores.texto },
  titular: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 19, color: colores.texto },
  texto: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.texto },
  negrita: { fontWeight: '700' },
  tendencia: { gap: 8 },
  horas: { flexDirection: 'row', gap: 6 },
  hora: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 12 },
  horaDeLaActividad: { backgroundColor: colores.superficieTranslucida },
  horaTexto: { fontFamily: fuentes.texto, fontSize: 13, color: colores.texto, textAlign: 'center' },
  horaViento: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 14, color: colores.texto, textAlign: 'center' },
  barraCaja: {
    height: 40,
    width: 8,
    justifyContent: 'flex-end',
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colores.superficieTranslucida,
  },
  barra: { width: '100%', backgroundColor: colores.semaforoFondo },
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
  consejo: { paddingTop: 10, borderTopWidth: 1, borderTopColor: colores.superficie },
  consejoEtiqueta: { fontWeight: '700', color: colores.texto },
});
