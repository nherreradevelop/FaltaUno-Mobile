import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FranjaHoraria, NivelActividad } from '../api/tipos';
import { alternar, hayErrores, validarFiltros, type FiltrosEnEdicion } from '../comun/filtrosDeBusqueda';
import { ETIQUETA_FRANJA, ETIQUETA_NIVEL } from '../comun/mensajesExplorar';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';
import { Boton } from './Boton';
import { Chip } from './FiltrosRapidos';
import { SelectorDeFecha } from './SelectorDeFecha';

const NIVELES: NivelActividad[] = ['principiante', 'intermedio', 'avanzado'];
const FRANJAS: FranjaHoraria[] = ['manana', 'tarde', 'noche'];
/** El campo de cantidad aceptaba hasta 3 cifras: el selector llega al mismo tope. */
const CUPO_MAXIMO_DEL_SELECTOR = 999;

interface PropsPanel {
  visible: boolean;
  /** Filtros aplicados hoy: el panel arranca con ellos cada vez que se abre. */
  filtrosAplicados: FiltrosEnEdicion;
  /** null: no se pudieron cargar (CU08 ER2) o todavía se están cargando. */
  departamentos: string[] | null;
  alAplicar: (filtros: FiltrosEnEdicion) => void;
  alCerrar: () => void;
}

/**
 * CU08 A2 a A6: "Más filtros" en una hoja que sube desde abajo (nivel, franja, fechas, departamento y cantidad).
 * Deporte, búsqueda y orden están en la pantalla. Los cambios se aplican al tocar "Ver actividades"; cerrar los descarta.
 */
export function PanelDeFiltros({ visible, filtrosAplicados, departamentos, alAplicar, alCerrar }: PropsPanel) {
  const [filtros, setFiltros] = useState<FiltrosEnEdicion>(filtrosAplicados);
  const [mostrarErrores, setMostrarErrores] = useState(false);

  // Cada vez que se abre, arranca desde lo aplicado (lo que se tocó y se cerró sin aplicar se descarta)
  useEffect(() => {
    if (visible) {
      setFiltros(filtrosAplicados);
      setMostrarErrores(false);
    }
  }, [visible, filtrosAplicados]);

  const errores = validarFiltros(filtros);

  function cambiar(cambios: Partial<FiltrosEnEdicion>) {
    setFiltros((anteriores) => ({ ...anteriores, ...cambios }));
  }

  /** Restablece solo lo que está en este panel: deporte, búsqueda y orden quedan como estaban. */
  function restablecer() {
    cambiar({ niveles: [], franjas: [], desde: '', hasta: '', departamentos: [], cupoMaximo: '' });
  }

  function aplicar() {
    if (hayErrores(errores)) {
      setMostrarErrores(true);
      return;
    }
    alAplicar(filtros);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={alCerrar}>
      <View style={estilos.velo}>
        <Pressable style={estilos.flex} accessibilityRole="button" accessibilityLabel="Cerrar filtros" onPress={alCerrar} />
        <SafeAreaView edges={['bottom']} style={estilos.hoja}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={estilos.agarre} />
            <View style={estilos.barra}>
              <Text style={estilos.titulo}>Más filtros</Text>
              <Pressable accessibilityRole="button" onPress={restablecer} hitSlop={12}>
                <Text style={estilos.enlace}>Restablecer</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
              {/* A6 */}
              <Grupo titulo="Nivel">
                {NIVELES.map((nivel) => (
                  <Chip
                    key={nivel}
                    texto={ETIQUETA_NIVEL[nivel]}
                    elegido={filtros.niveles.includes(nivel)}
                    alPresionar={() => cambiar({ niveles: alternar(filtros.niveles, nivel) })}
                  />
                ))}
              </Grupo>

              {/* A4 */}
              <Grupo titulo="Franja horaria">
                {FRANJAS.map((franja) => (
                  <Chip
                    key={franja}
                    texto={ETIQUETA_FRANJA[franja]}
                    elegido={filtros.franjas.includes(franja)}
                    alPresionar={() => cambiar({ franjas: alternar(filtros.franjas, franja) })}
                  />
                ))}
              </Grupo>

              {/* A2 */}
              <View style={estilos.grupo}>
                <Text style={estilos.tituloGrupo}>Fechas</Text>
                <View style={estilos.fechas}>
                  <View style={estilos.fecha}>
                    <SelectorDeFecha etiqueta="Desde" valor={filtros.desde} alCambiar={(desde) => cambiar({ desde })} />
                  </View>
                  <View style={estilos.fecha}>
                    <SelectorDeFecha
                      etiqueta="Hasta"
                      valor={filtros.hasta}
                      minimo={filtros.desde || undefined}
                      alCambiar={(hasta) => cambiar({ hasta })}
                      error={mostrarErrores ? errores.hasta : undefined}
                    />
                  </View>
                </View>
              </View>

              {/* A5 */}
              {departamentos ? (
                <Grupo titulo="Dónde">
                  {departamentos.map((departamento) => (
                    <Chip
                      key={departamento}
                      texto={departamento}
                      elegido={filtros.departamentos.includes(departamento)}
                      alPresionar={() => cambiar({ departamentos: alternar(filtros.departamentos, departamento) })}
                    />
                  ))}
                </Grupo>
              ) : null}

              {/* A3 */}
              <SelectorDeCantidad valor={filtros.cupoMaximo} alCambiar={(cupoMaximo) => cambiar({ cupoMaximo })} />
            </ScrollView>

            <View style={estilos.pie}>
              <Boton texto="Ver actividades" alPresionar={aplicar} />
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={estilos.grupo}>
      <Text style={estilos.tituloGrupo}>{titulo}</Text>
      <View style={estilos.chips}>{children}</View>
    </View>
  );
}

