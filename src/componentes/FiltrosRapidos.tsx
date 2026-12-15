import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Deporte, OrdenDeBusqueda } from '../api/tipos';
import { ATAJOS_DE_FECHA, atajoDelRango, ETIQUETA_ATAJO, rangoDelAtajo, type AtajoDeFecha } from '../comun/fechasRapidas';
import { alternar, type FiltrosEnEdicion } from '../comun/filtrosDeBusqueda';
import { colores, fuentes } from '../comun/tema';
import { IconoDeporte } from './IconoDeporte';

export const ETIQUETA_ORDEN: Record<OrdenDeBusqueda, string> = {
  recomendadas: 'Recomendadas',
  proximas: 'Más próximas',
  cercanas: 'Más cercanas',
};
const ORDENES: OrdenDeBusqueda[] = ['recomendadas', 'proximas', 'cercanas'];

interface PropsFiltrosRapidos {
  filtros: FiltrosEnEdicion;
  deportes: Deporte[] | null;
  hayUbicacion: boolean;
  alCambiar: (filtros: FiltrosEnEdicion) => void;
  alAbrirMasFiltros: () => void;
  accionPrincipal?: ReactNode;
}

/** CU08 A1/A2: fechas segmentadas y deportes en círculos; conserva selección múltiple y aplicación inmediata. */
export function FiltrosRapidos({
  filtros,
  deportes,
  hayUbicacion,
  alCambiar,
  alAbrirMasFiltros,
  accionPrincipal,
}: PropsFiltrosRapidos) {
  const [eligiendoOrden, setEligiendoOrden] = useState(false);
  const atajoElegido = atajoDelRango({ desde: filtros.desde, hasta: filtros.hasta });
  const fechasPersonalizadas = atajoElegido === null && (filtros.desde !== '' || filtros.hasta !== '');
  function cambiar(cambios: Partial<FiltrosEnEdicion>) {
    alCambiar({ ...filtros, ...cambios });
  }
  function elegirAtajo(atajo: AtajoDeFecha) {
    cambiar(atajo === atajoElegido ? { desde: '', hasta: '' } : rangoDelAtajo(atajo));
  }
  function elegirOrden(orden: OrdenDeBusqueda) {
    setEligiendoOrden(false);
    if (orden !== filtros.orden) cambiar({ orden });
  }
  return (
    <View style={estilos.contenedor}>
      <View style={estilos.segmentos}>
        {ATAJOS_DE_FECHA.map((atajo) => (
          <Pressable
            key={atajo}
            accessibilityRole="checkbox"
            accessibilityLabel={ETIQUETA_ATAJO[atajo]}
            accessibilityState={{ checked: atajo === atajoElegido }}
            onPress={() => elegirAtajo(atajo)}
            style={[estilos.segmento, atajo === atajoElegido ? estilos.segmentoElegido : null]}
          >
            <Text style={[estilos.textoSegmento, atajo === atajoElegido ? estilos.textoElegido : null]}>
              {atajo === 'finde' ? 'Finde' : ETIQUETA_ATAJO[atajo]}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Elegir fechas"
          onPress={alAbrirMasFiltros}
          style={[estilos.segmento, fechasPersonalizadas ? estilos.segmentoElegido : null]}
        >
          <MaterialCommunityIcons
            name="calendar-blank-outline"
            size={16}
            color={fechasPersonalizadas ? colores.sobrePrimario : colores.texto}
          />
          <Text style={[estilos.textoSegmento, fechasPersonalizadas ? estilos.textoElegido : null]}>Fechas</Text>
        </Pressable>
      </View>
      {deportes ? (
        <ScrollView
          horizontal
          style={estilos.scrollDeportes}
          contentContainerStyle={estilos.deportes}
          showsHorizontalScrollIndicator
          persistentScrollbar
          nestedScrollEnabled
          accessibilityLabel="Deportes. Deslizá hacia los lados para ver todos."
        >
          {deportes.map((deporte) => (
            <DeporteCircular
              key={deporte.id}
              deporte={deporte}
              elegido={filtros.deportes.includes(deporte.id)}
              alPresionar={() => cambiar({ deportes: alternar(filtros.deportes, deporte.id) })}
            />
          ))}
        </ScrollView>
      ) : null}
      <View style={estilos.filaOrden}>
        {accionPrincipal}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ordenar por: ${ETIQUETA_ORDEN[filtros.orden]}. Cambiar`}
          onPress={() => setEligiendoOrden(true)}
          style={estilos.selectorOrden}
        >
          <Text style={estilos.orden}>{ETIQUETA_ORDEN[filtros.orden]}</Text>
          <MaterialCommunityIcons name="chevron-down" size={20} color={colores.primario} />
        </Pressable>
      </View>
      {filtros.orden === 'cercanas' && !hayUbicacion ? (
        <Text style={estilos.aviso}>
          Para ordenar por cercanía, permití el acceso a tu ubicación. Mientras tanto se ordenan por fecha.
        </Text>
      ) : null}
      <Modal visible={eligiendoOrden} transparent animationType="fade" onRequestClose={() => setEligiendoOrden(false)}>
        <Pressable style={estilos.velo} accessibilityLabel="Cerrar" onPress={() => setEligiendoOrden(false)}>
          <View style={estilos.menu}>
            <Text style={estilos.tituloMenu}>Ordenar por</Text>
            {ORDENES.map((orden) => (
              <Pressable
                key={orden}
                accessibilityRole="radio"
                accessibilityState={{ checked: orden === filtros.orden }}
                onPress={() => elegirOrden(orden)}
                style={estilos.opcion}
              >
                <Text style={[estilos.textoOpcion, orden === filtros.orden ? estilos.textoOpcionElegida : null]}>
                  {ETIQUETA_ORDEN[orden]}
                </Text>
                {orden === filtros.orden ? <MaterialCommunityIcons name="check" size={20} color={colores.primario} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** CU08 A1: el ícono y la etiqueta comparten un área táctil; la fila no se comprime al cargar resultados. */
function DeporteCircular({ deporte, elegido, alPresionar }: { deporte: Deporte; elegido: boolean; alPresionar: () => void }) {
  const color = elegido ? colores.sobrePrimario : colores.texto;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={deporte.nombre}
      accessibilityState={{ checked: elegido }}
      onPress={alPresionar}
      style={estilos.deporte}
    >
      <View style={[estilos.circulo, elegido ? estilos.circuloElegido : null]}>
        <IconoDeporte clave={deporte.icono} tamano={28} color={color} />
        {elegido ? (
          <View style={estilos.marcaElegido}>
            <MaterialCommunityIcons name="check" size={13} color={colores.sobrePrimario} />
          </View>
        ) : null}
      </View>
      <Text style={[estilos.nombreDeporte, elegido ? estilos.nombreDeporteElegido : null]}>{deporte.nombre}</Text>
    </Pressable>
  );
}

/** CU08: buscador con acceso permanente a todos los filtros y cantidad de grupos aplicados. */
export function CampoDeBusqueda({
  texto,
  alCambiar,
  alAbrirFiltros,
  cantidadFiltros,
}: {
  texto: string;
  alCambiar: (texto: string) => void;
  alAbrirFiltros: () => void;
  cantidadFiltros: number;
}) {
  return (
    <View style={estilos.busqueda}>
      <MaterialCommunityIcons name="magnify" size={22} color={colores.textoSuave} />
      <TextInput
        style={estilos.entradaBusqueda}
        placeholder="Buscar por nombre o lugar"
        placeholderTextColor={colores.textoSuave}
        accessibilityLabel="Buscar por nombre o lugar"
        value={texto}
        onChangeText={alCambiar}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Más filtros. ${cantidadFiltros} grupos de filtros aplicados`}
        onPress={alAbrirFiltros}
        style={estilos.botonFiltros}
      >
        <MaterialCommunityIcons name="tune-variant" size={24} color={colores.texto} />
        {cantidadFiltros > 0 ? (
          <View style={estilos.insignia}>
            <Text style={estilos.textoInsignia}>{cantidadFiltros}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

/** Selección múltiple reutilizada por la hoja de filtros. */
export function Chip({
  texto,
  icono,
  elegido,
  alPresionar,
  rol = 'checkbox',
}: {
  texto: string;
  icono?: ReactNode;
  elegido: boolean;
  alPresionar: () => void;
  rol?: 'checkbox' | 'button';
}) {
  return (
    <Pressable
      accessibilityRole={rol}
      accessibilityState={rol === 'checkbox' ? { checked: elegido } : undefined}
      onPress={alPresionar}
      style={[estilos.chip, elegido ? estilos.chipElegido : null]}
    >
      {icono}
      <Text style={[estilos.textoChip, elegido ? estilos.textoChipElegido : null]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexShrink: 0, gap: 14, paddingBottom: 12 },
  segmentos: {
    flexDirection: 'row',
    marginHorizontal: 20,
    padding: 4,
    borderRadius: 28,
    backgroundColor: colores.superficieSutil,
  },
  segmento: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 3,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  segmentoElegido: { backgroundColor: colores.primario },
  textoSegmento: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '600', color: colores.texto, textAlign: 'center' },
  textoElegido: { color: colores.sobrePrimario, fontWeight: '700' },
  scrollDeportes: { flexGrow: 0, flexShrink: 0 },
  deportes: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 10, gap: 12, alignItems: 'flex-start' },
  deporte: { width: 76, alignItems: 'center', gap: 8 },
  circulo: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloElegido: { backgroundColor: colores.primario, borderColor: colores.primario },
  marcaElegido: {
    position: 'absolute',
    right: -2,
    top: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
    borderWidth: 2,
    borderColor: colores.fondo,
  },
  nombreDeporte: { fontFamily: fuentes.texto, fontSize: 13, color: colores.texto, textAlign: 'center' },
  nombreDeporteElegido: { fontWeight: '700', color: colores.primarioOscuro },
  filaOrden: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 20,
  },
  selectorOrden: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  orden: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '700', color: colores.primario, flexShrink: 1 },
  aviso: { paddingHorizontal: 20, fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  chipElegido: { borderColor: colores.primario, backgroundColor: colores.primarioClaro },
  textoChip: { fontFamily: fuentes.texto, fontSize: 15, color: colores.texto },
  textoChipElegido: { color: colores.primarioOscuro, fontWeight: '700' },
  busqueda: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 14,
    paddingLeft: 14,
    paddingRight: 5,
    minHeight: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  entradaBusqueda: { flex: 1, minWidth: 0, fontFamily: fuentes.texto, fontSize: 15, color: colores.texto, paddingVertical: 12 },
  botonFiltros: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colores.superficieSutil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insignia: {
    position: 'absolute',
    top: -3,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 3,
    borderRadius: 10,
    backgroundColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colores.superficie,
  },
  textoInsignia: { fontFamily: fuentes.texto, fontSize: 10, fontWeight: '700', color: colores.sobrePrimario },
  velo: { flex: 1, backgroundColor: colores.velo, justifyContent: 'center', padding: 24 },
  menu: { borderRadius: 18, backgroundColor: colores.superficie, paddingVertical: 8 },
  tituloMenu: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    fontFamily: fuentes.texto,
    fontSize: 14,
    fontWeight: '700',
    color: colores.textoSuave,
  },
  opcion: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingHorizontal: 20 },
  textoOpcion: { fontFamily: fuentes.texto, fontSize: 16, color: colores.texto },
  textoOpcionElegida: { fontWeight: '700', color: colores.primario },
});
