import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { checkText } from "../engine/index.js";
import { createClaudeProvider } from "../engine/providers/claude.js";
import { describeCaptureError, describeCheckError, describeResult } from "./view.js";
import "./naosu-popup.js";

const popup = document.querySelector("naosu-popup");
const appWindow = getCurrentWindow();
let latestCheck = 0;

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
  await present(() => popup.showLoading());
  try {
    const provider = createClaudeProvider({ apiKey: await invoke("dev_api_key") });
    const result = await checkText(text, provider);
    if (check === latestCheck) {
      await render(() => popup.showResult(describeResult(result)));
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
  await present(() => popup.showError(describeCaptureError(code)));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    appWindow.hide();
  }
});

window.addEventListener("blur", () => appWindow.hide());
