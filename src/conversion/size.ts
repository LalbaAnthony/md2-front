import { SIZE_WARNING_RATIO } from "../constants";
import type { ConvertRequestBody } from "../types/api";
import type { SizeState } from "../types/conversion";

const ONE_BYTE_LIMIT = 0x80;
const TWO_BYTES_LIMIT = 0x800;
const HIGH_SURROGATE_START = 0xd800;
const HIGH_SURROGATE_END = 0xdbff;
const LOW_SURROGATE_START = 0xdc00;
const LOW_SURROGATE_END = 0xdfff;
const BYTES_PER_KILOBYTE = 1_000;
const BYTES_PER_MEGABYTE = 1_000_000;

const kilobyteFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 1,
  useGrouping: false,
});
const megabyteFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  useGrouping: false,
});

const isLowSurrogate = (codeUnit: number): boolean =>
  codeUnit >= LOW_SURROGATE_START && codeUnit <= LOW_SURROGATE_END;

export const utf8ByteLength = (text: string): number => {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    if (codeUnit < ONE_BYTE_LIMIT) {
      bytes += 1;
    } else if (codeUnit < TWO_BYTES_LIMIT) {
      bytes += 2;
    } else if (
      codeUnit >= HIGH_SURROGATE_START &&
      codeUnit <= HIGH_SURROGATE_END &&
      isLowSurrogate(text.charCodeAt(index + 1))
    ) {
      bytes += 4;
      index += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
};

export const serializeRequestBody = (body: ConvertRequestBody): string => JSON.stringify(body);

export const measureRequestBytes = (body: ConvertRequestBody): number =>
  utf8ByteLength(serializeRequestBody(body));

export const classifySize = (bytes: number, limitBytes: number): SizeState => {
  if (bytes > limitBytes) {
    return "over";
  }
  return bytes >= limitBytes * SIZE_WARNING_RATIO ? "warning" : "normal";
};

export const formatBytes = (bytes: number): string => {
  if (bytes < BYTES_PER_KILOBYTE) {
    return `${String(bytes)} B`;
  }
  const kilobytes = kilobyteFormat.format(bytes / BYTES_PER_KILOBYTE);
  if (bytes < BYTES_PER_MEGABYTE && Number(kilobytes) < BYTES_PER_KILOBYTE) {
    return `${kilobytes} kB`;
  }
  return `${megabyteFormat.format(bytes / BYTES_PER_MEGABYTE)} MB`;
};
