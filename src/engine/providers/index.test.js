import { describe, expect, it } from "vitest";
import { selectedProvider } from "./index.js";

describe("selectedProvider", () => {
  it("names its key, its key page and its default model for the settings window", () => {
    expect(selectedProvider.keyLabel).toEqual(expect.any(String));
    expect(selectedProvider.keyPageLabel).toEqual(expect.any(String));
    expect(selectedProvider.defaultModel).toEqual(expect.any(String));
  });

  it("creates a provider that can check text", () => {
    const provider = selectedProvider.create({ apiKey: "test-key" });
    expect(provider.check).toEqual(expect.any(Function));
  });
});
