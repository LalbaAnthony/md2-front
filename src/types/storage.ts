import type { z } from "zod";
import type { storedStateSchema } from "../validation/storage";

export type StoredState = z.infer<typeof storedStateSchema>;

export type StorageWriteResult = "saved" | "failed";