/** "Máximo de personas" con − y +. Vacío es "Sin límite"; bajar desde 1 vuelve a "Sin límite". */
function SelectorDeCantidad({ valor, alCambiar }: { valor: string; alCambiar: (valor: string) => void }) {
  const cantidad = valor.trim() === '' ? null : Number(valor);

  function restar() {
    if (cantidad === null) return;
    alCambiar(cantidad <= 1 ? '' : String(cantidad - 1));
  }

  function sumar() {
    if (cantidad === null) alCambiar('1');
    else if (cantidad < CUPO_MAXIMO_DEL_SELECTOR) alCambiar(String(cantidad + 1));
  }

  const textoCantidad = cantidad === null ? 'Sin límite' : `Hasta ${cantidad}`;
  return (
    <View style={estilos.cantidad}>
      <Text style={estilos.tituloGrupo}>Máximo de personas</Text>
      <View style={estilos.controlesCantidad}>
        <BotonDeCantidad texto="−" etiqueta="Menos personas" deshabilitado={cantidad === null} alPresionar={restar} />
        <Text style={estilos.valorCantidad} accessibilityLiveRegion="polite">
          {textoCantidad}
        </Text>
        <BotonDeCantidad
          texto="+"
          etiqueta="Más personas"
          deshabilitado={cantidad !== null && cantidad >= CUPO_MAXIMO_DEL_SELECTOR}
          alPresionar={sumar}
        />
      </View>
    </View>
  );
}

function BotonDeCantidad({
  texto,
  etiqueta,
  deshabilitado,
  alPresionar,
}: {
  texto: string;
  etiqueta: string;
  deshabilitado: boolean;
  alPresionar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={alPresionar}
      style={[estilos.botonCantidad, deshabilitado ? estilos.deshabilitado : null]}
    >
      <Text style={estilos.textoBotonCantidad}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  velo: { flex: 1, backgroundColor: colores.velo, justifyContent: 'flex-end' },
  hoja: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colores.fondo,
    overflow: 'hidden',
  },
  agarre: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 10, backgroundColor: colores.borde },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  enlace: { fontFamily: fuentes.texto, fontSize: 16, fontWeight: '600', color: colores.primario },
  contenido: { paddingHorizontal: 20, paddingVertical: 12, gap: 22 },
  grupo: { gap: 10 },
  tituloGrupo: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '700', color: colores.texto },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fechas: { flexDirection: 'row', gap: 12 },
  fecha: { flex: 1 },
  cantidad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  controlesCantidad: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  botonCantidad: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotonCantidad: { fontFamily: fuentes.texto, fontSize: 22, fontWeight: '600', color: colores.primario },
  valorCantidad: {
    minWidth: 86,
    textAlign: 'center',
    fontFamily: fuentes.texto,
    fontSize: 15,
    fontWeight: '700',
    color: colores.texto,
  },
  deshabilitado: { opacity: OPACIDAD_DESHABILITADO },
  pie: { padding: 20, borderTopWidth: 1, borderTopColor: colores.borde, backgroundColor: colores.superficie },
});
