import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ErrorDeLista } from '../amigos/EstadosDeLista';
import { useListaDeAmigos } from '../amigos/useListaDeAmigos';
import { MENSAJES_AMIGOS } from '../comun/mensajesAmigos';
import { colores, fuentes } from '../comun/tema';
import { Avatar } from './Avatar';
import { BotonRedondo } from './BotonRedondo';
import { HojaInferior } from './HojaInferior';

/** Esta hoja no opera sobre los amigos: no hay avisos para mostrar. */
const sinAvisos = () => undefined;

/** CU07 FP paso 1: elegir a un amigo para iniciar una conversación o seguir la que ya existe. */
export function NuevoMensaje({ alCerrar }: { alCerrar: () => void }) {
  const { estado, reintentar, verMas } = useListaDeAmigos('amigos', sinAvisos);

  function elegir(usuarioId: string) {
    alCerrar();
    router.push(`/mensajes/usuario/${usuarioId}`);
  }

  return (
    <HojaInferior alCerrar={alCerrar} alta>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo} accessibilityRole="header">
          ¿A quién le escribís?
        </Text>
        <BotonRedondo icono="close" etiqueta="Cerrar" alPresionar={alCerrar} />
      </View>
      {estado.tipo === 'cargando' ? (
        <ActivityIndicator style={estilos.cargando} color={colores.primario} accessibilityLabel="Cargando" />
      ) : null}
      {estado.tipo === 'error' ? <ErrorDeLista alReintentar={reintentar} /> : null}
      {estado.tipo === 'listo' ? (
        <FlatList
          data={estado.elementos}
          keyExtractor={(amigo) => amigo.clave}
          onEndReached={estado.errorAlVerMas ? undefined : verMas}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={<Text style={estilos.vacio}>{MENSAJES_AMIGOS.vacio.amigos}</Text>}
          ListFooterComponent={estado.errorAlVerMas ? <ErrorDeLista alReintentar={verMas} /> : undefined}
          renderItem={({ item: { usuario } }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Escribirle a ${usuario.nombre}`}
              onPress={() => elegir(usuario.id)}
              style={({ pressed }) => [estilos.amigo, pressed ? estilos.amigoPresionado : null]}
            >
              <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={44} />
              <Text style={estilos.nombre} numberOfLines={1}>
                {usuario.nombre}
              </Text>
            </Pressable>
          )}
        />
      ) : null}
    </HojaInferior>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 12, paddingBottom: 6 },
  titulo: { flex: 1, fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 20, color: colores.texto },
  cargando: { marginVertical: 24 },
  vacio: { padding: 12, fontFamily: fuentes.texto, fontSize: 15, lineHeight: 22, color: colores.textoSuave },
  amigo: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 12, borderRadius: 12 },
  amigoPresionado: { backgroundColor: colores.superficieSutil },
  nombre: { flex: 1, fontFamily: fuentes.texto, fontWeight: '700', fontSize: 16, color: colores.texto },
});
