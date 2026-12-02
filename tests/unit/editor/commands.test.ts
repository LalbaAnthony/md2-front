import { describe, expect, it } from "vitest";
import { EDITOR_COMMANDS } from "../../../src/editor/commands";
import { runEditorCommand } from "../../helpers/unit-editor";

const TABLE = [
  "| Column 1 | Column 2 | Column 3 |",
  "| -------- | -------- | -------- |",
  "| Cell     | Cell     | Cell     |",
  "| Cell     | Cell     | Cell     |",
].join("\n");

const SELECTED_TABLE = TABLE.replace("Column 1", "«Column 1»");

const CALLOUT_OPENING = ':::callout{type=info title="Title"}';

describe("EDITOR_COMMANDS", () => {
  it("defines one command per editor action of the toolbar", () => {
    expect(Object.keys(EDITOR_COMMANDS).sort()).toStrictEqual(
      [
        "bold",
        "italic",
        "inlineCode",
        "link",
        "heading",
        "bulletList",
        "numberedList",
        "codeBlock",
        "table",
        "callout",
        "pageBreak",
        "tableOfContents",
      ].sort(),
    );
  });
});

describe.each([
  { command: "bold", marker: "**" },
  { command: "italic", marker: "_" },
  { command: "inlineCode", marker: "`" },
] as const)("$command", ({ command, marker }) => {
  it("wraps the selection", () => {
    expect(runEditorCommand("Make «this» stand out", command)).toBe(
      `Make ${marker}«this»${marker} stand out`,
    );
  });

  it("inserts the markers with the cursor in the middle without selection", () => {
    expect(runEditorCommand("Make «» stand out", command)).toBe(
      `Make ${marker}«»${marker} stand out`,
    );
  });

  it("unwraps a selection that includes the markers", () => {
    expect(runEditorCommand(`Make «${marker}this${marker}» plain`, command)).toBe(
      "Make «this» plain",
    );
  });

  it("unwraps a selection surrounded by the markers", () => {
    expect(runEditorCommand(`Make ${marker}«this»${marker} plain`, command)).toBe(
      "Make «this» plain",
    );
  });

  it("wraps a selection at the start of the document", () => {
    expect(runEditorCommand("«this» first", command)).toBe(`${marker}«this»${marker} first`);
  });

  it("wraps every selection range", () => {
    expect(runEditorCommand("«one» and «two»", command)).toBe(
      `${marker}«one»${marker} and ${marker}«two»${marker}`,
    );
  });
});

describe("link", () => {
  it("turns the selection into a link and selects the URL placeholder", () => {
    expect(runEditorCommand("Read «the guide» first", "link")).toBe(
      "Read [the guide](«https://») first",
    );
  });

  it("inserts an empty link and selects the URL placeholder without selection", () => {
    expect(runEditorCommand("Read «» first", "link")).toBe("Read [](«https://») first");
  });
});

describe.each([
  { command: "heading", prefix: "## " },
  { command: "bulletList", prefix: "- " },
] as const)("$command", ({ command, prefix }) => {
  it("adds the prefix to the line of the cursor", () => {
    expect(runEditorCommand("Intro\nTi«»tle\nOutro", command)).toBe(
      `Intro\n${prefix}Ti«»tle\nOutro`,
    );
  });

  it("adds the prefix to every selected line", () => {
    expect(runEditorCommand("«one\ntwo\nthree»", command)).toBe(
      `${prefix}«one\n${prefix}two\n${prefix}three»`,
    );
  });

  it("removes the prefix when every selected line has it", () => {
    expect(runEditorCommand(`«${prefix}one\n${prefix}two»`, command)).toBe("«one\ntwo»");
  });

  it("removes the prefix from the line of the cursor", () => {
    expect(runEditorCommand(`${prefix}Ti«»tle`, command)).toBe("Ti«»tle");
  });

  it("adds the prefix only to the lines that lack it when some have it", () => {
    expect(runEditorCommand(`«${prefix}one\ntwo»`, command)).toBe(`«${prefix}one\n${prefix}two»`);
  });

  it("skips blank lines inside the selection", () => {
    expect(runEditorCommand("«one\n\ntwo»", command)).toBe(`${prefix}«one\n\n${prefix}two»`);
  });

  it("ignores the line where the selection ends at its start", () => {
    expect(runEditorCommand("«one\n»two", command)).toBe(`${prefix}«one\n»two`);
  });

  it("prefixes an empty line holding the cursor", () => {
    expect(runEditorCommand("«»", command)).toBe(`${prefix}«»`);
  });
});

