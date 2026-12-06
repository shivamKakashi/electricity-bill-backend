const crypto = require("crypto");
const express = require("express");
const { collection } = require("../db");
const { asyncRoute, HttpError } = require("../http");
const { ownedProperty } = require("../properties/routes");
const { toIso } = require("./dates");

const num = (value) => Math.round((Number(value) || 0) * 100) / 100;

const router = express.Router({ mergeParams: true });

const billFor = async (property, billIso) =>
  (await collection("bills")).findOne({ propertyId: property._id, billIso });

const previousBill = async (property, billIso) =>
  (await collection("bills")).find({ propertyId: property._id, billIso: { $lt: billIso } })
    .sort({ billIso: -1 })
    .limit(1)
    .next();

router.get(
  "/",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const bills = await (await collection("bills"))
      .find({ propertyId: property._id })
      .sort({ billIso: -1 })
      .toArray();
    return { bills };
  })
);

// For a freshly read bill: whether it was saved before, and the bill before it
// (whose leftover units carry into this one).
router.get(
  "/context",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const billIso = toIso(req.query.billDate);
    if (!billIso) return { current: null, previous: null };
    return {
      current: await billFor(property, billIso),
      previous: await previousBill(property, billIso),
    };
  })
);

router.get(
  "/:billIso",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const bill = await billFor(property, req.params.billIso);
    if (!bill) throw new HttpError(404, "Bill not found");
    return { bill, previous: await previousBill(property, bill.billIso) };
  })
);

// Saves the split. One record per house and bill date, so saving again replaces it
// (keeping who has paid).
router.put(
  "/:billIso",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const body = req.body || {};
    const billIso = toIso(body.bill?.billDate);
    if (!billIso || billIso !== req.params.billIso) {
      throw new HttpError(400, "The bill date is missing, so this bill can't be saved");
    }

    const bills = await collection("bills");
    const existing = await billFor(property, billIso);
    const paidAt = new Map((existing?.floors || []).map((f) => [f.floorId, f.paidAt]));
    const knownFloors = new Map(property.floors.map((f) => [f.id, f]));

    const floors = (Array.isArray(body.floors) ? body.floors : [])
      .filter((f) => knownFloors.has(f.floorId))
      .map((f) => {
        const floor = knownFloors.get(f.floorId);
        const roomIds = new Set(floor.rooms.map((r) => r.id));
        const roomsInUse = (Array.isArray(f.roomsInUse) ? f.roomsInUse : []).filter((id) => roomIds.has(id));
        return {
          floorId: floor.id,
          name: floor.name,
          tenantName: floor.tenantName,
          roomsInUse,
          totalRooms: floor.rooms.length,
          units: num(f.units),
          energyCost: num(f.energyCost),
          waterShare: num(f.waterShare),
          taxShare: num(f.taxShare),
          discount: num(f.discount),
          share: num(f.share),
          paidAt: paidAt.get(floor.id) || null,
        };
      });
    if (!floors.length) throw new HttpError(400, "No floors to save");

    const record = {
      _id: existing?._id || crypto.randomUUID(),
      propertyId: property._id,
      ownerId: req.userId,
      billIso,
      billDate: body.bill.billDate,
      bill: body.bill,
      readBy: body.readBy || existing?.readBy || null,
      floors,
      rate: Number(body.rate) || 0,
      taxes: num(body.taxes),
      overcharge: num(body.overcharge),
      waterUnits: num(body.waterUnits),
      carryInUnits: num(body.carryInUnits),
      carryOutUnits: num(body.carryOutUnits),
      totalShares: num(body.totalShares),
      createdAt: existing?.createdAt || new Date(),
      savedAt: new Date(),
    };
    await bills.replaceOne({ _id: record._id }, record, { upsert: true });

    // The newest bill sets which rooms are in use from now on.
    const newer = await bills.countDocuments({ propertyId: property._id, billIso: { $gt: billIso } });
    if (!newer) {
      const inUse = new Map(floors.map((f) => [f.floorId, new Set(f.roomsInUse)]));
      const updatedFloors = property.floors.map((f) =>
        inUse.has(f.id) ? { ...f, rooms: f.rooms.map((r) => ({ ...r, inUse: inUse.get(f.id).has(r.id) })) } : f
      );
      const update = { floors: updatedFloors };
      if (!property.accountNumber && body.bill.accountNumber) update.accountNumber = String(body.bill.accountNumber);
      await (await collection("properties")).updateOne({ _id: property._id }, { $set: update });
    }

    return { bill: record };
  })
);

router.patch(
  "/:billIso/payments",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const floorId = String(req.body?.floorId || "");
    const paidAt = req.body?.paid ? new Date() : null;
    const result = await (await collection("bills")).findOneAndUpdate(
      { propertyId: property._id, billIso: req.params.billIso, "floors.floorId": floorId },
      { $set: { "floors.$.paidAt": paidAt } },
      { returnDocument: "after" }
    );
    if (!result) throw new HttpError(404, "Bill not found");
    return { bill: result };
  })
);

router.delete(
  "/:billIso",
  asyncRoute(async (req) => {
    const property = await ownedProperty(req);
    const result = await (await collection("bills")).deleteOne({
      propertyId: property._id,
      billIso: req.params.billIso,
    });
    if (!result.deletedCount) throw new HttpError(404, "Bill not found");
    return { deleted: true };
  })
);

module.exports = { router };
