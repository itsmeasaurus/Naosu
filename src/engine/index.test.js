import { describe, expect, it } from "vitest";
import { CheckError } from "./errors.js";
import { checkText, MAX_TEXT_LENGTH } from "./index.js";
import { createFakeProvider } from "./providers/fake.js";

const SAMPLE = {
  corrected: "I have an apple.",
  changes: [
    { original: "has", replacement: "have", reason: "Subject-verb agreement" },
    { original: "a apple", replacement: "an apple", reason: "Article before a vowel sound" },
  ],
};

describe("checkText", () => {
  it("returns the corrected text, the changes and the diff", async () => {
    const provider = createFakeProvider({ result: SAMPLE });
    const result = await checkText("I has a apple.", provider);

    expect(provider.calls).toEqual(["I has a apple."]);
    expect(result.corrected).toBe(SAMPLE.corrected);
    expect(result.changes).toEqual(SAMPLE.changes);
    expect(result.diff).toContainEqual({ type: "added", text: "have" });
    expect(result.diff).toContainEqual({ type: "added", text: "an" });
  });

  it("returns no changes and a single equal segment for correct text", async () => {
    const provider = createFakeProvider({ result: { corrected: "All good.", changes: [] } });
    const result = await checkText("All good.", provider);

    expect(result.changes).toEqual([]);
    expect(result.diff).toEqual([{ type: "equal", text: "All good." }]);
  });

  it.each([
    ["empty text", ""],
    ["whitespace only", "  \n\t"],
    ["no text at all", undefined],
  ])("rejects %s without calling the provider", async (_label, text) => {
    const provider = createFakeProvider({ result: SAMPLE });
    await expect(checkText(text, provider)).rejects.toMatchObject({ code: "EMPTY_TEXT" });
    expect(provider.calls).toEqual([]);
  });

  it("rejects text over the length limit without calling the provider", async () => {
    const provider = createFakeProvider({ result: SAMPLE });
    const text = "a".repeat(MAX_TEXT_LENGTH + 1);

    await expect(checkText(text, provider)).rejects.toMatchObject({ code: "TEXT_TOO_LONG" });
    expect(provider.calls).toEqual([]);
  });

  it("accepts text exactly at the length limit", async () => {
    const text = "a".repeat(MAX_TEXT_LENGTH);
    const provider = createFakeProvider({ result: { corrected: text, changes: [] } });

    await expect(checkText(text, provider)).resolves.toMatchObject({ corrected: text });
  });

  it("counts emoji as one character each for the length limit", async () => {
    const text = "😀".repeat(MAX_TEXT_LENGTH);
    const provider = createFakeProvider({ result: { corrected: text, changes: [] } });

    await expect(checkText(text, provider)).resolves.toMatchObject({ corrected: text });
  });

  it("reports a broken provider response as INVALID_RESPONSE", async () => {
    const provider = createFakeProvider({ result: { corrected: 42 } });
    await expect(checkText("I has a apple.", provider)).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("passes a provider error through unchanged", async () => {
    const error = new CheckError("RATE_LIMITED", "Too many requests");
    const provider = createFakeProvider({ error });
    await expect(checkText("I has a apple.", provider)).rejects.toBe(error);
  });
});
