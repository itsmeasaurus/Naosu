import { describe, expect, it } from "vitest";
import { diffText } from "./diff.js";

function rebuild(segments, keep) {
  return segments
    .filter((segment) => segment.type === "equal" || segment.type === keep)
    .map((segment) => segment.text)
    .join("");
}

describe("diffText", () => {
  it("returns one equal segment for identical text", () => {
    expect(diffText("All good.", "All good.")).toEqual([{ type: "equal", text: "All good." }]);
  });

  it("marks the changed words in the sample sentence", () => {
    expect(diffText("I has a apple.", "I have an apple.")).toEqual([
      { type: "equal", text: "I " },
      { type: "removed", text: "has" },
      { type: "added", text: "have" },
      { type: "equal", text: " " },
      { type: "removed", text: "a" },
      { type: "added", text: "an" },
      { type: "equal", text: " apple." },
    ]);
  });

  it.each([
    ["the sample sentence", "I has a apple.", "I have an apple."],
    ["punctuation changes", "Hello how are you", "Hello, how are you?"],
    [
      "line breaks and spacing",
      "teh first line\n\n  second  line\t",
      "the first line\n\n  second  line\t",
    ],
    ["non-Latin text", "これはペンですす。", "これはペンです。"],
  ])("rebuilds both texts exactly for %s", (_label, original, corrected) => {
    const segments = diffText(original, corrected);
    expect(rebuild(segments, "added")).toBe(corrected);
    expect(rebuild(segments, "removed")).toBe(original);
  });
});
