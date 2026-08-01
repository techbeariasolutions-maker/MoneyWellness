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

  it('devuelve únicamente los eventos del mes solicitado', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Spotify', 129, 10, '#5E5CE6');
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, color) VALUES (?, ?, ?, ?, ?)`
    ).run('Banco A', 5000, 5000, '2026-03-15', '#FF9F0A');
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, color) VALUES (?, ?, ?, ?, ?)`
    ).run('Banco B', 3000, 3000, '2026-05-20', '#FF9F0A');
    db.raw.prepare(
      `INSERT INTO gastos_planeados (nombre, monto_objetivo, fecha_estimada, color) VALUES (?, ?, ?, ?)`
    ).run('Viaje', 12000, '2026-03-28', '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(3, 2026);

    const eventos = useAppStore.getState().eventosCalendario;
    // El pago fijo se repite todos los meses, así que también cae en marzo.
    expect(eventos.map(e => e.fecha).sort()).toEqual(['2026-03-10', '2026-03-15', '2026-03-28']);
    expect(eventos.some(e => e.nombre === 'Banco B')).toBe(false);
  });

  it('no incluye deudas ya liquidadas', async () => {
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, liquidada, color) VALUES (?, ?, ?, ?, 1, ?)`
    ).run('Banco Pagado', 1000, 0, '2026-03-15', '#FF9F0A');

    await useAppStore.getState().cargarEventosCalendario(3, 2026);

    expect(useAppStore.getState().eventosCalendario).toHaveLength(0);
  });
});
