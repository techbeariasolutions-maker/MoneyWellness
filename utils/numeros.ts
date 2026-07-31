// ============================================================
// MoneyWellness — Utilidades numéricas
// Conversión de texto capturado por el usuario a montos.
// ============================================================

/**
 * Convierte lo que el usuario tecleó en un monto.
 *
 * `parseFloat` no sirve aquí: se detiene en el primer carácter que no
 * entiende y devuelve lo que llevaba acumulado, así que '1,500' se
 * convierte en 1 sin avisar. En México la coma es separador de miles,
 * de modo que se elimina antes de parsear y cualquier resto que no sea
 * un número limpio invalida la entrada.
 *
 * @returns el número, o NaN si el texto no es un monto válido.
 */
export const parsearMonto = (texto: string): number => {
  const limpio = texto.trim().replace(/,/g, '');
  if (limpio === '') return NaN;
  // Rechaza '12abc', '1.2.3', '-5', '1e5', '.', etc.
  if (!/^\d+(\.\d+)?$/.test(limpio)) return NaN;
  return Number(limpio);
};
