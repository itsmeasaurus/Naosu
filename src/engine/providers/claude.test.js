import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { buildPrompt } from "../prompt.js";
import { RESULT_SCHEMA } from "../schema.js";
import { createClaudeProvider, DEFAULT_MODEL } from "./claude.js";

const SAMPLE = {
  corrected: "I have an apple.",
  changes: [{ original: "has", replacement: "have", reason: "Subject-verb agreement" }],
};

function message({ stop_reason = "end_turn", content } = {}) {
  return {
    stop_reason,
    content: content ?? [{ type: "text", text: JSON.stringify(SAMPLE) }],
  };
}

function standInClient({ response, error } = {}) {
  const requests = [];
  return {
    requests,
    messages: {
      async create(request) {
        requests.push(request);
        if (error) throw error;
        return response ?? message();
      },
    },
  };
}

describe("createClaudeProvider", () => {
  it("refuses to start without an API key", () => {
    expect(() => createClaudeProvider({})).toThrow(
      expect.objectContaining({ code: "INVALID_KEY" }),
    );
  });

  it("sends the prompt, the default model and the JSON output format", async () => {
    const client = standInClient();
    await createClaudeProvider({ client }).check("I has a apple.");

    const { system, user } = buildPrompt("I has a apple.");
    expect(client.requests).toHaveLength(1);
    expect(client.requests[0]).toMatchObject({
      model: DEFAULT_MODEL,
      system,
      messages: [{ role: "user", content: user }],
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: RESULT_SCHEMA },
      },
    });
  });

  it("uses the model it is given", async () => {
    const client = standInClient();
    await createClaudeProvider({ client, model: "claude-sonnet-5-5" }).check("text");
    expect(client.requests[0].model).toBe("claude-sonnet-5-5");
  });

  it("returns the parsed result", async () => {
    const provider = createClaudeProvider({ client: standInClient() });
    await expect(provider.check("I has a apple.")).resolves.toEqual(SAMPLE);
  });

  it("reads the text block when a thinking block comes first", async () => {
    const response = message({
      content: [
        { type: "thinking", thinking: "", signature: "abc" },
        { type: "text", text: JSON.stringify(SAMPLE) },
      ],
    });
    const provider = createClaudeProvider({ client: standInClient({ response }) });
    await expect(provider.check("I has a apple.")).resolves.toEqual(SAMPLE);
  });

  it.each([
    ["a refusal", message({ stop_reason: "refusal", content: [] }), "REFUSED"],
    ["a cut-off answer", message({ stop_reason: "max_tokens" }), "TRUNCATED"],
    [
      "a full context window",
      message({ stop_reason: "model_context_window_exceeded" }),
      "TRUNCATED",
    ],
    [
      "no text block",
      message({ content: [{ type: "thinking", thinking: "" }] }),
      "INVALID_RESPONSE",
    ],
    [
      "broken JSON",
      message({ content: [{ type: "text", text: '{"corrected": "I ha' }] }),
      "INVALID_RESPONSE",
    ],
  ])("maps %s to %s", async (_label, response, code) => {
    const provider = createClaudeProvider({ client: standInClient({ response }) });
    await expect(provider.check("I has a apple.")).rejects.toMatchObject({ code });
  });

  it.each([
    [
      "a rejected key",
      new Anthropic.AuthenticationError(401, {}, "invalid x-api-key", new Headers()),
      "INVALID_KEY",
    ],
    [
      "a rate limit",
      new Anthropic.RateLimitError(429, {}, "rate limited", new Headers()),
      "RATE_LIMITED",
    ],
    ["a connection failure", new Anthropic.APIConnectionError({ message: "offline" }), "NETWORK"],
    ["a timeout", new Anthropic.APIConnectionTimeoutError(), "TIMEOUT"],
    [
      "a server error",
      new Anthropic.InternalServerError(500, {}, "boom", new Headers()),
      "PROVIDER_ERROR",
    ],
    [
      "a bad request",
      new Anthropic.BadRequestError(400, {}, "bad", new Headers()),
      "PROVIDER_ERROR",
    ],
  ])("maps %s to %s and keeps the cause", async (_label, error, code) => {
    const provider = createClaudeProvider({ client: standInClient({ error }) });
    await expect(provider.check("I has a apple.")).rejects.toMatchObject({ code, cause: error });
  });
});
