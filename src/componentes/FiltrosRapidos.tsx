import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Deporte, OrdenDeBusqueda } from '../api/tipos';
import { ATAJOS_DE_FECHA, atajoDelRango, ETIQUETA_ATAJO, rangoDelAtajo, type AtajoDeFecha } from '../comun/fechasRapidas';
import { alternar, cantidadEnMasFiltros, type FiltrosEnEdicion } from '../comun/filtrosDeBusqueda';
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
  /** null: no se pudieron cargar (CU08 ER2) o todavía se están cargando. */
  deportes: Deporte[] | null;
  /** "Más cercanas" necesita la ubicación del usuario (RN1). */
  hayUbicacion: boolean;
  alCambiar: (filtros: FiltrosEnEdicion) => void;
  /** Abre "Más filtros". */
  alAbrirMasFiltros: () => void;
  /** Acción principal de la pantalla, a la izquierda del orden. */
  accionPrincipal?: ReactNode;
}

/**
 * CU08 A1 y A2 a la vista (rediseño de Explorar): deportes, atajos de fecha, departamento y orden.
 * Cada toque se aplica enseguida; lo demás está en "Más filtros".
 */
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
  const cantidadMasFiltros = cantidadEnMasFiltros(filtros);

  function cambiar(cambios: Partial<FiltrosEnEdicion>) {
    alCambiar({ ...filtros, ...cambios });
  }

  function elegirAtajo(atajo: AtajoDeFecha) {
    // Tocar el atajo elegido lo saca
    if (atajo === atajoElegido) cambiar({ desde: '', hasta: '' });
    else cambiar(rangoDelAtajo(atajo));
  }

  function elegirOrden(orden: OrdenDeBusqueda) {
    setEligiendoOrden(false);
    if (orden !== filtros.orden) cambiar({ orden });
  }

  return (
    <View style={estilos.contenedor}>
      {/* A1 */}
      {deportes ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.fila}>
          <Chip texto="Todos" elegido={filtros.deportes.length === 0} alPresionar={() => cambiar({ deportes: [] })} />
          {deportes.map((deporte) => (
            <Chip
              key={deporte.id}
              texto={deporte.nombre}
              icono={
                <IconoDeporte
                  clave={deporte.icono}
                  tamano={16}
                  color={filtros.deportes.includes(deporte.id) ? colores.primarioOscuro : colores.texto}
                />
              }
              elegido={filtros.deportes.includes(deporte.id)}
              alPresionar={() => cambiar({ deportes: alternar(filtros.deportes, deporte.id) })}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.fila}>
        <Chip
          texto={cantidadMasFiltros > 0 ? `Filtros · ${cantidadMasFiltros}` : 'Filtros'}
          elegido={cantidadMasFiltros > 0}
          rol="button"
          alPresionar={alAbrirMasFiltros}
        />
        {/* A2 */}
        {ATAJOS_DE_FECHA.map((atajo) => (
          <Chip
            key={atajo}
            texto={ETIQUETA_ATAJO[atajo]}
            elegido={atajo === atajoElegido}
            alPresionar={() => elegirAtajo(atajo)}
          />
        ))}
        {/* A5: se elige en "Más filtros" */}
        <Chip
          texto={`${etiquetaDeDepartamentos(filtros.departamentos)} ▾`}
          elegido={filtros.departamentos.length > 0}
          rol="button"
          alPresionar={alAbrirMasFiltros}
        />
      </ScrollView>

      <View style={estilos.filaOrden}>
        <View style={estilos.accionPrincipal}>{accionPrincipal}</View>
        <Text style={estilos.textoSuave}>Ordenar por</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ordenar por: ${ETIQUETA_ORDEN[filtros.orden]}. Cambiar`}
          onPress={() => setEligiendoOrden(true)}
          hitSlop={10}
        >
          <Text style={estilos.orden}>{ETIQUETA_ORDEN[filtros.orden]} ▾</Text>
        </Pressable>
      </View>
      {/* Sin ubicación, la API ordena por fecha (RN1) */}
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
                {orden === filtros.orden ? <Text style={estilos.textoOpcionElegida}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** "Todo el país" sin elegir; un departamento por su nombre; varios, cuántos. */
function etiquetaDeDepartamentos(elegidos: string[]): string {
  if (elegidos.length === 0) return 'Todo el país';
  if (elegidos.length === 1) return elegidos[0];
  return `${elegidos.length} departamentos`;
}

/** Campo de búsqueda por nombre o lugar. */
export function CampoDeBusqueda({ texto, alCambiar }: { texto: string; alCambiar: (texto: string) => void }) {
  return (
    <View style={estilos.busqueda}>
      <Text style={estilos.lupa} accessible={false}>
        ⌕
      </Text>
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
    </View>
  );
}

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
      hitSlop={{ top: 4, bottom: 4 }}
      style={[estilos.chip, elegido ? estilos.chipElegido : null]}
    >
      {icono}
      <Text style={[estilos.textoChip, elegido ? estilos.textoChipElegido : null]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: 10, paddingBottom: 10 },
  fila: { paddingHorizontal: 20, gap: 8 },
  filaOrden: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  accionPrincipal: { flex: 1, alignItems: 'flex-start' },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  orden: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '700', color: colores.primario },
  aviso: { paddingHorizontal: 20, fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave, textAlign: 'right' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  chipElegido: { borderColor: colores.primario, backgroundColor: colores.primarioClaro },
  textoChip: { fontFamily: fuentes.texto, fontSize: 15, color: colores.texto },
  textoChipElegido: { color: colores.primarioOscuro, fontWeight: '700' },
  busqueda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  lupa: { fontSize: 20, color: colores.textoSuave },
  entradaBusqueda: { flex: 1, fontFamily: fuentes.texto, fontSize: 15, color: colores.texto, paddingVertical: 0 },
  velo: { flex: 1, backgroundColor: colores.velo, justifyContent: 'center', padding: 32 },
  menu: { borderRadius: 18, backgroundColor: colores.superficie, paddingVertical: 8 },
  tituloMenu: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    fontFamily: fuentes.texto,
    fontSize: 14,
    fontWeight: '700',
    color: colores.textoSuave,
  },
  opcion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 20,
  },
  textoOpcion: { fontFamily: fuentes.texto, fontSize: 16, color: colores.texto },
  textoOpcionElegida: { fontFamily: fuentes.texto, fontSize: 16, fontWeight: '700', color: colores.primario },
});
