import type { MemoryStore } from "./store";
import { saveStoreAuto } from "./persistPg";

export interface AppContext {
  store: MemoryStore;
  persist: () => void;
}

export function createContext(store: MemoryStore): AppContext {
  return {
    store,
    persist: () => {
      void saveStoreAuto(store);
    },
  };
}