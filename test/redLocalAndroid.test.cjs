const assert = require('node:assert/strict');
const { afterEach, describe, it } = require('node:test');
const configurar = require('../plugins/red-local-android.cjs');
const anteriores = { habilitada: process.env.FALTAUNO_ANDROID_RED_LOCAL, url: process.env.EXPO_PUBLIC_URL_API };

afterEach(() => {
  for (const [clave, valor] of [
    ['FALTAUNO_ANDROID_RED_LOCAL', anteriores.habilitada],
    ['EXPO_PUBLIC_URL_API', anteriores.url],
  ]) {
    if (valor === undefined) delete process.env[clave];
    else process.env[clave] = valor;
  }
});
const app = () => ({ name: 'FaltaUno', slug: 'faltauno' });
describe('APK Android de red local', () => {
  for (const url of ['http://192.168.1.9:3000', 'http://10.0.2.2:3000', 'http://172.16.1.2:3000']) {
    it(`admite la IP privada explícita ${url}`, () => {
      process.env.FALTAUNO_ANDROID_RED_LOCAL = '1';
      process.env.EXPO_PUBLIC_URL_API = url;
      assert.doesNotThrow(() => configurar(app()));
    });
  }
  for (const url of [
    'http://203.0.113.1:3000',
    'http://api.example.com',
    'http://localhost:3000',
    'file:///tmp/api',
    'sin-url',
  ]) {
    it(`rechaza HTTP público, referencias que no son IPv4 privadas y protocolos inválidos: ${url}`, () => {
      process.env.FALTAUNO_ANDROID_RED_LOCAL = '1';
      process.env.EXPO_PUBLIC_URL_API = url;
      assert.throws(() => configurar(app()));
    });
  }
  it('HTTPS funciona sin requerir una IP privada', () => {
    process.env.FALTAUNO_ANDROID_RED_LOCAL = '1';
    process.env.EXPO_PUBLIC_URL_API = 'https://api.example.com';
    assert.doesNotThrow(() => configurar(app()));
  });
  it('la opción desactivada no requiere una URL de la red local', () => {
    delete process.env.FALTAUNO_ANDROID_RED_LOCAL;
    delete process.env.EXPO_PUBLIC_URL_API;
    assert.doesNotThrow(() => configurar(app()));
  });
});
