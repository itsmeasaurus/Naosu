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
