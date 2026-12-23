import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { removerParticipante } from '../api/actividades';
import {
  LARGO_MAXIMO_MOTIVO_REMOCION,
  motivoParaEnviar,
  removerConResultado,
  textoDeInvitadosARemover,
  tituloDeRemocion,
  type ResultadoDeRemocionCerrada,
} from '../comun/remocionDeParticipante';
import { colores, fuentes } from '../comun/tema';
import { Boton } from './Boton';

interface PropsDialogo {
  actividadId: string;
  participante: { id: string; nombre: string; invitadosExternos: string[] };
  /** Cualquier resultado que cierra la confirmación (FP paso 9, E1, E2…). */
  alTerminar: (resultado: ResultadoDeRemocionCerrada) => void;
  /** A1: cerrar sin confirmar deja al participante en la actividad. */
  alCancelar: () => void;
}

/**
 * CU31 pasos 3 a 9: confirmación explícita (RN6) con el nombre, sus invitados externos (RN4) y un motivo opcional.
 * Si falla (ER1), queda abierta con lo que se escribió para reintentar.
 */
export function DialogoDeRemocion({ actividadId, participante, alTerminar, alCancelar }: PropsDialogo) {
  const [motivo, setMotivo] = useState('');
  const [removiendo, setRemoviendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textoDeInvitados = textoDeInvitadosARemover(participante.invitadosExternos);

  async function confirmar() {
    setRemoviendo(true);
    setError(null);
    const resultado = await removerConResultado(
      () => removerParticipante(actividadId, participante.id, motivoParaEnviar(motivo)),
      participante.nombre,
    );
    if (resultado.cerrar) {
      alTerminar(resultado);
      return;
    }
    setError(resultado.mensaje); // ER1
    setRemoviendo(false);
  }

  function cancelar() {
    if (!removiendo) alCancelar();
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={cancelar}>
      <KeyboardAvoidingView style={estilos.fondo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={estilos.tarjeta}>
          <Text style={estilos.titulo} accessibilityRole="header">
            {tituloDeRemocion(participante.nombre)}
          </Text>
          {textoDeInvitados ? <Text style={estilos.invitados}>{textoDeInvitados}</Text> : null}

          <Text style={estilos.etiqueta}>Motivo (opcional)</Text>
          <TextInput
            accessibilityLabel="Motivo (opcional)"
            style={estilos.motivo}
            multiline
            maxLength={LARGO_MAXIMO_MOTIVO_REMOCION}
            value={motivo}
            onChangeText={setMotivo}
            editable={!removiendo}
            textAlignVertical="top"
          />

          {error ? (
            <View style={estilos.aviso} accessibilityRole="alert">
              <Text style={estilos.textoAviso}>{error}</Text>
            </View>
          ) : null}

          <View style={estilos.acciones}>
            <Boton texto="Remover participante" variante="peligro" alPresionar={() => void confirmar()} cargando={removiendo} />
            <Boton texto="Cancelar" variante="secundario" alPresionar={cancelar} deshabilitado={removiendo} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colores.velo, justifyContent: 'center', padding: 20 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: 20, padding: 20, gap: 10 },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '700', fontSize: 20, color: colores.texto, marginBottom: 6 },
  invitados: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 21, color: colores.textoSuave },
  etiqueta: { fontFamily: fuentes.texto, fontSize: 14, fontWeight: '600', color: colores.texto },
  motivo: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fuentes.texto,
    fontSize: 16,
    color: colores.texto,
    backgroundColor: colores.superficie,
  },
  aviso: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14 },
  textoAviso: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
  acciones: { gap: 10, marginTop: 6 },
});
