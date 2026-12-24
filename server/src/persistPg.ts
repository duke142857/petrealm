import type { MemoryStore } from "./store";
import { bootstrapDatabase } from "./db/bootstrap";
import { getPool } from "./db/pool";
import { saveStoreToDb } from "./db/repository";

let saveChain: Promise<void> = Promise.resolve();

/** 启动时从 Postgres 加载（唯一持久化源） */
export async function loadStoreAuto(store: MemoryStore): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await bootstrapDatabase(client, store);
  } finally {
    client.release();
  }
}

/** 将内存工作集写回 Postgres，串行化避免并发事务冲突 */
export function saveStoreAuto(store: MemoryStore): Promise<void> {
  saveChain = saveChain.then(async () => {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await saveStoreToDb(client, store);
    } finally {
      client.release();
    }
  });
  return saveChain;
}