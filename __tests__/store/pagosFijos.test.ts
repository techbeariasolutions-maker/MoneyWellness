// ============================================================
// Pruebas — store: marcarPagoFijoComoPagado
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, idCategoria, idPrimeraCuenta, DbDePrueba } from '../helpers/testDb';

jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;
let cuentaId: number;
let categoriaId: number;

/** Inserta un pago fijo y devuelve su id. */
const crearPagoFijoEnDb = (dia: number, opciones: { conCuenta?: boolean } = {}): number => {
  const { conCuenta = true } = opciones;
  const info = db.raw.prepare(
    `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, categoria_id, cuenta_id, color, icono)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run('Netflix', 219, dia,
    conCuenta ? categoriaId : null,
    conCuenta ? cuentaId : null,
    '#5E5CE6', 'repeat');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  cuentaId = idPrimeraCuenta(db);
  categoriaId = idCategoria(db, 'Suscripciones');
  useAppStore.setState({ pagosFijos: [], transacciones: [], cuentas: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('marcarPagoFijoComoPagado', () => {
  it('crea la transacción de egreso y la enlaza al registro del mes', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion).toBeDefined();
    expect(transaccion.monto).toBe(219);
    expect(transaccion.tipo).toBe('egreso');
    expect(transaccion.source).toBe('auto_commitment');
    expect(transaccion.referencia_id).toBe(pagoId);
    expect(transaccion.cuenta_id).toBe(cuentaId);
    expect(transaccion.categoria_id).toBe(categoriaId);

    const registro = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;
    expect(registro.pagado).toBe(1);
    expect(registro.transaccion_id).toBe(transaccion.id);
  });

  it('fecha la transacción en el día del pago dentro del mes indicado', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT fecha FROM transacciones`).get() as any;
    expect(transaccion.fecha).toBe('2026-03-10');
  });

  it('acota el día 31 al último día real del mes', async () => {
    const pagoId = crearPagoFijoEnDb(31);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 2, 2026);

    const transaccion = db.raw.prepare(`SELECT fecha FROM transacciones`).get() as any;
    expect(transaccion.fecha).toBe('2026-02-28');
  });

  it('no duplica el egreso si el pago ya estaba marcado ese mes', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const total = db.raw.prepare(`SELECT COUNT(*) as n FROM transacciones`).get() as any;
    expect(total.n).toBe(1);
  });

  it('enlaza la transacción cuando ya existía un registro del mes sin pagar', async () => {
    const pagoId = crearPagoFijoEnDb(10);
    // Sin esta prueba la rama UPDATE nunca se ejecuta: las demás siempre
    // pasan por el INSERT porque no hay registro previo.
    db.raw.prepare(
      `INSERT INTO pagos_fijos_registro (pago_fijo_id, mes, anio, pagado) VALUES (?, 3, 2026, 0)`
    ).run(pagoId);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const registros = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).all() as any[];
    expect(registros).toHaveLength(1); // actualizó el existente, no creó otro
    expect(registros[0].pagado).toBe(1);

    const transaccion = db.raw.prepare(`SELECT id FROM transacciones`).get() as any;
    expect(registros[0].transaccion_id).toBe(transaccion.id);
  });

  it('no altera el registro existente al marcar dos veces', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    const antes = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    const despues = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;

    // Contar transacciones no basta: un UPDATE con las columnas mal puestas
    // corrompería la fila sin duplicar nada.
    expect(despues).toEqual(antes);
  });

  it('usa "Otros Gastos" y la primera cuenta activa si el pago fijo no las tiene', async () => {
    const pagoId = crearPagoFijoEnDb(10, { conCuenta: false });

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion.categoria_id).toBe(idCategoria(db, 'Otros Gastos'));
    expect(transaccion.cuenta_id).toBe(cuentaId);
  });
});

describe('eliminarTransaccion (pago fijo enlazado)', () => {
  it('desenlaza el registro del pago fijo antes de borrar, para no violar la FK', async () => {
    const pagoId = crearPagoFijoEnDb(10);
    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT id FROM transacciones`).get() as any;
    expect(transaccion).toBeDefined();

    await useAppStore.getState().eliminarTransaccion(transaccion.id);

    // La FK en pagos_fijos_registro.transaccion_id exige desenlazar antes de
    // borrar. Si eliminarTransaccion no lo hace, este DELETE falla y la fila
    // sigue existiendo: este assert es el que distingue el borrado real de
    // un error silencioso tragado por el catch.
    const totalTransacciones = db.raw.prepare(`SELECT COUNT(*) as n FROM transacciones`).get() as any;
    expect(totalTransacciones.n).toBe(0);

    // Desmarcar el pago es la semántica correcta: si el egreso ya no existe,
    // el pago fijo deja de estar "hecho" para ese mes.
    const registro = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;
    expect(registro.pagado).toBe(0);
    expect(registro.transaccion_id).toBeNull();

    // El store no debe quedar con un error colgado tras un borrado exitoso.
    expect(useAppStore.getState().error).toBeNull();
  });
});
