// Netlify cuts a request off at 60s, and "auto" may try all three providers,
// so each gets well under a third of that. A normal answer takes 3–5s.
const TIMEOUT_MS = 18000;

module.exports = { TIMEOUT_MS };
