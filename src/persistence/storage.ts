import { APPEARANCE_STORAGE_KEY, STATE_STORAGE_KEY } from "../constants";
import type { AppearancePreference } from "../types/appearance";
import type { StorageWriteResult, StoredState } from "../types/storage";
import { readAppearancePreference } from "../validation/appearance";
import { readStoredState } from "../validation/storage";

const resolveStorage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const isStorageAvailable = (): boolean => resolveStorage() !== null;

export const loadStoredState = (): StoredState | null => {
  const storage = resolveStorage();
  if (storage === null) {
    return null;
  }
  try {
    return readStoredState(storage);
  } catch {
    return null;
  }
};

const writeItem = (key: string, serialized: string): StorageWriteResult => {
  const storage = resolveStorage();
  if (storage === null) {
    return "failed";
  }
  try {
    storage.setItem(key, serialized);
    return "saved";
  } catch {
    return "failed";
  }
};

export const saveStoredState = (state: StoredState): StorageWriteResult =>
  writeItem(STATE_STORAGE_KEY, JSON.stringify(state));

export const loadAppearancePreference = (): AppearancePreference => {
  const storage = resolveStorage();
  if (storage === null) {
    return "system";
  }
  try {
    return readAppearancePreference(storage);
  } catch {
    return "system";
  }
};

export const saveAppearancePreference = (preference: AppearancePreference): StorageWriteResult =>
  writeItem(APPEARANCE_STORAGE_KEY, preference);
