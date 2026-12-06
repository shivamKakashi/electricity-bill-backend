const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// Bills print dates as DD-MMM-YYYY; turn that into YYYY-MM-DD so records sort by date.
const toIso = (billDate) => {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(String(billDate || "").trim());
  const month = m && MONTHS.indexOf(m[2].toUpperCase());
  if (!m || month < 0) return null;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};

module.exports = { toIso };
