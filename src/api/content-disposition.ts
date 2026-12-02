const EXTENDED_VALUE_PATTERN = /^([^']*)'[^']*'(.*)$/;
const UTF8_CHARSET = "utf-8";
const PATH_SEPARATORS: readonly string[] = ["/", "\\"];
const LAST_C0_CONTROL = 0x1f;
const DELETE = 0x7f;
const LAST_C1_CONTROL = 0x9f;
const QUOTE = '"';
const ESCAPE = "\\";
const SEPARATOR = ";";

const splitParameters = (header: string): string[] => {
  const parameters: string[] = [];
  let current = "";
  let quoted = false;
  let escaped = false;
  for (const character of header) {
    if (escaped) {
      current += character;
      escaped = false;
    } else if (quoted && character === ESCAPE) {
      current += character;
      escaped = true;
    } else if (character === QUOTE) {
      current += character;
      quoted = !quoted;
    } else if (character === SEPARATOR && !quoted) {
      parameters.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  parameters.push(current);
  return parameters;
};

const unquote = (rawValue: string): string => {
  if (!rawValue.startsWith(QUOTE)) {
    return rawValue;
  }
  const closing =
    rawValue.endsWith(QUOTE) && rawValue.length > 1 ? rawValue.length - 1 : rawValue.length;
  return rawValue.slice(1, closing).replace(/\\(.)/gu, "$1");
};

const readParameters = (header: string): Map<string, string> => {
  const parameters = new Map<string, string>();
  for (const parameter of splitParameters(header).slice(1)) {
    const separatorIndex = parameter.indexOf("=");
    if (separatorIndex > 0) {
      const name = parameter.slice(0, separatorIndex).trim().toLowerCase();
      const rawValue = parameter.slice(separatorIndex + 1).trim();
      if (!parameters.has(name)) {
        parameters.set(name, rawValue);
      }
    }
  }
  return parameters;
};

const decodeExtendedValue = (rawValue: string): string | null => {
  const match = EXTENDED_VALUE_PATTERN.exec(unquote(rawValue));
  const charset = match?.[1];
  const encoded = match?.[2];
  if (charset === undefined || encoded === undefined || charset.toLowerCase() !== UTF8_CHARSET) {
    return null;
  }
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
};

const isControlCharacter = (character: string): boolean => {
  const codePoint = character.codePointAt(0) ?? 0;
  return codePoint <= LAST_C0_CONTROL || (codePoint >= DELETE && codePoint <= LAST_C1_CONTROL);
};

const isSafeFileName = (name: string): boolean =>
  name.trim().length > 0 &&
  !Array.from(name).some(
    (character) => PATH_SEPARATORS.includes(character) || isControlCharacter(character),
  );

export const parseContentDispositionFileName = (header: string | null): string | null => {
  if (header === null) {
    return null;
  }
  const parameters = readParameters(header);
  const extended = parameters.get("filename*");
  const plain = parameters.get("filename");
  const decodedExtended = extended === undefined ? null : decodeExtendedValue(extended);
  const candidate = decodedExtended ?? (plain === undefined ? null : unquote(plain));
  if (candidate === null) {
    return null;
  }
  return isSafeFileName(candidate) ? candidate : null;
};
