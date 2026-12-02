export type TriStateChoice = "theme" | "on" | "off";

export interface MetadataFields {
  title: string;
  subtitle: string;
  authors: string[];
  date: string;
  subject: string;
  keywords: string[];
  language: string;
}

export type MetadataTextKey = "title" | "subtitle" | "date" | "subject" | "language";

export type MetadataListKey = "authors" | "keywords";

export interface SettingsSnapshot {
  readonly themeId: string;
  readonly formatId: string;
  readonly tableOfContents: TriStateChoice;
  readonly titlePage: TriStateChoice;
  readonly strict: boolean;
  readonly metadata: Readonly<MetadataFields>;
  readonly filename: string;
}

export interface MetadataTextFieldSpec {
  readonly kind: "text";
  readonly key: MetadataTextKey;
  readonly label: string;
  readonly maxLength: number;
  readonly hint: string | null;
}

export interface MetadataListFieldSpec {
  readonly kind: "list";
  readonly key: MetadataListKey;
  readonly label: string;
  readonly entryNamePlural: string;
  readonly maxEntries: number;
  readonly maxLength: number;
}

export type MetadataFieldSpec = MetadataTextFieldSpec | MetadataListFieldSpec;

export interface TriStateOption {
  readonly value: TriStateChoice;
  readonly label: string;
}

export type CatalogueStatus = "loading" | "ready" | "failed";

export interface SelectionOutcome {
  readonly themeId: string;
  readonly formatId: string;
  readonly fallbackThemeLabel: string | null;
  readonly fallbackFormatLabel: string | null;
}

export interface ThemeOptionView {
  readonly id: string;
  readonly label: string;
  readonly description: string | null;
}

export interface FormatOptionView {
  readonly id: string;
  readonly label: string;
  readonly fileExtension: string;
}

export interface ThemeFieldProps {
  readonly themes: readonly ThemeOptionView[];
  readonly selectedId: string;
  readonly loading: boolean;
}

export interface ThemeFieldEmits {
  (event: "update:selectedId", themeId: string): void;
}

export interface FormatFieldProps {
  readonly formats: readonly FormatOptionView[];
  readonly selectedId: string;
  readonly loading: boolean;
  readonly caveats: readonly string[];
  readonly revealRequest: number;
}

export interface FormatFieldEmits {
  (event: "update:selectedId", formatId: string): void;
}

export interface TriStateFieldProps {
  readonly legend: string;
  readonly modelValue: TriStateChoice;
  readonly themeDefault: boolean | null;
}

export interface TriStateFieldEmits {
  (event: "update:modelValue", choice: TriStateChoice): void;
}

export interface MetadataFieldsProps {
  readonly metadata: Readonly<MetadataFields>;
}

export interface MetadataFieldsEmits {
  (event: "update:text", key: MetadataTextKey, text: string): void;
  (event: "update:list", key: MetadataListKey, entries: string[]): void;
}

export interface FilenameFieldProps {
  readonly modelValue: string;
  readonly fileExtension: string;
  readonly invalid: boolean;
}

export interface FilenameFieldEmits {
  (event: "update:modelValue", filename: string): void;
}

export interface AdvancedOptionsProps {
  readonly strict: boolean;
}

export interface AdvancedOptionsEmits {
  (event: "update:strict", strict: boolean): void;
}
