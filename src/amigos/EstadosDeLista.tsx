import { StyleSheet, Text, View } from 'react-native';
import { MENSAJES_AMIGOS } from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { Boton } from '../componentes/Boton';

/** ER1: la lista, o su página siguiente, no se pudo cargar. */
export function ErrorDeLista({ alReintentar }: { alReintentar: () => void }) {
  return (
    <View style={estilos.aviso} accessibilityRole="alert">
      <Text style={estilos.texto}>{MENSAJES_AMIGOS.errorAlCargar}</Text>
      <Boton texto="Reintentar" variante="secundario" alPresionar={alReintentar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: { backgroundColor: colores.errorFondo, borderRadius: 14, padding: 14, gap: 12, marginVertical: 12 },
  texto: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
});
