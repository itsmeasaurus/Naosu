import { describe, expect, it } from "vitest";
import { CheckError } from "../engine/errors.js";
import { describeCaptureError, describeCheckError, describeResult } from "./view.js";

const CHANGE = { original: "has", replacement: "have", reason: "Subject-verb agreement" };

describe("describeResult", () => {
  it("shows the corrected text with only the new words marked, and the reasons", () => {
    const diff = [
      { type: "equal", text: "I " },
      { type: "removed", text: "has" },
      { type: "added", text: "have" },
      { type: "equal", text: " an apple." },
    ];
    expect(describeResult({ diff, changes: [CHANGE] })).toEqual({
      hasChanges: true,
      segments: [
        { type: "equal", text: "I " },
        { type: "added", text: "have" },
        { type: "equal", text: " an apple." },
      ],
      changes: [CHANGE],
    });
  });

  it("starts each reason with a capital letter", () => {
    const diff = [{ type: "added", text: "have" }];
    const change = { ...CHANGE, reason: "subject-verb agreement with 'I'" };
    expect(describeResult({ diff, changes: [change] }).changes[0].reason).toBe(
      "Subject-verb agreement with 'I'",
    );
  });

  it("still marks a change that only removes words", () => {
    const diff = [
      { type: "equal", text: "I have" },
      { type: "removed", text: " have" },
      { type: "equal", text: " an apple." },
    ];
    expect(describeResult({ diff, changes: [] }).hasChanges).toBe(true);
  });

  it("reports no changes when the whole diff is equal", () => {
    const diff = [{ type: "equal", text: "I have an apple." }];
    expect(describeResult({ diff, changes: [] }).hasChanges).toBe(false);
  });

  it("still shows a changed text whose reasons were all dropped", () => {
    const diff = [
      { type: "removed", text: "teh" },
      { type: "added", text: "the" },
    ];
    expect(describeResult({ diff, changes: [] }).hasChanges).toBe(true);
  });
});

describe("describeCheckError", () => {
  it("shows the engine's own message for a check error", () => {
    expect(describeCheckError(new CheckError("INVALID_KEY", "The API key was rejected"))).toBe(
      "The API key was rejected.",
    );
  });

  it("shows a general message for any other error", () => {
    expect(describeCheckError(new TypeError("x is undefined"))).toBe(
      "Something went wrong while checking the text.",
    );
  });
});

describe("describeCaptureError", () => {
  it("explains an empty selection", () => {
    expect(describeCaptureError("NOTHING_COPIED")).toBe(
      "Nothing was selected. Select some text and try again.",
    );
  });

  it("points to the Accessibility permission when the copy keys fail", () => {
    expect(describeCaptureError("COPY_FAILED")).toMatch(/Accessibility/);
  });

  it("shows a general message for an unknown code", () => {
    expect(describeCaptureError("SOMETHING_NEW")).toBe(
      "Something went wrong while checking the text.",
    );
  });
});
