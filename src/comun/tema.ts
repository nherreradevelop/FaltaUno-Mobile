import { Appearance } from 'react-native';
import { indiceDeAvatar } from './formato';

/**
 * Paleta única de la app, por roles (lineamientos FaltaUno, "Colores y botones"). Mismos roles que :root en la web.
 * Ningún color se escribe a mano fuera de este archivo. Un color nuevo entra por PR, en web y mobile a la vez.
 */
const coloresClaros = {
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
  /** Fondo de marca oscuro: ícono en modo oscuro, pantalla de carga y animación de inicio, igual en los dos modos. */
  noche: '#0D1226',
  /** Lo que va sobre noche (puntos y nombre del logo), igual en los dos modos. */
  crema: '#FFF7ED',
  /** Pronóstico (CU15): fondo de la tarjeta del clima, siempre con texto `texto`. */
  pronostico: '#7CCBF8',
  /** Título de la tarjeta del pronóstico. */
  pronosticoEtiqueta: '#192744',
  /** Cápsula del semáforo del pronóstico y sus luces apagadas: iguales en los dos modos, para que la encendida brille. */
  semaforoFondo: '#192744',
  semaforoApagada: '#5B6480',
  /** Luces del semáforo, saturadas para que brillen: solo sobre semaforoFondo; el veredicto va en texto. */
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
  // Sección financiera (gastos y balances) con los tonos de la paleta: gastos en azul, balances en celeste. Igual que la web.
  finanzasPrimario: '#204DDA',
  finanzasFuerte: '#1A3DAE',
  finanzasSuave: '#E5EBFB',
  finanzasMedio: '#6385E8',
  balancesPrimario: '#0B5FA8',
  balancesSuave: '#E3F2FD',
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
};

/**
 * Modo oscuro: mismos roles con otros tonos. Contrastes medidos (WCAG AA): texto 15,3:1 y textoSuave 8,4:1 sobre
 * superficie; primario 6,6:1; en el oscuro, sobrePrimario pasa a noche porque los fondos de color son claros.
 */
const coloresOscuros: typeof coloresClaros = {
  /** Casi negro. */
  fondo: '#08090D',
  superficie: '#151925',
  superficieSutil: '#20263A',
  borde: '#2C3450',
  superficieTranslucida: 'rgba(255, 255, 255, 0.08)',
  texto: '#F3EFE8',
  textoSuave: '#A9B3CC',
  primario: '#7B9BF7',
  primarioOscuro: '#B9C9FB',
  primarioClaro: '#1F2D5C',
  sobrePrimario: '#0D1226',
  noche: '#0D1226',
  crema: '#FFF7ED',
  /** Como el mockup "Pronóstico · B noche", con el título en naranja (5,9:1). */
  pronostico: '#1B2540',
  pronosticoEtiqueta: '#F2894F',
  semaforoFondo: '#192744',
  semaforoApagada: '#5B6480',
  semaforoRojo: '#FF3B30',
  semaforoAmarillo: '#FFD60A',
  semaforoVerde: '#30D158',
  acento: '#F26A21',
  acentoOscuro: '#F58A4C',
  acentoSuave: '#4A2A1A',
  acentoTexto: '#FFB98F',
  acentoClaro: '#F58A4C',
  sobreAcento: '#0D1226',
  finanzasPrimario: '#7B9BF7',
  finanzasFuerte: '#B9C9FB',
  finanzasSuave: '#1F2D5C',
  finanzasMedio: '#5B7FE8',
  balancesPrimario: '#7CCBF8',
  balancesSuave: '#12304A',
  exito: '#8FD19E',
  exitoSuave: '#173322',
  advertencia: '#F5B36B',
  advertenciaSuave: '#3D2A14',
  error: '#F28B82',
  errorFondo: '#3B1A1A',
  atribucionGoogle: '#5E5E5E',
  velo: 'rgba(0, 0, 0, 0.6)',
};

/**
 * Modo de color del celular al abrir la app. Los estilos se arman una sola vez al cargar (StyleSheet.create),
 * así que si se cambia el modo con la app abierta, el cambio se ve la próxima vez que se abre.
 */
export const modoOscuro = Appearance.getColorScheme() === 'dark';

export const colores = modoOscuro ? coloresOscuros : coloresClaros;

/** Relieve suave de las tarjetas, compartido entre gastos y pagos. */
export const sombraSuave = {
  shadowColor: colores.texto,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 4,
  elevation: 2,
} as const;

/** Fondo de los avatares con iniciales (siempre con texto sobrePrimario, 4.5:1 o más). Se eligen con colorDeAvatar(nombre). */
export const coloresDeAvatar = modoOscuro
  ? (['#F5A35B', '#7B9BF7', '#6CC48F', '#B79AE0', '#4FC4B8', '#A3B8F8'] as const)
  : (['#B45309', '#204DDA', '#2E7D4F', '#6D4AA3', '#0F766E', '#1A3DAE'] as const);

/** Color de fondo del avatar con iniciales: siempre el mismo para el mismo nombre, para distinguir personas en las listas. */
export function colorDeAvatar(nombre: string): string {
  return coloresDeAvatar[indiceDeAvatar(nombre, coloresDeAvatar.length)];
}

/** Opacidad de todo control deshabilitado. */
export const OPACIDAD_DESHABILITADO = 0.6;

export const fuentes = {
  texto: 'Figtree',
  titulos: 'BricolageGrotesque',
} as const;
