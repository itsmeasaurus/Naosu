import { describe, expect, it } from "vitest";
import {
  checkApiKey,
  checkModel,
  describeHotkey,
  describeHotkeyError,
  describeKeyStatus,
  describeModelNote,
  describeSetup,
} from "./view.js";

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

describe("describeHotkey", () => {
  it("uses the Windows key names", () => {
    expect(describeHotkey("Control+Shift+Space", false)).toBe("Ctrl+Shift+Space");
  });

  it("uses the macOS key names", () => {
    expect(describeHotkey("Control+Shift+Space", true)).toBe("Control+Shift+Space");
  });

  it("shows punctuation keys as the character on the key", () => {
    expect(describeHotkey("Control+Shift+Period", false)).toBe("Ctrl+Shift+.");
    expect(describeHotkey("Control+Shift+Semicolon", true)).toBe("Control+Shift+;");
  });
});

describe("describeSetup", () => {
  const READY = {
    hasKey: true,
    canSendKeys: true,
    hotkeyWorks: true,
    hotkeyLabel: "Control+Shift+Space",
    isMac: true,
    provider: { keyLabel: "Example API key", keyPageLabel: "Example Console" },
  };

  it("is complete when everything is set up", () => {
    const setup = describeSetup(READY);
    expect(setup.complete).toBe(true);
    expect(setup.steps.map((step) => step.done)).toEqual([true, true, true]);
  });

  it("offers the provider's key page when no key is saved", () => {
    const setup = describeSetup({ ...READY, hasKey: false });
    expect(setup.complete).toBe(false);
    expect(setup.steps[0].action).toEqual({
      id: "open-key-page",
      label: "Open the Example Console",
    });
  });

  it("offers the Accessibility settings on macOS when keys cannot be sent", () => {
    const setup = describeSetup({ ...READY, canSendKeys: false });
    expect(setup.complete).toBe(false);
    expect(setup.steps[1].action.id).toBe("open-accessibility");
  });

  it("has no Accessibility step on Windows", () => {
    const setup = describeSetup({ ...READY, isMac: false, canSendKeys: false });
    expect(setup.steps.map((step) => step.title)).toEqual([
      "Add your Example API key",
      "Choose a hotkey that works",
    ]);
    expect(setup.complete).toBe(true);
  });

  it("names the hotkey another program holds", () => {
    const setup = describeSetup({ ...READY, hotkeyWorks: false, hotkeyLabel: "Ctrl+Shift+Space" });
    expect(setup.complete).toBe(false);
    expect(setup.steps[2].text).toBe(
      "Another program already uses Ctrl+Shift+Space, so choose another hotkey below.",
    );
  });

  it("tells the user how to use Naosu once the hotkey works", () => {
    expect(describeSetup(READY).steps[2].text).toBe(
      "Select text in any app, then press Control+Shift+Space to check it.",
    );
  });
});

describe("describeHotkeyError", () => {
  it("names the hotkey and suggests another", () => {
    expect(describeHotkeyError("Ctrl+Shift+.")).toBe(
      "Naosu could not use the hotkey Ctrl+Shift+., because another program may already use it. Choose another one.",
    );
  });
});
