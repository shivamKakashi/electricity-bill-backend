// One schema for every provider. Field names match what the frontend reads.
const num = (description) => ({ type: ["number", "null"], description });
const str = (description) => ({ type: ["string", "null"], description });

const properties = {
  accountNumber: str("Account No., e.g. 6067-500-000"),
  billNumber: str("Bill No. / Bill Number, e.g. 606-861-342-413"),
  billDate: str("Bill Date as DD-MMM-YYYY"),
  dueDate: str("Due Date as DD-MMM-YYYY"),
  disconnectionDate: str("Disconnection Date / Disc. Date as DD-MMM-YYYY"),
  billPeriodFrom: str("Start of the billing period (previous meter reading date) as DD-MMM-YYYY"),
  billPeriodTo: str("End of the billing period (current meter reading date) as DD-MMM-YYYY"),
  sanctionedLoad: num("Sanction Load in kW"),
  billedDemand: num("Billed Demand in kW"),
  previousReading: num("Previous KWH meter reading, exactly as printed"),
  currentReading: num(
    "Current KWH meter reading. Current minus previous reading equals the units consumed; use that to separate it from numbers run together after it."
  ),
  netBilledUnits: num("Net Billed Unit (kWh)"),
  energyCharges: num(
    "Energy Charges actually billed, after cross subsidy. If the row shows Gross / Subsidy / Net, use Net."
  ),
  demandCharges: num("Demand / Fixed Charges"),
  electricityDuty: num("Electricity Duty"),
  excessDemandPenalty: num("Excess Demand Penalty"),
  fppaSurcharge: num("FPPA Surcharge (fuel and power purchase adjustment), signed: negative when it is a credit"),
  otherCharges: num(
    "Sum of every other item in the current bill except energy, demand, duty, excess demand penalty and FPPA: " +
      "due date rebate adjustment, interest on security, credit, debit, rebate, minimum charges, LPSC, low PF surcharge etc. " +
      "Items marked (-) are deductions and count as negative. In older bills 'Misc. Charges' includes FPPA, so subtract FPPA from it."
  ),
  currentBillAmount: num("Net Current Bill / Current Bill Amount (this month only, before arrears)"),
  arrearAmount: num("Arrear Amount / Previous Dues, signed: negative means credit"),
  payableAmount: num("Total Payable Amount (current bill + arrears, rounded)"),
  dueDateRebate: num("Due Date Rebate amount"),
  payableByDueDate: num("Payable by Due Date"),
};

const billSchema = {
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
};

const systemPrompt = `You extract data from UPPCL (Uttar Pradesh, India) electricity bills.

The bill text was extracted from a PDF, and the layout changes between bill versions. Things to know:
- The Hindi text was removed, so many labels start with "/".
- A label is usually followed by its value on the next line.
- Table cells are often run together without spaces: "205.05843.00" is 205.05 and 843.00, and "-0.192,281.49 2,281.00" is -0.19, 2,281.49 and 2,281.00. Prefer the values in labelled rows (e.g. "/ Energy Charges" then "2128.00") over merged summary lines. In the meter reading row, "23207362 1362" after the current reading date is the current reading 23207, then 362 units, multiplying factor 1 and 362 billed units: the current reading minus the previous reading always equals the units.
- Personal details are replaced with [REDACTED]; you never need them.

Return amounts as plain numbers (no commas or currency signs) and keep minus signs. Use null when a value is not on the bill. Do not guess.`;

module.exports = { billSchema, systemPrompt };
