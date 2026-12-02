import { describeFinding, findForbiddenCharacters } from "../forbidden-characters.mjs";

export default {
  meta: {
    type: "problem",
    docs: { description: "Forbid emoji, en dash and em dash characters." },
    schema: [],
    messages: { forbidden: "{{ description }}" },
  },
  create(context) {
    return {
      Program() {
        for (const finding of findForbiddenCharacters(context.sourceCode.text)) {
          context.report({
            loc: {
              start: { line: finding.line, column: finding.column - 1 },
              end: { line: finding.line, column: finding.column - 1 + finding.text.length },
            },
            messageId: "forbidden",
            data: { description: describeFinding(finding) },
          });
        }
      },
    };
  },
};
