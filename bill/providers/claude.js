const Anthropic = require("@anthropic-ai/sdk");
const { TIMEOUT_MS } = require("../limits");
const { billSchema, systemPrompt } = require("../schema");

const model = process.env.CLAUDE_MODEL || "claude-haiku-5-5";

let client;

const extract = async (text) => {
  client ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 });

  const response = await client.messages.create({
    model,
    max_tokens: 8000,
    system: systemPrompt,
    messages: [{ role: "user", content: text }],
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: billSchema },
    },
  });

  if (response.stop_reason === "refusal") throw new Error("Claude declined the request");
  if (response.stop_reason === "max_tokens") throw new Error("Claude output was cut off");

  const output = response.content.find((block) => block.type === "text")?.text;
  if (!output) throw new Error("Claude returned no output");

  return { data: JSON.parse(output), model };
};

module.exports = {
  id: "claude",
  label: "Claude (paid)",
  isConfigured: () => Boolean(process.env.ANTHROPIC_API_KEY),
  extract,
};
