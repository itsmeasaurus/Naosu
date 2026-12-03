import { describe, expect, it } from "vitest";
import { validateResult } from "./validate.js";

const ORIGINAL = "I has a apple.";

const SAMPLE = {
  corrected: "I have an apple.",
  changes: [
    { original: "has", replacement: "have", reason: "Subject-verb agreement" },
    { original: "a apple", replacement: "an apple", reason: "Article before a vowel sound" },
  ],
};

function expectInvalid(raw, original = ORIGINAL) {
  expect(() => validateResult(raw, original)).toThrow(
    expect.objectContaining({ code: "INVALID_RESPONSE" }),
  );
}

describe("validateResult", () => {
  it("accepts the sample result from the plan", () => {
    expect(validateResult(SAMPLE, ORIGINAL)).toEqual(SAMPLE);
  });

  it("accepts a result with no changes", () => {
    const raw = { corrected: "All good.", changes: [] };
    expect(validateResult(raw, "All good.")).toEqual(raw);
  });

  it.each([
    ["null", null],
    ["an array", [SAMPLE]],
    ["a string", JSON.stringify(SAMPLE)],
    ["a number", 42],
  ])("rejects %s", (_label, raw) => {
    expectInvalid(raw);
  });

  it.each([
    ["corrected is missing", { changes: [] }],
    ["corrected is not a string", { corrected: 1, changes: [] }],
    ["corrected is empty", { corrected: "", changes: [] }],
    ["corrected is only whitespace", { corrected: "  \n", changes: [] }],
    ["changes is missing", { corrected: "I have an apple." }],
    ["changes is not an array", { corrected: "I have an apple.", changes: {} }],
  ])("rejects a result where %s", (_label, raw) => {
    expectInvalid(raw);
  });

  it.each([
    ["is not an object", "has -> have"],
    ["is null", null],
    ["has a non-string original", { original: 1, replacement: "have", reason: "x" }],
    ["has a non-string replacement", { original: "has", replacement: null, reason: "x" }],
    ["is missing its reason", { original: "has", replacement: "have" }],
  ])("rejects a change that %s", (_label, change) => {
    expectInvalid({ corrected: "I have an apple.", changes: [change] });
  });

  it("rejects corrected text far longer than the original", () => {
    expectInvalid({
      corrected: `Sure! Here is the corrected text: ${"x".repeat(200)}`,
      changes: [],
    });
  });

  it("rejects corrected text far shorter than the original", () => {
    const original = "This is a long sentence that keeps going. ".repeat(5);
    expectInvalid({ corrected: "Short.", changes: [] }, original);
  });

  it("allows small length differences on very short text", () => {
    expect(validateResult({ corrected: "the", changes: [] }, "teh").corrected).toBe("the");
  });

  it("drops a change whose original words are not in the text and keeps the rest", () => {
    const raw = {
      ...SAMPLE,
      changes: [
        ...SAMPLE.changes,
        { original: "banana", replacement: "bananas", reason: "Plural" },
      ],
    };
    expect(validateResult(raw, ORIGINAL).changes).toEqual(SAMPLE.changes);
  });

  it("drops a change whose replacement is not in the corrected text", () => {
    const raw = {
      ...SAMPLE,
      changes: [
        ...SAMPLE.changes,
        { original: "apple", replacement: "pear", reason: "Wrong fruit" },
      ],
    };
    expect(validateResult(raw, ORIGINAL).changes).toEqual(SAMPLE.changes);
  });

  it.each([
    ["an empty original", { original: "", replacement: ",", reason: "Missing comma" }],
    ["no actual change", { original: "apple", replacement: "apple", reason: "Spelling" }],
  ])("drops a change with %s", (_label, change) => {
    const raw = { ...SAMPLE, changes: [...SAMPLE.changes, change] };
    expect(validateResult(raw, ORIGINAL).changes).toEqual(SAMPLE.changes);
  });

  it("returns no changes when the corrected text is unchanged", () => {
    const raw = { corrected: ORIGINAL, changes: SAMPLE.changes };
    expect(validateResult(raw, ORIGINAL)).toEqual({ corrected: ORIGINAL, changes: [] });
  });

  it("keeps the original leading and trailing whitespace", () => {
    const raw = { corrected: "\nI have an apple.", changes: [] };
    expect(validateResult(raw, "  I has a apple.\n").corrected).toBe("  I have an apple.\n");
  });

  it("strips fields that are not part of the result shape", () => {
    const raw = {
      corrected: SAMPLE.corrected,
      changes: [{ ...SAMPLE.changes[0], confidence: 0.9 }],
      note: "extra",
    };
    expect(validateResult(raw, ORIGINAL)).toEqual({
      corrected: SAMPLE.corrected,
      changes: [SAMPLE.changes[0]],
    });
  });
});
