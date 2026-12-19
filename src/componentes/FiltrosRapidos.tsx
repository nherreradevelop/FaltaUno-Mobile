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

/**
 * Tope de agrandado de letra del encabezado de Explorar. Con la letra del sistema al máximo, el encabezado ocupaba
 * dos tercios de la pantalla; así queda en un tercio como mucho y la lista de actividades conserva el resto.
 */
export const ESCALA_MAXIMA_ENCABEZADO = 1.2;
// Amplía el área táctil de los controles compactos hasta los 44 px recomendados
const AREA_TACTIL_EXTRA = { top: 4, bottom: 4, left: 2, right: 2 };

interface PropsFiltrosRapidos {
  filtros: FiltrosEnEdicion;
  deportes: Deporte[] | null;
  hayUbicacion: boolean;
  alCambiar: (filtros: FiltrosEnEdicion) => void;
  alAbrirMasFiltros: () => void;
}

/** CU08 A1/A2: fechas segmentadas y deportes en una fila deslizable; conserva selección múltiple y aplicación inmediata. */
export function FiltrosRapidos({ filtros, deportes, hayUbicacion, alCambiar, alAbrirMasFiltros }: PropsFiltrosRapidos) {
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
            hitSlop={AREA_TACTIL_EXTRA}
            style={[estilos.segmento, atajo === atajoElegido ? estilos.segmentoElegido : null]}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}
              style={[estilos.textoSegmento, atajo === atajoElegido ? estilos.textoElegido : null]}
            >
              {atajo === 'finde' ? 'Finde' : ETIQUETA_ATAJO[atajo]}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Elegir fechas"
          onPress={alAbrirMasFiltros}
          hitSlop={AREA_TACTIL_EXTRA}
          style={[estilos.segmento, fechasPersonalizadas ? estilos.segmentoElegido : null]}
        >
          <MaterialCommunityIcons
            name="calendar-blank-outline"
            size={16}
            color={fechasPersonalizadas ? colores.sobrePrimario : colores.texto}
          />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}
            style={[estilos.textoSegmento, fechasPersonalizadas ? estilos.textoElegido : null]}
          >
            Fechas
          </Text>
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
            <DeporteEnFila
              key={deporte.id}
              deporte={deporte}
              elegido={filtros.deportes.includes(deporte.id)}
              alPresionar={() => cambiar({ deportes: alternar(filtros.deportes, deporte.id) })}
            />
          ))}
        </ScrollView>
      ) : null}
      <View style={estilos.filaOrden}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ordenar por: ${ETIQUETA_ORDEN[filtros.orden]}. Cambiar`}
          onPress={() => setEligiendoOrden(true)}
          hitSlop={AREA_TACTIL_EXTRA}
          style={estilos.selectorOrden}
        >
          <Text numberOfLines={1} maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO} style={estilos.orden}>
            {ETIQUETA_ORDEN[filtros.orden]}
          </Text>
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

/**
 * CU08 A1: ícono y nombre en una píldora de un solo renglón (el nombre nunca se parte, por largo que sea).
 * Elegido: fondo de color y tilde, así no depende solo del color.
 */
function DeporteEnFila({ deporte, elegido, alPresionar }: { deporte: Deporte; elegido: boolean; alPresionar: () => void }) {
  const color = elegido ? colores.sobrePrimario : colores.texto;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={deporte.nombre}
      accessibilityState={{ checked: elegido }}
      onPress={alPresionar}
      hitSlop={AREA_TACTIL_EXTRA}
      style={[estilos.deporte, elegido ? estilos.deporteElegido : null]}
    >
      {elegido ? (
        <MaterialCommunityIcons name="check" size={16} color={color} />
      ) : (
        <IconoDeporte clave={deporte.icono} tamano={18} color={color} />
      )}
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}
        style={[estilos.nombreDeporte, elegido ? estilos.nombreDeporteElegido : null]}
      >
        {deporte.nombre}
      </Text>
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
        maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}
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
        hitSlop={AREA_TACTIL_EXTRA}
        style={estilos.botonFiltros}
      >
        <MaterialCommunityIcons name="tune-variant" size={20} color={colores.texto} />
        {cantidadFiltros > 0 ? (
          <View style={estilos.insignia}>
            <Text maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO} style={estilos.textoInsignia}>
              {cantidadFiltros}
            </Text>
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
  contenedor: { flexShrink: 0, gap: 8, paddingBottom: 4 },
  segmentos: {
    flexDirection: 'row',
    marginHorizontal: 20,
    padding: 3,
    borderRadius: 22,
    backgroundColor: colores.superficieSutil,
  },
  segmento: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 4,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  segmentoElegido: { backgroundColor: colores.primario },
  textoSegmento: {
    flexShrink: 1,
    fontFamily: fuentes.texto,
    fontSize: 14,
    fontWeight: '600',
    color: colores.texto,
    textAlign: 'center',
  },
  textoElegido: { color: colores.sobrePrimario, fontWeight: '700' },
  scrollDeportes: { flexGrow: 0, flexShrink: 0 },
  deportes: { paddingHorizontal: 20, paddingVertical: 2, gap: 8, alignItems: 'center' },
  deporte: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  deporteElegido: { backgroundColor: colores.primario, borderColor: colores.primario },
  nombreDeporte: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '600', color: colores.texto },
  nombreDeporteElegido: { fontWeight: '700', color: colores.sobrePrimario },
  filaOrden: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  selectorOrden: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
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
    marginBottom: 8,
    paddingLeft: 14,
    paddingRight: 4,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  entradaBusqueda: { flex: 1, minWidth: 0, fontFamily: fuentes.texto, fontSize: 15, color: colores.texto, paddingVertical: 8 },
  botonFiltros: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
