import { diffWordsWithSpace } from "diff";

function segmentType(part) {
  if (part.added) return "added";
  if (part.removed) return "removed";
  return "equal";
}

export function diffText(original, corrected) {
  return diffWordsWithSpace(original, corrected).map((part) => ({
    type: segmentType(part),
    text: part.value,
  }));
}
