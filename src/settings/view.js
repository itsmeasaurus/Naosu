export function checkApiKey(input) {
  const key = input.trim();
  if (key === "") {
    return { error: "Paste your API key first." };
  }
  if (/\s/.test(key)) {
    return { error: "An API key has no spaces. Check that you copied all of it and nothing else." };
  }
  return { value: key };
}

export function checkModel(input) {
  const model = input.trim();
  if (model === "") {
    return { error: "Enter a model name." };
  }
  if (/\s/.test(model)) {
    return { error: "A model name has no spaces." };
  }
  return { value: model };
}

export function describeKeyStatus(hasKey) {
  return hasKey
    ? "A key is saved in the system keychain. Paste a new one to replace it."
    : "No key is saved yet.";
}

export function describeModelNote(defaultModel) {
  return `The model that checks your text. The default is ${defaultModel}.`;
}

const KEY_NAMES = {
  Control: { mac: "Control", other: "Ctrl" },
  Alt: { mac: "Option", other: "Alt" },
  Period: { mac: ".", other: "." },
  Slash: { mac: "/", other: "/" },
  Semicolon: { mac: ";", other: ";" },
};

export function describeHotkey(hotkey, isMac) {
  return hotkey
    .split("+")
    .map((key) => KEY_NAMES[key]?.[isMac ? "mac" : "other"] ?? key)
    .join("+");
}

export function describeHotkeyError(hotkeyLabel) {
  return `Naosu could not use the hotkey ${hotkeyLabel}, because another program may already use it. Choose another one.`;
}

export function describeSetup({ hasKey, canSendKeys, hotkeyWorks, hotkeyLabel, isMac }) {
  const steps = [
    {
      title: "Add your Anthropic API key",
      done: hasKey,
      text: hasKey
        ? "Your key is saved."
        : "Create a key in the Claude Console, then paste it in the key field below.",
      action: hasKey ? null : { id: "open-key-page", label: "Open the Claude Console" },
    },
  ];
  if (isMac) {
    steps.push({
      title: "Allow Naosu to copy and paste for you",
      done: canSendKeys,
      text: canSendKeys
        ? "Naosu is allowed."
        : "In System Settings, open Privacy and Security, then Accessibility, and turn on Naosu. Naosu only uses this to press Cmd+C and Cmd+V in the app you are using.",
      action: canSendKeys
        ? null
        : { id: "open-accessibility", label: "Open Accessibility settings" },
    });
  }
  steps.push({
    title: "Choose a hotkey that works",
    done: hotkeyWorks,
    text: hotkeyWorks
      ? `Select text in any app, then press ${hotkeyLabel} to check it.`
      : `Another program already uses ${hotkeyLabel}, so choose another hotkey below.`,
    action: null,
  });
  return { complete: steps.every((step) => step.done), steps };
}
