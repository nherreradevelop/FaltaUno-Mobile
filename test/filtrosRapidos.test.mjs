import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { atajoDelRango, rangoDelAtajo } from '../src/comun/fechasRapidas.ts';
import { aFiltrosDeBusqueda, aFiltrosEnEdicion, cantidadEnMasFiltros, FILTROS_VACIOS } from '../src/comun/filtrosDeBusqueda.ts';

// Fechas locales del dispositivo, como las usa el selector de fecha
const miercoles = new Date(2026, 11, 16, 12);
const sabado = new Date(2026, 11, 19, 12);
const domingo = new Date(2026, 11, 20, 12);

describe('Atajos de fecha de Explorar', () => {
  it('Hoy y Mañana son un solo día', () => {
    assert.deepEqual(rangoDelAtajo('hoy', miercoles), { desde: '2026-12-16', hasta: '2026-12-16' });
    assert.deepEqual(rangoDelAtajo('manana', miercoles), { desde: '2026-12-17', hasta: '2026-12-17' });
  });
  it('Este finde va de sábado a domingo', () => {
    assert.deepEqual(rangoDelAtajo('finde', miercoles), { desde: '2026-12-19', hasta: '2026-12-20' });
    assert.deepEqual(rangoDelAtajo('finde', sabado), { desde: '2026-12-19', hasta: '2026-12-20' });
    assert.deepEqual(rangoDelAtajo('finde', domingo), { desde: '2026-12-20', hasta: '2026-12-20' });
  });
  it('reconoce el atajo de un rango y devuelve null para uno a medida', () => {
    assert.equal(atajoDelRango({ desde: '2026-12-19', hasta: '2026-12-20' }, miercoles), 'finde');
    assert.equal(atajoDelRango({ desde: '2026-12-16', hasta: '2026-12-18' }, miercoles), null);
  });
});

describe('Filtros de Explorar', () => {
  it('los filtros guardados antes de la búsqueda arrancan sin texto y en Recomendadas', () => {
    const guardados = { deportes: [1], departamentos: [], niveles: [], franjas: [], desde: '', hasta: '', cupoMaximo: 8 };
    const enEdicion = aFiltrosEnEdicion(guardados);
    assert.equal(enEdicion.texto, '');
    assert.equal(enEdicion.orden, 'recomendadas');
    assert.equal(enEdicion.cupoMaximo, '8');
    assert.deepEqual(aFiltrosDeBusqueda(enEdicion), { ...guardados, texto: '', orden: 'recomendadas' });
  });
  it('"Más filtros" cuenta los deportes una sola vez y no cuenta búsqueda ni orden', () => {
    assert.equal(cantidadEnMasFiltros({ ...FILTROS_VACIOS, texto: 'pando', orden: 'proximas' }), 0);
    assert.equal(cantidadEnMasFiltros({ ...FILTROS_VACIOS, deportes: [1, 2], texto: 'pando', orden: 'proximas' }), 1);
    assert.equal(
      cantidadEnMasFiltros({ ...FILTROS_VACIOS, niveles: ['avanzado'], departamentos: ['Rocha'], cupoMaximo: '4' }),
      3,
    );
  });
});
