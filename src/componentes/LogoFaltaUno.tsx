import { StyleSheet, Text, View } from 'react-native';
import { colores, fuentes } from '../comun/tema';

interface PropsLogoFaltaUno {
  /** "claro": sobre fondos claros (puntos azules, texto noche). "oscuro": sobre fondos de color (puntos y texto blancos). */
  fondo?: 'claro' | 'oscuro';
  /** Alto de cada punto; el texto escala con él. */
  tamano?: number;
}

/**
 * Logo "El lugar vacío" (igual que en la web): tres jugadores y un cupo punteado, el mismo recurso que marca los
 * lugares libres en la app. Los puntos son decorativos: el texto "faltauno" es lo que anuncia el lector de pantalla.
 */
export function LogoFaltaUno({ fondo = 'claro', tamano = 18 }: PropsLogoFaltaUno) {
  const colorDelPunto = fondo === 'claro' ? colores.primario : colores.sobrePrimario;
  const colorDelNombre = fondo === 'claro' ? colores.texto : colores.sobrePrimario;
  const separacion = tamano * 0.35;
  const punto = { width: tamano, height: tamano, borderRadius: tamano / 2 };
  return (
    <View style={[estilos.logo, { gap: separacion }]} accessible accessibilityRole="image" accessibilityLabel="faltauno">
      <View style={[estilos.puntos, { gap: separacion }]}>
        <View style={[punto, { backgroundColor: colorDelPunto }]} />
        <View style={[punto, { backgroundColor: colorDelPunto }]} />
        <View style={[punto, { backgroundColor: colorDelPunto }]} />
        <View style={[punto, estilos.puntoLibre, { borderWidth: Math.max(2, tamano * 0.15) }]} />
      </View>
      <Text style={[estilos.nombre, { fontSize: tamano * 1.75, color: colorDelNombre }]}>faltauno</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  logo: { alignItems: 'center' },
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap' },
  puntos: { flexDirection: 'row' },
  puntoLibre: { borderStyle: 'dashed', borderColor: colores.acento, backgroundColor: 'transparent' },
  nombre: { fontFamily: fuentes.titulos, fontWeight: '800', letterSpacing: -0.5 },
});

interface PropsIconoFaltaUno {
  /** Lado del ícono completo. */
  tamano: number;
  colorDeLosLugares: string;
}

/**
 * Ícono "cuadrícula 2x2": los mismos cuatro lugares del logo reacomodados en un cuadrado (tres ocupados y uno libre
 * punteado). Es el ícono de la app; acá se usa en la animación de inicio. Decorativo.
 */
export function IconoFaltaUno({ tamano, colorDeLosLugares }: PropsIconoFaltaUno) {
  const diametro = tamano / 2.18;
  const separacion = diametro * 0.18;
  const lugar = { width: diametro, height: diametro, borderRadius: diametro / 2 };
  const lugarOcupado = [lugar, { backgroundColor: colorDeLosLugares }];
  return (
    <View style={[estilos.cuadricula, { width: tamano, gap: separacion }]}>
      <View style={lugarOcupado} />
      <View style={lugarOcupado} />
      <View style={lugarOcupado} />
      <View style={[lugar, estilos.puntoLibre, { borderWidth: diametro * 0.13 }]} />
    </View>
  );
}
