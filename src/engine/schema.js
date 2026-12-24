const CHANGE_SCHEMA = {
  type: "object",
  properties: {
    original: { type: "string" },
    replacement: { type: "string" },
    reason: { type: "string" },
  },
  required: ["original", "replacement", "reason"],
  additionalProperties: false,
};

export const RESULT_SCHEMA = {
  type: "object",
  properties: {
    corrected: { type: "string" },
    changes: { type: "array", items: CHANGE_SCHEMA },
  },
  required: ["corrected", "changes"],
  additionalProperties: false,
};
