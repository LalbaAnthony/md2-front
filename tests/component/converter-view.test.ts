import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import type { Pinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convertDocument } from "../../src/api/client";
import { WIDE_LAYOUT_QUERY } from "../../src/constants";
import { downloadBlob } from "../../src/conversion/download";
import { useAppearanceStore } from "../../src/stores/appearance";
import { useCatalogueStore } from "../../src/stores/catalogue";
import { SAMPLE_DOCUMENT, useDocumentStore } from "../../src/stores/document";
import { useSettingsStore } from "../../src/stores/settings";
import type { ToolbarButtonCase } from "../types/component";
import type { FakeEditorRegistry } from "../types/component";
import ConverterView from "../../src/views/ConverterView.vue";
import { docxFormat, serveCatalogue, succeeded } from "../helpers/component-catalogue";
import {
  dragEvent,
  fileDataTransfer,
  freshPinia,
  freshStorage,
  observedElements,
  resize,
  stubMatchMedia,
  stubResizeObserver,
} from "../helpers/component-dom";
import { installFakeEditor } from "../helpers/component-editor";
import {
  buttonNamed,
  controlLabelled,
  normalizedText,
  rootElement,
} from "../helpers/component-queries";

vi.mock("../../src/api/client");
vi.mock("../../src/editor/setup");
vi.mock("../../src/conversion/download");

enableAutoUnmount(afterEach);

const NOTES = "# Notes\n\nFrom a file.";
const README = "# Readme\n\nFrom a URL.";
const README_URL = "https://github.com/owner/repo/blob/main/README.md";
const RAW_README_URL = "https://raw.githubusercontent.com/owner/repo/main/README.md";
const RAW_README_NAME = "raw.githubusercontent.com/owner/repo/main/README.md";
const REPLACE_TITLE = "Replace the current document?";
const RESET_TITLE = "Reset everything?";
const RESET_MESSAGE =
  "The editor returns to the sample document and every setting to its default. Your current text will be replaced.";
const DOCX_FILE_NAME = "document.docx";

const FORMATTING_BUTTONS: readonly ToolbarButtonCase[] = [
  { name: "Bold", action: "bold" },
  { name: "Italic", action: "italic" },
  { name: "Inline code", action: "inlineCode" },
  { name: "Link", action: "link" },
  { name: "Heading", action: "heading" },
  { name: "List", action: "bulletList" },
  { name: "Numbered list", action: "numberedList" },
  { name: "Code block", action: "codeBlock" },
  { name: "Table", action: "table" },
  { name: "Callout", action: "callout" },
  { name: "Page break", action: "pageBreak" },
  { name: "Table of contents", action: "tableOfContents" },
];

let pinia: Pinia = freshPinia();
let editors: FakeEditorRegistry = installFakeEditor();

const mountView = () =>
  mount(ConverterView, { attachTo: document.body, global: { plugins: [pinia] } });

const mountReadyView = async () => {
  await useCatalogueStore().load({ announce: false });
  await flushPromises();
  return mountView();
};

const convertSucceeds = (warningCount: number): void => {
  vi.mocked(convertDocument).mockResolvedValue(
    succeeded({
      blob: new Blob(["docx"], { type: docxFormat().mediaType }),
      headers: {
        fileName: DOCX_FILE_NAME,
        durationMs: 412,
        outputFormatId: "docx",
        warningCount,
        mediaType: docxFormat().mediaType,
      },
    }),
  );
};

const toolbar = (wrapper: ReturnType<typeof mountView>): Element =>
  wrapper.get('[role="toolbar"]').element;

const dialogTitle = (dialog: HTMLDialogElement): string => {
  const heading = dialog.querySelector("h2");
  return heading === null ? "" : normalizedText(heading);
};

const dialogTitled = (wrapper: ReturnType<typeof mountView>, title: string): HTMLDialogElement => {
  const dialog = Array.from(rootElement(wrapper).querySelectorAll("dialog")).find(
    (candidate) => dialogTitle(candidate) === title,
  );
  if (dialog === undefined) {
    throw new Error(`No dialog is titled ${title}.`);
  }
  return dialog;
};

const openDialogs = (wrapper: ReturnType<typeof mountView>): string[] =>
  Array.from(rootElement(wrapper).querySelectorAll("dialog"))
    .filter((dialog) => dialog.open)
    .map(dialogTitle);

const statusText = (wrapper: ReturnType<typeof mountView>): string =>
  wrapper.get('[role="status"]').text();

