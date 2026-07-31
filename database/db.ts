// ============================================================
// MoneyWellness — Database Layer
// Engine: expo-sqlite | Arquitectura: IA-ready desde v1.0
// ============================================================

import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL, CATEGORIAS_DEFAULT, CUENTA_DEFAULT } from './schema';

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('moneywellness.db');
  return db;
};

// ============================================================
// SCHEMA — Creación de tablas
// El SQL vive en ./schema.ts para que las pruebas de Jest levanten
// el mismo esquema sobre better-sqlite3. — Tarjeta 4
// ============================================================

export const initializeDatabase = async (): Promise<void> => {
  const database = await getDatabase();

  // Las PRAGMA sólo aplican a la base en disco del dispositivo.
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  await database.execAsync(SCHEMA_SQL);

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

  for (const cat of CATEGORIAS_DEFAULT) {
    await database.runAsync(
      `INSERT INTO categorias (nombre, tipo, icono, color, es_default) VALUES (?, ?, ?, ?, 1)`,
      [cat.nombre, cat.tipo, cat.icono, cat.color]
    );
  }

  // Cuenta de efectivo por defecto
  await database.runAsync(
    `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`,
    [CUENTA_DEFAULT.nombre, CUENTA_DEFAULT.tipo, CUENTA_DEFAULT.saldo_inicial, CUENTA_DEFAULT.color, CUENTA_DEFAULT.icono]
  );
};
