// ============================================================
// MoneyWellness — Utilidades numéricas
// Conversión de texto capturado por el usuario a montos.
// ============================================================

/**
 * Convierte lo que el usuario tecleó en un monto.
 *
 * `parseFloat` no sirve aquí: se detiene en el primer carácter que no
 * entiende y devuelve lo que llevaba acumulado, sin avisar de nada.
 *
 * El caso que de verdad ocurre en la app es el punto de más. Los campos de
 * monto usan `keyboardType="decimal-pad"`, que no ofrece coma pero **sí deja
 * teclear varios puntos**: un resbalón como '1.2.3' hace que `parseFloat`
 * devuelva 1.2, y se guardaría $1.20 donde el usuario quiso otra cosa.
 * Lo mismo con '1.' → 1, '.5' → 0.5, '1..5' → 1.
 *
 * Las comas se eliminan por si el texto llega pegado desde fuera o desde un
 * teclado que sí las ofrezca, donde valdrían como separador de miles. Después
 * de esa limpieza, cualquier resto que no sea un número entero o decimal
 * simple invalida la entrada.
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
