// ============================================================
// MoneyWellness — Store Global (Zustand)
// Estado centralizado de toda la aplicación
// ============================================================

import { create } from 'zustand';
import { getDatabase } from '../database/db';
import {
  Usuario, Cuenta, Categoria, Transaccion, Presupuesto,
  Deuda, PagoFijo, GastoPlaneado, NuevaTransaccionDTO,
  ResumenMes, GastoPorCategoria, EventoCalendario,
  NuevaCuentaDTO, NuevaDeudaDTO, NuevoPagoFijoDTO, NuevoGastoPlaneadoDTO
} from '../types';
// Tarjeta 4: acota el día del pago fijo al último día real del mes.
import { fechaDelPagoFijo } from '../utils/fechas';
// Tarjeta 4: fallback de categoría cuando el pago fijo no tiene una asignada.
import { CATEGORIA_OTROS_GASTOS } from '../database/schema';
import type { SQLiteDatabase } from 'expo-sqlite';

// ─── Interfaces del Store ─────────────────────────────────

interface AppState {
  // ── Estado ──
  usuario: Usuario | null;
  cuentas: Cuenta[];
  categorias: Categoria[];
  transacciones: Transaccion[];
  presupuestos: Presupuesto[];
  deudas: Deuda[];
  pagosFijos: PagoFijo[];
  gastosPlaneados: GastoPlaneado[];
  resumenMesActual: ResumenMes | null;
  gastosPorCategoria: GastoPorCategoria[];
  eventosCalendario: EventoCalendario[];
  cargando: boolean;
  error: string | null;

  // ── Acciones: Usuario ──
  cargarUsuario: () => Promise<void>;
  guardarUsuario: (data: Partial<Usuario>) => Promise<void>;

  // ── Acciones: Cuentas ──
  cargarCuentas: () => Promise<void>;
  crearCuenta: (data: NuevaCuentaDTO) => Promise<void>;
  eliminarCuenta: (id: number) => Promise<void>;

  // ── Acciones: Transacciones ──
  cargarTransacciones: (mes?: number, anio?: number) => Promise<void>;
  agregarTransaccion: (data: NuevaTransaccionDTO) => Promise<void>;
  eliminarTransaccion: (id: number) => Promise<void>;

  // ── Acciones: Categorías ──
  cargarCategorias: () => Promise<void>;

  // ── Acciones: Presupuestos ──
  cargarPresupuestos: (mes: number, anio: number) => Promise<void>;
  guardarPresupuesto: (categoria_id: number | null, monto: number, mes: number, anio: number) => Promise<void>;

  // ── Acciones: Deudas ──
  cargarDeudas: () => Promise<void>;
  crearDeuda: (data: NuevaDeudaDTO) => Promise<void>;
  // Tarjeta 4: la cuenta es nueva y obligatoria — el abono genera un egreso real
  // y la tabla `deudas` no guarda de qué cuenta sale el dinero.
  registrarPagoDeuda: (deuda_id: number, monto_pago: number, cuenta_id: number) => Promise<void>;
  liquidarDeuda: (id: number) => Promise<void>;

  // ── Acciones: Pagos Fijos ──
  cargarPagosFijos: () => Promise<void>;
  crearPagoFijo: (data: NuevoPagoFijoDTO) => Promise<void>;
  marcarPagoFijoComoPagado: (pago_fijo_id: number, mes: number, anio: number) => Promise<void>;

  // ── Acciones: Gastos Planeados ──
  cargarGastosPlaneados: () => Promise<void>;
  crearGastoPlaneado: (data: NuevoGastoPlaneadoDTO) => Promise<void>;
  // Tarjeta 4: apartar dinero para una meta. NO genera transacción.
  abonarGastoPlaneado: (gasto_id: number, monto: number) => Promise<void>;