const alertText = (wrapper: ReturnType<typeof mountView>): string =>
  wrapper.get('[role="alert"]').text();

const fileInput = (wrapper: ReturnType<typeof mountView>): HTMLInputElement => {
  const input = wrapper.get('input[type="file"]').element;
  if (!(input instanceof HTMLInputElement)) {
    throw new Error("The view has no file input.");
  }
  return input;
};

const chooseFiles = async (
  wrapper: ReturnType<typeof mountView>,
  files: readonly File[],
): Promise<void> => {
  const input = fileInput(wrapper);
  input.files = fileDataTransfer(files).files;
  input.dispatchEvent(new Event("change"));
  await flushPromises();
};

const notesFile = (): File => new File([NOTES], "notes.md", { type: "text/markdown" });

const editorColumn = (wrapper: ReturnType<typeof mountView>): Element => {
  const column = toolbar(wrapper).parentElement;
  if (column === null) {
    throw new Error("The toolbar has no column.");
  }
  return column;
};

const dropOverlay = (wrapper: ReturnType<typeof mountView>) => {
  const overlay = wrapper
    .findAll("div")
    .find((div) => div.text() === "Drop a Markdown file to open it.");
  if (overlay === undefined) {
    throw new Error("The view has no drop overlay.");
  }
  return overlay;
};

const actionBar = (wrapper: ReturnType<typeof mountView>): HTMLElement => {
  const convertButton = buttonNamed(rootElement(wrapper), "Convert and download").element;
  const bar = observedElements().find((element) => element.contains(convertButton));
  if (!(bar instanceof HTMLElement)) {
    throw new Error("No observed element holds the Convert action.");
  }
  return bar;
};

const scrollPadding = (): string =>
  document.documentElement.style.getPropertyValue("scroll-padding-bottom");

const pressModEnter = (init: KeyboardEventInit = { ctrlKey: true }): KeyboardEvent => {
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.body.dispatchEvent(event);
  return event;
};

