import { describe, expect, it } from "vitest";
import { checkApiKey, checkModel, describeKeyStatus, describeModelNote } from "./view.js";

describe("checkApiKey", () => {
  it("accepts a key and removes spaces around it", () => {
    expect(checkApiKey("  sk-ant-abc123\n")).toEqual({ value: "sk-ant-abc123" });
  });

  it("asks for a key when the field is empty", () => {
    expect(checkApiKey("   ")).toEqual({ error: "Paste your API key first." });
  });

  it("rejects a key with spaces inside, which means something else was copied with it", () => {
    expect(checkApiKey("sk-ant-abc 123").error).toMatch(/no spaces/);
  });
});

describe("checkModel", () => {
  it("accepts a model name and removes spaces around it", () => {
    expect(checkModel(" claude-haiku-5-5 ")).toEqual({ value: "claude-haiku-5-5" });
  });

  it("asks for a name when the field is empty", () => {
    expect(checkModel("")).toEqual({ error: "Enter a model name." });
  });

  it("rejects a name with spaces inside", () => {
    expect(checkModel("claude haiku")).toEqual({ error: "A model name has no spaces." });
  });
});

describe("describeKeyStatus", () => {
  it("says where a saved key is kept, without showing it", () => {
    expect(describeKeyStatus(true)).toMatch(/saved in the system keychain/);
  });

  it("says when no key is saved", () => {
    expect(describeKeyStatus(false)).toBe("No key is saved yet.");
  });
});

describe("describeModelNote", () => {
  it("names the default model", () => {
    expect(describeModelNote("claude-haiku-5-5")).toMatch(/default is claude-haiku-5-5\.$/);
  });
});
