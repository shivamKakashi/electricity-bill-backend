// "auto" may try all three providers, so each gets 18s to keep the whole
// request under a minute on a slow phone connection. A normal answer takes 3–5s.
const TIMEOUT_MS = 18000;

module.exports = { TIMEOUT_MS };
