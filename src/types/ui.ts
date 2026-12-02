import type { ComputedRef, Ref, VNode } from "vue";

export type ButtonVariant = "primary" | "secondary" | "danger" | "toolbar" | "menu" | "icon";

export interface BaseButtonProps {
  readonly variant?: ButtonVariant;
  readonly type?: "button" | "submit";
  readonly disabled?: boolean;
  readonly busy?: boolean;
}

export interface BaseButtonEmits {
  (event: "click", nativeEvent: MouseEvent): void;
}

export interface BaseDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly wide?: boolean;
}

export interface BaseDialogEmits {
  (event: "close"): void;
}

export interface BaseTooltipProps {
  readonly label: string;
  readonly shortcut: string | null;
}

export interface BaseTooltipSlotProps {
  readonly describedBy: string | undefined;
}

export interface BaseTooltipSlots {
  default: (props: BaseTooltipSlotProps) => VNode[];
}

export interface ChipInputProps {
  readonly label: string;
  readonly modelValue: readonly string[];
  readonly maxEntries: number;
  readonly maxLength: number;
  readonly entryNamePlural: string;
}

export interface ChipInputEmits {
  (event: "update:modelValue", entries: string[]): void;
}

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly danger: boolean;
}

export interface ConfirmDialogEmits {
  (event: "confirm" | "cancel"): void;
}

export interface UrlImportDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly error: string | null;
}

export interface UrlImportDialogEmits {
  (event: "submit", input: string): void;
  (event: "close"): void;
}

export interface SyntaxGuideDialogProps {
  readonly open: boolean;
}

export interface SyntaxGuideDialogEmits {
  (event: "close"): void;
}

export interface DropOverlayProps {
  readonly visible: boolean;
}

export interface CopyButtonProps {
  readonly text: string;
  readonly label: string;
}

export type CopyState = "idle" | "copied" | "failed";

export interface SyntaxGuideEntry {
  readonly title: string;
  readonly sentence: string;
  readonly snippet: string | null;
}

export interface KeyboardGuideEntry {
  readonly keys: string;
  readonly description: string;
}

export interface CountdownHandle {
  readonly remaining: Ref<number>;
  readonly running: ComputedRef<boolean>;
  readonly start: (seconds: number) => void;
  readonly stop: () => void;
}

export interface DropZoneHandle {
  readonly dragging: Ref<boolean>;
}

export interface DropZoneOptions {
  readonly onDrop: (files: readonly File[]) => void;
}

export interface ToolbarOverflowHandle {
  readonly hiddenCount: Ref<number>;
}
