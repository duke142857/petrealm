import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function databaseUrl(): string {
  const url =
    process.env.DATABASE_URL ??
    "postgres://micropet:micropet@127.0.0.1:5432/micropet";
  return url;
}

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: databaseUrl(),
      max: 10,
    });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}