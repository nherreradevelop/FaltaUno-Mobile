import { ErrorApi, pedir } from './cliente';
import type { ResultadoDeMisActividades } from './tipos';
import { esResultadoDeMisActividades, MENSAJE_FALLA_MIS_ACTIVIDADES } from '../comun/misActividades';

/** CU14 FP: la API determina la pertenencia desde la sesión, sin un usuarioId enviado por el cliente. */
export async function obtenerMisActividades(pagina: number): Promise<ResultadoDeMisActividades> {
  const respuesta = await pedir<unknown>(`/api/actividades/mias?pagina=${pagina}`);
  if (!esResultadoDeMisActividades(respuesta, pagina)) {
    throw new ErrorApi(0, 'RESPUESTA_INVALIDA', MENSAJE_FALLA_MIS_ACTIVIDADES);
  }
  return respuesta;
}
