import type { ActividadPropia, ResultadoDeMisActividades } from '../api/tipos';

export const MENSAJE_FALLA_MIS_ACTIVIDADES = 'No pudimos cargar tus actividades. Probá de nuevo.';
export const MENSAJE_SIN_MIS_ACTIVIDADES = 'Todavía no participás en ninguna actividad programada o iniciada.';

function esFecha(valor: unknown): valor is string {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor));
}

function esActividadPropia(valor: unknown): valor is ActividadPropia {
  const actividad = valor as Partial<ActividadPropia> | null;
  if (!actividad || !['programada', 'iniciada'].includes(actividad.estado ?? '')) return false;
  const plazoValido =
    actividad.estado === 'iniciada' ? esFecha(actividad.fechaLimiteGastos) : actividad.fechaLimiteGastos === null;
  return (
    typeof actividad.id === 'string' &&
    typeof actividad.nombre === 'string' &&
    typeof actividad.deporte?.id === 'number' &&
    typeof actividad.deporte.nombre === 'string' &&
    esFecha(actividad.fechaHoraInicio) &&
    plazoValido &&
    typeof actividad.departamento === 'string' &&
    typeof actividad.esOrganizador === 'boolean'
  );
}

/** CU14 ER1: una respuesta incompleta no se interpreta como lista vacía ni reemplaza páginas confirmadas. */
export function esResultadoDeMisActividades(valor: unknown, pagina: number): valor is ResultadoDeMisActividades {
  const resultado = valor as Partial<ResultadoDeMisActividades> | null;
  return (
    Array.isArray(resultado?.actividades) &&
    resultado.actividades.length <= 10 &&
    resultado.actividades.every(esActividadPropia) &&
    new Set(resultado.actividades.map((actividad) => actividad.id)).size === resultado.actividades.length &&
    resultado.pagina === pagina &&
    typeof resultado.hayMas === 'boolean'
  );
}

/** Conserva lo cargado y actualiza por ID si cambió el listado entre páginas. */
export function unirMisActividades(anteriores: ActividadPropia[], nuevas: ActividadPropia[]): ActividadPropia[] {
  const porId = new Map(anteriores.map((actividad) => [actividad.id, actividad]));
  for (const actividad of nuevas) porId.set(actividad.id, actividad);
  return [...porId.values()];
}
