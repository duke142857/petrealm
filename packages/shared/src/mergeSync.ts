import { statusPriority } from "./sickness";
import type { Pet, PetStatus } from "./schema";

// 5.7 云端与设备合并，严重度取高，同级取 hunger 更高者作活性代理
export function mergePetState(local: Pet, remote: Pet): Pet {
  const mergedStatus = pickStatus(local.status, remote.status);
  const useRemote = remoteHungerWins(local, remote);
  const base = useRemote ? remote : local;
  const other = useRemote ? local : remote;
  return {
    ...base,
    status: mergedStatus,
    hunger: Math.max(local.hunger, remote.hunger),
    mood: Math.round((local.mood + remote.mood) / 2),
    thirst: Math.max(local.thirst, remote.thirst),
    flags: { ...other.flags, ...base.flags },
  };
}

function pickStatus(a: PetStatus, b: PetStatus): PetStatus {
  return statusPriority(a) >= statusPriority(b) ? a : b;
}

function remoteHungerWins(local: Pet, remote: Pet): boolean {
  if (local.hunger !== remote.hunger) {
    return remote.hunger > local.hunger;
  }
  return remote.feed_count > local.feed_count;
}