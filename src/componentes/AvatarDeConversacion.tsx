import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import type { ConversacionChat } from '../api/mensajeria';
import { colores } from '../comun/tema';
import { Avatar } from './Avatar';

/** Foto o iniciales del interlocutor; si cerró su cuenta, una silueta. */
export function AvatarDeConversacion({
  interlocutor,
  tamano,
}: {
  interlocutor: ConversacionChat['interlocutor'];
  tamano: number;
}) {
  if (interlocutor.id !== null) {
    return <Avatar nombre={interlocutor.nombre} fotoUrl={interlocutor.fotoUrl} tamano={tamano} />;
  }
  return (
    <View
      style={[estilos.cerrada, { width: tamano, height: tamano, borderRadius: tamano / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name="person-outline" size={tamano / 2} color={colores.textoSuave} />
    </View>
  );
}

const estilos = StyleSheet.create({
  cerrada: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.superficieSutil },
});
