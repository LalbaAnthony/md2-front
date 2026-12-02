import { z } from "zod";
import { APPEARANCE_STORAGE_KEY } from "../constants";
import type { AppearancePreference } from "../types/appearance";

const appearancePreferenceSchema = z.enum(["system", "light", "dark"]);

export const parseAppearancePreference = (stored: string | null): AppearancePreference => {
  const parsed = appearancePreferenceSchema.safeParse(stored);
  return parsed.success ? parsed.data : "system";
};

export const readAppearancePreference = (storage: Storage): AppearancePreference =>
  parseAppearancePreference(storage.getItem(APPEARANCE_STORAGE_KEY));
