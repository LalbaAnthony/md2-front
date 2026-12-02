export interface SourceFile {
  readonly path: string;
  readonly text: string;
}

export interface ScriptBlock {
  readonly path: string;
  readonly code: string;
}

export interface Violation {
  readonly path: string;
  readonly detail: string;
}
