/**
 * Atajos de fecha de Explorar (Hoy, Mañana, Este finde). Solo completan el filtro "Entre fechas" (CU08 A2):
 * no agregan una regla nueva. Se usa el día del calendario del dispositivo, igual que el selector de fecha.
 */
export type AtajoDeFecha = 'hoy' | 'manana' | 'finde';

export interface RangoDeFechas {
  /** AAAA-MM-DD, o '' sin fecha. */
  desde: string;
  /** AAAA-MM-DD, o '' sin fecha. */
  hasta: string;
}

export const ETIQUETA_ATAJO: Record<AtajoDeFecha, string> = { hoy: 'Hoy', manana: 'Mañana', finde: 'Este finde' };
export const ATAJOS_DE_FECHA: AtajoDeFecha[] = ['hoy', 'manana', 'finde'];

/** Fecha local → "2026-11-07". */
function aFechaIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function sumarDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

/** "Este finde": de sábado a domingo; si hoy es sábado, desde hoy; si es domingo, solo hoy. */
export function rangoDelAtajo(atajo: AtajoDeFecha, ahora = new Date()): RangoDeFechas {
  if (atajo === 'hoy') return { desde: aFechaIso(ahora), hasta: aFechaIso(ahora) };
  if (atajo === 'manana') {
    const manana = aFechaIso(sumarDias(ahora, 1));
    return { desde: manana, hasta: manana };
  }
  const dia = ahora.getDay();
  if (dia === 0) return { desde: aFechaIso(ahora), hasta: aFechaIso(ahora) };
  const sabado = sumarDias(ahora, 6 - dia);
  return { desde: aFechaIso(sabado), hasta: aFechaIso(sumarDias(sabado, 1)) };
}

/** Qué atajo coincide con el rango elegido, o null si no hay fechas o es un rango a medida. */
export function atajoDelRango(rango: RangoDeFechas, ahora = new Date()): AtajoDeFecha | null {
  for (const atajo of ATAJOS_DE_FECHA) {
    const candidato = rangoDelAtajo(atajo, ahora);
    if (candidato.desde === rango.desde && candidato.hasta === rango.hasta) return atajo;
  }
  return null;
}
