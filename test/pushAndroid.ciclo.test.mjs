import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, describe, it } from 'node:test';

const mocks = {
  'expo-constants': 'export default {easConfig:{projectId:"proyecto-prueba"}};',
  'expo-crypto': 'export const randomUUID=()=>"822b0fcb-4c6d-481c-9c70-a2f0f5c2f38b";',
  'expo-secure-store': 'export const getItemAsync=async()=>null; export const setItemAsync=async()=>{};',
  'react-native': 'export const Platform={get OS(){return globalThis.pushDoble.plataforma}};',
  'expo-notifications': `
    const doble=()=>globalThis.pushDoble;
    export const AndroidImportance={HIGH:4};
    export const getExpoPushTokenAsync=async()=>({data:'ExpoPushToken[prueba]'});
    export const setNotificationHandler=handler=>globalThis.pushHandler=handler;
    export const setNotificationChannelAsync=async(...args)=>doble().canales.push(args);
    export const getPermissionsAsync=async()=>({granted:doble().concedido});
    export const requestPermissionsAsync=async()=>{doble().pedidos++; return {granted:doble().aceptado}};
    export const getDevicePushTokenAsync=async()=>{doble().tokens++;return {data:'fcm-nativo'}};
    export const clearLastNotificationResponse=()=>{doble().limpiezas++};
    export const dismissAllNotificationsAsync=async()=>{doble().descartes++};
    export const unregisterForNotificationsAsync=async()=>{doble().bajas++};`,
  '../api/cliente': 'export const pedir=async(...args)=>{globalThis.pushDoble.peticiones.push(args);};',
  '../sesion/almacenSesion': `export const almacenSesion={token:()=>globalThis.pushDoble.token,
    actual:()=>globalThis.pushDoble.token?{usuario:{id:'yo'}}:null};`,
};
globalThis.pushDoble = { plataforma: 'android' };
registerHooks({
  resolve(specifier, context, next) {
    if (mocks[specifier]) return { shortCircuit: true, url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}` };
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return next(specifier + '.ts', context);
      throw error;
    }
  },
});
const { registrarPushAndroid, desvincularPushAndroid } = await import('../src/notificaciones/pushAndroid.ts');
beforeEach(() => {
  globalThis.pushDoble = {
    plataforma: 'android',
    concedido: true,
    aceptado: true,
    token: 'sesion',
    peticiones: [],
    canales: [],
    pedidos: 0,
    tokens: 0,
    limpiezas: 0,
    descartes: 0,
    bajas: 0,
  };
});
describe('CU40 Android – ciclo del dispositivo', () => {
  it('denegar el permiso no registra un token ni hace peticiones a la API', async () => {
    globalThis.pushDoble.concedido = false;
    globalThis.pushDoble.aceptado = false;
    await registrarPushAndroid('sesion');
    assert.equal(globalThis.pushDoble.pedidos, 1);
    assert.equal(globalThis.pushDoble.tokens, 0);
    assert.deepEqual(globalThis.pushDoble.peticiones, []);
  });
  it('crea el canal con sonido del sistema y registra solo Android en la sesión actual', async () => {
    await registrarPushAndroid('sesion');
    assert.deepEqual(globalThis.pushDoble.canales, [['faltauno', { name: 'Notificaciones de FaltaUno', importance: 4 }]]);
    assert.equal(globalThis.pushDoble.pedidos, 0);
    assert.equal(globalThis.pushDoble.peticiones[0][1].metodo, 'PUT');
    assert.deepEqual(globalThis.pushDoble.peticiones[0][1].cuerpo, { token: 'fcm-nativo', plataforma: 'android' });
  });
  it('ignora un registro de una sesión anterior y admite la renovación de FCM', async () => {
    await registrarPushAndroid('sesion-anterior');
    assert.deepEqual(globalThis.pushDoble.peticiones, []);
    await registrarPushAndroid('sesion', 'fcm-renovado');
    assert.equal(globalThis.pushDoble.peticiones[0][1].cuerpo.token, 'fcm-renovado');
  });
  it('cerrar sesión elimina el registro, los avisos y el token nativo', async () => {
    await registrarPushAndroid('sesion');
    await desvincularPushAndroid();
    assert.equal(globalThis.pushDoble.peticiones[1][1].metodo, 'DELETE');
    assert.equal(globalThis.pushDoble.bajas, 1);
    assert.equal(globalThis.pushDoble.descartes, 1);
    assert.equal(globalThis.pushDoble.limpiezas, 1);
  });
  it('una operación de registro pendiente no se ejecuta después de empezar el cierre', async () => {
    const registro = registrarPushAndroid('sesion');
    await desvincularPushAndroid();
    await registro;
    assert.equal(
      globalThis.pushDoble.peticiones.some(([, opciones]) => opciones.metodo === 'PUT'),
      false,
    );
  });
  it('RN6: el aviso en primer plano se oculta para otra cuenta o sin sesión', async () => {
    const aviso = {
      request: { content: { data: { usuarioId: 'otro', notificacionId: '6740d4f2a1b2c3d4e5f60718', destinoTipo: '' } } },
    };
    assert.equal((await globalThis.pushHandler.handleNotification(aviso)).shouldShowBanner, false);
    aviso.request.content.data.usuarioId = 'yo';
    assert.equal((await globalThis.pushHandler.handleNotification(aviso)).shouldShowBanner, true);
    globalThis.pushDoble.token = null;
    assert.equal((await globalThis.pushHandler.handleNotification(aviso)).shouldShowBanner, false);
  });
  it('CU07: iOS registra Expo push, no crea canal Android y desvincula al salir', async () => {
    globalThis.pushDoble.plataforma = 'ios';
    await registrarPushAndroid('sesion');
    await desvincularPushAndroid();
    assert.equal(globalThis.pushDoble.peticiones[0][1].cuerpo.token, 'ExpoPushToken[prueba]');
    assert.equal(globalThis.pushDoble.peticiones[0][1].cuerpo.plataforma, 'ios');
    assert.equal(globalThis.pushDoble.peticiones[1][1].metodo, 'DELETE');
    assert.deepEqual(globalThis.pushDoble.canales, []);
    assert.equal(globalThis.pushDoble.bajas, 1);
  });
});
