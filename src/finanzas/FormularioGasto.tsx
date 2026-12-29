import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Comprobante, DatosGasto, Gasto, PersonaGasto } from '../api/gastos';
import { Boton } from '../componentes/Boton';
import { BotonRedondo } from '../componentes/BotonRedondo';
import { Campo } from '../componentes/Campo';
import { avisoDeRecalculo, describirReparto, esPropia, ordenarPersonas } from '../comun/finanzas';
import {
  datosDelFormulario,
  formularioDeGasto,
  formularioDeGastoNuevo,
  leerMontoGasto,
  nombrePersona,
  previsualizarReparto,
  validarFormularioGasto,
  type FormularioGasto as DatosDelFormulario,
} from '../comun/gastos';
import { colores } from '../comun/tema';
import type { EstadoOperacion } from '../hooks/useOperacion';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { CampoComprobante } from './CampoComprobante';
import { CampoMonto } from './CampoMonto';
import { comunes } from './estilos';
import { Pildora } from './Pildora';
import { SelectorDePagador, SelectorDeReparto } from './SelectorDePersonas';

interface Props {
  actividadId: string;
  /** null para uno nuevo (CU23). */
  gasto: Gasto | null;
  opciones: OpcionesFinanzas;
  operacion: EstadoOperacion;
  alGuardar: (datos: DatosGasto) => Promise<boolean>;
  /** Trae los datos actuales si otra persona lo cambió (CU24 E3). */
  alRevisar: () => void;
  alCerrar: () => void;
}

