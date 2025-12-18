const parseBillText = (text) => {
  const chargesBlock =
    text.match(
      /Energy\s*Charges[\s\S]*?Misc\.\s*Charges[\s\S]*?\d+\.\d{2}/i
    )?.[0] || "";

  return {
    consumerName: text.match(/Name\s*:\s*(.*)/i)?.[1] || null,

    accountNumber: text.match(/Account\s*No\.?\s*:\s*([\d-]+)/i)?.[1] || null,

    netBilledUnits:
      text.match(/Net\s*Billed\s*Unit[\s\S]*?(\d+(\.\d+)?)/i)?.[1] || null,

    energyCharges:
      chargesBlock.match(/Energy\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

    demandCharges:
      chargesBlock.match(/Demand\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

    excessDemandPenalty:
      chargesBlock.match(/Excess\s*Demand\s*Penalty[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,


    electricityDuty:
      text.match(/Electricity\s*Duty\s+(\d+\.\d{2})/i)?.[1] || null,

    miscCharges:
      chargesBlock.match(/Misc\.\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

    payableAmount: text.match(/Payable\s*Amount\s+(\d+)/i)?.[1] || null,

    //sanctioned Load
    sanctionedLoad :
      text.match(/Sanction\s*Load[\s\S]*?(\d+(\.\d+)?)/i)?.[1] || null,
    BilledDemand :
      text.match(/Billed\s*Demand[\s\S]*?(\d+(\.\d+)?)/i)?.[1] || null,

    payableByDueDate:
      text.match(/Payable\s*by\s*Due\s*date\s+(\d+)/i)?.[1] || null,
    dueDate:
      text.match(/Due\s*Date\s+(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      text.match(/Due\s*Date[\s\S]{0,30}?(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      null,
    disconectionDate:
      text.match(/Disc\.\s*Date\s+(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      text.match(/Disc\.\s*Date[\s\S]{0,30}?(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      null,
  };
};

module.exports = { parseBillText };
