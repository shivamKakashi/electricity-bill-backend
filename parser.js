const parseBillText = (text) => {


  console.log("----- PDF TEXT -----");
console.log(text);
console.log("----- END PDF TEXT -----");
  const chargesBlock =
    text.match(
      /Energy\s*Charges[\s\S]*?Misc\.\s*Charges[\s\S]*?\d+\.\d{2}/i
    )?.[0] || "";
    const billTable =
  text.match(
    /Table\s*1[\s\S]*?Table\s*2/i
  )?.[0] || "";

  return {
    consumerName: text.match(/Name\s*:\s*(.*)/i)?.[1] || null,

    accountNumber: text.match(/Account\s*No\.?\s*:\s*([\d-]+)/i)?.[1] || null,

   netBilledUnits:
  text.match(/Net\s*Billed\s*Unit[\s\S]*?:\s*([\d.]+)/i)?.[1] || null,

    // energyCharges:
    //   chargesBlock.match(/Energy\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

    // demandCharges:
    //   chargesBlock.match(/Demand\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

    // excessDemandPenalty:
    //   chargesBlock.match(/Excess\s*Demand\s*Penalty[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,


    // electricityDuty:
    //   text.match(/Electricity\s*Duty\s+(\d+\.\d{2})/i)?.[1] || null,

    // miscCharges:
    //   chargesBlock.match(/Misc\.\s*Charges[\s\S]*?(\d+\.\d{2})/i)?.[1] || null,

   payableAmount:
  billTable.match(
    /Payable\s*Amount[\s\S]*?(\d{4}(?:\.\d{2})?)/i
  )?.[1] || null,

    //sanctioned Load
    sanctionedLoad :
      text.match(/Sanction\s*Load[\s\S]*?(\d+(\.\d+)?)/i)?.[1] || null,
    BilledDemand:
  text.match(/Billed\s*Demand[\s\S]*?:\s*([\d.]+)/i)?.[1] || null,

    payableByDueDate:
  text.match(
    /Payable\s*by\s*Due\s*Date[\s\S]*?(\d{1,3},\d{3}\.\d{2})/i
  )?.[1]?.replace(/,/g, "") || null,
    dueDate:
      text.match(/Due\s*Date\s+(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      text.match(/Due\s*Date[\s\S]{0,30}?(\d{2}-[A-Z]{3}-\d{4})/i)?.[1] ||
      null,
    disconectionDate:
  text.match(
    /Disconnection\s*Date[\s\S]*?(\d{2}-[A-Z]{3}-\d{4})/i
  )?.[1] || null,

  energyCharges:
  text.match(/Energy\s*Charges\s+([\d.]+)/i)?.[1] || null,

demandCharges:
  text.match(/Demand\s*Charges\s+([\d.]+)/i)?.[1] || null,

electricityDuty:
  text.match(/Electricity\s*Duty\s+([\d.]+)/i)?.[1] || null,

excessDemandPenalty:
  text.match(/Excess\s*Demand\s*Penalty\s+([\d.]+)/i)?.[1] || null,

fppaSurcharge:
  text.match(
    /FPPA\s*Surcharge[\s\S]{0,50}?(\d+\.\d{2})/i
  )?.[1] || null,

otherCharges:
  text.match(
    /Other\s*Charges\s*\(As\s*per\s*Table\s*3\)[\s\S]*?(-?\d+\.\d{2})/i
  )?.[1] || null,
  };
};

module.exports = { parseBillText };
