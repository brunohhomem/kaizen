/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

import type { Db } from "../src/db/schema";

/** Real SQLite in memory, behind the same interface the app uses. */
export function memoryDb(): Db {
  const sqlite = new DatabaseSync(":memory:");
  return {
    exec: (sql) => sqlite.exec(sql),
    run: (sql, params) => void sqlite.prepare(sql).run(...(params as SQLInputValue[])),
    all: <T>(sql: string, params: unknown[]) =>
      sqlite.prepare(sql).all(...(params as SQLInputValue[])).map((row) => ({ ...row })) as T[],
  };
}
