import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listarDeportes } from '../api/deportes';
import type { Deporte } from '../api/tipos';
import { buscarUsuarios, type UsuarioEncontrado } from '../api/usuarios';
import { formatearValoracion } from '../comun/formato';
import { agregarPagina } from '../comun/mensajesAmigos';
import {
  alternarDeporte,
  errorDelTextoDeBusqueda,
  ESPERA_DE_BUSQUEDA_MS,
  etiquetaDeRelacion,
  MENSAJES_BUSQUEDA,
  mensajeSinResultados,
  textoDeDeportes,
} from '../comun/mensajesBusquedaUsuarios';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { BarraDeBusqueda } from './BarraDeBusqueda';
import { Boton } from './Boton';
import { Chip } from './FiltrosRapidos';
import { TituloConVolver } from './TituloConVolver';

type EstadoBusqueda =
  | { tipo: 'sinBuscar' }
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | {
      tipo: 'listo';
      usuarios: UsuarioEncontrado[];
      pagina: number;
      hayMas: boolean;
      cargandoMas: boolean;
      errorAlVerMas: boolean;
    };

/** Lo confirmado (FP paso 4) y los deportes elegidos (A1): cambian juntos y disparan la búsqueda. */
interface Busqueda {
  texto: string;
  deportes: number[];
}

/**
 * M – CU30 Buscar usuarios, dentro de la sección Amigos: busca mientras se escribe. Al abrir un resultado (A2) el perfil se apila encima:
 * con "Atrás" se vuelve a esta pantalla con la misma búsqueda.
 */
