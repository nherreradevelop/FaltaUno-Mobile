# FaltaUno - Mobile

App móvil de FaltaUno (React Native + Expo + TypeScript), la plataforma para organizar actividades deportivas al aire libre y encontrar compañeros.
Proyecto final de la carrera Analista en Tecnologías de la Información (Universidad ORT Uruguay).

| Repositorio                                                                  | Contenido                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [FaltaUno](https://github.com/nherreradevelop/FaltaUno)                      | API, esquema de la base, Docker de desarrollo y flujos de n8n |
| [FaltaUno-Web](https://github.com/nherreradevelop/FaltaUno-Web)              | Cliente web                                                   |
| [FaltaUno-Mobile](https://github.com/nherreradevelop/FaltaUno-Mobile) (este) | App móvil                                                     |

## Requisitos

- [Node.js 22](https://nodejs.org) (la versión está fijada en `.nvmrc`)
- La API corriendo en local: seguir el README del repositorio [FaltaUno](https://github.com/nherreradevelop/FaltaUno) (`docker compose up -d` y levantar la API)
- Expo Go en el celular, conectado a la misma red Wi-Fi que la computadora
- VS Code con las extensiones **ESLint** y **Prettier**

## Primera vez

```bash
git clone https://github.com/nherreradevelop/FaltaUno-Mobile.git
cd FaltaUno-Mobile
npm install
cp .env.example .env      # en PowerShell: Copy-Item .env.example .env
```

## Ejecutar

Con la API corriendo en local:

```bash
npx expo start            # Expo Go: todo menos el login con Google
npx expo run:ios          # development build (necesario para el login con Google)
npx expo run:android
npm run typecheck         # verificar tipos
```

Si `EXPO_PUBLIC_URL_API` queda vacía, en desarrollo la dirección de la API se arma con la IP de la computadora que da Expo (`Constants.expoConfig.hostUri`) y el puerto 3000.
Las carpetas `android/` e `ios/` las genera `expo run` y no se suben al repositorio.

## Compilar para distribuir (EAS Build)

Los perfiles están en `eas.json`. EAS no sube el `.env` (está en `.gitignore`): las variables `EXPO_PUBLIC_*` se cargan en EAS, una vez por entorno (`development`, `preview`, `production`).

```bash
npm install -g eas-cli
eas login
eas init                  # una vez: crea el proyecto en Expo. Como la config es app.config.ts, pegar el projectId que muestra en extra.eas.projectId
eas env:create --environment preview --name EXPO_PUBLIC_URL_API --value https://... --visibility plaintext
# repetir para las demás variables de .env.example y para production
```

| Perfil       | Comando                                                       | Resultado                                                                   |
| ------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `preview`    | `eas build -p android --profile preview`                      | APK para instalar directo en Android                                        |
| `simulador`  | `eas build -p ios --profile simulador`                        | App para el simulador de iOS (no necesita cuenta de Apple Developer)        |
| `production` | `eas build -p ios --profile production` y `eas submit -p ios` | Build firmado que se sube a TestFlight (necesita cuenta de Apple Developer) |

Para iOS en un iPhone real hace falta la cuenta de Apple Developer: EAS genera los certificados la primera vez que se compila con `production`. En Google Cloud Console tienen que existir la clave de Maps SDK for iOS y el Client ID de tipo iOS, los dos restringidos al bundle `uy.faltauno.app`.

## Ejecutar Metro con Docker

Docker corre solo el servidor de Expo (Metro). El development build se sigue instalando en el celular o el emulador con `npx expo run:android`, fuera de Docker, y se vuelve a compilar solo cuando cambian dependencias nativas. La versión de producción de una app no es una imagen de Docker: se compila con EAS Build.

1. Agregar al `.env` de esta carpeta la IP de la PC en la red local (en Windows: `ipconfig`, "Dirección IPv4" del Wi-Fi). El celular tiene que estar en la misma red.

   ```
   IP_DE_LA_PC=192.168.1.50
   ```

2. Con la API levantada en el puerto 3000 de esta PC:

   ```bash
   docker compose up -d --build
   docker compose watch             # recarga en caliente: copia los cambios de app/ y src/ al contenedor
   docker compose logs -f metro     # QR y logs de Expo
   ```

3. Abrir el development build y elegir `http://<IP_DE_LA_PC>:8081`. La app arma la URL de la API con esa misma IP y el puerto 3000.

Para usar las teclas de Expo (por ejemplo `r` para recargar): `docker attach faltauno-metro` (salir sin cortarlo: `Ctrl+P` y después `Ctrl+Q`).

## Gastos, pagos y salida de la actividad — CU12, CU23 a CU26 y CU34

La pantalla **Gastos** (`actividades/[id]/gastos`), a la que se entra desde el detalle, muestra los movimientos (gastos, pagos propios y recálculos) y el saldo con cada persona. Está en `src/finanzas/`;
los textos y cálculos de presentación, en `src/comun/finanzas.ts`, son los mismos en web y mobile.

- Se pueden cargar gastos antes de que empiece la actividad y hasta la fecha límite. "Todos" se vuelve a dividir solo cuando alguien entra o sale.
- El comprobante es opcional, salvo que el organizador lo haya pedido al crear la actividad.
- Ante una respuesta perdida, "Verificar resultado" evita duplicar el gasto o pago; ante cambios de otra persona, se carga la versión actual.
- "Salir de la actividad" pide resolver antes los gastos pagados (Programada) o tener todos los saldos en cero (Iniciada).

El comprobante se saca con la cámara o se elige de la galería (`expo-image-picker`): después de actualizar la rama hace falta `npm install` y volver a compilar una vez con `npx expo run:ios` o `run:android`. Los PDF se adjuntan y se abren solo desde la web.

Requiere las migraciones 005 a 014 de FaltaUno-API.

## Dashboard y filtros

El dashboard muestra primero las actividades que gestionás, luego las que integrás y finalmente «Actividades que podrían interesarte». Cada sección tiene su propia paginación; las actividades propias siguen visibles aunque estén completas.

Los filtros se aplican solo a las recomendaciones. Al entrar por primera vez en una sesión se seleccionan tus deportes de interés. La selección aplicada se conserva al navegar, recargar o reabrir y se descarta al cerrar sesión, vencer o cambiar de cuenta. Quitar todos los deportes deja la búsqueda sin ese filtro; no restaura automáticamente los intereses. La selección es local a cada dispositivo.

Las tarjetas muestran «Buscando traslado» y/o «Con locomoción» según lo declarado por el organizador. Tener vehículo no garantiza asientos disponibles. El formulario de creación muestra «Traslado» antes de «Recorrido» y usa «Participantes externos» en sus textos.

## Mis actividades y filtros de Explorar

“Mis actividades” muestra las actividades **programadas e iniciadas** en las que participás, como organizador o participante, ordenadas por fecha de inicio más próxima. Usa `GET /api/actividades/mias?pagina=1`, con páginas de diez, reintento y actualización al volver a la pestaña. Solo las iniciadas muestran la fecha límite de gastos y pagos. Historial, canceladas e invitaciones continúan pendientes (CU14 A1–A3).

Explorar conserva los filtros de sesión y la selección múltiple de deportes. El buscador abre la hoja completa; Hoy, Mañana y Finde aplican rangos de fecha, y Fechas permite elegir otro rango. La fila de deportes tiene círculos con sus íconos, altura propia e indicador horizontal. No incluye un botón Todos: desmarcar los deportes deja la búsqueda sin ese filtro. Los deportes también aparecen como última opción de Más filtros; Restablecer limpia esa selección junto con los otros filtros del panel. El orden se elige junto a Crear actividad. La API debe incluir `cupoMaximo`, `cuposOcupados`, `cuposLibres` y `deporte.icono` para mostrar correctamente los lugares y el ícono de cada card.

## Calidad de código

- **Prettier** da el formato (`.prettierrc`) y **ESLint** revisa el código (`eslint.config.mjs`).
- **Husky** ejecuta ambos sobre los archivos de cada commit (`lint-staged`). Si ESLint encuentra un error, el commit se cancela.
- `tsconfig.json` combina la base de Expo con `tsconfig.base.json` (modo estricto).

```bash
npm run lint           # revisar todo el repositorio
npm run lint:fix       # corregir lo que se pueda automáticamente
npm run format         # formatear todo
npm run format:check   # verificar el formato sin modificar
```

## Integración continua

GitHub Actions (`.github/workflows/ci.yml`) se ejecuta en cada pull request y push a `develop` o `main`: lint y formato siempre; verificación de tipos en cuanto exista `app.json` o `app.config.ts`, y pruebas en cuanto exista el script `test`.

## Forma de trabajo

La misma en los tres repositorios: ramas `develop` y `main`, cada tarea en una rama `feature/...` o `fix/...` que entra a `develop` por pull request revisado por otro integrante y con el CI en verde, y cada entrega etiquetada con su versión (`v0.1.0`, ...).

## CU40: notificaciones Android con Firebase

Los avisos existentes también llegan a la bandeja de Android mediante FCM nativo, incluida la app en segundo plano o cerrada normalmente. Al tocar un aviso se valida la cuenta, se abre su actividad/perfil y se confirma la lectura en la API. Socket.IO conserva lista y contador sin crear avisos locales duplicados.

El proyecto Firebase es `faltauno-android`; la app registrada es `uy.faltauno.app`. `google-services.json` contiene la configuración pública Android y se usa desde `app.config.ts`. La clave privada de envío queda exclusivamente en el servidor, nunca en este repositorio ni en variables `EXPO_PUBLIC_*`. No se configuraron notificaciones remotas iOS.

Requiere un build nativo (development build o APK release), permiso de notificaciones y una API con FCM configurado. Expo Go no sirve para validar esta integración. El emulador local usa `EXPO_PUBLIC_URL_API=http://10.0.2.2:3000`. Para un teléfono físico, usar una URL de la API accesible desde el celular.

`usePushAndroid` gestiona registro/renovación del token y toques; `pushAndroid` configura el canal y la desvinculación; `datosPush` valida destinos. El cierre de sesión elimina el registro, descarta avisos y desregistra el token nativo. Si el permiso se deniega, la app conserva su funcionamiento y la campana.

Pruebas: `pushAndroid.test.mjs` valida destinos y cuenta; `pushAndroid.ciclo.test.mjs` cubre permiso denegado, registro, renovación, cierre y cancelación de registros anteriores con adaptadores simulados. Suite final: 151 pruebas aprobadas (incluye diez casos de configuración del APK local). Se verificaron tres envíos FCM reales en Android API 37 (abierta, segundo plano y proceso cerrado), apertura en frío, lectura, cierre y cambio de cuenta. La sesión de prueba original quedó restaurada.

## APK interno para el celular con Docker local

El APK release incluye JavaScript y funciona sin Metro. El celular y la PC deben estar en la misma red y la API Docker debe seguir activa. La dirección `10.0.2.2` sirve para el emulador; para el celular se usa la IPv4 privada de la PC.

Para generar esta variante interna, definir las dos variables **solo para la compilación** (ajustar la IP al equipo):

```powershell
$env:EXPO_PUBLIC_URL_API = 'http://192.168.1.9:3000'
$env:FALTAUNO_ANDROID_RED_LOCAL = '1'
npx expo prebuild --platform android --no-install
npx expo run:android --variant release
```

El plugin `red-local-android.cjs` permite HTTP únicamente a esa IP privada; el resto de los destinos conserva HTTPS. Sin la opción explícita, elimina su excepción de red local. El proyecto Firebase y el permiso Android siguen siendo los mismos. Los tests `redLocalAndroid.test.cjs` verifican las direcciones permitidas y rechazadas.

Esta variante usa la firma local de pruebas del proyecto y se distribuye como APK interno. La firma definitiva y la publicación en Google Play quedan fuera de esta entrega. Si cambia la IP de la PC, hay que generar otro APK con la dirección nueva.

Referencias: [build release local con Expo](https://docs.expo.dev/guides/local-app-production/) y [configuración de seguridad de red de Android](https://developer.android.com/privacy-and-security/security-config).
