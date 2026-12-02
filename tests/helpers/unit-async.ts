import { vi } from "vitest";
import type { EditorCommandId } from "../../src/types/editor";

export const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return {
    promise,
    resolve: (value: T): void => {
      settle(value);
    },
  };
};

export const flushMicrotasks = async (rounds = 10): Promise<void> => {
  for (let round = 0; round < rounds; round += 1) {
    await Promise.resolve();
  }
};

export const fakeEditorController = () => ({
  replaceText: vi.fn<(text: string) => void>(),
  runCommand: vi.fn<(command: EditorCommandId) => void>(),
  focus: vi.fn<() => void>(),
  setDark: vi.fn<(dark: boolean) => void>(),
  destroy: vi.fn<() => void>(),
});
