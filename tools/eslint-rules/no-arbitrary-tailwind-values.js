const ARBITRARY_TOKEN_PATTERN = /\[[^\]\s]*\]/;
const MESSAGE =
  "Arbitrary Tailwind value '{{ token }}'. Add a token to src/styles/main.css and use its utility.";

const arbitraryTokens = (classList) =>
  classList.split(/\s+/).filter((token) => ARBITRARY_TOKEN_PATTERN.test(token));

const collectStrings = (node, found) => {
  if (node === null || node === undefined) {
    return;
  }
  switch (node.type) {
    case "Literal":
      if (typeof node.value === "string") {
        found.push({ node, text: node.value });
      }
      return;
    case "TemplateLiteral":
      for (const quasi of node.quasis) {
        found.push({ node: quasi, text: quasi.value.cooked ?? quasi.value.raw });
      }
      for (const expression of node.expressions) {
        collectStrings(expression, found);
      }
      return;
    case "ArrayExpression":
      for (const element of node.elements) {
        collectStrings(element, found);
      }
      return;
    case "ObjectExpression":
      for (const property of node.properties) {
        if (property.type === "Property") {
          collectStrings(property.key, found);
        }
      }
      return;
    case "ConditionalExpression":
      collectStrings(node.consequent, found);
      collectStrings(node.alternate, found);
      return;
    case "LogicalExpression":
    case "BinaryExpression":
      collectStrings(node.left, found);
      collectStrings(node.right, found);
      return;
    default:
      return;
  }
};

export default {
  meta: {
    type: "problem",
    docs: { description: "Forbid arbitrary Tailwind values in Vue class bindings." },
    schema: [],
    messages: { arbitrary: MESSAGE },
  },
  create(context) {
    const parserServices = context.sourceCode.parserServices;
    if (parserServices?.defineTemplateBodyVisitor === undefined) {
      return {};
    }
    const reportTokens = (node, text) => {
      for (const token of arbitraryTokens(text)) {
        context.report({ node, messageId: "arbitrary", data: { token } });
      }
    };
    return parserServices.defineTemplateBodyVisitor({
      "VAttribute[directive=false][key.name='class']"(node) {
        if (node.value !== null) {
          reportTokens(node, node.value.value);
        }
      },
      "VAttribute[directive=true][key.name.name='bind'][key.argument.name='class']"(node) {
        const expression = node.value?.expression;
        const found = [];
        collectStrings(expression, found);
        for (const entry of found) {
          reportTokens(entry.node, entry.text);
        }
      },
    });
  },
};
