const { validateBill } = require("./validate");

// Order matters: "auto" tries free providers first.
const providers = [
  require("./providers/gemini"),
  require("./providers/groq"),
  require("./providers/claude"),
];

const listProviders = () =>
  providers.map(({ id, label, isConfigured }) => ({ id, label, available: isConfigured() }));

const extractBill = async (text, providerId = "auto") => {
  const chain =
    providerId === "auto"
      ? providers.filter((p) => p.isConfigured())
      : providers.filter((p) => p.id === providerId);

  if (!chain.length) {
    throw new Error(
      providerId === "auto" ? "No AI provider has an API key set" : `Unknown provider: ${providerId}`
    );
  }

  const attempts = [];
  let best = null;

  for (const provider of chain) {
    const started = Date.now();
    try {
      if (!provider.isConfigured()) throw new Error(`${provider.label} has no API key set`);

      const { data, model } = await provider.extract(text);
      const errors = validateBill(data);
      attempts.push({ provider: provider.id, model, ms: Date.now() - started, errors });

      const result = { data, provider: provider.id, model, warnings: errors };
      if (!errors.length) return { ...result, attempts };
      if (!best || errors.length < best.warnings.length) best = result;
    } catch (error) {
      attempts.push({ provider: provider.id, ms: Date.now() - started, error: error.message });
    }
  }

  // Every provider disagreed with the bill's own totals: return the closest
  // answer and let the user see what didn't add up.
  if (best) return { ...best, attempts };

  const failure = new Error(attempts.map((a) => `${a.provider}: ${a.error}`).join("; "));
  failure.attempts = attempts;
  throw failure;
};

module.exports = { extractBill, listProviders };
