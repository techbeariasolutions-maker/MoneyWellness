// ============================================================
// Pruebas — utils/numeros
// El bug que de verdad ocurre: el teclado decimal-pad deja teclear
// varios puntos, y parseFloat('1.2.3') devuelve 1.2 en silencio, así
// que se guardaría $1.20 sin avisar. — Tarjeta 4
// ============================================================

import { parsearMonto } from '../../utils/numeros';

describe('parsearMonto', () => {
  it('acepta un número simple', () => {
    expect(parsearMonto('250')).toBe(250);
    expect(parsearMonto('1500.50')).toBe(1500.5);
  });

  // El teclado decimal-pad no ofrece coma, pero el texto puede llegar
  // pegado desde fuera; ahí la coma vale como separador de miles.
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
    expect(parsearMonto('abc')).toBeNaN();
  });

  // Éstos son los que el usuario sí puede teclear con decimal-pad.
  // parseFloat les devolvía 1.2, 1, 0.5 y 1 respectivamente, en silencio.
  it('rechaza los puntos de más que permite el teclado decimal', () => {
    expect(parsearMonto('1.2.3')).toBeNaN();
    expect(parsearMonto('1.')).toBeNaN();
    expect(parsearMonto('.5')).toBeNaN();
    expect(parsearMonto('1..5')).toBeNaN();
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
