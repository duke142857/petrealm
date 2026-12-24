import type { NfcBlockBinding, NfcBlockDef } from "./schema";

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
  def: Pick<NfcBlockDef, "item_sku" | "block_category" | "label">,
): NfcBlockBinding {
  const existing = bindings.get(block_uid);
  if (!existing) {
    const row: NfcBlockBinding = {
      block_uid,
      world_id,
      owner_id,
      block_sku: def.item_sku,
      block_category: def.block_category,
      label: def.label,
      bound_at: new Date().toISOString(),
    };
    bindings.set(block_uid, row);
    return row;
  }
  if (existing.world_id !== world_id) {
    throw new NfcBlockBindError("block_bound_to_other_world");
  }
  if (!existing.block_sku) {
    const patched: NfcBlockBinding = {
      ...existing,
      block_sku: def.item_sku,
      block_category: def.block_category,
      label: def.label,
    };
    bindings.set(block_uid, patched);
    return patched;
  }
  return existing;
}