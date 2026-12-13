// Plugin de Expo: ícono de Android en modo oscuro.
// Expo no lo configura, así que copia los recursos "night" ya generados (assets/android-noche/mipmap-night-*)
// a android/app/src/main/res cada vez que se regenera la carpeta con expo prebuild.
// El launcher elige el ícono según el modo del celular; algunos launchers ignoran estos recursos y usan el claro.
const { withDangerousMod } = require('expo/config-plugins');
const { cpSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

module.exports = function conIconoNocturnoEnAndroid(configuracion) {
  return withDangerousMod(configuracion, [
    'android',
    (modificada) => {
      const origen = join(modificada.modRequest.projectRoot, 'assets', 'android-noche');
      const recursos = join(modificada.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      for (const carpeta of readdirSync(origen)) {
        cpSync(join(origen, carpeta), join(recursos, carpeta), { recursive: true });
      }
      return modificada;
    },
  ]);
};
