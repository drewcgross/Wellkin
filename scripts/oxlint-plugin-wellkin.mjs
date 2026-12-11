// Project-specific Oxlint rules. Oxlint has no `no-restricted-syntax`, so rules that need
// an AST selector live here.

const isDate = (node) => node.type === "Identifier" && node.name === "Date";

/** Behaviour that depends on "now" takes an injected Clock (CODING_STANDARDS: Inject the clock). */
const noDirectClock = {
  meta: {
    type: "problem",
    messages: {
      direct: "Read the current time from an injected Clock (ctx.clock.now()), not {{call}}.",
    },
  },
  create(context) {
    return {
      // `new Date()` reads the system time; `new Date(value)` only converts and is allowed.
      NewExpression(node) {
        if (isDate(node.callee) && node.arguments.length === 0) {
          context.report({ node, messageId: "direct", data: { call: "new Date()" } });
        }
      },
      CallExpression(node) {
        const { callee } = node;
        if (isDate(callee)) {
          context.report({ node, messageId: "direct", data: { call: "Date()" } });
        } else if (
          callee.type === "MemberExpression" &&
          isDate(callee.object) &&
          callee.property.type === "Identifier" &&
          callee.property.name === "now"
        ) {
          context.report({ node, messageId: "direct", data: { call: "Date.now()" } });
        }
      },
    };
  },
};

export default {
  meta: { name: "wellkin" },
  rules: { "no-direct-clock": noDirectClock },
};
