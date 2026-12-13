import { invoke } from "@tauri-apps/api/core";
import { DEFAULT_MODEL } from "../engine/providers/claude.js";
import { checkApiKey, checkModel, describeKeyStatus, describeModelNote } from "./view.js";

const keyForm = document.querySelector("#key-form");
const keyInput = document.querySelector("#api-key");
const keyStatus = document.querySelector("#key-status");
const keyMessage = document.querySelector("#key-message");
const removeKeyButton = document.querySelector("#remove-key");
const modelForm = document.querySelector("#model-form");
const modelInput = document.querySelector("#model");
const modelMessage = document.querySelector("#model-message");

function showMessage(node, text, kind) {
  node.textContent = text;
  node.dataset.kind = kind;
}

async function showKeyStatus() {
  try {
    const hasKey = await invoke("has_saved_api_key");
    keyStatus.textContent = describeKeyStatus(hasKey);
    removeKeyButton.hidden = !hasKey;
  } catch (error) {
    console.error(error);
    keyStatus.textContent = "Naosu could not read the system keychain.";
    removeKeyButton.hidden = true;
  }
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
  await showKeyStatus();
});

removeKeyButton.addEventListener("click", async () => {
  try {
    await invoke("remove_api_key");
    showMessage(keyMessage, "Key removed.", "ok");
  } catch (removeError) {
    console.error(removeError);
    showMessage(keyMessage, "The key could not be removed from the system keychain.", "error");
  }
  await showKeyStatus();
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

document.querySelector("#model-note").textContent = describeModelNote(DEFAULT_MODEL);
modelInput.value = (await invoke("model")) ?? DEFAULT_MODEL;
await showKeyStatus();
