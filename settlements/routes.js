const express = require("express");
const { listSettlements, saveSettlement } = require("./store");

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// Bills print dates as DD-MMM-YYYY; turn that into YYYY-MM-DD so records sort by date.
const toIso = (billDate) => {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(String(billDate || "").trim());
  const month = m && MONTHS.indexOf(m[2].toUpperCase());
  if (!m || month < 0) return null;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};

const account = (value) => String(value || "").trim() || "default";
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
const roundAll = (obj = {}) =>
  Object.fromEntries(["ground", "first", "second"].map((k) => [k, round2(obj[k])]));

const router = express.Router();

// History for an account, plus this bill's saved record and the one before it
// (whose leftover units carry into this bill).
router.get("/", async (req, res) => {
  try {
    const history = await listSettlements(account(req.query.account));
    const billIso = toIso(req.query.billDate);
    res.json({
      history,
      current: history.find((r) => r.billIso === billIso) || null,
      previous: billIso ? history.find((r) => r.billIso < billIso) || null : null,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load saved months" });
  }
});

router.post("/", async (req, res) => {
  const body = req.body || {};
  const billIso = toIso(body.billDate);
  if (!billIso) {
    return res.status(400).json({ message: "Bill date is missing, so this month can't be saved" });
  }

  const record = {
    accountNumber: account(body.accountNumber),
    billDate: body.billDate,
    billIso,
    netBilledUnits: round2(body.netBilledUnits),
    payableAmount: round2(body.payableAmount),
    floors: roundAll(body.floors),
    shares: roundAll(body.shares),
    carryInUnits: round2(body.carryInUnits),
    waterUnits: round2(body.waterUnits),
    carryOutUnits: round2(body.carryOutUnits),
    savedAt: new Date().toISOString(),
  };

  try {
    await saveSettlement(record);
    res.json({ record });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not save this month" });
  }
});

module.exports = router;
