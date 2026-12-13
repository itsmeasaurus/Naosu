import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { checkText } from "../engine/index.js";
import { createClaudeProvider } from "../engine/providers/claude.js";
import { describeCaptureError, describeCheckError, describeResult, NO_API_KEY } from "./view.js";
import "./naosu-popup.js";

const popup = document.querySelector("naosu-popup");
const appWindow = getCurrentWindow();
let latestCheck = 0;
let correction = null;
let enterIsDown = false;

const BORDER_HEIGHT = 2;

async function render(draw) {
  draw();
  const contentHeight = Math.ceil(popup.getBoundingClientRect().height) + BORDER_HEIGHT;
  await invoke("fit_popup", { contentHeight });
}

async function present(draw) {
  await render(draw);
  await appWindow.show();
  await appWindow.setFocus();
}

listen("check-text", async ({ payload: text }) => {
  const check = ++latestCheck;
  correction = null;
  await present(() => popup.showLoading());
  try {
    const [apiKey, model] = await Promise.all([invoke("api_key"), invoke("model")]);
    if (!apiKey) {
      if (check === latestCheck) {
        await render(() => popup.showError(NO_API_KEY));
      }
      return;
    }
    const provider = createClaudeProvider({ apiKey, model: model ?? undefined });
    const result = await checkText(text, provider);
    if (check === latestCheck) {
      const view = describeResult(result);
      correction = view.hasChanges ? result.corrected : null;
      await render(() => popup.showResult(view));
    }
  } catch (error) {
    if (check === latestCheck) {
      console.error(error);
      await render(() => popup.showError(describeCheckError(error)));
    }
  }
});

listen("capture-failed", async ({ payload: code }) => {
  latestCheck++;
  correction = null;
  await present(() => popup.showError(describeCaptureError(code)));
});

async function accept() {
  if (correction === null) {
    return;
  }
  const text = correction;
  correction = null;
  await invoke("accept_correction", { text });
}

popup.addEventListener("accept", accept);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    invoke("close_popup");
  } else if (event.key === "Enter") {
    enterIsDown = true;
  }
});

// Enter accepts on key up, not key down: the original app is in front again before the
// paste, and a still-held Enter would type a new line over the selection there.
window.addEventListener("keyup", (event) => {
  if (event.key === "Enter" && enterIsDown) {
    enterIsDown = false;
    accept();
  }
});

window.addEventListener("blur", () => {
  enterIsDown = false;
  appWindow.hide();
});
