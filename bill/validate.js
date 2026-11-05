// The bill's numbers must agree with each other. If they don't, the model
// misread something and we should try another provider.
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;
const n = (value) => (typeof value === "number" ? value : 0);
const has = (value) => typeof value === "number";

const validateBill = (bill) => {
  const errors = [];

  for (const field of ["netBilledUnits", "energyCharges", "currentBillAmount", "payableAmount"]) {
    if (!has(bill[field])) errors.push(`${field} is missing`);
  }
  if (errors.length) return errors;

  const components =
    n(bill.energyCharges) +
    n(bill.demandCharges) +
    n(bill.electricityDuty) +
    n(bill.excessDemandPenalty) +
    n(bill.fppaSurcharge) +
    n(bill.otherCharges);
  if (!near(components, bill.currentBillAmount)) {
    errors.push(
      `Charges add up to ${components.toFixed(2)} but the current bill is ${bill.currentBillAmount}`
    );
  }

  const total = bill.currentBillAmount + n(bill.arrearAmount);
  if (!near(total, bill.payableAmount)) {
    errors.push(`Current bill + arrears is ${total.toFixed(2)} but payable is ${bill.payableAmount}`);
  }

  if (has(bill.dueDateRebate) && has(bill.payableByDueDate)) {
    const byDueDate = bill.payableAmount - bill.dueDateRebate;
    if (!near(byDueDate, bill.payableByDueDate)) {
      errors.push(
        `Payable minus rebate is ${byDueDate.toFixed(2)} but payable by due date is ${bill.payableByDueDate}`
      );
    }
  }

  if (has(bill.previousReading) && has(bill.currentReading)) {
    const diff = bill.currentReading - bill.previousReading;
    if (!near(diff, bill.netBilledUnits, 0.01)) {
      errors.push(`Meter readings differ by ${diff} but billed units are ${bill.netBilledUnits}`);
    }
  }

  return errors;
};

module.exports = { validateBill };
