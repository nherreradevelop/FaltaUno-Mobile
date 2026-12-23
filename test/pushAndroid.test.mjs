import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { leerDatosPush } from '../src/notificaciones/datosPush.ts';

const usuario = '00000000-0000-4000-9110-000000000001';
const destino = '00000000-0000-4000-9110-000000000004';
const datos = { usuarioId: usuario, notificacionId: '6740d4f2a1b2c3d4e5f60718', destinoTipo: 'actividad', destinoId: destino };
describe('CU40 Android – apertura segura de notificaciones', () => {
  it('abre actividad, perfil o campana usando solo rutas conocidas', () => {
    assert.equal(leerDatosPush(datos, usuario).ruta, `/actividades/${destino}`);
    assert.equal(leerDatosPush({ ...datos, destinoTipo: 'usuario' }, usuario).ruta, `/perfil/${destino}`);
    assert.equal(leerDatosPush({ ...datos, destinoTipo: '', destinoId: '' }, usuario).ruta, '/notificaciones');
  });
  it('RN6: ignora otra cuenta, datos incompletos o una sesión ausente', () => {
    assert.equal(leerDatosPush(datos, 'otra-cuenta'), null);
    assert.equal(leerDatosPush(datos, undefined), null);
    assert.equal(leerDatosPush(undefined, usuario), null);
    assert.equal(leerDatosPush({}, usuario), null);
  });
  it('CU07: un push de chat abre la conversación sin convertirlo en una notificación de campana', () => {
    const chat = leerDatosPush({ ...datos, notificacionId: destino, destinoTipo: 'conversacion', destinoId: destino }, usuario);
    assert.equal(chat.ruta, '/mensajes/' + destino);
    assert.equal(chat.esMensaje, true);
  });
  it('rechaza identificadores inválidos y rutas o URL arbitrarias', () => {
    assert.equal(leerDatosPush({ ...datos, notificacionId: '../perfil' }, usuario), null);
    assert.equal(leerDatosPush({ ...datos, destinoId: '../login' }, usuario), null);
    assert.equal(leerDatosPush({ ...datos, destinoTipo: 'https://ejemplo.com' }, usuario), null);
  });
});
