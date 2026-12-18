import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Text as TextoSvg } from 'react-native-svg';
import { colores, fuentes } from '../comun/tema';
import { IconoFaltaUno } from './LogoFaltaUno';

/** Duración total, fundido final incluido: no más de 2 segundos. */
const DURACION_MS = 2000;
const FUNDIDO_MS = 150;

/**
 * Momentos (en ms) en que cada logo termina de aparecer y empieza a irse. Cada cambio es un fundido de FUNDIDO_MS
 * con un pequeño zoom. El último logo es el elegido ("El lugar vacío") y se queda hasta que se va toda la pantalla.
 */
const TRAMOS = [
  { entra: 0, sale: 400 }, // La tabla número 1
  { entra: 550, sale: 850 }, // Tres cerros, uno punteado
  { entra: 1000, sale: 1300 }, // La tarjeta de falta
  { entra: 1450, sale: DURACION_MS }, // El lugar vacío
];
const SALIDA_DE_LA_PANTALLA = DURACION_MS - 250;

/**
 * Animación al abrir la app: recorre las ideas de logo hasta llegar al elegido, sobre el fondo noche de la
 * pantalla de carga (así no hay salto de color). Es decorativa: el lector de pantalla
 * no la anuncia, y si el sistema pide reducir el movimiento no se muestra (Experiencia de uso, accesibilidad).
 */