export function PantallaBuscarUsuarios() {
  const [texto, setTexto] = useState('');
  const [errorDelCampo, setErrorDelCampo] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);
  const [estado, setEstado] = useState<EstadoBusqueda>({ tipo: 'sinBuscar' });
  const [intento, setIntento] = useState(0);
  /** Cambia con cada búsqueda: un "ver más" de la anterior no se mezcla con los resultados nuevos. */
  const numeroDeBusqueda = useRef(0);

  // FP pasos 6 y 7, A1 paso 2: cada búsqueda o cambio de deportes vuelve a pedir la primera página
  useEffect(() => {
    if (busqueda === null) return;
    // Con el texto borrado se vuelve al inicio, pero se conservan los deportes elegidos
    if (busqueda.texto === '') {
      setEstado({ tipo: 'sinBuscar' });
      return;
    }
    let vigente = true;
    numeroDeBusqueda.current += 1;
    setEstado({ tipo: 'cargando' });
    buscarUsuarios(busqueda.texto, busqueda.deportes, 1)
      .then(({ usuarios, hayMas }) => {
        if (vigente) setEstado({ tipo: 'listo', usuarios, pagina: 1, hayMas, cargandoMas: false, errorAlVerMas: false });
      })
      .catch(() => {
        // ER1 (y 429): se informa y se puede reintentar; ER2 lo resuelve el cliente HTTP llevando al login
        if (vigente) setEstado({ tipo: 'error' });
      });
    return () => {
      vigente = false;
    };
  }, [busqueda, intento]);

  const confirmar = useCallback((nuevoTexto: string) => {
    setBusqueda((anterior) => ({ texto: nuevoTexto, deportes: anterior?.deportes ?? [] }));
  }, []);

  // FP pasos 3 a 5: con una pausa al escribir se busca solo; con menos letras que el mínimo se vuelve al inicio
  const textoBuscado = busqueda?.texto ?? '';
  useEffect(() => {
    const escrito = errorDelTextoDeBusqueda(texto) === null ? texto.trim() : '';
    if (escrito === textoBuscado) return;
    const temporizador = setTimeout(() => confirmar(escrito), ESPERA_DE_BUSQUEDA_MS);
    return () => clearTimeout(temporizador);
  }, [texto, textoBuscado, confirmar]);

  function cambiarTexto(nuevoTexto: string) {
    setErrorDelCampo(null);
    setTexto(nuevoTexto);
  }

  /** FP paso 4: con la tecla de búsqueda del teclado se busca sin esperar la pausa. */
  function buscar() {
    const error = errorDelTextoDeBusqueda(texto);
    setErrorDelCampo(error);
    if (error === null && texto.trim() !== textoBuscado) confirmar(texto.trim());
  }

  /** A1 paso 1. */
  function cambiarDeporte(id: number) {
    setBusqueda((anterior) => (anterior === null ? anterior : { ...anterior, deportes: alternarDeporte(anterior.deportes, id) }));
  }

  const verMas = useCallback(async () => {
    if (estado.tipo !== 'listo' || !estado.hayMas || estado.cargandoMas || busqueda === null) return;
    const numero = numeroDeBusqueda.current;
    setEstado({ ...estado, cargandoMas: true, errorAlVerMas: false });
    try {
      const siguiente = await buscarUsuarios(busqueda.texto, busqueda.deportes, estado.pagina + 1);
      if (numero !== numeroDeBusqueda.current) return;
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? {
              ...anterior,
              usuarios: agregarPagina(anterior.usuarios, siguiente.usuarios, (usuario) => usuario.id),
              pagina: anterior.pagina + 1,
              hayMas: siguiente.hayMas,
              cargandoMas: false,
            }
          : anterior,
      );
    } catch {
      if (numero !== numeroDeBusqueda.current) return;
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false, errorAlVerMas: true } : anterior));
    }
  }, [estado, busqueda]);

  const encabezado = (
    <View style={estilos.encabezado}>
      {/* FP paso 2 */}
      <BarraDeBusqueda
        texto={texto}
        etiqueta="Buscar por nombre"
        alCambiar={cambiarTexto}
        alConfirmar={buscar}
        conError={errorDelCampo !== null}
      />
      {errorDelCampo !== null ? (
        <Text style={estilos.errorDelCampo} accessibilityRole="alert">
          {errorDelCampo}
        </Text>
      ) : null}
      {busqueda !== null && busqueda.texto !== '' ? (
        <FiltroDeDeportes elegidos={busqueda.deportes} alCambiar={cambiarDeporte} />
      ) : null}
    </View>
  );

  return (
    // Sin el borde inferior: lo cubre la barra de navegación (CU39)
    <SafeAreaView style={estilos.pantalla} edges={['top', 'left', 'right']}>
      <View style={estilos.titulo}>
        <TituloConVolver titulo="Buscar usuarios" alVolver={() => router.back()} etiqueta="Volver a Amigos" />
      </View>
      <FlatList
        data={estado.tipo === 'listo' ? estado.usuarios : []}
        keyExtractor={(usuario) => usuario.id}
        renderItem={({ item }) => <RenglonDeUsuario usuario={item} />}
        ListHeaderComponent={encabezado}
        ListEmptyComponent={
          <SinResultados
            estado={estado}
            hayFiltro={(busqueda?.deportes.length ?? 0) > 0}
            alReintentar={() => setIntento((n) => n + 1)}
          />
        }
        ListFooterComponent={<PieDeLista estado={estado} alVerMas={verMas} />}
        onEndReached={verMas}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.contenido}
      />
    </SafeAreaView>
  );
}