  // ── Acciones: Reportes ──
  cargarResumenMes: (mes: number, anio: number) => Promise<void>;
  cargarGastosPorCategoria: (mes: number, anio: number) => Promise<void>;
  cargarEventosCalendario: (mes: number, anio: number) => Promise<void>;

  // ── Utilidad ──
  cargarTodo: () => Promise<void>;
  limpiarError: () => void;
}

// ─── Helpers privados ─────────────────────────────────────
// Tarjeta 4: marcar un pago fijo o abonar a una deuda genera un egreso real,
// y transacciones.cuenta_id / categoria_id son NOT NULL. Estos helpers
// resuelven un valor razonable cuando el compromiso no lo tiene guardado.

/** Subconjunto de la API de expo-sqlite que necesitan los helpers. */
type DbLectura = Pick<SQLiteDatabase, 'getFirstAsync'>;

const resolverCategoriaEgreso = async (db: DbLectura): Promise<number | null> => {
  const porNombre = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categorias WHERE nombre = ? AND tipo = 'egreso' LIMIT 1`,
    [CATEGORIA_OTROS_GASTOS]
  );
  if (porNombre) return porNombre.id;

  // Si el usuario borró la categoría del seed, cualquier egreso sirve.
  const cualquiera = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categorias WHERE tipo = 'egreso' ORDER BY id LIMIT 1`
  );
  return cualquiera ? cualquiera.id : null;
};

