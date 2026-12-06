const express = require("express");
const { collection } = require("../db");
const { asyncRoute, HttpError } = require("../http");

const HISTORY = 12;

const router = express.Router();

// A tenant's read-only view: their own floor's share of each bill, nothing
// about the owner or the other floors.
router.get(
  "/:token",
  asyncRoute(async (req) => {
    const token = String(req.params.token || "");
    const property = token && (await (await collection("properties")).findOne({ "floors.shareToken": token }));
    const floor = property?.floors.find((f) => f.shareToken === token);
    if (!floor) throw new HttpError(404, "This link doesn't work any more. Ask your landlord for a new one.");

    const bills = await (await collection("bills"))
      .find({ propertyId: property._id, "floors.floorId": floor.id })
      .sort({ billIso: -1 })
      .limit(HISTORY)
      .toArray();

    return {
      house: property.name,
      floor: floor.name,
      tenantName: floor.tenantName,
      bills: bills.map((b) => {
        const mine = b.floors.find((f) => f.floorId === floor.id);
        const roomsInUse = b.floors.reduce((n, f) => n + f.roomsInUse.length, 0);
        return {
          billIso: b.billIso,
          billDate: b.billDate,
          dueDate: b.bill?.dueDate || null,
          periodFrom: b.bill?.billPeriodFrom || null,
          periodTo: b.bill?.billPeriodTo || null,
          rate: b.rate,
          units: mine.units,
          roomsInUse: mine.roomsInUse.length,
          houseRoomsInUse: roomsInUse,
          energyCost: mine.energyCost,
          waterShare: mine.waterShare,
          taxShare: mine.taxShare,
          discount: mine.discount,
          share: mine.share,
          paidAt: mine.paidAt,
        };
      }),
    };
  })
);

module.exports = { router };
