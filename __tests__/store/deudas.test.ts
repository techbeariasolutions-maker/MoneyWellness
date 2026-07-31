// ============================================================
// Pruebas — store: registrarPagoDeuda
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

/** Inserta una deuda de 5000 pendientes y devuelve su id. */
const crearDeudaEnDb = (saldo = 5000, total = 5000): number => {
  const info = db.raw.prepare(
    `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, color) VALUES (?, ?, ?, ?)`
  ).run('Banco Azteca', total, saldo, '#FF9F0A');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  cuentaId = idPrimeraCuenta(db);
  useAppStore.setState({ deudas: [], transacciones: [], cuentas: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('registrarPagoDeuda', () => {
  it('descuenta el abono del saldo pendiente', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 1500, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(3500);
    expect(deuda.liquidada).toBe(0);
  });

  it('crea la transacción de egreso imputada a "Otros Gastos"', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 1500, cuentaId);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion).toBeDefined();
    expect(transaccion.monto).toBe(1500);
    expect(transaccion.tipo).toBe('egreso');
    expect(transaccion.source).toBe('auto_commitment');
    expect(transaccion.referencia_id).toBe(deudaId);
    expect(transaccion.cuenta_id).toBe(cuentaId);
    expect(transaccion.categoria_id).toBe(idCategoria(db, 'Otros Gastos'));
    expect(transaccion.nota).toBe('Abono a Banco Azteca');
  });

  it('liquida la deuda automáticamente al llegar a cero', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 5000, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });

  it('no deja el saldo en negativo si el abono excede lo pendiente', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 9000, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });

  it('liquida la deuda aunque los abonos dejen un residuo de coma flotante', async () => {
    const deudaId = crearDeudaEnDb(999.99, 999.99);

    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);
    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);
    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });
});