describe("numberedList", () => {
  it("numbers every selected line", () => {
    expect(runEditorCommand("«one\ntwo\nthree»", "numberedList")).toBe(
      "1. «one\n2. two\n3. three»",
    );
  });

  it("numbers the line of the cursor", () => {
    expect(runEditorCommand("on«»e", "numberedList")).toBe("1. on«»e");
  });

  it("removes the numbers when every selected line is numbered", () => {
    expect(runEditorCommand("«1. one\n2. two\n10. three»", "numberedList")).toBe(
      "«one\ntwo\nthree»",
    );
  });

  it("renumbers every line when some lines are numbered", () => {
    expect(runEditorCommand("«7. one\ntwo»", "numberedList")).toBe("«1. one\n2. two»");
  });

  it("skips blank lines inside the selection", () => {
    expect(runEditorCommand("«one\n\ntwo»", "numberedList")).toBe("1. «one\n\n2. two»");
  });
});

describe("codeBlock", () => {
  it("inserts a fenced block with the cursor inside without selection", () => {
    expect(runEditorCommand("«»", "codeBlock")).toBe("```\n«»\n```");
  });

  it("wraps the selection in a fenced block", () => {
    expect(runEditorCommand("«const a = 1;»", "codeBlock")).toBe("```\nconst a = 1;«»\n```");
  });

  it("puts the block on its own lines after text on the same line", () => {
    expect(runEditorCommand("Intro«»", "codeBlock")).toBe("Intro\n\n```\n«»\n```");
  });

  it("puts the block on its own lines before text on the same line", () => {
    expect(runEditorCommand("«»Outro", "codeBlock")).toBe("```\n«»\n```\n\nOutro");
  });

  it("separates the block from adjacent lines with a blank line", () => {
    expect(runEditorCommand("Intro\n«»\nOutro", "codeBlock")).toBe(
      "Intro\n\n```\n«»\n```\n\nOutro",
    );
  });

  it("adds no separator next to blank lines", () => {
    expect(runEditorCommand("Intro\n\n«»\n\nOutro", "codeBlock")).toBe(
      "Intro\n\n```\n«»\n```\n\nOutro",
    );
  });
});

describe("callout", () => {
  it("inserts the callout with the cursor on the empty line without selection", () => {
    expect(runEditorCommand("«»", "callout")).toBe(`${CALLOUT_OPENING}\n«»\n:::`);
  });

  it("wraps the selection in the callout", () => {
    expect(runEditorCommand("«Be careful.»", "callout")).toBe(
      `${CALLOUT_OPENING}\nBe careful.«»\n:::`,
    );
  });

  it("puts the callout on its own lines", () => {
    expect(runEditorCommand("Intro\n«»\nOutro", "callout")).toBe(
      `Intro\n\n${CALLOUT_OPENING}\n«»\n:::\n\nOutro`,
    );
  });
});

describe("table", () => {
  it("inserts a three column, two row table and selects the first header", () => {
    expect(runEditorCommand("«»", "table")).toBe(SELECTED_TABLE);
  });

  it("puts the table on its own lines after the paragraph of the cursor", () => {
    expect(runEditorCommand("Intro«»", "table")).toBe(`Intro\n\n${SELECTED_TABLE}`);
  });

  it("keeps the selected text and inserts the table after it", () => {
    expect(runEditorCommand("«Intro»\nOutro", "table")).toBe(`Intro\n\n${SELECTED_TABLE}\n\nOutro`);
  });
});

describe.each([
  { command: "pageBreak", directive: "::pagebreak" },
  { command: "tableOfContents", directive: "::toc" },
] as const)("$command", ({ command, directive }) => {
  it("inserts the directive with the cursor after it", () => {
    expect(runEditorCommand("«»", command)).toBe(`${directive}«»`);
  });

  it("puts the directive on its own line after text", () => {
    expect(runEditorCommand("Intro«»", command)).toBe(`Intro\n\n${directive}«»`);
  });

  it("puts the directive on its own line between paragraphs", () => {
    expect(runEditorCommand("Intro\n«»\nOutro", command)).toBe(`Intro\n\n${directive}«»\n\nOutro`);
  });

  it("splits a line when the cursor is inside it", () => {
    expect(runEditorCommand("Intro«» outro", command)).toBe(`Intro\n\n${directive}«»\n\n outro`);
  });

  it("inserts the directive after the selection without replacing it", () => {
    expect(runEditorCommand("«Intro»", command)).toBe(`Intro\n\n${directive}«»`);
  });
});
