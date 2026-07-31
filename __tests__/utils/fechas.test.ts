// ============================================================
// Pruebas — utils/fechas
// El bug original: un pago fijo de día 31 producía '2026-02-31',
// una fecha que no existe. — Tarjeta 4
// ============================================================

import { diaDelMesAcotado, fechaDelPagoFijo, esFechaISOValida } from '../../utils/fechas';

describe('diaDelMesAcotado', () => {
  it('acota el día 31 al 28 en un febrero normal', () => {
    expect(diaDelMesAcotado(31, 2, 2026)).toBe(28);
  });

  it('acota el día 31 al 29 en un febrero bisiesto', () => {
    expect(diaDelMesAcotado(31, 2, 2024)).toBe(29);
  });

  it('acota el día 31 al 30 en un mes de 30 días', () => {
    expect(diaDelMesAcotado(31, 4, 2026)).toBe(30);
  });

  it('respeta el día cuando el mes sí lo tiene', () => {
    expect(diaDelMesAcotado(31, 1, 2026)).toBe(31);
    expect(diaDelMesAcotado(15, 3, 2026)).toBe(15);
  });

  it('nunca devuelve un día menor a 1', () => {
    expect(diaDelMesAcotado(0, 5, 2026)).toBe(1);
    expect(diaDelMesAcotado(-4, 5, 2026)).toBe(1);
  });
});

describe('fechaDelPagoFijo', () => {
  it('devuelve una cadena ISO con mes y día de dos dígitos', () => {
    expect(fechaDelPagoFijo(5, 3, 2026)).toBe('2026-03-05');
  });

  it('acota el día al último día real del mes', () => {
    expect(fechaDelPagoFijo(31, 2, 2026)).toBe('2026-02-28');
    expect(fechaDelPagoFijo(31, 2, 2024)).toBe('2024-02-29');
  });
});

describe('esFechaISOValida', () => {
  it('acepta una fecha real en formato YYYY-MM-DD', () => {
    expect(esFechaISOValida('2026-07-30')).toBe(true);
  });

  it('rechaza una fecha con formato incorrecto', () => {
    expect(esFechaISOValida('30/07/2026')).toBe(false);
    expect(esFechaISOValida('2026-7-3')).toBe(false);
    expect(esFechaISOValida('')).toBe(false);
  });

  it('rechaza un día que no existe en ese mes', () => {
    expect(esFechaISOValida('2026-02-31')).toBe(false);
    expect(esFechaISOValida('2026-13-01')).toBe(false);
  });
});