const resolverCuentaPorDefecto = async (db: DbLectura): Promise<number | null> => {
  const cuenta = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM cuentas WHERE activa = 1 ORDER BY created_at ASC, id ASC LIMIT 1`
  );
  return cuenta ? cuenta.id : null;
};

// ─── Store ────────────────────────────────────────────────

export const useAppStore = create<AppState>((set, get) => ({
  // ── Estado inicial ──
  usuario: null,
  cuentas: [],
  categorias: [],
  transacciones: [],
  presupuestos: [],
  deudas: [],
  pagosFijos: [],
  gastosPlaneados: [],
  resumenMesActual: null,
  gastosPorCategoria: [],
  eventosCalendario: [],
  cargando: false,
  error: null,

  // ── Usuario ──────────────────────────────────────────────

  cargarUsuario: async () => {
    try {
      const db = await getDatabase();
      const user = await db.getFirstAsync<Usuario>('SELECT * FROM usuario LIMIT 1');
      set({ usuario: user || null });
    } catch (e) {
      set({ error: 'Error al cargar usuario' });
    }
  },

  guardarUsuario: async (data) => {
    try {
      const db = await getDatabase();
      const existente = await db.getFirstAsync<Usuario>('SELECT id FROM usuario LIMIT 1');
      if (existente) {
        const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
        const values = Object.values(data);
        await db.runAsync(`UPDATE usuario SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, existente.id]);
      } else {
        await db.runAsync(
          `INSERT INTO usuario (nombre, moneda, objetivo, rango_ingreso, onboarding_completado) VALUES (?, ?, ?, ?, ?)`,
          [data.nombre || '', data.moneda || 'MXN', data.objetivo || null, data.rango_ingreso || null, data.onboarding_completado || 0]
        );
      }
      await get().cargarUsuario();
    } catch (e) {
      set({ error: 'Error al guardar usuario' });
    }
  },

  // ── Cuentas ──────────────────────────────────────────────

  cargarCuentas: async () => {
    try {
      const db = await getDatabase();
      const cuentas = await db.getAllAsync<Cuenta>(`
        SELECT c.*,
          c.saldo_inicial +
          COALESCE((SELECT SUM(CASE WHEN tipo = 'ingreso' THEN monto ELSE -monto END)
                    FROM transacciones WHERE cuenta_id = c.id), 0) as saldo_actual
        FROM cuentas c WHERE c.activa = 1 ORDER BY c.created_at ASC
      `);
      set({ cuentas });
    } catch (e) {
      set({ error: 'Error al cargar cuentas' });
    }
  },

  crearCuenta: async (data) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`,
        [data.nombre, data.tipo, data.saldo_inicial, data.color, data.icono]
      );
      await get().cargarCuentas();
    } catch (e) {
      set({ error: 'Error al crear cuenta' });
    }
  },

  eliminarCuenta: async (id) => {
    try {
      const db = await getDatabase();
      await db.runAsync(`UPDATE cuentas SET activa = 0 WHERE id = ?`, [id]);
      await get().cargarCuentas();
    } catch (e) {
      set({ error: 'Error al eliminar cuenta' });
    }
  },

  // ── Transacciones ─────────────────────────────────────────

  cargarTransacciones: async (mes, anio) => {
    try {
      const db = await getDatabase();
      let query = `
        SELECT t.*,
          c.nombre as cuenta_nombre, c.color as cuenta_color,
          cat.nombre as categoria_nombre, cat.icono as categoria_icono, cat.color as categoria_color
        FROM transacciones t
        LEFT JOIN cuentas c ON t.cuenta_id = c.id
        LEFT JOIN categorias cat ON t.categoria_id = cat.id
      `;
      const params: any[] = [];
      if (mes !== undefined && anio !== undefined) {
        query += ` WHERE strftime('%m', t.fecha) = ? AND strftime('%Y', t.fecha) = ?`;
        params.push(String(mes).padStart(2, '0'), String(anio));
      }
      query += ` ORDER BY t.fecha DESC, t.created_at DESC`;
      const transacciones = await db.getAllAsync<Transaccion>(query, params);
      set({ transacciones });
    } catch (e) {
      set({ error: 'Error al cargar transacciones' });
    }
  },

  agregarTransaccion: async (data) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        `INSERT INTO transacciones (monto, tipo, cuenta_id, categoria_id, nota, fecha) VALUES (?, ?, ?, ?, ?, ?)`,
        [data.monto, data.tipo, data.cuenta_id, data.categoria_id, data.nota || null, data.fecha]
      );
      const now = new Date();
      await Promise.all([
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarCuentas(),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
        get().cargarGastosPorCategoria(now.getMonth() + 1, now.getFullYear()),
      ]);
    } catch (e) {
      set({ error: 'Error al agregar transacción' });
    }
  },

  eliminarTransaccion: async (id) => {
    try {
      const db = await getDatabase();
      await db.withTransactionAsync(async () => {
        // Tarjeta 4: marcar un pago fijo enlaza su egreso en
        // pagos_fijos_registro.transaccion_id. Con las FK activas, borrar la
        // transacción sin desenlazarla primero falla y el usuario no ve por
        // qué. Desmarcar el pago es además lo correcto: si el egreso se borra,
        // el pago deja de estar hecho.
        await db.runAsync(
          `UPDATE pagos_fijos_registro SET pagado = 0, transaccion_id = NULL WHERE transaccion_id = ?`,
          [id]
        );
        await db.runAsync(`DELETE FROM transacciones WHERE id = ?`, [id]);
      });
      const now = new Date();
      await Promise.all([
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarCuentas(),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
        get().cargarPagosFijos(),
      ]);
    } catch (e) {
      set({ error: 'Error al eliminar transacción' });
    }
  },

  // ── Categorías ───────────────────────────────────────────

  cargarCategorias: async () => {
    try {
      const db = await getDatabase();
      const categorias = await db.getAllAsync<Categoria>(
        `SELECT * FROM categorias ORDER BY tipo ASC, nombre ASC`
      );
      set({ categorias });
    } catch (e) {
      set({ error: 'Error al cargar categorías' });
    }
  },

  // ── Presupuestos ─────────────────────────────────────────

  cargarPresupuestos: async (mes, anio) => {
    try {
      const db = await getDatabase();
      const presupuestos = await db.getAllAsync<Presupuesto>(`
        SELECT p.*, cat.nombre as categoria_nombre, cat.color as categoria_color,
          COALESCE((
            SELECT SUM(t.monto) FROM transacciones t
            WHERE t.categoria_id = p.categoria_id
              AND t.tipo = 'egreso'
              AND strftime('%m', t.fecha) = ? AND strftime('%Y', t.fecha) = ?
          ), 0) as monto_gastado
        FROM presupuestos p
        LEFT JOIN categorias cat ON p.categoria_id = cat.id
        WHERE p.mes = ? AND p.anio = ?
      `, [String(mes).padStart(2, '0'), String(anio), mes, anio]);
      set({ presupuestos });
    } catch (e) {
      set({ error: 'Error al cargar presupuestos' });
    }
  },

  guardarPresupuesto: async (categoria_id, monto, mes, anio) => {
    try {
      const db = await getDatabase();
      const existente = await db.getFirstAsync<{ id: number }>(
        `SELECT id FROM presupuestos WHERE categoria_id ${categoria_id === null ? 'IS NULL' : '= ?'} AND mes = ? AND anio = ?`,
        categoria_id === null ? [mes, anio] : [categoria_id, mes, anio]
      );
      if (existente) {
        await db.runAsync(`UPDATE presupuestos SET monto_limite = ? WHERE id = ?`, [monto, existente.id]);
      } else {
        await db.runAsync(
          `INSERT INTO presupuestos (categoria_id, monto_limite, mes, anio) VALUES (?, ?, ?, ?)`,
          [categoria_id, monto, mes, anio]
        );
      }
      await get().cargarPresupuestos(mes, anio);
    } catch (e) {
      set({ error: 'Error al guardar presupuesto' });
    }
  },

  // ── Deudas ───────────────────────────────────────────────

  cargarDeudas: async () => {
    try {
      const db = await getDatabase();
      const deudas = await db.getAllAsync<Deuda>(
        `SELECT *, ROUND((1.0 - saldo_pendiente / monto_total) * 100, 1) as porcentaje_pagado
         FROM deudas ORDER BY liquidada ASC, fecha_limite ASC`
      );
      set({ deudas });
    } catch (e) {
      set({ error: 'Error al cargar deudas' });
    }
  },

  crearDeuda: async (data) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, tasa_interes, fecha_limite, color)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [data.acreedor, data.monto_total, data.saldo_pendiente, data.tasa_interes || 0,
         data.fecha_limite || null, data.color || '#FF9F0A']
      );
      await get().cargarDeudas();
    } catch (e) {
      set({ error: 'Error al crear deuda' });
    }
  },

  registrarPagoDeuda: async (deuda_id, monto_pago, cuenta_id) => {
    try {
      const db = await getDatabase();

      const deuda = await db.getFirstAsync<Deuda>(`SELECT * FROM deudas WHERE id = ?`, [deuda_id]);
      if (!deuda) {
        set({ error: 'La deuda ya no existe' });
        return;
      }

      // Tarjeta 4: el store no puede depender de que la UI valide por él.
      if (!(monto_pago > 0)) {
        set({ error: 'El monto del abono debe ser mayor a 0' });
        return;
      }

      // Tarjeta 4: abonar a una deuda es una salida de dinero real. La tabla
      // `deudas` no tiene categoría, así que se imputa a "Otros Gastos" del seed.
      const categoria_id = await resolverCategoriaEgreso(db);
      if (!categoria_id) {
        set({ error: 'No hay ninguna categoría de egreso disponible' });
        return;
      }

      // Tarjeta 4: el egreso y el descuento del saldo van en una sola
      // transacción: o se confirman los dos, o se revierten los dos. Sin esto,
      // si sólo cuajara el primero, al usuario le habría salido el dinero de
      // la cuenta sin que la deuda bajara ni un peso. Nota: withTransactionAsync
      // no es exclusiva — expo-sqlite documenta que otra consulta async puede
      // intercalarse — así que esto es una garantía de todo-o-nada, no de
      // aislamiento frente a lecturas/escrituras concurrentes.
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO transacciones (monto, tipo, cuenta_id, categoria_id, nota, fecha, source, referencia_id)
           VALUES (?, 'egreso', ?, ?, ?, date('now','localtime'), 'auto_commitment', ?)`,
          [monto_pago, cuenta_id, categoria_id, `Abono a ${deuda.acreedor}`, deuda_id]
        );

        // ROUND a 2 decimales: sin él, tres abonos de 333.33 sobre 999.99 dejan un
        // residuo de coma flotante (~1e-13) y la deuda nunca se marcaría liquidada.
        await db.runAsync(
          `UPDATE deudas
              SET saldo_pendiente = MAX(0, ROUND(saldo_pendiente - ?, 2)),
                  updated_at = datetime('now')
            WHERE id = ?`,
          [monto_pago, deuda_id]
        );

        const actualizada = await db.getFirstAsync<Deuda>(`SELECT * FROM deudas WHERE id = ?`, [deuda_id]);
        if (actualizada && actualizada.saldo_pendiente <= 0) {
          await db.runAsync(`UPDATE deudas SET liquidada = 1 WHERE id = ?`, [deuda_id]);
        }
      });

      const now = new Date();
      await Promise.all([
        get().cargarDeudas(),
        get().cargarCuentas(),
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
      ]);
    } catch (e) {
      console.error('registrarPagoDeuda', e);
      set({ error: 'Error al registrar pago de deuda' });
    }
  },

  liquidarDeuda: async (id) => {
    try {
      const db = await getDatabase();
      await db.runAsync(`UPDATE deudas SET liquidada = 1, saldo_pendiente = 0 WHERE id = ?`, [id]);
      await get().cargarDeudas();
    } catch (e) {
      set({ error: 'Error al liquidar deuda' });
    }
  },

  // ── Pagos Fijos ──────────────────────────────────────────

  cargarPagosFijos: async () => {
    try {
      const db = await getDatabase();
      const now = new Date();
      const mes = now.getMonth() + 1;
      const anio = now.getFullYear();
      const pagos = await db.getAllAsync<PagoFijo>(`
        SELECT pf.*, cat.nombre as categoria_nombre, c.nombre as cuenta_nombre,
          COALESCE((
            SELECT pfr.pagado FROM pagos_fijos_registro pfr
            WHERE pfr.pago_fijo_id = pf.id AND pfr.mes = ? AND pfr.anio = ?
          ), 0) as pagado_este_mes
        FROM pagos_fijos pf
        LEFT JOIN categorias cat ON pf.categoria_id = cat.id
        LEFT JOIN cuentas c ON pf.cuenta_id = c.id
        WHERE pf.activo = 1
        ORDER BY pf.dia_del_mes ASC
      `, [mes, anio]);
      set({ pagosFijos: pagos });
    } catch (e) {
      set({ error: 'Error al cargar pagos fijos' });
    }
  },

  crearPagoFijo: async (data) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, categoria_id, cuenta_id, color, icono)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.nombre, data.monto, data.dia_del_mes, data.categoria_id || null,
         data.cuenta_id || null, data.color || '#5E5CE6', data.icono || 'repeat']
      );
      await get().cargarPagosFijos();
    } catch (e) {
      set({ error: 'Error al crear pago fijo' });
    }
  },

  marcarPagoFijoComoPagado: async (pago_fijo_id, mes, anio) => {
    try {
      const db = await getDatabase();

      const registro = await db.getFirstAsync<{ id: number; pagado: number }>(
        `SELECT id, pagado FROM pagos_fijos_registro WHERE pago_fijo_id = ? AND mes = ? AND anio = ?`,
        [pago_fijo_id, mes, anio]
      );
      // Si ya estaba pagado no hay nada que hacer: repetirlo duplicaría el egreso.
      if (registro && registro.pagado === 1) return;

      const pago = await db.getFirstAsync<PagoFijo>(
        `SELECT * FROM pagos_fijos WHERE id = ?`, [pago_fijo_id]
      );
      if (!pago) {
        set({ error: 'El pago fijo ya no existe' });
        return;
      }

      // Tarjeta 4: marcar un pago fijo como pagado genera un egreso real. El esquema
      // ya lo anticipaba (source = 'auto_commitment', referencia_id, transaccion_id)
      // pero ninguna función lo usaba, así que el balance no reflejaba la salida.
      const cuenta_id = pago.cuenta_id ?? await resolverCuentaPorDefecto(db);
      const categoria_id = pago.categoria_id ?? await resolverCategoriaEgreso(db);
      if (!cuenta_id || !categoria_id) {
        set({ error: 'Necesitas al menos una cuenta activa y una categoría de egreso' });
        return;
      }

      // La transacción se fecha el día en que el pago cae DENTRO del mes marcado,
      // no hoy, para que caiga en el resumen del mes correcto.
      const fecha = fechaDelPagoFijo(pago.dia_del_mes, mes, anio);

      // Tarjeta 4: el egreso y el registro del mes se escriben en una sola
      // transacción: o se confirman los dos, o se revierten los dos. Sin esto,
      // si sólo cuajara el primero, el saldo ya habría bajado pero nada
      // constaría como pagado, y el guardo de idempotencia de arriba no podría
      // verlo: un segundo intento cobraría dos veces. Nota: withTransactionAsync
      // no es exclusiva — expo-sqlite documenta que otra consulta async puede
      // intercalarse — así que esto es una garantía de todo-o-nada, no de
      // aislamiento frente a lecturas/escrituras concurrentes.
      await db.withTransactionAsync(async () => {
        const resultado = await db.runAsync(
          `INSERT INTO transacciones (monto, tipo, cuenta_id, categoria_id, nota, fecha, source, referencia_id)
           VALUES (?, 'egreso', ?, ?, ?, ?, 'auto_commitment', ?)`,
          [pago.monto, cuenta_id, categoria_id, pago.nombre, fecha, pago_fijo_id]
        );
        const transaccion_id = resultado.lastInsertRowId;

        if (registro) {
          await db.runAsync(
            `UPDATE pagos_fijos_registro
               SET pagado = 1, fecha_pago = date('now','localtime'), transaccion_id = ?
             WHERE id = ?`,
            [transaccion_id, registro.id]
          );
        } else {
          await db.runAsync(
            `INSERT INTO pagos_fijos_registro (pago_fijo_id, mes, anio, pagado, fecha_pago, transaccion_id)
             VALUES (?, ?, ?, 1, date('now','localtime'), ?)`,
            [pago_fijo_id, mes, anio, transaccion_id]
          );
        }
      });

      // El historial y el resumen siempre miran el mes actual (misma convención que
      // agregarTransaccion); el calendario, el mes sobre el que se actuó.
      const now = new Date();
      await Promise.all([
        get().cargarPagosFijos(),
        get().cargarCuentas(),
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
        get().cargarEventosCalendario(mes, anio),
      ]);
    } catch (e) {
      console.error('marcarPagoFijoComoPagado', e);
      set({ error: 'Error al marcar pago como pagado' });
    }
  },

  // ── Gastos Planeados ─────────────────────────────────────

  cargarGastosPlaneados: async () => {
    try {
      const db = await getDatabase();
      const gastos = await db.getAllAsync<GastoPlaneado>(
        `SELECT *, ROUND((monto_ahorrado / monto_objetivo) * 100, 1) as porcentaje_avance
         FROM gastos_planeados ORDER BY completado ASC, fecha_estimada ASC`
      );
      set({ gastosPlaneados: gastos });
    } catch (e) {
      set({ error: 'Error al cargar gastos planeados' });
    }
  },

  crearGastoPlaneado: async (data) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        `INSERT INTO gastos_planeados (nombre, monto_objetivo, fecha_estimada, color, icono) VALUES (?, ?, ?, ?, ?)`,
        [data.nombre, data.monto_objetivo, data.fecha_estimada || null,
         data.color || '#5E5CE6', data.icono || 'target']
      );
      await get().cargarGastosPlaneados();
    } catch (e) {
      set({ error: 'Error al crear gasto planeado' });
    }
  },

  abonarGastoPlaneado: async (gasto_id, monto) => {
    try {
      const db = await getDatabase();

      const gasto = await db.getFirstAsync<GastoPlaneado>(
        `SELECT * FROM gastos_planeados WHERE id = ?`, [gasto_id]
      );
      if (!gasto) {
        set({ error: 'El gasto planeado ya no existe' });
        return;
      }

      // Tarjeta 4 — excepción deliberada: ahorrar NO genera transacción. El dinero
      // no sale del patrimonio del usuario, sólo se aparta. Registrarlo como egreso
      // haría que el balance bajara por ahorrar, lo contrario de lo que buscamos.
      // Se acota al objetivo para que porcentaje_avance nunca pase de 100 y la
      // barra de progreso no se dibuje con un width mayor al 100%.
      const nuevoAhorro = Math.min(
        Math.round((gasto.monto_ahorrado + monto) * 100) / 100,
        gasto.monto_objetivo
      );
      const completado = nuevoAhorro >= gasto.monto_objetivo ? 1 : 0;

      await db.runAsync(
        `UPDATE gastos_planeados
            SET monto_ahorrado = ?, completado = ?, updated_at = datetime('now')
          WHERE id = ?`,
        [nuevoAhorro, completado, gasto_id]
      );

      await get().cargarGastosPlaneados();
    } catch (e) {
      console.error('abonarGastoPlaneado', e);
      set({ error: 'Error al registrar el ahorro' });
    }
  },

  // ── Reportes ─────────────────────────────────────────────

  cargarResumenMes: async (mes, anio) => {
    try {
      const db = await getDatabase();
      const mesStr = String(mes).padStart(2, '0');
      const anioStr = String(anio);
      const result = await db.getFirstAsync<any>(`
        SELECT
          COALESCE(SUM(CASE WHEN tipo = 'ingreso' THEN monto ELSE 0 END), 0) as total_ingresos,
          COALESCE(SUM(CASE WHEN tipo = 'egreso' THEN monto ELSE 0 END), 0) as total_egresos
        FROM transacciones
        WHERE strftime('%m', fecha) = ? AND strftime('%Y', fecha) = ?
      `, [mesStr, anioStr]);
      set({
        resumenMesActual: {
          mes, anio,
          total_ingresos: result?.total_ingresos || 0,
          total_egresos: result?.total_egresos || 0,
          balance: (result?.total_ingresos || 0) - (result?.total_egresos || 0),
        }
      });
    } catch (e) {
      set({ error: 'Error al cargar resumen del mes' });
    }
  },

  cargarGastosPorCategoria: async (mes, anio) => {
    try {
      const db = await getDatabase();
      const mesStr = String(mes).padStart(2, '0');
      const totalResult = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(monto), 0) as total FROM transacciones
         WHERE tipo = 'egreso' AND strftime('%m', fecha) = ? AND strftime('%Y', fecha) = ?`,
        [mesStr, String(anio)]
      );
      const total = totalResult?.total || 1;
      const gastos = await db.getAllAsync<GastoPorCategoria>(`
        SELECT t.categoria_id, cat.nombre as categoria_nombre, cat.color as categoria_color,
               cat.icono as categoria_icono, SUM(t.monto) as total,
               ROUND(SUM(t.monto) / ? * 100, 1) as porcentaje
        FROM transacciones t
        LEFT JOIN categorias cat ON t.categoria_id = cat.id
        WHERE t.tipo = 'egreso' AND strftime('%m', t.fecha) = ? AND strftime('%Y', t.fecha) = ?
        GROUP BY t.categoria_id ORDER BY total DESC
      `, [total, mesStr, String(anio)]);
      set({ gastosPorCategoria: gastos });
    } catch (e) {
      set({ error: 'Error al cargar gastos por categoría' });
    }
  },

  cargarEventosCalendario: async (mes, anio) => {
    try {
      const db = await getDatabase();
      const mesStr = String(mes).padStart(2, '0');
      const eventos: EventoCalendario[] = [];

      // Pagos Fijos del mes
      const pagos = await db.getAllAsync<any>(`
        SELECT pf.id, pf.nombre, pf.monto, pf.dia_del_mes, pf.color,
          COALESCE(pfr.pagado, 0) as pagado
        FROM pagos_fijos pf
        LEFT JOIN pagos_fijos_registro pfr
          ON pfr.pago_fijo_id = pf.id AND pfr.mes = ? AND pfr.anio = ?
        WHERE pf.activo = 1
      `, [mes, anio]);

      for (const p of pagos) {
        // Tarjeta 4: el día se acota al último día real del mes. Un pago fijo
        // domiciliado el 31 generaba antes '2026-02-31', una fecha inexistente
        // que el calendario simplemente no podía pintar.
        eventos.push({
          fecha: fechaDelPagoFijo(p.dia_del_mes, mes, anio),
          tipo: 'pago_fijo',
          nombre: p.nombre,
          monto: p.monto,
          color: p.color,
          pagado: p.pagado === 1,
          id: p.id,
        });
      }

      // Deudas con fecha límite en este mes
      const deudas = await db.getAllAsync<any>(
        `SELECT id, acreedor as nombre, saldo_pendiente as monto, fecha_limite, color, liquidada as pagado
         FROM deudas WHERE strftime('%m', fecha_limite) = ? AND strftime('%Y', fecha_limite) = ? AND liquidada = 0`,
        [mesStr, String(anio)]
      );
      for (const d of deudas) {
        eventos.push({
          fecha: d.fecha_limite,
          tipo: 'deuda',
          nombre: d.nombre,
          monto: d.monto,
          color: d.color,
          pagado: false,
          id: d.id,
        });
      }

      // Gastos Planeados con fecha estimada en este mes
      const planeados = await db.getAllAsync<any>(
        `SELECT id, nombre, monto_objetivo as monto, fecha_estimada, color, completado as pagado
         FROM gastos_planeados WHERE strftime('%m', fecha_estimada) = ? AND strftime('%Y', fecha_estimada) = ?`,
        [mesStr, String(anio)]
      );
      for (const g of planeados) {
        eventos.push({
          fecha: g.fecha_estimada,
          tipo: 'planeado',
          nombre: g.nombre,
          monto: g.monto,
          color: g.color,
          pagado: g.pagado === 1,
          id: g.id,
        });
      }

      set({ eventosCalendario: eventos });
    } catch (e) {
      // Tarjeta 4: sin esto la excepción original se perdía y no había forma
      // de diagnosticar el fallo en la consola de Expo.
      console.error('cargarEventosCalendario', e);
      set({ error: 'Error al cargar eventos del calendario' });
    }
  },

  // ── Carga Total ──────────────────────────────────────────

  cargarTodo: async () => {
    set({ cargando: true });
    const now = new Date();
    const mes = now.getMonth() + 1;
    const anio = now.getFullYear();
    try {
      await Promise.all([
        get().cargarUsuario(),
        get().cargarCuentas(),
        get().cargarCategorias(),
        get().cargarTransacciones(mes, anio),
        get().cargarPresupuestos(mes, anio),
        get().cargarDeudas(),
        get().cargarPagosFijos(),
        get().cargarGastosPlaneados(),
        get().cargarResumenMes(mes, anio),
        get().cargarGastosPorCategoria(mes, anio),
        get().cargarEventosCalendario(mes, anio),
      ]);
    } finally {
      set({ cargando: false });
    }
  },

  limpiarError: () => set({ error: null }),
}));
