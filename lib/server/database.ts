import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

export const dataDirectory = () =>
  path.resolve(process.env.DATA_DIR || ".data");
let connection: DatabaseSync | undefined;
export function database() {
  if (connection) return connection;
  mkdirSync(dataDirectory(), { recursive: true, mode: 0o700 });
  connection = new DatabaseSync(path.join(dataDirectory(), "catalog.sqlite"));
  connection.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, data TEXT NOT NULL, private_data TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, credential_version TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, resets_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS photos (name TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
  `);
  return connection;
}
