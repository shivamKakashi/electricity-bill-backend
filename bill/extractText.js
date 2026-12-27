const pdfParse = require("pdf-parse");

// Labels whose values are personal details. The value sits on the following
// line(s) until the next label (labels start with "/" once Hindi is removed).
const PII_LABEL = /\b(Name|Husband|Father|Address)\b/i;
const LABEL_LINE = /^[-.\s]*\//;
const EMAIL = /[\w.*+-]+@[\w.-]+\.\w+/g;
const MASKED_MOBILE = /\*{4,}\d{3,4}|\bx{4,}\d{3,4}\b/gi;

// The Hindi in these PDFs uses a legacy font, so it extracts as garbage.
// The English labels carry everything we need.
const toLines = (raw) =>
  raw
    .replace(/[ऀ-ॿ]+/g, " ")
    .split("\n")
    .map((line) =>
      line
        .replace(/\s+/g, " ")
        // A meter reading runs straight into the next date ("2284501-OCT-2026").
        .replace(/(\d)(\d{2}-[A-Z]{3}-\d{4})/g, "$1 $2")
        .trim()
    )
    .filter((line) => line && !/^[\/:().,\s-]*$/.test(line))
    // Footnote prose comes out with the spaces stripped ("BillDurationfornormal...")
    .filter((line) => line.length < 150 && !/[A-Za-z]{18,}/.test(line));

const findConsumerName = (lines) => {
  const i = lines.findIndex((line) => /^\/ Name\b/.test(line));
  if (i === -1) return null;
  const value = lines[i].replace(/^\/ Name\s*:?\s*/, "") || lines[i + 1] || "";
  return value.replace(/^:\s*/, "").trim() || null;
};

const redact = (lines) => {
  const out = [];
  let redacting = false;

  for (const line of lines) {
    if (PII_LABEL.test(line) && LABEL_LINE.test(line) || /Father \/ Husband Name/.test(line)) {
      redacting = true;
      out.push(line);
      continue;
    }
    if (redacting && !LABEL_LINE.test(line)) {
      out.push("[REDACTED]");
      continue;
    }
    redacting = false;
    out.push(line.replace(EMAIL, "[REDACTED]").replace(MASKED_MOBILE, "[REDACTED]"));
  }
  return out;
};

const extractBillText = async (buffer) => {
  // Copy the bytes: Node keeps small files in shared memory, and the parser can
  // read from the wrong place in it once it has parsed a larger PDF.
  const pdf = await pdfParse(new Uint8Array(buffer));
  const lines = toLines(pdf.text);

  return {
    text: redact(lines).join("\n"),
    consumerName: findConsumerName(lines),
  };
};

module.exports = { extractBillText };
