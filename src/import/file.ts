import type { FileImportResult } from "../types/import";
import { decodeUtf8Text } from "./text";

export const readMarkdownFile = async (
  files: readonly File[],
  limitBytes: number,
): Promise<FileImportResult> => {
  const [file] = files;
  if (file === undefined || files.length > 1) {
    return { ok: false, reason: "several-files" };
  }
  if (file.size > limitBytes) {
    return { ok: false, reason: "too-large" };
  }
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return { ok: false, reason: "not-text" };
  }
  const text = decodeUtf8Text(buffer);
  return text === null ? { ok: false, reason: "not-text" } : { ok: true, text, name: file.name };
};
