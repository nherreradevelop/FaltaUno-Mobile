import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listarDepartamentos } from '../../../../src/api/actividades';
import { listarDeportes } from '../../../../src/api/deportes';
import type { Deporte, UbicacionDelUsuario } from '../../../../src/api/tipos';
import { Boton } from '../../../../src/componentes/Boton';
import { CampanaNotificaciones } from '../../../../src/componentes/CampanaNotificaciones';
import { EsqueletoDeActividades } from '../../../../src/componentes/EsqueletoDeActividades';
import { PanelDeFiltros } from '../../../../src/componentes/PanelDeFiltros';
import { ResultadosDeBusqueda } from '../../../../src/componentes/ResultadosDeBusqueda';
import { CampoDeBusqueda, ESCALA_MAXIMA_ENCABEZADO, FiltrosRapidos } from '../../../../src/componentes/FiltrosRapidos';
import {
  aFiltrosDeBusqueda,
  aFiltrosEnEdicion,
  cantidadEnMasFiltros,
  FILTROS_VACIOS,
  hayErrores,
  validarFiltros,
  type FiltrosEnEdicion,
} from '../../../../src/comun/filtrosDeBusqueda';
import { mensajeFallaDeFiltros } from '../../../../src/comun/mensajesExplorar';
import { colores, fuentes } from '../../../../src/comun/tema';
import { obtenerUbicacion } from '../../../../src/comun/ubicacion';
import { useFiltrosDeSesion } from '../../../../src/sesion/useFiltrosDeSesion';
import { useSesion } from '../../../../src/sesion/SesionContexto';

interface OpcionesDeFiltros {
  deportes: Deporte[] | null;
  departamentos: string[] | null;
  /** CU08 ER2: nombres de los filtros que no se pudieron cargar. */
  fallaron: string[];
  reintentar: () => void;
}

/** CU08 ER2: carga las opciones de los filtros de deporte y departamento; si una falla, la otra se muestra igual. */
function useOpcionesDeFiltros(): OpcionesDeFiltros {
  const [deportes, setDeportes] = useState<Deporte[] | null>(null);
  const [departamentos, setDepartamentos] = useState<string[] | null>(null);
  const [fallaron, setFallaron] = useState<string[]>([]);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    Promise.allSettled([listarDeportes(), listarDepartamentos()]).then(([resultadoDeportes, resultadoDepartamentos]) => {
      if (!vigente) return;
      const filtrosQueFallaron: string[] = [];
      if (resultadoDeportes.status === 'fulfilled') setDeportes(resultadoDeportes.value);
      else filtrosQueFallaron.push('deporte');
      if (resultadoDepartamentos.status === 'fulfilled') setDepartamentos(resultadoDepartamentos.value);
      else filtrosQueFallaron.push('departamento');
      setFallaron(filtrosQueFallaron);
    });
    return () => {
      vigente = false;
    };
  }, [intento]);

  return { deportes, departamentos, fallaron, reintentar: () => setIntento((anterior) => anterior + 1) };
}

/** CU08 RN1: se pide la ubicación una sola vez al entrar. undefined mientras se pide; null sin permiso. */
function useUbicacion(): UbicacionDelUsuario | null | undefined {
  const [ubicacion, setUbicacion] = useState<UbicacionDelUsuario | null | undefined>(undefined);
  useEffect(() => {
    let vigente = true;
    obtenerUbicacion().then((ubicacionObtenida) => {
      if (vigente) setUbicacion(ubicacionObtenida);
    });
    return () => {
      vigente = false;
    };
  }, []);
  return ubicacion;
}

// Espera tras la última tecla antes de buscar, para no pedir una lista por cada letra
const ESPERA_ANTES_DE_BUSCAR_MS = 350;

/**
 * Texto del buscador: se muestra al instante y se aplica cuando el usuario deja de escribir.
 * Si los filtros aplicados cambian por otro lado (por ejemplo, al limpiar), el campo los sigue.
 */
function useTextoDeBusqueda(filtros: FiltrosEnEdicion, aplicar: (filtros: FiltrosEnEdicion) => void) {
  const [texto, setTexto] = useState(filtros.texto);
  const aplicarActual = useRef(aplicar);
  aplicarActual.current = aplicar;

  useEffect(() => {
    setTexto(filtros.texto);
  }, [filtros.texto]);

  useEffect(() => {
    if (texto === filtros.texto) return;
    const temporizador = setTimeout(() => aplicarActual.current({ ...filtros, texto }), ESPERA_ANTES_DE_BUSCAR_MS);
    return () => clearTimeout(temporizador);
  }, [texto, filtros]);

  return { texto, cambiar: setTexto };
}

/**
 * M02 – CU08 Buscar actividades (Explorar). Es la pantalla principal con sesión; el avatar lleva a "Mi perfil" (CU04 FP paso 1)
 * y "+ Crear" (en la barra del título) al alta (CU10).
 * Sin permiso de ubicación, se ordena solo por fecha (RN1).
 * También muestra el aviso con el que vuelve otra pantalla (CU09 E2: la actividad no está disponible).
 */
