import type { MemoryStore } from "./store";
import { saveStore } from "./persist";

export interface AppContext {
  store: MemoryStore;
  persist: () => void;
}

export function createContext(store: MemoryStore): AppContext {
  return {
    store,
    persist: () => saveStore(store),
  };
}