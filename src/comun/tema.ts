/**
 * Paleta única de la app, por roles (lineamientos FaltaUno, "Colores y botones"). Mismos roles que :root en la web.
 * Ningún color se escribe a mano fuera de este archivo. Un color nuevo entra por PR, en web y mobile a la vez.
 */
export const colores = {
  // Neutros
  fondo: '#FFF7ED',
  /** Tarjetas, inputs, menús. */
  superficie: '#FFFFFF',
  /** Esqueletos de carga. */
  superficieSutil: '#F3E9DC',
  borde: '#D9CBB8',
  /** Recuadros sobre fondos de color (semáforo y hora de la actividad en el pronóstico). Igual que en la web. */
  superficieTranslucida: 'rgba(255, 255, 255, 0.45)',
  /** Noche. */
  texto: '#192744',
  textoSuave: '#5B6480',
  // Marca (azul)
  primario: '#204DDA',
  /** primarioFuerte: presionado y texto sobre primarioClaro. */
  primarioOscuro: '#1A3DAE',
  /** primarioSuave. */
  primarioClaro: '#E5EBFB',
  /** Texto e íconos sobre primario, error y avatares. */
  sobrePrimario: '#FFFFFF',
  /** Pronóstico (CU15): fondo celeste de la tarjeta del clima, siempre con texto `texto` (8,3:1). */
  /** Fondo de marca oscuro: ícono en modo oscuro, pantalla de carga y animación de inicio. Encima va `fondo` (crema). */
  noche: '#0D1226',
  pronostico: '#7CCBF8',
  /** Luces del semáforo del pronóstico, saturadas para que brillen: solo sobre el fondo `texto`; el veredicto va en texto. */
  semaforoRojo: '#FF3B30',
  semaforoAmarillo: '#FFD60A',
  semaforoVerde: '#30D158',
  // Acento (naranja): botón principal y detalles. Con texto encima, siempre sobreAcento
  acento: '#F26A21',
  acentoOscuro: '#C2410C',
  acentoSuave: '#FFE3D2',
  /** Texto sobre acentoSuave. */
  acentoTexto: '#9A3A0B',
  /** Presionado del botón principal (5,6:1 con sobreAcento). */
  acentoClaro: '#F47F3E',
  /** Texto e íconos sobre acento: el blanco no llega a 4.5:1. */
  sobreAcento: '#192744',
  // Sección financiera: mismos tonos que la web.
  finanzasPrimario: '#197D87',
  finanzasFuerte: '#125763',
  finanzasSuave: '#D4EFED',
  finanzasMedio: '#6EC6C7',
  balancesPrimario: '#24755D',
  balancesSuave: '#E0F1E7',
  // Estados
  exito: '#2D5A2D',
  exitoSuave: '#E3EFE3',
  advertencia: '#9A4A0C',
  advertenciaSuave: '#FDF0E3',
  error: '#B3261E',
  /** errorSuave. */
  errorFondo: '#FDECEA',
  // Terceros: atribución de Google Maps (color pedido por Google)
  atribucionGoogle: '#5E5E5E',
  // Capas
  /** Fondo detrás de diálogos y menús modales. */
  velo: 'rgba(25, 39, 68, 0.4)',
} as const;

/** Relieve suave de las tarjetas, compartido entre gastos y pagos. */
export const sombraSuave = {
  shadowColor: colores.texto,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 4,
  elevation: 2,
} as const;

/** Fondo de los avatares con iniciales (siempre con texto sobrePrimario). Se eligen con colorDeAvatar(nombre). */
export const coloresDeAvatar = ['#B45309', '#204DDA', '#2E7D4F', '#6D4AA3', '#0F766E', '#1A3DAE'] as const;

/** Opacidad de todo control deshabilitado. */
export const OPACIDAD_DESHABILITADO = 0.6;

export const fuentes = {
  texto: 'Figtree',
  titulos: 'BricolageGrotesque',
} as const;
