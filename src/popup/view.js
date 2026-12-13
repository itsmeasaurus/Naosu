import { CheckError } from "../engine/errors.js";

const CAPTURE_ERRORS = {
  NOTHING_COPIED: "Nothing was selected. Select some text and try again.",
  COPY_FAILED:
    "Naosu could not copy the selection. On macOS, check that Naosu is allowed under Accessibility.",
};

const UNKNOWN_ERROR = "Something went wrong while checking the text.";

export const NO_API_KEY =
  "No API key is saved. Open Settings from the Naosu icon in the menu bar or system tray.";

export function describeResult({ diff, changes }) {
  return {
    hasChanges: diff.some((segment) => segment.type !== "equal"),
    segments: diff.filter((segment) => segment.type !== "removed"),
    changes: changes.map((change) => ({ ...change, reason: capitalize(change.reason) })),
  };
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeCheckError(error) {
  return error instanceof CheckError ? `${error.message}.` : UNKNOWN_ERROR;
}

export function describeCaptureError(code) {
  return CAPTURE_ERRORS[code] ?? UNKNOWN_ERROR;
}
