// ============================================================
// Pruebas — store: abonarGastoPlaneado
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, DbDePrueba } from '../helpers/testDb';

jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;

/** Inserta una meta de ahorro y devuelve su id. */
const crearGastoEnDb = (objetivo = 10000, ahorrado = 0): number => {
  const info = db.raw.prepare(
    `INSERT INTO gastos_planeados (nombre, monto_objetivo, monto_ahorrado, color, icono)
     VALUES (?, ?, ?, ?, ?)`
  ).run('Viaje a Japón', objetivo, ahorrado, '#5E5CE6', 'airplane');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  useAppStore.setState({ gastosPlaneados: [], transacciones: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('abonarGastoPlaneado', () => {
  it('incrementa el monto ahorrado', async () => {
    const gastoId = crearGastoEnDb();

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2500);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    expect(gasto.monto_ahorrado).toBe(2500);
    expect(gasto.completado).toBe(0);
  });

  it('marca la meta como completada al alcanzar el objetivo', async () => {
    const gastoId = crearGastoEnDb(10000, 8000);

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2000);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    expect(gasto.monto_ahorrado).toBe(10000);
    expect(gasto.completado).toBe(1);
  });

  it('no permite ahorrar por encima del objetivo', async () => {
    const gastoId = crearGastoEnDb(10000, 9500);

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 3000);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    // Se acota al objetivo: si no, porcentaje_avance pasaría de 100 y la
    // barra de progreso se dibujaría con width: '125%'.
    expect(gasto.monto_ahorrado).toBe(10000);
    expect(gasto.completado).toBe(1);
  });

  it('NO crea ninguna transacción — ahorrar no es gastar', async () => {
    const gastoId = crearGastoEnDb();

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2500);

    const total = db.raw.prepare(`SELECT COUNT(*) as n FROM transacciones`).get() as any;
    expect(total.n).toBe(0);
  });
});
