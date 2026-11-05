const fs = require("fs/promises");
const path = require("path");
const { MongoClient } = require("mongodb");

// MongoDB when MONGODB_URI is set (needed once hosted, where the disk isn't
// kept); otherwise a JSON file next to the code, which is fine locally.
const FILE = path.join(__dirname, "..", "data", "settlements.json");

// Kept across requests while a hosted function stays warm.
let collectionPromise;
const getCollection = () => {
  collectionPromise ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .connect()
    .then((client) => client.db(process.env.MONGODB_DB || "electricity-bill").collection("settlements"))
    .catch((error) => {
      collectionPromise = undefined;
      throw error;
    });
  return collectionPromise;
};

const readFile = async () => {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
};

const listSettlements = async (accountNumber) => {
  if (process.env.MONGODB_URI) {
    const col = await getCollection();
    return col.find({ accountNumber }, { projection: { _id: 0 } }).sort({ billIso: -1 }).toArray();
  }
  return (await readFile())
    .filter((r) => r.accountNumber === accountNumber)
    .sort((a, b) => b.billIso.localeCompare(a.billIso));
};

// One record per account and bill date, so saving the same bill again replaces it.
const saveSettlement = async (record) => {
  if (process.env.MONGODB_URI) {
    const col = await getCollection();
    await col.replaceOne(
      { accountNumber: record.accountNumber, billIso: record.billIso },
      record,
      { upsert: true }
    );
    return;
  }
  const records = (await readFile()).filter(
    (r) => !(r.accountNumber === record.accountNumber && r.billIso === record.billIso)
  );
  records.push(record);
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(records, null, 2));
};

module.exports = { listSettlements, saveSettlement };
