// ============================================================
// MoneyWellness — Type Definitions
// Contrato de datos compartido por toda la app
// ============================================================

// ─── Enums ────────────────────────────────────────────────

export type TipoTransaccion = 'ingreso' | 'egreso';
export type TipoCuenta = 'efectivo' | 'debito' | 'credito';
export type TipoCategoria = 'ingreso' | 'egreso';
export type TransaccionSource = 'manual' | 'api_bank' | 'auto_commitment';
export type ObjetivoFinanciero = 'ahorrar' | 'deudas' | 'controlar' | 'invertir';

// ─── Entidades de Base de Datos ───────────────────────────

export interface Usuario {
  id: number;
  nombre: string;
  moneda: string;
  objetivo: ObjetivoFinanciero | null;
  rango_ingreso: string | null;
  onboarding_completado: number; // 0 | 1
  created_at: string;
  updated_at: string;
}

export interface Cuenta {
  id: number;
  nombre: string;
  tipo: TipoCuenta;
  saldo_inicial: number;
  color: string;
  icono: string;
  activa: number; // 0 | 1
  created_at: string;
  updated_at: string;
  // Campo calculado (no en DB)
  saldo_actual?: number;
}

export interface Categoria {
  id: number;
  nombre: string;
  tipo: TipoCategoria;
  icono: string;
  color: string;
  es_default: number; // 0 | 1
  created_at: string;
}

export interface Transaccion {
  id: number;
  monto: number;
  tipo: TipoTransaccion;
  cuenta_id: number;
  categoria_id: number;
  nota: string | null;
  fecha: string; // YYYY-MM-DD
  source: TransaccionSource;
  referencia_id: number | null;
  created_at: string;
  updated_at: string;
  // Campos unidos (joins)
  cuenta_nombre?: string;
  cuenta_color?: string;
  categoria_nombre?: string;
  categoria_icono?: string;
  categoria_color?: string;
}

export interface Presupuesto {
  id: number;
  categoria_id: number | null; // null = presupuesto total
  monto_limite: number;
  mes: number; // 1-12
  anio: number;
  created_at: string;
  // Campo calculado
  monto_gastado?: number;
  categoria_nombre?: string;
  categoria_color?: string;
}

export interface Deuda {
  id: number;
  acreedor: string;
  monto_total: number;
  saldo_pendiente: number;
  tasa_interes: number;
  fecha_limite: string | null;
  liquidada: number; // 0 | 1
  color: string;
  created_at: string;
  updated_at: string;
  // Campo calculado
  porcentaje_pagado?: number;
}

export interface PagoFijo {
  id: number;
  nombre: string;
  monto: number;
  dia_del_mes: number; // 1-31
  categoria_id: number | null;
  cuenta_id: number | null;
  activo: number; // 0 | 1
  color: string;
  icono: string;
  created_at: string;
  updated_at: string;
  // Campos unidos
  categoria_nombre?: string;
  cuenta_nombre?: string;
  // Estado del mes actual
  pagado_este_mes?: boolean;
}

export interface PagoFijoRegistro {
  id: number;
  pago_fijo_id: number;
  mes: number;
  anio: number;
  pagado: number; // 0 | 1
  fecha_pago: string | null;
  transaccion_id: number | null;
  created_at: string;
}

export interface GastoPlaneado {
  id: number;
  nombre: string;
  monto_objetivo: number;
  monto_ahorrado: number;
  fecha_estimada: string | null;
  completado: number; // 0 | 1
  color: string;
  icono: string;
  created_at: string;
  updated_at: string;
  // Campo calculado
  porcentaje_avance?: number;
}

// ─── DTOs (Data Transfer Objects para formularios) ────────

export interface NuevaTransaccionDTO {
  monto: number;
  tipo: TipoTransaccion;
  cuenta_id: number;
  categoria_id: number;
  nota?: string;
  fecha: string;
}

export interface NuevaCuentaDTO {
  nombre: string;
  tipo: TipoCuenta;
  saldo_inicial: number;
  color: string;
  icono: string;
}

export interface NuevaDeudaDTO {
  acreedor: string;
  monto_total: number;
  saldo_pendiente: number;
  tasa_interes?: number;
  fecha_limite?: string;
  color?: string;
}

export interface NuevoPagoFijoDTO {
  nombre: string;
  monto: number;
  dia_del_mes: number;
  categoria_id?: number;
  cuenta_id?: number;
  color?: string;
  icono?: string;
}

export interface NuevoGastoPlaneadoDTO {
  nombre: string;
  monto_objetivo: number;
  fecha_estimada?: string;
  color?: string;
  icono?: string;
}

// ─── Tipos para Reportes ──────────────────────────────────

export interface ResumenMes {
  mes: number;
  anio: number;
  total_ingresos: number;
  total_egresos: number;
  balance: number;
}

export interface GastoPorCategoria {
  categoria_id: number;
  categoria_nombre: string;
  categoria_color: string;
  categoria_icono: string;
  total: number;
  porcentaje: number;
}

export interface EventoCalendario {
  fecha: string; // YYYY-MM-DD
  tipo: 'pago_fijo' | 'deuda' | 'planeado';
  nombre: string;
  monto: number;
  color: string;
  pagado: boolean;
  id: number;
}
