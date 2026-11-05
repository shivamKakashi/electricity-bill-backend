const { TIMEOUT_MS } = require("../limits");
const { billSchema, systemPrompt } = require("../schema");

// gpt-oss models support strict JSON schema output on Groq.
const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

const extract = async (text) => {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "electricity_bill", strict: true, schema: billSchema },
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message || `Groq returned ${res.status}`);

  const output = body.choices?.[0]?.message?.content;
  if (!output) throw new Error("Groq returned no output");

  return { data: JSON.parse(output), model };
};

module.exports = {
  id: "groq",
  label: "Groq (free)",
  isConfigured: () => Boolean(process.env.GROQ_API_KEY),
  extract,
};
