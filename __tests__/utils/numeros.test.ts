// ============================================================
// Pruebas — utils/numeros
// El bug original: parseFloat('1,500') devuelve 1 en silencio y se
// guardaba una deuda de $1 en vez de $1,500. — Tarjeta 4
// ============================================================

import { parsearMonto } from '../../utils/numeros';

describe('parsearMonto', () => {
  it('acepta un número simple', () => {
    expect(parsearMonto('250')).toBe(250);
    expect(parsearMonto('1500.50')).toBe(1500.5);
  });

  it('interpreta la coma como separador de miles', () => {
    expect(parsearMonto('1,500')).toBe(1500);
    expect(parsearMonto('1,500.50')).toBe(1500.5);
    expect(parsearMonto('12,345,678')).toBe(12345678);
  });

  it('ignora los espacios alrededor', () => {
    expect(parsearMonto('  250  ')).toBe(250);
  });

  it('rechaza texto con basura, donde parseFloat devolvía un número', () => {
    expect(parsearMonto('12abc')).toBeNaN();
    expect(parsearMonto('1.2.3')).toBeNaN();
    expect(parsearMonto('abc')).toBeNaN();
  });

  it('rechaza la cadena vacía y los espacios en blanco', () => {
    expect(parsearMonto('')).toBeNaN();
    expect(parsearMonto('   ')).toBeNaN();
  });

  it('rechaza negativos y notación científica', () => {
    expect(parsearMonto('-5')).toBeNaN();
    expect(parsearMonto('1e5')).toBeNaN();
  });
});