/** A1: chips con los deportes activos. Si el catálogo no carga, la búsqueda sigue funcionando sin filtro. */
function FiltroDeDeportes({ elegidos, alCambiar }: { elegidos: number[]; alCambiar: (id: number) => void }) {
  const [deportes, setDeportes] = useState<Deporte[]>([]);

  useEffect(() => {
    let vigente = true;
    listarDeportes()
      .then((lista) => {
        if (vigente) setDeportes(lista);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);

  if (deportes.length === 0) return null;

  return (
    <View style={estilos.filtro}>
      <Text style={estilos.etiquetaFiltro}>Practica</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={estilos.chips}
        keyboardShouldPersistTaps="handled"
      >
        {deportes.map((deporte) => (
          <Chip
            key={deporte.id}
            texto={deporte.nombre}
            elegido={elegidos.includes(deporte.id)}
            alPresionar={() => alCambiar(deporte.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/** Lo que se ve cuando no hay renglones: inicio, cargando, error (ER1) o sin resultados (E1). */
function SinResultados({
  estado,
  hayFiltro,
  alReintentar,
}: {
  estado: EstadoBusqueda;
  hayFiltro: boolean;
  alReintentar: () => void;
}) {
  if (estado.tipo === 'sinBuscar') {
    return <Text style={[estilos.textoSuave, estilos.aviso]}>{MENSAJES_BUSQUEDA.inicio}</Text>;
  }
  if (estado.tipo === 'cargando') {
    return <ActivityIndicator style={estilos.cargando} color={colores.primario} accessibilityLabel="Buscando" />;
  }
  if (estado.tipo === 'error') {
    return (
      <View style={estilos.avisoDeFalla} accessibilityRole="alert">
        <Text style={estilos.textoFalla}>{MENSAJES_BUSQUEDA.errorAlBuscar}</Text>
        <Boton texto="Reintentar" variante="secundario" alPresionar={alReintentar} />
      </View>
    );
  }
  return (
    <Text style={[estilos.textoSuave, estilos.aviso]} accessibilityLiveRegion="polite">
      {mensajeSinResultados(hayFiltro)}
    </Text>
  );
}

function PieDeLista({ estado, alVerMas }: { estado: EstadoBusqueda; alVerMas: () => void }) {
  if (estado.tipo !== 'listo') return null;
  if (estado.cargandoMas) return <ActivityIndicator style={estilos.cargando} color={colores.primario} />;
  if (estado.errorAlVerMas) {
    return (
      <View style={estilos.avisoDeFalla} accessibilityRole="alert">
        <Text style={estilos.textoFalla}>{MENSAJES_BUSQUEDA.errorAlVerMas}</Text>
        <Boton texto="Reintentar" variante="secundario" alPresionar={alVerMas} />
      </View>
    );
  }
  return null;
}

/** FP paso 7 y A2: nombre, foto, deportes, valoración y relación; al tocarlo se abre su perfil. */
function RenglonDeUsuario({ usuario }: { usuario: UsuarioEncontrado }) {
  const relacion = etiquetaDeRelacion(usuario.relacion);
  const deportes = textoDeDeportes(usuario.deportes);
  const valoracion =
    usuario.valoracionPromedio === null ? 'Sin valoraciones' : `★ ${formatearValoracion(usuario.valoracionPromedio)}`;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Ver el perfil de ${usuario.nombre}${relacion !== null ? `, ${relacion}` : ''}`}
      onPress={() => router.push(`/perfil/${usuario.id}`)}
      style={({ pressed }) => [estilos.renglon, pressed ? estilos.renglonPresionado : null]}
    >
      <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={44} />
      <View style={estilos.datos}>
        <View style={estilos.fila}>
          <Text style={estilos.nombre} numberOfLines={1}>
            {usuario.nombre}
          </Text>
          {relacion !== null ? <Text style={estilos.relacion}>{relacion}</Text> : null}
        </View>
        <Text style={estilos.detalle} numberOfLines={2}>
          {deportes !== '' ? `${valoracion} · ${deportes}` : valoracion}
        </Text>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  titulo: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  contenido: { paddingHorizontal: 20, paddingBottom: 32 },
  encabezado: { gap: 12, paddingBottom: 8 },
  errorDelCampo: { fontFamily: fuentes.texto, fontSize: 13, color: colores.error },
  filtro: { gap: 6 },
  etiquetaFiltro: { fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
  chips: { gap: 8, paddingRight: 8 },
  aviso: { textAlign: 'center', paddingVertical: 24 },
  textoSuave: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.textoSuave },
  cargando: { marginVertical: 24 },
  avisoDeFalla: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, gap: 12, marginVertical: 12 },
  textoFalla: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  renglonPresionado: { backgroundColor: colores.superficieSutil },
  datos: { flex: 1, gap: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  nombre: { flexShrink: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
  // FP paso 7: relación de amistad (fondo suave con el texto de su mismo rol)
  relacion: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: colores.primarioClaro,
    color: colores.primarioOscuro,
    fontFamily: fuentes.texto,
    fontWeight: '700',
    fontSize: 13,
  },
  detalle: { fontFamily: fuentes.texto, fontSize: 14, color: colores.textoSuave },
});
