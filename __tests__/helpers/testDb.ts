// ============================================================
// Helper de pruebas — Doble de la base de datos
// expo-sqlite es un módulo nativo y no corre en Node. Este adaptador
// envuelve better-sqlite3 (SQLite real, en memoria) y expone los tres
// métodos que consume el store, con la misma forma que expo-sqlite.
// Así las pruebas verifican el SQL real, no un mock que finge respuestas.
// ============================================================

import Database from 'better-sqlite3';
import { SCHEMA_SQL, CATEGORIAS_DEFAULT, CUENTA_DEFAULT } from '../../database/schema';

export interface ResultadoRun {
  lastInsertRowId: number;
  changes: number;
}

export interface DbDePrueba {
  getAllAsync: (sql: string, params?: unknown[]) => Promise<any[]>;
  getFirstAsync: (sql: string, params?: unknown[]) => Promise<any>;
  runAsync: (sql: string, params?: unknown[]) => Promise<ResultadoRun>;
  /** Emula la transacción de expo-sqlite: confirma al terminar, revierte si algo lanza. */
  withTransactionAsync: (tarea: () => Promise<void>) => Promise<void>;
  /** Acceso directo a better-sqlite3 para preparar datos y hacer aserciones. */
  raw: Database.Database;
  cerrar: () => void;
}

/**
 * better-sqlite3 rechaza `undefined` y los booleanos como parámetros.
 * expo-sqlite los acepta, así que se normalizan aquí para que el doble
 * no sea más estricto que la implementación real.
 */
const normalizar = (params?: unknown[]): any[] =>
  (params ?? []).map(valor => {
    if (valor === undefined) return null;
    if (typeof valor === 'boolean') return valor ? 1 : 0;
    return valor;
  });

export function crearDbDePrueba(opciones: { conSeed?: boolean } = {}): DbDePrueba {
  const { conSeed = true } = opciones;

  const raw = new Database(':memory:');
  raw.pragma('foreign_keys = ON');
  raw.exec(SCHEMA_SQL);

  if (conSeed) {
    const insertarCategoria = raw.prepare(
      `INSERT INTO categorias (nombre, tipo, icono, color, es_default) VALUES (?, ?, ?, ?, 1)`
    );
    for (const cat of CATEGORIAS_DEFAULT) {
      insertarCategoria.run(cat.nombre, cat.tipo, cat.icono, cat.color);
    }
    raw.prepare(
      `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`
    ).run(
      CUENTA_DEFAULT.nombre, CUENTA_DEFAULT.tipo,
      CUENTA_DEFAULT.saldo_inicial, CUENTA_DEFAULT.color, CUENTA_DEFAULT.icono
    );
  }

  return {
    getAllAsync: async (sql, params) => raw.prepare(sql).all(...normalizar(params)) as any[],
    getFirstAsync: async (sql, params) => raw.prepare(sql).get(...normalizar(params)) ?? null,
    runAsync: async (sql, params) => {
      const info = raw.prepare(sql).run(...normalizar(params));
      // better-sqlite3 usa 'lastInsertRowid' (d minúscula);
      // expo-sqlite usa 'lastInsertRowId' (I mayúscula). No confundirlos.
      return { lastInsertRowId: Number(info.lastInsertRowid), changes: info.changes };
    },
    withTransactionAsync: async (tarea) => {
      raw.exec('BEGIN');
      try {
        await tarea();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
    raw,
    cerrar: () => raw.close(),
  };
}

/** Devuelve el id de una categoría por nombre. Falla claro si no existe. */
export function idCategoria(db: DbDePrueba, nombre: string): number {
  const fila = db.raw.prepare(`SELECT id FROM categorias WHERE nombre = ?`).get(nombre) as { id: number } | undefined;
  if (!fila) throw new Error(`La categoría "${nombre}" no existe en la base de prueba`);
  return fila.id;
}

/** Devuelve el id de la primera cuenta sembrada. */
export function idPrimeraCuenta(db: DbDePrueba): number {
  const fila = db.raw.prepare(`SELECT id FROM cuentas ORDER BY id LIMIT 1`).get() as { id: number } | undefined;
  if (!fila) throw new Error('No hay ninguna cuenta en la base de prueba');
  return fila.id;
}
