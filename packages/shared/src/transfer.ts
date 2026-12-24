import type { Pet, RemoteGameConfig } from "./schema";

export class TransferError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "TransferError";
    this.code = code;
  }
}

export function assertCanTransfer(pet: Pet, config: RemoteGameConfig): void {
  if (pet.status === "dead") {
    throw new TransferError("pet_dead");
  }
  if (pet.transfer_count >= config.transfer_max) {
    throw new TransferError("transfer_limit");
  }
  if (pet.cooldown_until) {
    const until = new Date(pet.cooldown_until).getTime();
    if (Date.now() < until) {
      throw new TransferError("cooldown");
    }
  }
}

export function applyGiftTransfer(
  pet: Pet,
  new_owner_id: string,
  config: RemoteGameConfig,
): Pet {
  assertCanTransfer(pet, config);
  const cooldown = new Date();
  cooldown.setDate(cooldown.getDate() + config.cooldown_days_after_transfer);
  return {
    ...pet,
    owner_id: new_owner_id,
    entitlement: "gift_transfer",
    transfer_count: pet.transfer_count + 1,
    cooldown_until: cooldown.toISOString(),
    name_cognition: Math.max(0, pet.name_cognition * 0.85),
  };
}