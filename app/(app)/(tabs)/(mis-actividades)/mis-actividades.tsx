import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ActividadPropia } from '../../../../src/api/tipos';
import { Boton } from '../../../../src/componentes/Boton';
import { LugaresDeActividad } from '../../../../src/componentes/CuposDeActividad';
import { CabeceraDeTarjeta, FechaYLugar } from '../../../../src/componentes/DatosDeActividad';
import { EsqueletoDeActividades } from '../../../../src/componentes/EsqueletoDeActividades';
import { MENSAJE_SIN_INICIADAS, MENSAJE_SIN_PROXIMAS } from '../../../../src/comun/misActividades';
import { esHoyEnUruguay, formatearFechaHoraCorta } from '../../../../src/comun/formato';
import { colores, fuentes } from '../../../../src/comun/tema';
import { useMisActividades } from '../../../../src/comun/useMisActividades';

type ListaDeMisActividades = ReturnType<typeof useMisActividades>;

interface Seccion {
  key: string;
  titulo: string;
  mensajeVacio: string;
  lista: ListaDeMisActividades;
  data: ActividadPropia[];
}

/**
 * CU14 y CU42: actividades propias (como organizador o participante), separadas en "Próximas actividades"
 * (programadas) arriba e "Actividades iniciadas" abajo, cada una con su paginación. Se revalidan al volver a la
 * pestaña. Cada tarjeta muestra los cupos como en Explorar.
 */
export default function PantallaMisActividades() {
  const proximas = useMisActividades('programada', false);
  const iniciadas = useMisActividades('iniciada', false);
  const actualizarProximas = proximas.actualizar;
  const actualizarIniciadas = iniciadas.actualizar;
  const actualizarTodo = useCallback(() => {
    actualizarProximas();
    actualizarIniciadas();
  }, [actualizarProximas, actualizarIniciadas]);
  useFocusEffect(actualizarTodo);

  const secciones: Seccion[] = [
    {
      key: 'proximas',
      titulo: 'Próximas actividades',
      mensajeVacio: MENSAJE_SIN_PROXIMAS,
      lista: proximas,
      data: proximas.actividades,
    },
    {
      key: 'iniciadas',
      titulo: 'Actividades iniciadas',
      mensajeVacio: MENSAJE_SIN_INICIADAS,
      lista: iniciadas,
      data: iniciadas.actividades,
    },
  ];

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <SectionList
        sections={secciones}
        keyExtractor={(actividad) => actividad.id}
        contentContainerStyle={estilos.lista}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={estilos.encabezado}>
            <Text style={estilos.titulo} accessibilityRole="header">
              Mis actividades
            </Text>
            <Text style={estilos.subtitulo}>Actividades programadas e iniciadas en las que participás.</Text>
            <Boton
              texto="Actualizar"
              variante="secundario"
              cargando={proximas.cargando || iniciadas.cargando}
              alPresionar={actualizarTodo}
            />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={estilos.seccion} accessibilityRole="header">
            {section.titulo}
          </Text>
        )}
        renderItem={({ item }) => <TarjetaDeMiActividad actividad={item} />}
        renderSectionFooter={({ section }) => <PieDeSeccion lista={section.lista} mensajeVacio={section.mensajeVacio} />}
      />
      {/* Pendiente: CU14 A1–A3 (historial, canceladas e invitaciones). */}
    </SafeAreaView>
  );
}

/** Vacío, cargando, error o "Ver más" de una sección. */
function PieDeSeccion({ lista, mensajeVacio }: { lista: ListaDeMisActividades; mensajeVacio: string }) {
  const estaVacia = !lista.cargando && !lista.error && lista.actividades.length === 0;
  return (
    <View style={estilos.pie}>
      {estaVacia && (
        <View style={estilos.tarjeta}>
          <Text style={estilos.texto}>{mensajeVacio}</Text>
          <Boton texto="Explorar actividades" alPresionar={() => router.navigate('/')} />
        </View>
      )}
      {lista.cargando && <EsqueletoDeActividades />}
      {lista.error && (
        <View style={estilos.error} accessibilityRole="alert">
          <Text style={estilos.textoError}>{lista.error}</Text>
          <Boton texto="Reintentar" variante="secundario" alPresionar={lista.reintentar} />
        </View>
      )}
      {lista.hayMas && !lista.cargando && !lista.error && (
        <Boton texto="Ver más" variante="secundario" alPresionar={lista.verMas} />
      )}
    </View>
  );
}

