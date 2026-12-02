const BYTE_ORDER_MARK = "﻿";
const NUL_CHARACTER = "\u0000";

export const decodeUtf8Text = (bytes: BufferSource): string | null => {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
  if (text.includes(NUL_CHARACTER)) {
    return null;
  }
  return text.startsWith(BYTE_ORDER_MARK) ? text.slice(BYTE_ORDER_MARK.length) : text;
};
