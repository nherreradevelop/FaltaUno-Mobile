import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { esResultadoDeMisActividades, unirMisActividades } from '../src/comun/misActividades.ts';

const iniciada = {
  id: 'a1',
  nombre: 'Surf',
  deporte: { id: 1, nombre: 'Surf' },
  estado: 'iniciada',
  fechaHoraInicio: '2026-12-12T15:00:00Z',
  fechaLimiteGastos: '2026-12-26T15:00:00Z',
  departamento: 'Rocha',
  esOrganizador: true,
  cupoMaximo: 8,
  cuposOcupados: 5,
  cuposLibres: 3,
};
const programada = { ...iniciada, id: 'a2', estado: 'programada', fechaLimiteGastos: null, esOrganizador: false };
const resultado = (actividades) => ({ actividades, pagina: 1, hayMas: false });

describe('CU14 – Contrato de Mis actividades', () => {
  it('FP/E1: acepta programadas e iniciadas, ambos roles y un vacío válido', () => {
    assert.equal(esResultadoDeMisActividades(resultado([iniciada, programada]), 1), true);
    assert.equal(esResultadoDeMisActividades(resultado([]), 1), true);
  });
  it('ER1: rechaza estados ajenos al alcance, plazos incorrectos y respuestas incompletas', () => {
    for (const cambio of [
      { estado: 'archivada' },
      { estado: 'cancelada' },
      { fechaLimiteGastos: null },
      { fechaHoraInicio: 'no-fecha' },
      { deporte: null },
      { cupoMaximo: undefined },
      { cuposOcupados: 2.5 },
      { cuposLibres: '3' },
    ]) {
      assert.equal(esResultadoDeMisActividades(resultado([{ ...iniciada, ...cambio }]), 1), false);
    }
    assert.equal(
      esResultadoDeMisActividades(resultado([{ ...programada, fechaLimiteGastos: iniciada.fechaLimiteGastos }]), 1),
      false,
    );
    assert.equal(esResultadoDeMisActividades(resultado([iniciada]), 2), false);
    assert.equal(esResultadoDeMisActividades(null, 1), false);
  });
  it('por estado: cada sección rechaza actividades de otro estado', () => {
    assert.equal(esResultadoDeMisActividades(resultado([programada]), 1, 'programada'), true);
    assert.equal(esResultadoDeMisActividades(resultado([iniciada]), 1, 'programada'), false);
    assert.equal(esResultadoDeMisActividades(resultado([iniciada]), 1, 'iniciada'), true);
  });
  it('paginación: rechaza IDs duplicados y más de diez resultados; conserva lo previo al unir páginas', () => {
    assert.equal(esResultadoDeMisActividades(resultado([iniciada, iniciada]), 1), false);
    assert.equal(
      esResultadoDeMisActividades(resultado(Array.from({ length: 11 }, (_, i) => ({ ...iniciada, id: String(i) }))), 1),
      false,
    );
    const actualizada = { ...iniciada, nombre: 'Actualizada' };
    assert.deepEqual(unirMisActividades([iniciada], [actualizada, programada]), [actualizada, programada]);
    assert.deepEqual(unirMisActividades([iniciada], []), [iniciada]);
  });
});
