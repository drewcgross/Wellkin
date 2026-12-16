import { describe, expect, test } from "vitest";
import { userText } from "../../index.ts";

const parsed = (schema: ReturnType<typeof userText>, text: string) => schema.parse(text);
const rejects = (schema: ReturnType<typeof userText>, text: string) =>
  !schema.safeParse(text).success;

describe("userText", () => {
  test("normalizes to NFC", () => {
    // "e" followed by a combining acute accent composes to the single character "é".
    expect(parsed(userText(), "Café")).toBe("Café");
  });

  test("trims surrounding whitespace", () => {
    expect(parsed(userText(), "  Ana María  ")).toBe("Ana María");
  });

  test("stores blank text as absent", () => {
    expect(parsed(userText(), "")).toBeUndefined();
    expect(parsed(userText(), " 　 ")).toBeUndefined();
  });

  test.each([
    ["a NUL", "a\u0000b"],
    ["a C0 control", "a\u001bb"],
    ["DEL", "a\u007fb"],
    ["a C1 control", "a\u0085b"],
    ["the last C1 control", "a\u009fb"],
    ["a newline", "first\nsecond"],
    ["a carriage return", "first\rsecond"],
    ["a tab", "first\tsecond"],
    ["a left-to-right embedding", "a‪b"],
    ["a right-to-left override", "a‮b"],
    ["a left-to-right isolate", "a⁦b"],
    ["a pop directional isolate", "a⁩b"],
  ])("rejects %s", (_, text) => {
    expect(rejects(userText(), text)).toBe(true);
  });

  test("allows zero-width joiners and non-joiners", () => {
    const family = "\u{1f469}‍\u{1f467}";
    const persian = "می‌خواهم";
    expect(parsed(userText(), family)).toBe(family);
    expect(parsed(userText(), persian)).toBe(persian);
  });

  test("a multi-line field allows newlines and tabs, still not other controls", () => {
    const multiLine = userText({ multiLine: true });
    expect(parsed(multiLine, "first\r\n\tsecond\n")).toBe("first\r\n\tsecond");
    expect(rejects(multiLine, "first\u000bsecond")).toBe(true);
    expect(rejects(multiLine, "first⁧second")).toBe(true);
  });

  test("allows up to max characters, counted as code points after trimming", () => {
    const short = userText({ max: 3 });
    expect(parsed(short, ` ${"\u{1f642}".repeat(3)} `)).toBe("\u{1f642}".repeat(3));
    expect(rejects(short, "abcd")).toBe(true);
  });

  test("is optional and nullable in an object like any schema", () => {
    expect(userText().optional().parse(undefined)).toBeUndefined();
    expect(userText().nullable().parse(null)).toBeNull();
  });
});
