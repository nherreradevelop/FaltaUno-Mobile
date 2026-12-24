import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MENSAJES_AMIGOS, TEXTO_CONFIRMAR_ELIMINAR } from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from '../componentes/Avatar';
import { Boton } from '../componentes/Boton';
import { HojaInferior } from '../componentes/HojaInferior';
import type { ElementoDeAmigos } from './useListaDeAmigos';

interface PropsOpciones {
  amigo: ElementoDeAmigos;
  alCerrar: () => void;
  alEliminar: (amigo: ElementoDeAmigos) => void;
}

/** "Más opciones" de un amigo. A3 pasos 3 y 4: eliminar pide confirmación. */
export function OpcionesDeAmigo({ amigo, alCerrar, alEliminar }: PropsOpciones) {
  const [confirmando, setConfirmando] = useState(false);
  const { id, nombre, fotoUrl } = amigo.usuario;

  function irA(ruta: `/perfil/${string}` | `/mensajes/usuario/${string}`) {
    alCerrar();
    router.push(ruta);
  }

  function eliminar() {
    alCerrar();
    alEliminar(amigo);
  }

  if (confirmando) {
    return <ConfirmarEliminacion nombre={nombre} alConfirmar={eliminar} alCancelar={alCerrar} />;
  }

  return (
    <HojaInferior alCerrar={alCerrar}>
      <View style={estilos.encabezado}>
        <Avatar nombre={nombre} fotoUrl={fotoUrl} tamano={48} />
        <Text style={estilos.nombre} accessibilityRole="header">
          {nombre}
        </Text>
      </View>
      <Opcion icono="person-outline" texto="Ver perfil" alPresionar={() => irA(`/perfil/${id}`)} />
      <Opcion icono="chatbubble-outline" texto="Enviar mensaje" alPresionar={() => irA(`/mensajes/usuario/${id}`)} />
      <Opcion icono="person-remove-outline" texto="Eliminar amigo" esPeligrosa alPresionar={() => setConfirmando(true)} />
    </HojaInferior>
  );
}

interface PropsOpcion {
  icono: ComponentProps<typeof Ionicons>['name'];
  texto: string;
  esPeligrosa?: boolean;
  alPresionar: () => void;
}

function Opcion({ icono, texto, esPeligrosa = false, alPresionar }: PropsOpcion) {
  const color = esPeligrosa ? colores.error : colores.texto;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={alPresionar}
      style={({ pressed }) => [estilos.opcion, pressed ? estilos.opcionPresionada : null]}
    >
      <Ionicons name={icono} size={20} color={color} />
      <Text style={[estilos.textoOpcion, { color }]}>{texto}</Text>
    </Pressable>
  );
}

interface PropsConfirmacion {
  nombre: string;
  alConfirmar: () => void;
  alCancelar: () => void;
}

function ConfirmarEliminacion({ nombre, alConfirmar, alCancelar }: PropsConfirmacion) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={alCancelar}>
      <View style={estilos.fondo}>
        <View style={estilos.tarjeta} accessibilityViewIsModal>
          <Text style={estilos.titulo} accessibilityRole="header">
            {MENSAJES_AMIGOS.confirmarEliminar(nombre)}
          </Text>
          <Text style={estilos.detalle}>{MENSAJES_AMIGOS.detalleDeEliminar}</Text>
          <Boton texto={TEXTO_CONFIRMAR_ELIMINAR} variante="peligro" alPresionar={alConfirmar} />
          <Boton texto="Cancelar" variante="secundario" alPresionar={alCancelar} />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 12 },
  nombre: { flex: 1, fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 20, color: colores.texto },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: 12 },
  opcionPresionada: { backgroundColor: colores.superficieSutil },
  textoOpcion: { fontFamily: fuentes.texto, fontWeight: '600', fontSize: 15 },
  fondo: { flex: 1, backgroundColor: colores.velo, justifyContent: 'center', padding: 24 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: 20, padding: 24, gap: 10 },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, lineHeight: 27, color: colores.texto },
  detalle: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.textoSuave, marginBottom: 10 },
});
