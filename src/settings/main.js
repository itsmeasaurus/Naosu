import { invoke } from "@tauri-apps/api/core";
import { selectedProvider } from "../engine/providers/index.js";
import {
  checkApiKey,
  checkModel,
  describeHotkey,
  describeHotkeyError,
  describeKeyStatus,
  describeModelNote,
  describeSetup,
} from "./view.js";

const isMac = navigator.userAgent.includes("Mac");

const setupSection = document.querySelector("#setup");
const setupSteps = document.querySelector("#setup-steps");
const keyForm = document.querySelector("#key-form");
const keyInput = document.querySelector("#api-key");
const keyStatus = document.querySelector("#key-status");
const keyMessage = document.querySelector("#key-message");
const removeKeyButton = document.querySelector("#remove-key");
const hotkeySelect = document.querySelector("#hotkey");
const hotkeyMessage = document.querySelector("#hotkey-message");
const modelForm = document.querySelector("#model-form");
const modelInput = document.querySelector("#model");
const modelMessage = document.querySelector("#model-message");
const launchCheckbox = document.querySelector("#launch");
const launchMessage = document.querySelector("#launch-message");

const ACTIONS = {
  "open-key-page": () => invoke("open_key_page"),
  "open-accessibility": () => invoke("open_accessibility_settings"),
};

function showMessage(node, text, kind) {
  node.textContent = text;
  node.dataset.kind = kind;
}

async function hasSavedKey() {
  try {
    return await invoke("has_saved_api_key");
  } catch (error) {
    console.error(error);
    return null;
  }
}

async function refresh() {
  const [hasKey, canSendKeys, hotkeyWorks, hotkey] = await Promise.all([
    hasSavedKey(),
    invoke("can_send_keys"),
    invoke("hotkey_works"),
    invoke("hotkey"),
  ]);
  keyStatus.textContent =
    hasKey === null ? "Naosu could not read the system keychain." : describeKeyStatus(hasKey);
  removeKeyButton.hidden = !hasKey;
  hotkeySelect.value = hotkey;
  drawSetup(
    describeSetup({
      hasKey: hasKey === true,
      canSendKeys,
      hotkeyWorks,
      hotkeyLabel: describeHotkey(hotkey, isMac),
      isMac,
      provider: selectedProvider,
    }),
  );
}

function drawSetup({ complete, steps }) {
  setupSection.hidden = complete;
  setupSteps.replaceChildren(...steps.map(stepItem));
}

function stepItem({ title, text, done, action }) {
  const item = document.createElement("li");
  item.className = done ? "done" : "";
  const heading = document.createElement("p");
  heading.className = "step-title";
  heading.textContent = done ? `${title} (done)` : title;
  const body = document.createElement("p");
  body.className = "note";
  body.textContent = text;
  item.append(heading, body);
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = action.label;
    button.addEventListener("click", () => ACTIONS[action.id]().catch(console.error));
    item.append(button);
  }
  return item;
}

keyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { value, error } = checkApiKey(keyInput.value);
  if (error) {
    showMessage(keyMessage, error, "error");
    return;
  }
  try {
    await invoke("save_api_key", { key: value });
    keyInput.value = "";
    showMessage(keyMessage, "Key saved.", "ok");
  } catch (saveError) {
    console.error(saveError);
    showMessage(keyMessage, "The key could not be saved in the system keychain.", "error");
  }
  await refresh();
});

removeKeyButton.addEventListener("click", async () => {
  try {
    await invoke("remove_api_key");
    showMessage(keyMessage, "Key removed.", "ok");
  } catch (removeError) {
    console.error(removeError);
    showMessage(keyMessage, "The key could not be removed from the system keychain.", "error");
  }
  await refresh();
});

hotkeySelect.addEventListener("change", async () => {
  const hotkey = hotkeySelect.value;
  try {
    await invoke("set_hotkey", { hotkey });
    showMessage(hotkeyMessage, "Hotkey saved.", "ok");
  } catch (error) {
    console.error(error);
    showMessage(hotkeyMessage, describeHotkeyError(describeHotkey(hotkey, isMac)), "error");
  }
  await refresh();
});

modelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { value, error } = checkModel(modelInput.value);
  if (error) {
    showMessage(modelMessage, error, "error");
    return;
  }
  try {
    await invoke("save_model", { model: value });
    modelInput.value = value;
    showMessage(modelMessage, "Model saved.", "ok");
  } catch (saveError) {
    console.error(saveError);
    showMessage(modelMessage, "The model could not be saved.", "error");
  }
});

launchCheckbox.addEventListener("change", async () => {
  const enabled = launchCheckbox.checked;
  try {
    await invoke("set_launch_at_startup", { enabled });
    showMessage(launchMessage, "", "ok");
  } catch (error) {
    console.error(error);
    launchCheckbox.checked = !enabled;
    showMessage(launchMessage, "Naosu could not change this setting.", "error");
  }
});

// The user leaves this window to create a key or allow Accessibility, so the setup steps are
// checked again whenever they come back.
window.addEventListener("focus", refresh);

for (const hotkey of await invoke("hotkey_choices")) {
  hotkeySelect.append(new Option(describeHotkey(hotkey, isMac), hotkey));
}
document.querySelector("#key-label").textContent = selectedProvider.keyLabel;
document.querySelector("#model-note").textContent = describeModelNote(
  selectedProvider.defaultModel,
);
modelInput.value = (await invoke("model")) ?? selectedProvider.defaultModel;
launchCheckbox.checked = await invoke("launch_at_startup").catch(() => false);
await refresh();
