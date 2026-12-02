import { z } from "zod";
import {
  AUTHOR_MAX_LENGTH,
  AUTHORS_MAX_ENTRIES,
  DATE_MAX_LENGTH,
  FILENAME_MAX_LENGTH,
  KEYWORD_MAX_LENGTH,
  KEYWORDS_MAX_ENTRIES,
  LANGUAGE_MAX_LENGTH,
  STATE_STORAGE_KEY,
  STORED_STATE_VERSION,
  SUBJECT_MAX_LENGTH,
  SUBTITLE_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../constants";
import type { StoredState } from "../types/storage";

const triStateSchema = z.enum(["theme", "on", "off"]);

export const storedStateSchema = z.object({
  version: z.literal(STORED_STATE_VERSION),
  markdown: z.string(),
  themeId: z.string(),
  formatId: z.string(),
  tableOfContents: triStateSchema,
  titlePage: triStateSchema,
  strict: z.boolean(),
  metadata: z.object({
    title: z.string().max(TITLE_MAX_LENGTH),
    subtitle: z.string().max(SUBTITLE_MAX_LENGTH),
    authors: z.array(z.string().max(AUTHOR_MAX_LENGTH)).max(AUTHORS_MAX_ENTRIES),
    date: z.string().max(DATE_MAX_LENGTH),
    subject: z.string().max(SUBJECT_MAX_LENGTH),
    keywords: z.array(z.string().max(KEYWORD_MAX_LENGTH)).max(KEYWORDS_MAX_ENTRIES),
    language: z.string().max(LANGUAGE_MAX_LENGTH),
  }),
  filename: z.string().max(FILENAME_MAX_LENGTH),
});

export const parseStoredState = (serialized: string | null): StoredState | null => {
  if (serialized === null) {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(serialized) as unknown;
  } catch {
    return null;
  }
  const parsed = storedStateSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const readStoredState = (storage: Storage): StoredState | null =>
  parseStoredState(storage.getItem(STATE_STORAGE_KEY));
