import Anthropic from "@anthropic-ai/sdk";
import { CheckError } from "../errors.js";
import { buildPrompt } from "../prompt.js";

export const DEFAULT_MODEL = "claude-haiku-5-5";

const MAX_TOKENS = 16000;
const TIMEOUT_MS = 60000;
const MAX_RETRIES = 1;
const TRUNCATED_STOP_REASONS = new Set(["max_tokens", "model_context_window_exceeded"]);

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

function toCheckError(error) {
  if (error instanceof Anthropic.AuthenticationError) {
    return new CheckError("INVALID_KEY", "The API key was rejected", { cause: error });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new CheckError("RATE_LIMITED", "Too many requests, try again shortly", { cause: error });
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new CheckError("TIMEOUT", "The AI provider took too long to answer", { cause: error });
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new CheckError("NETWORK", "Could not reach the AI provider", { cause: error });
  }
  return new CheckError("PROVIDER_ERROR", "The AI provider returned an error", { cause: error });
}

function readResult(response) {
  if (response.stop_reason === "refusal") {
    throw new CheckError("REFUSED", "The AI provider declined to check this text");
  }
  if (TRUNCATED_STOP_REASONS.has(response.stop_reason)) {
    throw new CheckError("TRUNCATED", "The answer was cut off before it finished");
  }

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock) {
    throw new CheckError("INVALID_RESPONSE", "The response has no text");
  }
  try {
    return JSON.parse(textBlock.text);
  } catch (error) {
    throw new CheckError("INVALID_RESPONSE", "The response is not valid JSON", { cause: error });
  }
}

export function createClaudeProvider({ apiKey, model = DEFAULT_MODEL, client } = {}) {
  if (!client && !apiKey) {
    throw new CheckError("INVALID_KEY", "No API key was given");
  }
  const anthropic =
    client ??
    new Anthropic({
      apiKey,
      timeout: TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
      // The SDK blocks browser use to protect keys on public web pages. Naosu runs in its
      // own desktop window with the user's own key, which no one else can see.
      dangerouslyAllowBrowser: true,
    });

  return {
    async check(text) {
      const { system, user } = buildPrompt(text);
      let response;
      try {
        response = await anthropic.messages.create({
          model,
          max_tokens: MAX_TOKENS,
          system,
          messages: [{ role: "user", content: user }],
          output_config: {
            effort: "low",
            format: { type: "json_schema", schema: RESULT_SCHEMA },
          },
        });
      } catch (error) {
        throw toCheckError(error);
      }
      return readResult(response);
    },
  };
}
