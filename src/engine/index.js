import { diffText } from "./diff.js";
import { CheckError } from "./errors.js";
import { validateResult } from "./validate.js";

export const MAX_TEXT_LENGTH = 5000;

export async function checkText(text, provider) {
  if (typeof text !== "string" || text.trim() === "") {
    throw new CheckError("EMPTY_TEXT", "There is no text to check");
  }
  if ([...text].length > MAX_TEXT_LENGTH) {
    throw new CheckError(
      "TEXT_TOO_LONG",
      `The text is longer than ${MAX_TEXT_LENGTH} characters`,
    );
  }

  const raw = await provider.check(text);
  const { corrected, changes } = validateResult(raw, text);
  return { corrected, changes, diff: diffText(text, corrected) };
}
