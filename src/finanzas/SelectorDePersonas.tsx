import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PersonaGasto } from '../api/gastos';
import { Boton } from '../componentes/Boton';
import { HojaInferior } from '../componentes/HojaInferior';
import { colores } from '../comun/tema';
import { EncabezadoDeHoja } from './EncabezadoDeHoja';
import { comunes } from './estilos';

interface PropsPagador {
  personas: PersonaGasto[];
  elegidaId: string;
  nombreDe: (persona: PersonaGasto) => string;
  alElegir: (personaId: string) => void;
  alCerrar: () => void;
}

/** CU23 paso 4: una sola persona pagó. */
export function SelectorDePagador({ personas, elegidaId, nombreDe, alElegir, alCerrar }: PropsPagador) {
  return (
    <HojaInferior alCerrar={alCerrar}>
      <EncabezadoDeHoja titulo="¿Quién pagó?" alCerrar={alCerrar} />
      <ScrollView contentContainerStyle={estilos.lista} accessibilityRole="radiogroup">
        {personas.map((persona) => (
          <Opcion
            key={persona.id}
            elegida={persona.id === elegidaId}
            titulo={nombreDe(persona)}
            alPresionar={() => alElegir(persona.id)}
          />
        ))}
      </ScrollView>
    </HojaInferior>
  );
}

interface PropsReparto {
  personas: PersonaGasto[];
  paraTodos: boolean;
  elegidas: string[];
  /** Qué pasa si cambia quiénes participan. */
  aclaracionDeTodos: string;
  nombreDe: (persona: PersonaGasto) => string;
  alCambiar: (cambios: { paraTodos?: boolean; participantes?: string[] }) => void;
  alCerrar: () => void;
}

/** CU23 paso 5 y RN8: entre todos, o solo las personas elegidas. */
export function SelectorDeReparto({
  personas,
  paraTodos,
  elegidas,
  aclaracionDeTodos,
  nombreDe,
  alCambiar,
  alCerrar,
}: PropsReparto) {
  function alternar(personaId: string) {
    const estaElegida = elegidas.includes(personaId);
    alCambiar({ participantes: estaElegida ? elegidas.filter((id) => id !== personaId) : [...elegidas, personaId] });
  }
  const faltaElegir = !paraTodos && elegidas.length === 0;
  return (
    <HojaInferior alCerrar={alCerrar}>
      <EncabezadoDeHoja titulo="¿Entre quiénes se divide?" alCerrar={alCerrar} />
      <ScrollView contentContainerStyle={estilos.lista}>
        <Opcion
          elegida={paraTodos}
          titulo={`Todos los participantes (${personas.length})`}
          detalle={aclaracionDeTodos}
          alPresionar={() => alCambiar({ paraTodos: true })}
        />
        <Opcion
          elegida={!paraTodos}
          titulo="Elegir personas"
          detalle="Para gastos que no son de todos."
          alPresionar={() => alCambiar({ paraTodos: false })}
        />
        {!paraTodos ? (
          <View style={estilos.personas}>
            {personas.map((persona) => (
              <Pressable
                key={persona.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: elegidas.includes(persona.id) }}
                onPress={() => alternar(persona.id)}
                style={estilos.persona}
              >
                <Ionicons
                  name={elegidas.includes(persona.id) ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={elegidas.includes(persona.id) ? colores.primario : colores.textoSuave}
                />
                <Text style={[comunes.texto, comunes.flex]}>{nombreDe(persona)}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {faltaElegir ? <Text style={comunes.error}>Elegí al menos una persona.</Text> : null}
      </ScrollView>
      <Boton texto="Listo" deshabilitado={faltaElegir} alPresionar={alCerrar} />
    </HojaInferior>
  );
}

interface PropsOpcion {
  elegida: boolean;
  titulo: string;
  detalle?: string;
  alPresionar: () => void;
}

function Opcion({ elegida, titulo, detalle, alPresionar }: PropsOpcion) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida }}
      onPress={alPresionar}
      style={[estilos.opcion, elegida ? estilos.opcionElegida : null]}
    >
      <Ionicons
        name={elegida ? 'radio-button-on' : 'radio-button-off'}
        size={24}
        color={elegida ? colores.primario : colores.textoSuave}
      />
      <View style={comunes.flex}>
        <Text style={comunes.subtitulo}>{titulo}</Text>
        {detalle ? <Text style={comunes.chico}>{detalle}</Text> : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: 10, paddingVertical: 14 },
  opcion: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  opcionElegida: { borderColor: colores.primario, backgroundColor: colores.primarioClaro },
  personas: { paddingHorizontal: 14 },
  persona: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
