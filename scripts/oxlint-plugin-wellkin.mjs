// Project-specific Oxlint rules. Oxlint has no `no-restricted-syntax`, so rules that need
// an AST selector live here.

const isDate = (node) => node.type === "Identifier" && node.name === "Date";
const isSystemClock = (node) => node.type === "Identifier" && node.name === "systemClock";

/** Behaviour that depends on "now" takes an injected Clock (CODING_STANDARDS: Inject the clock). */
const noDirectClock = {
  meta: {
    type: "problem",
    messages: {
      direct:
        "Read the current time from an injected Clock (ctx.clock.now(), useClock().now()), not {{call}}.",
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
        // The system clock is injected at composition roots (a dispatcher option, the SPA's
        // ClockProvider); reading it, or handing it to a callee, is the direct read in disguise.
        if (
          callee.type === "MemberExpression" &&
          isSystemClock(callee.object) &&
          callee.property.type === "Identifier" &&
          callee.property.name === "now"
        ) {
          context.report({ node, messageId: "direct", data: { call: "systemClock.now()" } });
        } else if (node.arguments.some(isSystemClock)) {
          context.report({ node, messageId: "direct", data: { call: "a call given systemClock" } });
        }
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

// An IANA zone name ("Asia/Kathmandu"), by its region prefix.
const IANA_ZONE =
  /^(?:Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific|Etc)\/[A-Za-z_+-]+(?:\/[A-Za-z_]+)?$/;

/** A story's timezone comes from StoryTimeZone, whose definition says why it was chosen. */
const storyTimeZone = {
  meta: {
    type: "suggestion",
    messages: {
      literal:
        "Use StoryTimeZone from .storybook/time-zones.ts, not {{zone}}. Add the zone there, saying which edge it exposes, if none fits.",
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === "string" && IANA_ZONE.test(node.value)) {
          context.report({
            node,
            messageId: "literal",
            data: { zone: JSON.stringify(node.value) },
          });
        }
      },
    };
  },
};

export default {
  meta: { name: "wellkin" },
  rules: { "no-direct-clock": noDirectClock, "story-time-zone": storyTimeZone },
};
