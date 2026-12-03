import { CheckError } from "./errors.js";

const MAX_GROWTH = 2;
const MAX_SHRINK = 0.5;
const LENGTH_SLACK = 20;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChange(value) {
  return (
    isPlainObject(value) &&
    typeof value.original === "string" &&
    typeof value.replacement === "string" &&
    typeof value.reason === "string"
  );
}

function hasPlausibleLength(corrected, originalText) {
  const longest = originalText.length * MAX_GROWTH + LENGTH_SLACK;
  const shortest = originalText.length * MAX_SHRINK - LENGTH_SLACK;
  return corrected.length <= longest && corrected.length >= shortest;
}

function keepOuterWhitespace(corrected, originalText) {
  const leading = originalText.match(/^\s*/)[0];
  const trailing = originalText.match(/\s*$/)[0];
  return leading + corrected.trim() + trailing;
}

function invalid(message) {
  return new CheckError("INVALID_RESPONSE", message);
}

export function validateResult(raw, originalText) {
  if (!isPlainObject(raw)) {
    throw invalid("The response is not an object");
  }
  if (typeof raw.corrected !== "string" || raw.corrected.trim() === "") {
    throw invalid("The response has no corrected text");
  }
  if (!Array.isArray(raw.changes) || !raw.changes.every(isChange)) {
    throw invalid("The response has a malformed list of changes");
  }
  if (!hasPlausibleLength(raw.corrected, originalText)) {
    throw invalid("The corrected text is far longer or shorter than the original");
  }

  const corrected = keepOuterWhitespace(raw.corrected, originalText);
  if (corrected === originalText) {
    return { corrected, changes: [] };
  }

  return {
    corrected,
    changes: raw.changes
      .filter(
        (change) =>
          change.original !== "" &&
          change.original !== change.replacement &&
          originalText.includes(change.original) &&
          corrected.includes(change.replacement),
      )
      .map(({ original, replacement, reason }) => ({ original, replacement, reason })),
  };
}
