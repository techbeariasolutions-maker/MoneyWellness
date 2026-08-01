// ============================================================
// MoneyWellness — Utilidades de fecha
// Funciones puras compartidas por el calendario y por la generación
// automática de transacciones. Al vivir aquí, ambos usan exactamente
// el mismo cálculo y no pueden desincronizarse. — Tarjeta 4
// ============================================================

import { getDaysInMonth, parseISO, isValid } from 'date-fns';

/**
 * Acota un día del mes al último día que ese mes realmente tiene.
 * Un pago fijo domiciliado el 31 se cobra el 28 en febrero.
 *
 * @param dia  Día configurado por el usuario (1-31).
 * @param mes  Mes en base 1 (1 = enero), como lo maneja toda la app.
 * @param anio Año de cuatro dígitos.
 */
export const diaDelMesAcotado = (dia: number, mes: number, anio: number): number => {
  // new Date usa meses en base 0, por eso el -1.
  const ultimoDia = getDaysInMonth(new Date(anio, mes - 1, 1));
  return Math.min(Math.max(1, Math.trunc(dia)), ultimoDia);
};

/**
 * Construye la fecha ISO (YYYY-MM-DD) en la que cae un pago fijo
 * dentro de un mes concreto, ya con el día acotado.
 */
export const fechaDelPagoFijo = (dia: number, mes: number, anio: number): string => {
  const mesStr = String(mes).padStart(2, '0');
  const diaStr = String(diaDelMesAcotado(dia, mes, anio)).padStart(2, '0');
  return `${anio}-${mesStr}-${diaStr}`;
};

/**
 * Valida que un texto sea una fecha ISO real.
 * No basta con el formato: '2026-02-31' cumple el patrón pero no existe.
 * `parseISO` devuelve Invalid Date para valores fuera de rango —no los
 * desborda al mes siguiente—, así que `isValid` basta para descartarlos.
 */
export const esFechaISOValida = (texto: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  return isValid(parseISO(texto));
};
