// ============================================================
// MoneyWellness — Database Layer
// Engine: expo-sqlite | Arquitectura: IA-ready desde v1.0
// ============================================================

import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('moneywellness.db');
  return db;
};

// ============================================================
// SCHEMA — Creación de tablas
// ============================================================

export const initializeDatabase = async (): Promise<void> => {
  const database = await getDatabase();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- ───────────────────────────────────────────
    -- TABLA: usuario (perfil del onboarding)
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS usuario (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre      TEXT NOT NULL,
      moneda      TEXT NOT NULL DEFAULT 'MXN',
      objetivo    TEXT,           -- ahorrar | deudas | controlar | invertir
      rango_ingreso TEXT,         -- rango mensual seleccionado
      onboarding_completado INTEGER DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: cuentas
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS cuentas (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre        TEXT NOT NULL,
      tipo          TEXT NOT NULL,  -- efectivo | debito | credito
      saldo_inicial REAL NOT NULL DEFAULT 0,
      color         TEXT NOT NULL DEFAULT '#0A84FF',
      icono         TEXT NOT NULL DEFAULT 'wallet',
      activa        INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: categorias
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS categorias (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre     TEXT NOT NULL,
      tipo       TEXT NOT NULL,   -- ingreso | egreso
      icono      TEXT NOT NULL,
      color      TEXT NOT NULL,
      es_default INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: transacciones (núcleo de la app)
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS transacciones (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      monto        REAL NOT NULL,
      tipo         TEXT NOT NULL,     -- ingreso | egreso
      cuenta_id    INTEGER NOT NULL REFERENCES cuentas(id),
      categoria_id INTEGER NOT NULL REFERENCES categorias(id),
      nota         TEXT,
      fecha        TEXT NOT NULL,     -- ISO 8601: YYYY-MM-DD
      source       TEXT NOT NULL DEFAULT 'manual',  -- manual | api_bank | auto_commitment (IA-ready)
      referencia_id INTEGER,          -- FK a deudas o pagos_fijos si aplica
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: presupuestos
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS presupuestos (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      categoria_id INTEGER REFERENCES categorias(id), -- NULL = presupuesto total
      monto_limite REAL NOT NULL,
      mes          INTEGER NOT NULL,    -- 1-12
      anio         INTEGER NOT NULL,
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: deudas
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS deudas (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      acreedor        TEXT NOT NULL,
      monto_total     REAL NOT NULL,
      saldo_pendiente REAL NOT NULL,
      tasa_interes    REAL DEFAULT 0,
      fecha_limite    TEXT,             -- ISO 8601
      liquidada       INTEGER DEFAULT 0,
      color           TEXT DEFAULT '#FF9F0A',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: pagos_fijos
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS pagos_fijos (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre       TEXT NOT NULL,
      monto        REAL NOT NULL,
      dia_del_mes  INTEGER NOT NULL,   -- 1-31
      categoria_id INTEGER REFERENCES categorias(id),
      cuenta_id    INTEGER REFERENCES cuentas(id),
      activo       INTEGER DEFAULT 1,
      color        TEXT DEFAULT '#5E5CE6',
      icono        TEXT DEFAULT 'repeat',
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: pagos_fijos_registro (historial de pagos)
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS pagos_fijos_registro (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      pago_fijo_id  INTEGER NOT NULL REFERENCES pagos_fijos(id),
      mes           INTEGER NOT NULL,
      anio          INTEGER NOT NULL,
      pagado        INTEGER DEFAULT 0,
      fecha_pago    TEXT,
      transaccion_id INTEGER REFERENCES transacciones(id),
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ───────────────────────────────────────────
    -- TABLA: gastos_planeados
    -- ───────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS gastos_planeados (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre          TEXT NOT NULL,
      monto_objetivo  REAL NOT NULL,
      monto_ahorrado  REAL DEFAULT 0,
      fecha_estimada  TEXT,
      completado      INTEGER DEFAULT 0,
      color           TEXT DEFAULT '#5E5CE6',
      icono           TEXT DEFAULT 'target',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Insertar datos por defecto si la tabla de categorías está vacía
  await seedDefaultData(database);
};

// ============================================================
// SEED — Datos por defecto
// ============================================================

const seedDefaultData = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categorias'
  );
  if (result && result.count > 0) return; // Ya hay datos, no insertar

  const categoriasDefault = [
    // Egresos
    { nombre: 'Comida y Restaurantes', tipo: 'egreso', icono: 'fast-food', color: '#FF6B6B' },
    { nombre: 'Transporte', tipo: 'egreso', icono: 'car', color: '#4ECDC4' },
    { nombre: 'Entretenimiento', tipo: 'egreso', icono: 'film', color: '#A855F7' },
    { nombre: 'Salud y Farmacia', tipo: 'egreso', icono: 'heart', color: '#F43F5E' },
    { nombre: 'Supermercado', tipo: 'egreso', icono: 'cart', color: '#22C55E' },
    { nombre: 'Ropa y Accesorios', tipo: 'egreso', icono: 'shirt', color: '#EC4899' },
    { nombre: 'Educación', tipo: 'egreso', icono: 'book', color: '#3B82F6' },
    { nombre: 'Servicios (Luz, Agua)', tipo: 'egreso', icono: 'flash', color: '#F59E0B' },
    { nombre: 'Suscripciones', tipo: 'egreso', icono: 'phone-portrait', color: '#8B5CF6' },
    { nombre: 'Viajes', tipo: 'egreso', icono: 'airplane', color: '#06B6D4' },
    { nombre: 'Hogar', tipo: 'egreso', icono: 'home', color: '#D97706' },
    { nombre: 'Otros Gastos', tipo: 'egreso', icono: 'ellipsis-horizontal', color: '#6B7280' },
    // Ingresos
    { nombre: 'Salario', tipo: 'ingreso', icono: 'briefcase', color: '#30D158' },
    { nombre: 'Freelance', tipo: 'ingreso', icono: 'laptop', color: '#34D399' },
    { nombre: 'Regalo', tipo: 'ingreso', icono: 'gift', color: '#F472B6' },
    { nombre: 'Inversiones', tipo: 'ingreso', icono: 'trending-up', color: '#60A5FA' },
    { nombre: 'Otros Ingresos', tipo: 'ingreso', icono: 'add-circle', color: '#86EFAC' },
  ];

  for (const cat of categoriasDefault) {
    await database.runAsync(
      `INSERT INTO categorias (nombre, tipo, icono, color, es_default) VALUES (?, ?, ?, ?, 1)`,
      [cat.nombre, cat.tipo, cat.icono, cat.color]
    );
  }

  // Cuenta de efectivo por defecto
  await database.runAsync(
    `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`,
    ['Efectivo', 'efectivo', 0, '#30D158', 'cash']
  );
};
