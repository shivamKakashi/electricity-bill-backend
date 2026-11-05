const { TIMEOUT_MS } = require("../limits");
const { billSchema, systemPrompt } = require("../schema");

const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";

const extract = async (text) => {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseJsonSchema: billSchema,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );

  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message || `Gemini returned ${res.status}`);

  const output = body.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
  if (!output) throw new Error("Gemini returned no output");

  return { data: JSON.parse(output), model };
};

module.exports = {
  id: "gemini",
  label: "Gemini (free)",
  isConfigured: () => Boolean(process.env.GEMINI_API_KEY),
  extract,
};
