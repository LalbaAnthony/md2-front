import { createPinia, setActivePinia } from "pinia";
import type { Pinia } from "pinia";
import { vi } from "vitest";
import type { PopoverEmulation } from "../types/component";

const POPOVER_OPEN_SELECTOR = ":popover-open";

export const freshPinia = (): Pinia => {
  const pinia = createPinia();
  setActivePinia(pinia);
  return pinia;
};

export const freshStorage = (initial: Readonly<Record<string, string>> = {}): Storage => {
  const storage = new Storage();
  for (const [key, value] of Object.entries(initial)) {
    storage.setItem(key, value);
  }
  vi.stubGlobal("localStorage", storage);
  return storage;
};

export class FakeMediaQueryList extends EventTarget implements MediaQueryList {
  matches: boolean;
  readonly media: string;
  onchange: MediaQueryList["onchange"] = null;

  constructor(media: string, matches: boolean) {
    super();
    this.media = media;
    this.matches = matches;
  }

  addListener(): void {
    throw new Error("addListener is deprecated.");
  }

  removeListener(): void {
    throw new Error("removeListener is deprecated.");
  }

  change(matches: boolean): void {
    this.matches = matches;
    this.dispatchEvent(new MediaQueryListEvent("change", { matches, media: this.media }));
  }
}

export const stubMatchMedia = (
  matchingQueries: readonly string[],
): ((query: string) => FakeMediaQueryList) => {
  const lists = new Map<string, FakeMediaQueryList>();
  const listFor = (query: string): FakeMediaQueryList => {
    const existing = lists.get(query);
    if (existing !== undefined) {
      return existing;
    }
    const created = new FakeMediaQueryList(query, matchingQueries.includes(query));
    lists.set(query, created);
    return created;
  };
  vi.spyOn(window, "matchMedia").mockImplementation(listFor);
  return listFor;
};

const resizeObservers: FakeResizeObserver[] = [];

export class FakeResizeObserver implements ResizeObserver {
  readonly observed: Element[] = [];
  readonly #callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.#callback = callback;
    resizeObservers.push(this);
  }

  observe(target: Element): void {
    this.observed.push(target);
  }

  unobserve(target: Element): void {
    const index = this.observed.indexOf(target);
    if (index >= 0) {
      this.observed.splice(index, 1);
    }
  }

  disconnect(): void {
    this.observed.length = 0;
  }

  trigger(): void {
    this.#callback([], this);
  }
}

export const stubResizeObserver = (): void => {
  resizeObservers.length = 0;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
};

export const observedElements = (): Element[] =>
  resizeObservers.flatMap((observer) => observer.observed);

export const resize = (element: Element): void => {
  for (const observer of resizeObservers) {
    if (observer.observed.includes(element)) {
      observer.trigger();
    }
  }
};

export const stubElementWidths = (
  element: HTMLElement,
  scrollWidth: () => number,
  clientWidth: () => number,
): void => {
  vi.spyOn(element, "scrollWidth", "get").mockImplementation(scrollWidth);
  vi.spyOn(element, "clientWidth", "get").mockImplementation(clientWidth);
};

export const fileDataTransfer = (
  files: readonly File[],
  types: readonly string[] = ["Files"],
): DataTransfer => {
  const transfer = new DataTransfer();
  for (const file of files) {
    transfer.items.add(file);
  }
  Object.defineProperty(transfer, "types", { value: [...types] });
  return transfer;
};

export const dragEvent = (type: string, transfer: DataTransfer): DragEvent => {
  const event = new DragEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: transfer });
  return event;
};

export const emulatePopover = (invoker: HTMLElement, popover: HTMLElement): PopoverEmulation => {
  let open = false;
  const nativeMatches = popover.matches.bind(popover);
  const setOpen = (next: boolean): void => {
    if (open === next) {
      return;
    }
    open = next;
    popover.dispatchEvent(new Event("toggle"));
  };
  Object.defineProperties(popover, {
    matches: {
      configurable: true,
      value: (selector: string): boolean =>
        selector === POPOVER_OPEN_SELECTOR ? open : nativeMatches(selector),
    },
    showPopover: {
      configurable: true,
      value: () => {
        setOpen(true);
      },
    },
    hidePopover: {
      configurable: true,
      value: () => {
        setOpen(false);
      },
    },
  });
  invoker.addEventListener("click", () => {
    setOpen(!open);
  });
  return { isOpen: () => open };
};

export const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  new DOMRect(left, top, width, height);
