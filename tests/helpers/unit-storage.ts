import { vi } from "vitest";

export class MemoryStorage implements Storage {
  readonly #entries = new Map<string, string>();

  constructor(initial: Readonly<Record<string, string>> = {}) {
    for (const [key, value] of Object.entries(initial)) {
      this.#entries.set(key, value);
    }
  }

  get length(): number {
    return this.#entries.size;
  }

  clear(): void {
    this.#entries.clear();
  }

  getItem(key: string): string | null {
    return this.#entries.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.#entries.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.#entries.delete(key);
  }

  setItem(key: string, value: string): void {
    this.#entries.set(key, value);
  }
}

export const installStorage = (initial: Readonly<Record<string, string>> = {}): MemoryStorage => {
  const storage = new MemoryStorage(initial);
  vi.stubGlobal("localStorage", storage);
  return storage;
};

export const makeStorageUnavailable = (): void => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Access to storage is denied.", "SecurityError");
  });
};

export const quotaExceeded = (): DOMException =>
  new DOMException("The quota has been exceeded.", "QuotaExceededError");
