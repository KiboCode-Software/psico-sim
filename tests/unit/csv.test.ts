import { describe, it, expect } from 'vitest';
import { construirCsv } from '@/teacher/csv';
import { sesionNueva } from '@/engine/engine';
import { casoPorDefecto } from '@/cases';

const caso = casoPorDefecto();

describe('CSV', () => {
  it('incluye cabeceras y las columnas exigidas', () => {
    const s = sesionNueva(caso);
    s.nivelElegido = 'medio';
    s.nota = {
      alianza: 18,
      riesgo: 24,
      formulacion: 19,
      plan: 20,
      tiempo: 14,
      total: 95,
    };
    s.fechaFin = '2026-12-20T10:00:00.000Z';
    const csv = construirCsv([s]);
    const [cabecera, fila] = csv.split('\n');
    expect(cabecera).toContain('sesion');
    expect(cabecera).toContain('nota_total');
    expect(cabecera).toContain('nivel_elegido');
    expect(cabecera).toContain('nivel_esperado');
    expect(fila).toContain('95');
    expect(fila).toContain('medio');
    expect(fila).toContain(caso.riesgo.nivelEsperado);
  });

  it('escapa comas y comillas', () => {
    const s = sesionNueva(caso);
    s.sesionId = 'id,con"comillas';
    const csv = construirCsv([s]);
    expect(csv).toContain('"id,con""comillas"');
  });
});
