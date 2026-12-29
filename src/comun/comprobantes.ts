/** Límite de CU23 RN11, el mismo que controla la API: sirve para avisar antes de subir. */
export const TAMANO_MAXIMO_COMPROBANTE = 5 * 1024 * 1024;

/** El selector de fotos entrega la imagen en base64; la API recibe los bytes. */
export function bytesDeBase64(base64: string): Uint8Array<ArrayBuffer> {
  const texto = atob(base64);
  const bytes = new Uint8Array(texto.length);
  for (let i = 0; i < texto.length; i++) {
    bytes[i] = texto.charCodeAt(i);
  }
  return bytes;
}

/** Bytes que ocupa una imagen en base64, sin decodificarla. */
export function tamanoDeBase64(base64: string): number {
  const relleno = base64.endsWith('==') ? 2 : Number(base64.endsWith('='));
  return (base64.length * 3) / 4 - relleno;
}

/** En iOS llega siempre como JPG; en Android una captura puede ser PNG. Se reconoce por su primer byte. */
export function tipoDeImagen(bytes: Uint8Array): 'image/png' | 'image/jpeg' {
  return bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
}
