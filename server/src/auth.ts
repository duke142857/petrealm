import { createPlayerProgress, createWorldForOwner } from "@micropet/shared";
import type { MemoryStore } from "./store";

export function devLogin(store: MemoryStore, open_id: string): string {
  let account_id = store.openIdToAccountId.get(open_id);
  if (!account_id) {
    account_id = `acc_${open_id}`;
    const account = {
      account_id,
      open_id,
      created_at: new Date().toISOString(),
      deleted_at: null,
    };
    store.accounts.set(account_id, account);
    store.openIdToAccountId.set(open_id, account_id);

    const world = createWorldForOwner(account_id);
    store.worlds.set(world.world_id, world);
    store.ownerToWorldId.set(account_id, world.world_id);
    store.micropetIdToWorldId.set(world.micropet_id, world.world_id);
    store.playerProgress.set(
      account_id,
      createPlayerProgress(account_id),
    );
  }

  const token = `tok_${account_id}_${Date.now()}`;
  store.sessions.set(token, { token, account_id });
  return token;
}

export function accountFromToken(
  store: MemoryStore,
  token: string | undefined,
): string | null {
  if (!token) {
    return null;
  }
  const session = store.sessions.get(token);
  return session?.account_id ?? null;
}