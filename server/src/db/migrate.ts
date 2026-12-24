import fs from "node:fs";
import path from "node:path";
import type pg from "pg";

export async function runMigrations(client: pg.PoolClient): Promise<void> {
  const sqlPath = path.join(__dirname, "..", "..", "sql", "001_schema.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");
  await client.query(sql);
}