function TarjetaDeMiActividad({ actividad }: { actividad: ActividadPropia }) {
  const esIniciada = actividad.estado === 'iniciada';
  return (
    <View style={estilos.tarjeta}>
      {/* Glosario: solo una actividad Programada admite incorporaciones; ya iniciada no "falta" nadie */}
      <CabeceraDeTarjeta deporte={actividad.deporte} cuposLibres={esIniciada ? null : actividad.cuposLibres} />
      <Text style={estilos.nombre} numberOfLines={2} accessibilityRole="header">
        {actividad.nombre}
      </Text>
      <FechaYLugar fechaHoraInicio={actividad.fechaHoraInicio} departamento={actividad.departamento} />
      <View style={estilos.etiquetas}>
        <Text style={[estilos.etiqueta, esIniciada ? estilos.iniciada : estilos.programada]}>
          {esIniciada ? 'Iniciada' : 'Programada'}
        </Text>
        {esHoyEnUruguay(actividad.fechaHoraInicio) && <Text style={[estilos.etiqueta, estilos.hoy]}>es hoy!</Text>}
        {actividad.esOrganizador && <Text style={[estilos.etiqueta, estilos.organizador]}>Organizada por vos</Text>}
      </View>
      {actividad.fechaLimiteGastos ? (
        <View style={estilos.limite}>
          <Text style={estilos.tituloLimite}>Fecha límite para gastos y pagos</Text>
          <Text style={estilos.fechaLimite}>{formatearFechaHoraCorta(actividad.fechaLimiteGastos)}</Text>
        </View>
      ) : null}
      <LugaresDeActividad cupoMaximo={actividad.cupoMaximo} cuposOcupados={actividad.cuposOcupados} />
      <Boton texto="Ver detalle" variante="secundario" alPresionar={() => router.push(`/actividades/${actividad.id}`)} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  encabezado: { paddingVertical: 20, gap: 8 },
  titulo: { fontFamily: fuentes.titulos, fontSize: 26, fontWeight: '800', color: colores.texto },
  seccion: { fontFamily: fuentes.titulos, fontSize: 22, fontWeight: '700', color: colores.texto, marginTop: 8 },
  subtitulo: { fontFamily: fuentes.texto, fontSize: 15, color: colores.textoSuave },
  lista: { paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    gap: 12,
  },
  nombre: { fontFamily: fuentes.titulos, fontSize: 22, fontWeight: '800', color: colores.texto },
  texto: { fontFamily: fuentes.texto, fontSize: 16, lineHeight: 23, color: colores.texto },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  etiqueta: {
    backgroundColor: colores.primarioClaro,
    color: colores.primarioOscuro,
    borderRadius: 14,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 4,
    fontSize: 14,
    fontFamily: fuentes.texto,
    fontWeight: '600',
  },
  programada: { backgroundColor: colores.exitoSuave, color: colores.exito },
  iniciada: { backgroundColor: colores.advertenciaSuave, color: colores.advertencia },
  hoy: { backgroundColor: colores.exitoSuave, color: colores.exito },
  organizador: { backgroundColor: colores.acentoSuave, color: colores.acentoTexto },
  limite: { gap: 2 },
  tituloLimite: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  fechaLimite: { fontFamily: fuentes.texto, fontSize: 15, fontWeight: '700', color: colores.texto },
  pie: { gap: 16 },
  error: { backgroundColor: colores.errorFondo, borderRadius: 16, padding: 18, gap: 12 },
  textoError: { fontFamily: fuentes.texto, fontSize: 16, color: colores.error },
});