/** CU23 y CU24, a pantalla completa. El borrador se conserva ante errores; el reparto lo vuelve a calcular la API. */
export function FormularioGasto({ actividadId, gasto, opciones, operacion, alGuardar, alRevisar, alCerrar }: Props) {
  const personas = ordenarPersonas(opciones);
  const [formulario, setFormulario] = useState<DatosDelFormulario>(() =>
    gasto ? formularioDeGasto(gasto) : formularioDeGastoNuevo(personas, opciones.participacionActualId),
  );
  const [comprobante, setComprobante] = useState<Comprobante | null>(gasto?.comprobante ?? null);
  const [subiendo, setSubiendo] = useState(false);
  const [visitados, setVisitados] = useState<Record<string, boolean>>({});
  const [enviado, setEnviado] = useState(false);
  const [selector, setSelector] = useState<'pagador' | 'reparto' | null>(null);

  const estaCerrado = gasto?.cerrado ?? false;
  // CU24 RN10: a un gasto que ya existía sin comprobante no se le pide
  const exigeComprobante = opciones.comprobanteObligatorio && (gasto === null || gasto.comprobante !== null);
  const errores = validarFormularioGasto(formulario, exigeComprobante);
  const error = (campo: string) => operacion.campos[campo] ?? (enviado || visitados[campo] ? errores[campo] : undefined);
  const bloqueado = operacion.ocupado || operacion.estaPendiente;

  function cambiar(cambios: Partial<DatosDelFormulario>) {
    setFormulario((actual) => ({ ...actual, ...cambios }));
  }
  function visitar(campo: string) {
    setVisitados((actual) => ({ ...actual, [campo]: true }));
  }
  function nombreDe(persona: PersonaGasto): string {
    const soyYo = persona.invitadoId === null && esPropia(opciones, persona.participacionId);
    return soyYo ? 'Vos' : nombrePersona(personas, persona.id);
  }
  async function guardar() {
    setEnviado(true);
    if (Object.keys(errores).length > 0) return;
    if (await alGuardar(datosDelFormulario(formulario))) alCerrar();
  }

  const pagador = personas.find((persona) => persona.id === formulario.pagadorId);
  const cantidadElegida = formulario.participantes.length;
  const textoDeElegidas = cantidadElegida === 1 ? '1 persona' : `${cantidadElegida} personas`;
  const textoDelReparto = formulario.paraTodos ? `Todos (${personas.length})` : textoDeElegidas;

  return (
    // Dentro de un Modal el SafeAreaView necesita su propio proveedor para conocer el notch y el borde inferior
    <SafeAreaProvider>
      <SafeAreaView style={comunes.pantalla}>
        <KeyboardAvoidingView style={comunes.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={estilos.encabezado}>
            <BotonRedondo icono="close" etiqueta="Cancelar" alPresionar={alCerrar} />
            <Text style={comunes.titulo} accessibilityRole="header">
              {gasto ? 'Editar gasto' : 'Nuevo gasto'}
            </Text>
          </View>
          <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <AvisoDeOperacion operacion={operacion} alConfirmar={alCerrar} />
            {operacion.codigo === 'GASTO_MODIFICADO' ? (
              <Boton texto="Cargar versión actual" variante="secundario" alPresionar={alRevisar} />
            ) : null}
            {estaCerrado ? (
              <Text style={comunes.avisoInfo}>
                Alguien de este gasto ya salió de la actividad: solo podés cambiar en qué se gastó y el comprobante.
              </Text>
            ) : null}
            <CampoMonto
              etiqueta="Monto total del gasto"
              valor={formulario.monto}
              error={error('montoCentesimos')}
              enfocar={gasto === null}
              soloLectura={estaCerrado || bloqueado}
              alCambiar={(monto) => cambiar({ monto })}
              alSalir={() => formulario.monto && visitar('montoCentesimos')}
            />
            <Campo
              etiqueta="¿En qué se gastó?"
              value={formulario.concepto}
              maxLength={150}
              editable={!bloqueado}
              error={error('concepto')}
              onChangeText={(concepto) => cambiar({ concepto })}
              onBlur={() => visitar('concepto')}
            />
            {!estaCerrado ? (
              <>
                <View style={estilos.renglon}>
                  <Text style={comunes.subtitulo}>Pagó</Text>
                  <Pildora
                    texto={pagador ? nombreDe(pagador) : 'Elegir'}
                    etiqueta={`Pagó ${pagador ? nombreDe(pagador) : 'sin elegir'}. Cambiar`}
                    icono="chevron-down"
                    elegida
                    deshabilitada={bloqueado}
                    alPresionar={() => setSelector('pagador')}
                  />
                </View>
                {error('pagadorId') ? <Text style={comunes.error}>{error('pagadorId')}</Text> : null}
                <View style={estilos.renglon}>
                  <Text style={comunes.subtitulo}>Se divide entre</Text>
                  <Pildora
                    texto={textoDelReparto}
                    etiqueta={`Se divide entre ${textoDelReparto}. Cambiar`}
                    icono="chevron-down"
                    elegida
                    deshabilitada={bloqueado}
                    alPresionar={() => setSelector('reparto')}
                  />
                </View>
                {error('participantes') ? <Text style={comunes.error}>{error('participantes')}</Text> : null}
                <VistaPreviaDelReparto formulario={formulario} opciones={opciones} />
              </>
            ) : null}
            <CampoComprobante
              actividadId={actividadId}
              valor={comprobante}
              obligatorio={exigeComprobante}
              deshabilitado={bloqueado}
              error={error('comprobanteId')}
              alSubir={setSubiendo}
              alCambiar={(nuevo) => {
                setComprobante(nuevo);
                cambiar({ comprobanteId: nuevo?.id ?? null });
              }}
            />
          </ScrollView>
          <View style={comunes.barraInferior}>
            <Boton
              texto={gasto ? 'Guardar cambios' : 'Guardar gasto'}
              cargando={operacion.ocupado}
              deshabilitado={bloqueado || subiendo}
              alPresionar={() => void guardar()}
            />
          </View>
        </KeyboardAvoidingView>
        {selector === 'pagador' ? (
          <SelectorDePagador
            personas={personas}
            elegidaId={formulario.pagadorId}
            nombreDe={nombreDe}
            alElegir={(pagadorId) => {
              cambiar({ pagadorId });
              setSelector(null);
            }}
            alCerrar={() => setSelector(null)}
          />
        ) : null}
        {selector === 'reparto' ? (
          <SelectorDeReparto
            personas={personas}
            paraTodos={formulario.paraTodos}
            elegidas={formulario.participantes}
            aclaracionDeTodos={avisoDeRecalculo(opciones.estado)}
            nombreDe={nombreDe}
            alCambiar={cambiar}
            alCerrar={() => {
              visitar('participantes');
              setSelector(null);
            }}
          />
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** CU23 paso 6: cuánto le toca a cada uno, y quién paga también por sus invitados (RN4). */
function VistaPreviaDelReparto({ formulario, opciones }: { formulario: DatosDelFormulario; opciones: OpcionesFinanzas }) {
  const elegidas = formulario.paraTodos ? opciones.personas.map((persona) => persona.id) : formulario.participantes;
  const partes = previsualizarReparto(leerMontoGasto(formulario.monto), elegidas, opciones.personas);
  const reparto = describirReparto(partes, opciones);
  if (reparto === null) return null;
  return (
    <View style={estilos.reparto} accessibilityLiveRegion="polite">
      <Text style={comunes.subtitulo}>{reparto.porPersona}</Text>
      {reparto.notas.map((nota) => (
        <Text key={nota} style={[comunes.suave, { color: colores.texto }]}>
          {nota}
        </Text>
      ))}
      {formulario.paraTodos ? <Text style={comunes.chico}>{avisoDeRecalculo(opciones.estado)}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  contenido: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 18 },
  renglon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  reparto: { padding: 14, gap: 4, borderRadius: 14, backgroundColor: colores.superficieSutil },
});
