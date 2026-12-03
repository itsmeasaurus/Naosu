import { checkText } from "../src/engine/index.js";
import { createClaudeProvider } from "../src/engine/providers/claude.js";

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error("Set ANTHROPIC_API_KEY to run this script.");
  process.exit(1);
}

const text = process.argv[2] ?? "I has a apple.";

try {
  const result = await checkText(text, createClaudeProvider({ apiKey }));
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(`${error.code ?? "ERROR"}: ${error.message}`);
  process.exit(1);
}
