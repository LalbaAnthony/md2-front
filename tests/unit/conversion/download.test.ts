import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OBJECT_URL_LIFETIME_MS } from "../../../src/constants";
import { downloadBlob } from "../../../src/conversion/download";

const OBJECT_URL = "blob:http://localhost:5173/6f1e9c0c";

describe("downloadBlob", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("clicks a hidden anchor that downloads the object URL under the file name", () => {
    const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue(OBJECT_URL);
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {
      const anchor = document.body.querySelector("a");
      if (anchor instanceof HTMLAnchorElement) {
        clicked.push(anchor.href, anchor.download, String(anchor.hidden));
      }
    });
    const blob = new Blob(["content"], { type: "application/octet-stream" });

    downloadBlob(blob, "report.docx");

    expect(createSpy).toHaveBeenCalledWith(blob);
    expect(clicked).toStrictEqual([OBJECT_URL, "report.docx", "true"]);
  });

  it("removes the anchor after the click", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue(OBJECT_URL);
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);

    downloadBlob(new Blob(["content"]), "report.docx");

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector("a")).toBeNull();
  });

  it("revokes the object URL after OBJECT_URL_LIFETIME_MS", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue(OBJECT_URL);
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);

    downloadBlob(new Blob(["content"]), "report.docx");

    vi.advanceTimersByTime(OBJECT_URL_LIFETIME_MS - 1);
    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith(OBJECT_URL);
    expect(OBJECT_URL_LIFETIME_MS).toBe(60_000);
  });
});