export function AnimacionDeInicio({ alTerminar }: { alTerminar: () => void }) {
  const progreso = useRef(new Animated.Value(0)).current;
  const [reducirMovimiento, setReducirMovimiento] = useState<boolean | null>(null);

  useEffect(() => {
    let vigente = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reducir) => {
        if (vigente) setReducirMovimiento(reducir);
      })
      .catch(() => {
        if (vigente) setReducirMovimiento(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(() => {
    if (reducirMovimiento === null) return;
    if (reducirMovimiento) {
      alTerminar();
      return;
    }
    const animacion = Animated.timing(progreso, {
      toValue: DURACION_MS,
      duration: DURACION_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animacion.start(({ finished }) => {
      if (finished) alTerminar();
    });
    return () => animacion.stop();
  }, [reducirMovimiento, progreso, alTerminar]);

  const opacidadDeLaPantalla = progreso.interpolate({
    inputRange: [0, SALIDA_DE_LA_PANTALLA, DURACION_MS],
    outputRange: [1, 1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[estilos.pantalla, { opacity: opacidadDeLaPantalla }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Tramo progreso={progreso} indice={0}>
        <LaTablaNumeroUno />
      </Tramo>
      <Tramo progreso={progreso} indice={1}>
        <TresCerros />
      </Tramo>
      <Tramo progreso={progreso} indice={2}>
        <LaTarjetaDeFalta />
      </Tramo>
      <Tramo progreso={progreso} indice={3}>
        <ElLogoElegido />
      </Tramo>
    </Animated.View>
  );
}

/** Un logo de la secuencia: aparece y se va con un fundido y un zoom chico. */
function Tramo({ progreso, indice, children }: { progreso: Animated.Value; indice: number; children: React.ReactNode }) {
  const { entra, sale } = TRAMOS[indice];
  const esElUltimo = indice === TRAMOS.length - 1;
  const opacidad = progreso.interpolate(rangoDeOpacidad(entra, sale, indice === 0, esElUltimo));
  const escala = progreso.interpolate({
    inputRange: [entra - FUNDIDO_MS, entra, sale],
    outputRange: [0.85, 1, esElUltimo ? 1 : 1.06],
    extrapolate: 'clamp',
  });
  return <Animated.View style={[estilos.tramo, { opacity: opacidad, transform: [{ scale: escala }] }]}>{children}</Animated.View>;
}

function rangoDeOpacidad(entra: number, sale: number, esElPrimero: boolean, esElUltimo: boolean) {
  const aparece = esElPrimero ? [0, 1] : [entra - FUNDIDO_MS, entra];
  if (esElUltimo) {
    return { inputRange: aparece, outputRange: [esElPrimero ? 1 : 0, 1], extrapolate: 'clamp' as const };
  }
  return {
    inputRange: [...aparece, sale, sale + FUNDIDO_MS],
    outputRange: [esElPrimero ? 1 : 0, 1, 1, 0],
    extrapolate: 'clamp' as const,
  };
}

/** El logo elegido: la cuadrícula de lugares, igual que el ícono de la app en modo oscuro, con el nombre debajo. */
function ElLogoElegido() {
  return (
    <View style={estilos.columna}>
      <IconoFaltaUno tamano={120} colorDeLosLugares={colores.crema} />
      <Text style={estilos.nombre}>faltauno</Text>
    </View>
  );
}

/** Idea 5: "falta" y una tabla de surf (shortboard con pita) con el 1. */
function LaTablaNumeroUno() {
  return (
    <View style={estilos.fila}>
      <Text style={estilos.palabra}>falta</Text>
      <View style={estilos.tabla}>
        <TablaDeSurf />
      </View>
    </View>
  );
}

/**
 * Shortboard visto desde arriba: punta fina, cola redondeada, línea central (alma), brillo en la punta y la pita
 * colgando de la cola. Coordenadas en un lienzo de 52 × 136; se dibuja derecha y la inclinación la da el contenedor.
 */
function TablaDeSurf() {
  return (
    <Svg width={ANCHO_TABLA} height={ALTO_TABLA} viewBox="0 0 52 136">
      <Path
        d="M26 0 C40 22 47 52 45 84 C44 106 37 122 30 128 L22 128 C15 122 8 106 7 84 C5 52 12 22 26 0 Z"
        fill={colores.acento}
      />
      <Path
        d="M26 124 C26 130 22 134 14 134 C6 134 2 130 2 124"
        stroke={colores.crema}
        strokeWidth={2}
        fill="none"
        opacity={0.7}
      />
      <Path d="M26 6 L26 124" stroke={COLOR_ALMA_DE_LA_TABLA} strokeWidth={1.6} />
      <Path d="M14 34 C20 30 32 30 38 34" stroke={colores.crema} strokeWidth={2} fill="none" opacity={0.55} />
      <Circle cx={26} cy={122} r={2.4} fill={colores.crema} />
      <TextoSvg
        x={26}
        y={84}
        textAnchor="middle"
        fontFamily={fuentes.titulos}
        fontWeight="800"
        fontSize={30}
        fill={colores.noche}
      >
        1
      </TextoSvg>
    </Svg>
  );
}

/** Idea 2: dos cerros llenos y uno punteado, el compañero que falta. */
function TresCerros() {
  return (
    <View style={estilos.columna}>
      <View style={estilos.cerros}>
        <View style={[estilos.cerro, estilos.cerroChico]} />
        <View style={[estilos.cerro, estilos.cerroGrande]} />
        <View style={estilos.cerroPunteado}>
          <View style={[estilos.ladera, estilos.laderaIzquierda]} />
          <View style={[estilos.ladera, estilos.laderaDerecha]} />
          <View style={estilos.base} />
        </View>
      </View>
      <Text style={estilos.nombre}>faltauno</Text>
    </View>
  );
}

/** Idea D: "falta" como la del árbitro, y una tarjeta que en vez de amonestar dice 1. */
function LaTarjetaDeFalta() {
  return (
    <View style={estilos.fila}>
      <Text style={estilos.palabra}>falta</Text>
      <View style={estilos.tarjeta}>
        <Text style={estilos.numeroDeLaTarjeta}>1</Text>
      </View>
    </View>
  );
}

// Tamaño de la tabla de surf en pantalla (mantiene la proporción del lienzo de 52 × 136)
const ALTO_TABLA = 122;
const ANCHO_TABLA = (ALTO_TABLA * 52) / 136;
// Naranja oscuro fijo para la línea central: la animación se ve igual en modo claro y oscuro (en el tema oscuro
// acentoOscuro es más claro y la línea casi no se distinguiría sobre la tabla)
const COLOR_ALMA_DE_LA_TABLA = '#C2410C';

// Triángulos con el truco de los bordes: un View sin tamaño con borde inferior de color y laterales transparentes
const ALTO_CERRO_GRANDE = 84;
const ALTO_CERRO_CHICO = 60;
const ANCHO_CERRO_PUNTEADO = 80;
const ALTO_CERRO_PUNTEADO = 56;
const LARGO_LADERA = Math.hypot(ANCHO_CERRO_PUNTEADO / 2, ALTO_CERRO_PUNTEADO);
const ANGULO_LADERA = `${(Math.atan2(ALTO_CERRO_PUNTEADO, ANCHO_CERRO_PUNTEADO / 2) * 180) / Math.PI}deg`;

const estilos = StyleSheet.create({
  pantalla: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colores.noche },
  tramo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  columna: { alignItems: 'center', gap: 14 },
  palabra: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 54, letterSpacing: -1, color: colores.crema },
  nombre: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 40, letterSpacing: -0.5, color: colores.crema },
  tabla: { transform: [{ rotate: '14deg' }] },
  tarjeta: {
    width: 50,
    height: 66,
    borderRadius: 8,
    backgroundColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '10deg' }],
  },
  numeroDeLaTarjeta: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 34, color: colores.noche },
  cerros: { flexDirection: 'row', alignItems: 'flex-end' },
  cerro: { width: 0, height: 0, borderStyle: 'solid', borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  cerroChico: {
    borderLeftWidth: 40,
    borderRightWidth: 40,
    borderBottomWidth: ALTO_CERRO_CHICO,
    borderBottomColor: colores.crema,
    marginRight: -28,
  },
  cerroGrande: {
    borderLeftWidth: 50,
    borderRightWidth: 50,
    borderBottomWidth: ALTO_CERRO_GRANDE,
    borderBottomColor: colores.crema,
  },
  cerroPunteado: { width: ANCHO_CERRO_PUNTEADO, height: ALTO_CERRO_PUNTEADO, marginLeft: -6 },
  ladera: {
    position: 'absolute',
    top: ALTO_CERRO_PUNTEADO / 2,
    width: LARGO_LADERA,
    height: 0,
    borderTopWidth: 3,
    borderStyle: 'dashed',
    borderColor: colores.acento,
  },
  laderaIzquierda: { left: ANCHO_CERRO_PUNTEADO / 4 - LARGO_LADERA / 2, transform: [{ rotate: `-${ANGULO_LADERA}` }] },
  laderaDerecha: { left: (ANCHO_CERRO_PUNTEADO * 3) / 4 - LARGO_LADERA / 2, transform: [{ rotate: ANGULO_LADERA }] },
  base: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: ANCHO_CERRO_PUNTEADO,
    height: 0,
    borderTopWidth: 3,
    borderStyle: 'dashed',
    borderColor: colores.acento,
  },
});
