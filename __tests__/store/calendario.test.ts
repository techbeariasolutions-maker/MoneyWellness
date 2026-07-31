// ============================================================
// Pruebas — store: cargarEventosCalendario
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, DbDePrueba } from '../helpers/testDb';

// Factory obligatoria: evita que Jest cargue el módulo real, que importa
// expo-sqlite (módulo nativo, no ejecutable en Node).
jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  useAppStore.setState({ eventosCalendario: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('cargarEventosCalendario', () => {
  it('acota al 28 un pago fijo de día 31 en febrero', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Netflix', 200, 31, '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(2, 2026);

    const eventos = useAppStore.getState().eventosCalendario;
    expect(eventos).toHaveLength(1);
    expect(eventos[0].fecha).toBe('2026-02-28');
  });

  it('acota al 29 un pago fijo de día 31 en un febrero bisiesto', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Netflix', 200, 31, '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(2, 2024);

    expect(useAppStore.getState().eventosCalendario[0].fecha).toBe('2024-02-29');
  });

  it('acota al 30 un pago fijo de día 31 en un mes de 30 días', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Renta', 8000, 31, '#FF9F0A');

    await useAppStore.getState().cargarEventosCalendario(4, 2026);

    expect(useAppStore.getState().eventosCalendario[0].fecha).toBe('2026-04-30');
  });
});
