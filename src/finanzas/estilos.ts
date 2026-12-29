import { StyleSheet } from 'react-native';
import type { Tono } from '../comun/finanzas';
import { colores, fuentes, OPACIDAD_DESHABILITADO } from '../comun/tema';

/** Lo que está a favor o en contra de quien mira; siempre al lado de "Te deben", "Le debés" o "Te toca". */
const COLOR_DEL_TONO: Record<Tono, string> = {
  favor: colores.exito,
  contra: colores.acentoTexto,
  neutro: colores.texto,
};

export function estiloDeTono(tono: Tono) {
  return { color: COLOR_DEL_TONO[tono], fontWeight: '700' as const };
}

/** Lo que comparten las pantallas y hojas de gastos (CU12, CU23–CU26 y CU34). */
export const comunes = StyleSheet.create({
  flex: { flex: 1 },
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  titulo: { fontFamily: fuentes.titulos, fontWeight: '800', fontSize: 22, color: colores.texto },
  subtitulo: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.texto },
  texto: { fontFamily: fuentes.texto, fontSize: 15, lineHeight: 21, color: colores.texto },
  suave: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.textoSuave },
  chico: { fontFamily: fuentes.texto, fontSize: 13, color: colores.textoSuave },
  error: { fontFamily: fuentes.texto, fontSize: 13, color: colores.error },
  enlace: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.primario },
  centrado: { textAlign: 'center' },
  tarjeta: {
    padding: 16,
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  avisoInfo: {
    padding: 14,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colores.primarioClaro,
    color: colores.primarioOscuro,
    fontFamily: fuentes.texto,
    fontSize: 14,
    lineHeight: 20,
  },
  avisoError: { padding: 14, gap: 12, borderRadius: 14, backgroundColor: colores.errorFondo },
  textoAvisoError: { fontFamily: fuentes.texto, fontSize: 14, lineHeight: 20, color: colores.error },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  pildora: {
    minHeight: 44,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.primario,
    backgroundColor: colores.superficie,
  },
  pildoraPresionada: { backgroundColor: colores.primarioClaro },
  textoPildora: { fontFamily: fuentes.texto, fontWeight: '700', fontSize: 15, color: colores.primario },
  deshabilitado: { opacity: OPACIDAD_DESHABILITADO },
  barraInferior: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.fondo,
  },
});
