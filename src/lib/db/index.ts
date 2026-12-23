import {
  Database as BunSqliteDatabase,
  type SQLQueryBindings,
} from "bun:sqlite";

// ─── Types ────────────────────────────────────────────────────────────
/**
 * Type untuk database instance Nirmala (SQLite).
 */
export type NMDatabase = {
  run: (sql: string, params?: SQLQueryBindings[]) => void;
  all: <T = unknown>(sql: string, params?: SQLQueryBindings[]) => T[];
  get: <T = unknown>(sql: string, params?: SQLQueryBindings[]) => T | null;
  $client: BunSqliteDatabase;
};

let _db: NMDatabase | null = null;
let _sql: InstanceType<typeof Bun.SQL> | null = null;
let _drizzleDb: unknown = null;

// ─── Unified Bun.SQL (SQLite / PostgreSQL / MySQL) ────────────────────
/**
 * Membuat instance Bun.SQL unified (zero-dependency) untuk SQLite, PostgreSQL, atau MySQL.
 * Driver dideteksi otomatis dari connection URL (contoh: `sqlite://data/app.db`,
 * `postgres://user:pass@localhost:5432/db`, `mysql://user:pass@localhost:3306/db`).
 */
export function createSQL(
  connectionUrl?: string,
): InstanceType<typeof Bun.SQL> {
  if (_sql && !connectionUrl) return _sql;

  const rawUrl =
    connectionUrl || process.env.DATABASE_URL || "sqlite://data/app.db";
  const url =
    rawUrl.includes("://") || rawUrl === ":memory:"
      ? rawUrl === ":memory:"
        ? "sqlite://:memory:"
        : rawUrl
      : `sqlite://${rawUrl}`;

  const client = new Bun.SQL(url);
  if (!connectionUrl) _sql = client;
  return client;
}

/**
 * Mengambil instance default Bun.SQL (membuat baru bila belum ada).
 */
export function getSQL(connectionUrl?: string): InstanceType<typeof Bun.SQL> {
  return _sql ?? createSQL(connectionUrl);
}

// ─── Database Creation (bun:sqlite) ───────────────────────────────────
/**
 * Membuat (atau mendapatkan) instance database SQLite Nirmala.
 *
 * @param dbPath - Path ke file SQLite (default: data/app.db)
 * @param options - Konfigurasi tambahan
 *
 * @example
 * import { createDatabase } from "nirmala/db";
 * const db = createDatabase();
 * db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT)");
 */
export function createDatabase(
  dbPath?: string,
  options?: {
    journalMode?: "WAL" | "DELETE" | "TRUNCATE" | "PERSIST" | "MEMORY";
    foreignKeys?: boolean;
  },
): NMDatabase {
  if (_db) return _db;

  const path = dbPath || process.env.DATABASE_URL || "data/app.db";
  const sqlite = new BunSqliteDatabase(path);

  const journalMode = options?.journalMode ?? "WAL";
  const foreignKeys = options?.foreignKeys ?? true;

  sqlite.exec(`PRAGMA journal_mode = ${journalMode};`);
  if (foreignKeys) sqlite.exec("PRAGMA foreign_keys = ON;");

  _db = {
    run: (sql, params) => {
      if (params) {
        sqlite.prepare(sql).run(...params);
      } else {
        sqlite.exec(sql);
      }
    },
    all: <T>(sql: string, params?: SQLQueryBindings[]) => {
      const stmt = sqlite.prepare(sql);
      return (params ? stmt.all(...params) : stmt.all()) as T[];
    },
    get: <T>(sql: string, params?: SQLQueryBindings[]) => {
      const stmt = sqlite.prepare(sql);
      return (params ? stmt.get(...params) : stmt.get()) as T | null;
    },
    $client: sqlite,
  };

  return _db;
}

// ─── Drizzle ORM Integration (Lazy) ───────────────────────────────────
/**
 * Mendapatkan instance Drizzle ORM.
 * Memerlukan `drizzle-orm` terinstall di project user.
 */
export async function getDrizzle(schema?: Record<string, unknown>) {
  if (_drizzleDb) return _drizzleDb;

  try {
    // @ts-expect-error - drizzle-orm adalah optional dependency, tidak ada di engine core
    const drizzleMod = await import("drizzle-orm/bun-sqlite");
    const drizzle = drizzleMod.drizzle;

    const db = _db?.$client ?? createDatabase().$client;
    _drizzleDb = schema ? drizzle(db, { schema }) : drizzle(db);
    return _drizzleDb;
  } catch {
    throw new Error(
      "drizzle-orm belum terinstall. Jalankan: bun add drizzle-orm",
    );
  }
}

// ─── Database Reset (untuk testing/dev) ───────────────────────────────
export async function resetDatabase(): Promise<void> {
  if (_sql) {
    try {
      await _sql.close();
    } catch {
      // Ignore close errors during reset
    }
    _sql = null;
  }
  _db = null;
  _drizzleDb = null;
}
