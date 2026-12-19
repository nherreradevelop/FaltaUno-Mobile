const fs = require('node:fs/promises');
const path = require('node:path');
const { isIP } = require('node:net');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

/** Permiso HTTP acotado a la IP privada de la API, solo en APKs internos compilados con la opción explícita. */
module.exports = function configurarRedLocal(config) {
  let host = null;
  if (process.env.FALTAUNO_ANDROID_RED_LOCAL === '1') {
    const url = new URL(process.env.EXPO_PUBLIC_URL_API || '');
    if (url.protocol === 'http:') {
      const partes = url.hostname.split('.').map(Number);
      const privada =
        isIP(url.hostname) === 4 &&
        (partes[0] === 10 ||
          (partes[0] === 192 && partes[1] === 168) ||
          (partes[0] === 172 && partes[1] >= 16 && partes[1] <= 31));
      if (!privada) throw new Error('El APK local requiere una dirección IPv4 privada de la API.');
      host = url.hostname;
    } else if (url.protocol !== 'https:') throw new Error('La API debe usar HTTP local o HTTPS.');
  }
  config = withAndroidManifest(config, (mod) => {
    const aplicacion = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    if (host) aplicacion.$['android:networkSecurityConfig'] = '@xml/faltauno_red_local';
    else if (aplicacion.$['android:networkSecurityConfig'] === '@xml/faltauno_red_local') {
      delete aplicacion.$['android:networkSecurityConfig'];
    }
    return mod;
  });
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const destino = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml/faltauno_red_local.xml');
      if (host) {
        await fs.mkdir(path.dirname(destino), { recursive: true });
        await fs.writeFile(
          destino,
          `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">${host}</domain>
  </domain-config>
</network-security-config>
`,
        );
      } else await fs.rm(destino, { force: true });
      return mod;
    },
  ]);
};