const stubRemoteFile = (response: () => Promise<Response>) => {
  const fetchMock = vi.fn<typeof fetch>(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const submitUrl = async (wrapper: ReturnType<typeof mountView>, url: string): Promise<void> => {
  const dialog = dialogTitled(wrapper, "Open a URL");
  await controlLabelled(dialog, "URL of a Markdown file").setValue(url);
  await buttonNamed(dialog, "Open").trigger("click");
  await flushPromises();
};

describe("ConverterView", () => {
  beforeEach(() => {
    freshStorage();
    pinia = freshPinia();
    stubResizeObserver();
    serveCatalogue();
    editors = installFakeEditor();
    convertSucceeds(0);
  });

  it("lays out the toolbar, the editor, the size counter, the settings and the Convert bar", () => {
    const wrapper = mountView();
    expect(toolbar(wrapper).getAttribute("aria-label")).toBe("Editor");
    expect(editors.editors).toHaveLength(1);
    expect(wrapper.text()).toContain("Size: ");
    expect(wrapper.get("section h2").text()).toBe("Conversion settings");
    expect(buttonNamed(rootElement(wrapper), "Convert and download").exists()).toBe(true);
    expect(statusText(wrapper)).toBe("");
    expect(alertText(wrapper)).toBe("");
    expect(openDialogs(wrapper)).toEqual([]);
  });

  it("hands the document and the appearance to the editor", async () => {
    mountView();
    const editor = editors.current();
    expect(editor.options.initialText).toBe(SAMPLE_DOCUMENT);
    expect(editor.dark()).toBe(false);
    useAppearanceStore().setPreference("dark");
    await flushPromises();
    expect(editor.dark()).toBe(true);
  });

  describe("toolbar", () => {
    it.each(FORMATTING_BUTTONS)(
      "runs $action in the editor from $name",
      async ({ name, action }) => {
        const wrapper = mountView();
        await buttonNamed(toolbar(wrapper), name).trigger("click");
        expect(editors.current().commands).toEqual([action]);
      },
    );

    it("changes the document through the editor", async () => {
      const wrapper = mountView();
      editors.current().type("");
      await buttonNamed(toolbar(wrapper), "Page break").trigger("click");
      expect(useDocumentStore().text).toBe("::pagebreak");
    });

    it("opens the file picker from Open file", async () => {
      const wrapper = mountView();
      const input = fileInput(wrapper);
      const click = vi.spyOn(input, "click").mockImplementation(() => undefined);
      expect(input.accept).toBe(".md,.markdown,.mdown,.txt,text/markdown,text/plain");
      expect(input.classList.contains("hidden")).toBe(true);
      await buttonNamed(toolbar(wrapper), "Open file").trigger("click");
      expect(click).toHaveBeenCalledTimes(1);
    });

    it("opens the syntax guide from Syntax and closes it", async () => {
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Syntax").trigger("click");
      expect(openDialogs(wrapper)).toEqual(["Markdown syntax"]);
      const guide = dialogTitled(wrapper, "Markdown syntax");
      const close = Array.from(guide.querySelectorAll("button")).filter(
        (button) => normalizedText(button) === "Close",
      );
      close[0]?.click();
      await flushPromises();
      expect(openDialogs(wrapper)).toEqual([]);
    });
  });

  describe("opening a local file", () => {
    it("asks before replacing a non-empty document, then opens the file", async () => {
      const wrapper = mountView();
      await chooseFiles(wrapper, [notesFile()]);
      expect(openDialogs(wrapper)).toEqual([REPLACE_TITLE]);
      const dialog = dialogTitled(wrapper, REPLACE_TITLE);
      expect(dialog.textContent).toContain("The editor content will be replaced by notes.md.");
      await buttonNamed(dialog, "Replace").trigger("click");
      await flushPromises();
      expect(openDialogs(wrapper)).toEqual([]);
      expect(editors.current().text()).toBe(NOTES);
      expect(useDocumentStore().text).toBe(NOTES);
      expect(statusText(wrapper)).toBe("Opened notes.md.");
      expect(editors.current().focusCount()).toBeGreaterThan(0);
      expect(fileInput(wrapper).value).toBe("");
    });

    it("leaves everything as it was when the replacement is cancelled", async () => {
      const wrapper = mountView();
      await chooseFiles(wrapper, [notesFile()]);
      await buttonNamed(dialogTitled(wrapper, REPLACE_TITLE), "Cancel").trigger("click");
      expect(openDialogs(wrapper)).toEqual([]);
      expect(useDocumentStore().text).toBe(SAMPLE_DOCUMENT);
      expect(statusText(wrapper)).toBe("");
    });

    it("opens the file without asking into an empty editor", async () => {
      const wrapper = mountView();
      editors.current().type("   ");
      await chooseFiles(wrapper, [notesFile()]);
      expect(openDialogs(wrapper)).toEqual([]);
      expect(useDocumentStore().text).toBe(NOTES);
      expect(statusText(wrapper)).toBe("Opened notes.md.");
    });

    it("refuses several files at once", async () => {
      const wrapper = mountView();
      await chooseFiles(wrapper, [notesFile(), new File(["# Other"], "other.md")]);
      expect(alertText(wrapper)).toBe("Drop one file at a time.");
      expect(openDialogs(wrapper)).toEqual([]);
    });
  });

  describe("drag and drop", () => {
    it("covers the editor column while a file is dragged over it", async () => {
      const wrapper = mountView();
      const transfer = fileDataTransfer([notesFile()]);
      expect(dropOverlay(wrapper).isVisible()).toBe(false);
      editorColumn(wrapper).dispatchEvent(dragEvent("dragenter", transfer));
      await flushPromises();
      expect(dropOverlay(wrapper).isVisible()).toBe(true);
      editorColumn(wrapper).dispatchEvent(dragEvent("dragleave", transfer));
      await flushPromises();
      expect(dropOverlay(wrapper).isVisible()).toBe(false);
    });

    it("opens a dropped file", async () => {
      const wrapper = mountView();
      const transfer = fileDataTransfer([notesFile()]);
      editorColumn(wrapper).dispatchEvent(dragEvent("dragenter", transfer));
      editorColumn(wrapper).dispatchEvent(dragEvent("drop", transfer));
      await flushPromises();
      expect(dropOverlay(wrapper).isVisible()).toBe(false);
      expect(openDialogs(wrapper)).toEqual([REPLACE_TITLE]);
    });

    it("ignores a drag that carries no file", async () => {
      const wrapper = mountView();
      const transfer = fileDataTransfer([], ["text/plain"]);
      editorColumn(wrapper).dispatchEvent(dragEvent("dragenter", transfer));
      await flushPromises();
      expect(dropOverlay(wrapper).isVisible()).toBe(false);
    });
  });

  describe("opening a URL", () => {
    it("opens the URL dialog from Open URL", async () => {
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      expect(openDialogs(wrapper)).toEqual(["Open a URL"]);
    });

    it("keeps the dialog open with the reason when the URL is not valid", async () => {
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      await submitUrl(wrapper, "notes.md");
      expect(openDialogs(wrapper)).toEqual(["Open a URL"]);
      expect(
        dialogTitled(wrapper, "Open a URL").querySelector('[role="alert"]')?.textContent,
      ).toContain("Enter a full URL, starting with https://.");
    });

    it("fetches the raw file, then asks before replacing the document", async () => {
      const fetchMock = stubRemoteFile(() => Promise.resolve(new Response(README)));
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      await submitUrl(wrapper, README_URL);
      const requested = fetchMock.mock.calls[0]?.[0];
      expect(requested instanceof URL ? requested.href : requested).toBe(RAW_README_URL);
      expect(openDialogs(wrapper)).toEqual([REPLACE_TITLE]);
      const dialog = dialogTitled(wrapper, REPLACE_TITLE);
      expect(dialog.textContent).toContain(
        `The editor content will be replaced by ${RAW_README_NAME}.`,
      );
      await buttonNamed(dialog, "Replace").trigger("click");
      await flushPromises();
      expect(useDocumentStore().text).toBe(README);
      expect(statusText(wrapper)).toBe(`Opened ${RAW_README_NAME}.`);
    });

    it("shows the busy state while the file is fetched", async () => {
      let answer: (response: Response) => void = () => undefined;
      stubRemoteFile(
        () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      );
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      await submitUrl(wrapper, README_URL);
      const dialog = dialogTitled(wrapper, "Open a URL");
      expect(buttonNamed(dialog, "Opening...").attributes("aria-busy")).toBe("true");
      answer(new Response(README));
      await flushPromises();
      expect(openDialogs(wrapper)).toEqual([REPLACE_TITLE]);
    });

    it("keeps the dialog open with the reason when the fetch fails", async () => {
      stubRemoteFile(() => Promise.resolve(new Response("Not found", { status: 404 })));
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      await submitUrl(wrapper, README_URL);
      expect(openDialogs(wrapper)).toEqual(["Open a URL"]);
      expect(dialogTitled(wrapper, "Open a URL").textContent).toContain(
        "The server answered with an error (HTTP 404).",
      );
    });

    it("clears the previous reason when the dialog opens again", async () => {
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      await submitUrl(wrapper, "notes.md");
      await buttonNamed(dialogTitled(wrapper, "Open a URL"), "Cancel").trigger("click");
      expect(openDialogs(wrapper)).toEqual([]);
      await buttonNamed(toolbar(wrapper), "Open URL").trigger("click");
      expect(dialogTitled(wrapper, "Open a URL").querySelector('[role="alert"]')?.textContent).toBe(
        "",
      );
    });
  });

  describe("reset", () => {
    it("asks for confirmation with the wording of the specification", async () => {
      const wrapper = mountView();
      await buttonNamed(toolbar(wrapper), "Reset").trigger("click");
      expect(openDialogs(wrapper)).toEqual([RESET_TITLE]);
      const dialog = dialogTitled(wrapper, RESET_TITLE);
      expect(dialog.textContent).toContain(RESET_MESSAGE);
      expect(buttonNamed(dialog, "Reset").classes()).toContain("bg-danger");
    });

    it("returns the document and the settings to the first visit state", async () => {
      const wrapper = mountView();
      editors.current().type(NOTES);
      useSettingsStore().filename = "annual report";
      await buttonNamed(toolbar(wrapper), "Reset").trigger("click");
      await buttonNamed(dialogTitled(wrapper, RESET_TITLE), "Reset").trigger("click");
      expect(openDialogs(wrapper)).toEqual([]);
      expect(editors.current().text()).toBe(SAMPLE_DOCUMENT);
      expect(useSettingsStore().filename).toBe("");
    });

    it("changes nothing when cancelled", async () => {
      const wrapper = mountView();
      editors.current().type(NOTES);
      await buttonNamed(toolbar(wrapper), "Reset").trigger("click");
      await buttonNamed(dialogTitled(wrapper, RESET_TITLE), "Cancel").trigger("click");
      expect(openDialogs(wrapper)).toEqual([]);
      expect(useDocumentStore().text).toBe(NOTES);
    });
  });

  describe("convert", () => {
    it("converts, downloads and reports the success from the Convert button", async () => {
      const wrapper = await mountReadyView();
      await buttonNamed(rootElement(wrapper), "Convert and download").trigger("click");
      await flushPromises();
      expect(convertDocument).toHaveBeenCalledTimes(1);
      expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), DOCX_FILE_NAME);
      expect(statusText(wrapper)).toBe("Converted to Word document (.docx) in 412 ms.");
    });

    it("converts on Mod-Enter anywhere on the view", async () => {
      await mountReadyView();
      const event = pressModEnter();
      await flushPromises();
      expect(event.defaultPrevented).toBe(true);
      expect(convertDocument).toHaveBeenCalledTimes(1);
    });

    it("converts on Mod-Enter in the editor", async () => {
      await mountReadyView();
      editors.current().pressConvertShortcut();
      await flushPromises();
      expect(convertDocument).toHaveBeenCalledTimes(1);
    });

    it("announces the reason on Mod-Enter while Convert is disabled", async () => {
      const wrapper = mountView();
      pressModEnter();
      await flushPromises();
      expect(convertDocument).not.toHaveBeenCalled();
      expect(statusText(wrapper)).toBe("Loading themes and formats...");
    });

    it("ignores Mod-Enter while a dialog is open", async () => {
      const wrapper = await mountReadyView();
      await buttonNamed(toolbar(wrapper), "Syntax").trigger("click");
      const event = pressModEnter();
      await flushPromises();
      expect(event.defaultPrevented).toBe(false);
      expect(convertDocument).not.toHaveBeenCalled();
    });

    it("ignores a Mod-Enter already handled", async () => {
      await mountReadyView();
      const handled = (event: Event): void => {
        event.preventDefault();
      };
      document.body.addEventListener("keydown", handled);
      pressModEnter();
      document.body.removeEventListener("keydown", handled);
      await flushPromises();
      expect(convertDocument).not.toHaveBeenCalled();
    });

    it.each([
      ["Enter alone", {}],
      ["Meta-Enter outside Apple platforms", { metaKey: true }],
      ["Ctrl-Meta-Enter", { ctrlKey: true, metaKey: true }],
    ])("ignores %s", async (_name, init: KeyboardEventInit) => {
      await mountReadyView();
      pressModEnter(init);
      await flushPromises();
      expect(convertDocument).not.toHaveBeenCalled();
    });

    it("ignores other keys with Ctrl", async () => {
      await mountReadyView();
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true }),
      );
      await flushPromises();
      expect(convertDocument).not.toHaveBeenCalled();
    });

    it("opens the known limitations from the warnings of a success", async () => {
      convertSucceeds(2);
      const wrapper = await mountReadyView();
      await controlLabelled(rootElement(wrapper), "Theme").setValue("corporate");
      await flushPromises();
      await buttonNamed(rootElement(wrapper), "Convert and download").trigger("click");
      await flushPromises();
      expect(statusText(wrapper)).toContain(
        "2 warnings: some constructs were converted with a fallback. See the known limitations.",
      );
      await wrapper.get('[role="status"] a').trigger("click");
      await flushPromises();
      const details = wrapper.get("#known-limitations").element;
      expect(details instanceof HTMLDetailsElement && details.open).toBe(true);
      expect(document.activeElement).toBe(wrapper.get("#known-limitations summary").element);
    });

    it("stops converting on Mod-Enter once the view is gone", async () => {
      const wrapper = await mountReadyView();
      wrapper.unmount();
      pressModEnter();
      await flushPromises();
      expect(convertDocument).not.toHaveBeenCalled();
    });
  });

  describe("sticky Convert bar", () => {
    it("pads the scroll area by the height of the bar below 1024 px", () => {
      stubMatchMedia([]);
      const wrapper = mountView();
      expect(scrollPadding()).toBe("0px");
      const bar = actionBar(wrapper);
      vi.spyOn(bar, "offsetHeight", "get").mockReturnValue(72);
      resize(bar);
      expect(scrollPadding()).toBe("72px");
    });

    it("does not pad the scroll area at 1024 px and wider", () => {
      const listFor = stubMatchMedia([WIDE_LAYOUT_QUERY]);
      const wrapper = mountView();
      expect(scrollPadding()).toBe("");
      vi.spyOn(actionBar(wrapper), "offsetHeight", "get").mockReturnValue(72);
      listFor(WIDE_LAYOUT_QUERY).change(false);
      expect(scrollPadding()).toBe("72px");
      listFor(WIDE_LAYOUT_QUERY).change(true);
      expect(scrollPadding()).toBe("");
    });

    it("removes the padding when the view is gone", () => {
      stubMatchMedia([]);
      const wrapper = mountView();
      wrapper.unmount();
      expect(scrollPadding()).toBe("");
    });
  });
});
