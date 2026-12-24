import type { NfcBlockBinding } from "./schema";

export class NfcBlockBindError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "NfcBlockBindError";
    this.code = code;
  }
}

/** 首次靠近生效时绑定当前宠·境 world；已绑其他界则拒绝 */
export function bindOrAssertNfcBlock(
  bindings: Map<string, NfcBlockBinding>,
  block_uid: string,
  world_id: string,
  owner_id: string,
): NfcBlockBinding {
  const existing = bindings.get(block_uid);
  if (!existing) {
    const row: NfcBlockBinding = {
      block_uid,
      world_id,
      owner_id,
      bound_at: new Date().toISOString(),
    };
    bindings.set(block_uid, row);
    return row;
  }
  if (existing.world_id !== world_id) {
    throw new NfcBlockBindError("block_bound_to_other_world");
  }
  return existing;
}