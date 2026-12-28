import { openDatabaseSync, type SQLiteBindValue } from "expo-sqlite";

import { type Db, migrate } from "./schema";

function open(): Db {
  const sqlite = openDatabaseSync("kaizen.db");
  const db: Db = {
    exec: (sql) => sqlite.execSync(sql),
    run: (sql, params) => void sqlite.runSync(sql, params as SQLiteBindValue[]),
    all: <T>(sql: string, params: unknown[]) => sqlite.getAllSync<T>(sql, params as SQLiteBindValue[]),
  };
  migrate(db);
  return db;
}

export const db = open();