export default function PantallaExplorar() {
  const { sesion } = useSesion();
  const { aviso } = useLocalSearchParams<{ aviso?: string }>();
  const opciones = useOpcionesDeFiltros();
  const ubicacion = useUbicacion();
  const filtrosSesion = useFiltrosDeSesion();
  const filtros = useMemo<FiltrosEnEdicion>(
    () => (filtrosSesion.filtros ? aFiltrosEnEdicion(filtrosSesion.filtros) : FILTROS_VACIOS),
    [filtrosSesion.filtros],
  );
  const [panelVisible, setPanelVisible] = useState(false);
  const textoDeBusqueda = useTextoDeBusqueda(filtros, aplicarFiltros);

  // Mismo objeto mientras no cambien los filtros, para que la lista no vuelva a pedir lo mismo
  const filtrosDeBusqueda = filtrosSesion.filtros;
  const noSePuedeBuscar = filtrosSesion.filtros === null && filtrosSesion.error !== null;

  if (!sesion) {
    return null;
  }

  function aplicarFiltros(filtrosNuevos: FiltrosEnEdicion) {
    setPanelVisible(false);
    if (!hayErrores(validarFiltros(filtrosNuevos)) && JSON.stringify(filtrosNuevos) !== JSON.stringify(filtros)) {
      filtrosSesion.aplicar(aFiltrosDeBusqueda(filtrosNuevos));
    }
  }

  return (
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.barra}>
        <Text
          style={estilos.titulo}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}
          accessibilityRole="header"
        >
          Explorar actividades
        </Text>
        <View style={estilos.accionesBarra}>
          {/* CU10 – Crear actividad: la acción principal, en la barra para que la lista tenga más lugar */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Crear actividad"
            onPress={() => router.push('/actividades/crear')}
            hitSlop={{ top: 4, bottom: 4 }}
            style={({ pressed }) => [estilos.botonCrear, pressed ? estilos.botonCrearPresionado : null]}
          >
            <Text style={estilos.textoCrear} numberOfLines={1} maxFontSizeMultiplier={ESCALA_MAXIMA_ENCABEZADO}>
              + Crear
            </Text>
          </Pressable>
          {/* CU40 – Notificaciones. "Mi perfil" está en la barra de navegación (CU39) */}
          <CampanaNotificaciones />
        </View>
      </View>

      <CampoDeBusqueda
        texto={textoDeBusqueda.texto}
        alCambiar={textoDeBusqueda.cambiar}
        alAbrirFiltros={() => setPanelVisible(true)}
        cantidadFiltros={cantidadEnMasFiltros(filtros)}
      />
      {filtrosSesion.filtros ? (
        <FiltrosRapidos
          filtros={filtros}
          deportes={opciones.deportes}
          hayUbicacion={Boolean(ubicacion)}
          alCambiar={aplicarFiltros}
          alAbrirMasFiltros={() => setPanelVisible(true)}
        />
      ) : null}
      {!filtrosSesion.filtros && !filtrosSesion.error ? <Text style={estilos.cargando}>Cargando tus filtros…</Text> : null}

      {aviso ? (
        <Text style={estilos.avisoInfo} accessibilityRole="alert">
          {aviso}
        </Text>
      ) : null}

      {filtrosSesion.error ? (
        <View style={estilos.aviso} accessibilityRole="alert">
          <Text style={estilos.textoAviso}>{filtrosSesion.error}</Text>
          <Boton texto="Reintentar" variante="secundario" alPresionar={filtrosSesion.reintentar} />
        </View>
      ) : null}
      {/* ER2 */}
      {opciones.fallaron.length > 0 ? (
        <View style={estilos.aviso} accessibilityRole="alert">
          <Text style={estilos.textoAviso}>{mensajeFallaDeFiltros(opciones.fallaron)}</Text>
          <Boton texto="Reintentar" variante="secundario" alPresionar={opciones.reintentar} />
        </View>
      ) : null}

      {/* Sin filtros no se busca nada: se ve solo el error con "Reintentar", no una carga que nunca termina */}
      {!noSePuedeBuscar && ubicacion === undefined ? (
        <View style={estilos.esqueleto}>
          <EsqueletoDeActividades cantidad={3} />
        </View>
      ) : null}
      {!noSePuedeBuscar && ubicacion !== undefined ? (
        <ResultadosDeBusqueda filtros={filtrosDeBusqueda} ubicacion={ubicacion} />
      ) : null}

      <PanelDeFiltros
        visible={panelVisible}
        filtrosAplicados={filtros}
        departamentos={opciones.departamentos}
        deportes={opciones.deportes}
        alAplicar={aplicarFiltros}
        alCerrar={() => setPanelVisible(false)}
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  accionesBarra: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { flex: 1, fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  botonCrear: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.acento,
  },
  botonCrearPresionado: { backgroundColor: colores.acentoClaro },
  textoCrear: { fontFamily: fuentes.texto, fontSize: 15, fontWeight: '700', color: colores.sobreAcento },
  cargando: { paddingHorizontal: 20, paddingBottom: 12, fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  esqueleto: { paddingHorizontal: 20, paddingTop: 16 },
  aviso: { marginHorizontal: 20, marginBottom: 12, backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, gap: 12 },
  avisoInfo: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colores.primarioClaro,
    color: colores.primarioOscuro,
    fontFamily: fuentes.texto,
    fontSize: 14,
  },
  textoAviso: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
});
