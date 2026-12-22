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

// A control: a native button or link, or a component named like one (Button, ButtonLink, NavLink).
const CONTROL = /^(?:a|button|\w*Button|\w*Link)$/;
const TEXT_CALLS = new Set(["say", "text"]);

const elementName = (opening) => (opening.name.type === "JSXIdentifier" ? opening.name.name : "");

/** `say({ key, values })`: catalogue text filled with computed values. */
const isFilledText = (node) =>
  node.type === "CallExpression" &&
  node.callee.type === "Identifier" &&
  TEXT_CALLS.has(node.callee.name) &&
  node.arguments[0]?.type === "ObjectExpression" &&
  node.arguments[0].properties.some(
    (property) =>
      property.type === "Property" &&
      property.key.type === "Identifier" &&
      property.key.name === "values",
  );

/** A button or link label is one fixed catalogue entry (docs/coding-standards/frontend.md: A button or link label holds no computed values). */
const fixedControlLabel = {
  meta: {
    type: "problem",
    messages: {
      computed:
        "A {{control}} label holds no computed values: use a fixed catalogue entry and put the name or count in a heading or nearby text. A link whose text is the name of the item it opens may disable this rule with that reason.",
    },
  },
  create(context) {
    // Visible children only: an icon-only control's accessible name (an attribute) may name its target.
    const check = (node, control) => {
      if (node.type === "JSXExpressionContainer") {
        if (isFilledText(node.expression) || node.expression.type === "TemplateLiteral") {
          context.report({ node, messageId: "computed", data: { control } });
        }
      } else if (node.type === "JSXElement" || node.type === "JSXFragment") {
        for (const child of node.children) check(child, control);
      }
    };
    return {
      JSXElement(node) {
        const name = elementName(node.openingElement);
        if (!CONTROL.test(name)) return;
        for (const child of node.children) check(child, name);
      },
    };
  },
};

export default {
  meta: { name: "wellkin" },
  rules: {
    "no-direct-clock": noDirectClock,
    "story-time-zone": storyTimeZone,
    "fixed-control-label": fixedControlLabel,
  },
};
