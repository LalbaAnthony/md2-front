import { vi } from "vitest";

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
    throw new Error("addListener is deprecated and must not be used.");
  }

  removeListener(): void {
    throw new Error("removeListener is deprecated and must not be used.");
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
  disconnected = false;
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
    this.disconnected = true;
    this.observed.length = 0;
  }

  trigger(): void {
    this.#callback([], this);
  }
}

export const stubResizeObserver = (): readonly FakeResizeObserver[] => {
  resizeObservers.length = 0;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  return resizeObservers;
};

export const dragEvent = (
  type: string,
  files: readonly File[],
  types: readonly string[] = ["Files"],
): DragEvent => {
  const event = new DragEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", {
    value: { types: [...types], files: [...files], dropEffect: "none" },
  });
  return event;
};

export const appendCspNonceMeta = (nonce: string): HTMLMetaElement => {
  const meta = document.createElement("meta");
  meta.setAttribute("property", "csp-nonce");
  meta.setAttribute("nonce", "");
  Object.defineProperty(meta, "nonce", { value: nonce, configurable: true });
  document.head.append(meta);
  return meta;
};

export const stubElementWidths = (
  element: HTMLElement,
  scrollWidth: () => number,
  clientWidth: number,
): void => {
  vi.spyOn(element, "scrollWidth", "get").mockImplementation(scrollWidth);
  vi.spyOn(element, "clientWidth", "get").mockReturnValue(clientWidth);
};
