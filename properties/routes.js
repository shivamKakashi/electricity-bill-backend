const crypto = require("crypto");
const express = require("express");
const { collection } = require("../db");
const { asyncRoute, HttpError } = require("../http");

const MAX_FLOORS = 20;
const MAX_ROOMS = 20;

const text = (value, max = 100) => String(value ?? "").trim().slice(0, max);
const count = (value, max) => Math.min(Math.max(Math.round(Number(value) || 0), 0), max);
const newToken = () => crypto.randomBytes(16).toString("hex");

// Builds a clean property from the request, keeping the ids and tenant links
// of floors and rooms that already exist.
const cleanProperty = (body, existing) => {
  const name = text(body.name);
  if (!name) throw new HttpError(400, "Give the house a name");

  const floorsIn = Array.isArray(body.floors) ? body.floors : [];
  if (!floorsIn.length) throw new HttpError(400, "Add at least one floor");
  if (floorsIn.length > MAX_FLOORS) throw new HttpError(400, `A house can have up to ${MAX_FLOORS} floors`);

  const oldFloors = new Map((existing?.floors || []).map((f) => [f.id, f]));

  const floors = floorsIn.map((f, i) => {
    const old = oldFloors.get(f.id);
    const floorName = text(f.name) || `Floor ${i + 1}`;
    const roomsIn = Array.isArray(f.rooms) ? f.rooms : [];
    if (!roomsIn.length) throw new HttpError(400, `${floorName} needs at least one room`);
    if (roomsIn.length > MAX_ROOMS) throw new HttpError(400, `${floorName} can have up to ${MAX_ROOMS} rooms`);

    const oldRooms = new Set((old?.rooms || []).map((r) => r.id));
    return {
      id: old ? old.id : crypto.randomUUID(),
      name: floorName,
      tenantName: text(f.tenantName),
      tenantPhone: text(f.tenantPhone, 20),
      kitchens: count(f.kitchens, 5),
      bathrooms: count(f.bathrooms, 10),
      rooms: roomsIn.map((r, j) => ({
        id: oldRooms.has(r.id) ? r.id : crypto.randomUUID(),
        name: text(r.name, 40) || `Room ${j + 1}`,
        inUse: r.inUse !== false,
      })),
      shareToken: old ? old.shareToken : newToken(),
    };
  });

  return {
    name,
    address: text(body.address, 200),
    accountNumber: text(body.accountNumber, 40),
    floors,
  };
};

// Loads a property, making sure it belongs to the logged-in owner.
const ownedProperty = async (req) => {
  const property = await (await collection("properties")).findOne({
    _id: req.params.propertyId,
    ownerId: req.userId,
  });
  if (!property) throw new HttpError(404, "House not found");
  return property;
};

const router = express.Router();

// Dashboard: every house with its latest bill.
router.get(
  "/",
  asyncRoute(async (req) => {
    const properties = await (await collection("properties"))
      .find({ ownerId: req.userId })
      .sort({ createdAt: 1 })
      .toArray();
    const bills = await collection("bills");
    const latest = await Promise.all(
      properties.map((p) => bills.find({ propertyId: p._id }).sort({ billIso: -1 }).limit(1).next())
    );
    return { properties: properties.map((p, i) => ({ ...p, latestBill: latest[i] })) };
  })
);

router.post(
  "/",
  asyncRoute(async (req) => {
    const property = {
      _id: crypto.randomUUID(),
      ownerId: req.userId,
      ...cleanProperty(req.body || {}),
      createdAt: new Date(),
    };
    await (await collection("properties")).insertOne(property);
    return { property };
  })
);

router.get("/:propertyId", asyncRoute(async (req) => ({ property: await ownedProperty(req) })));

router.put(
  "/:propertyId",
  asyncRoute(async (req) => {
    const existing = await ownedProperty(req);
    const update = cleanProperty(req.body || {}, existing);
    await (await collection("properties")).updateOne({ _id: existing._id }, { $set: update });
    return { property: { ...existing, ...update } };
  })
);

router.delete(
  "/:propertyId",
  asyncRoute(async (req) => {
    const existing = await ownedProperty(req);
    await (await collection("bills")).deleteMany({ propertyId: existing._id });
    await (await collection("properties")).deleteOne({ _id: existing._id });
    return { deleted: true };
  })
);

module.exports = { router, ownedProperty };
