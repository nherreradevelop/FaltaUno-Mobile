import { almacenSesion } from '../sesion/almacenSesion';
import { bytesDeBase64, tipoDeImagen } from '../comun/comprobantes';
import { pedir, TIEMPO_ESPERA_ARCHIVO_MS, URL_API } from './cliente';
import type { Comprobante } from './gastos';

const ruta = (actividadId: string) => `/api/actividades/${encodeURIComponent(actividadId)}/comprobantes`;

/** CU23 paso 7: se sube al elegirlo; el gasto o pago guarda después su id. */
export function subirComprobante(actividadId: string, imagenEnBase64: string): Promise<Comprobante> {
  const contenido = bytesDeBase64(imagenEnBase64);
  return pedir(ruta(actividadId), {
    metodo: 'POST',
    archivo: { contenido, tipo: tipoDeImagen(contenido) },
    tiempoDeEsperaMs: TIEMPO_ESPERA_ARCHIVO_MS,
  });
}

/** El archivo es privado: la imagen se pide con la sesión. */
export function fuenteDelComprobante(actividadId: string, comprobanteId: string) {
  return {
    uri: `${URL_API}${ruta(actividadId)}/${encodeURIComponent(comprobanteId)}`,
    headers: { Authorization: `Bearer ${almacenSesion.token() ?? ''}` },
  };
}
