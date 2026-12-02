const MESSAGE = "Comments are forbidden in src/ and tests/. Explain in docs/ instead.";

export default {
  meta: {
    type: "problem",
    docs: { description: "Forbid comments in scripts and Vue templates." },
    schema: [],
    messages: { forbidden: MESSAGE },
  },
  create(context) {
    const { sourceCode } = context;
    return {
      "Program:exit"() {
        for (const comment of sourceCode.getAllComments()) {
          context.report({ loc: comment.loc, messageId: "forbidden" });
        }
        const templateComments = sourceCode.ast.templateBody?.comments ?? [];
        for (const comment of templateComments) {
          context.report({ loc: comment.loc, messageId: "forbidden" });
        }
      },
    };
  },
};
