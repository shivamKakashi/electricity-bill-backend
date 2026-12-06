const { MongoClient } = require("mongodb");

// Kept across requests while a hosted function stays warm.
let dbPromise;

const getDb = () => {
  dbPromise ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .connect()
    .then(async (client) => {
      const db = client.db(process.env.MONGODB_DB || "electricity-bill");
      await Promise.all([
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db.collection("properties").createIndex({ ownerId: 1 }),
        db.collection("properties").createIndex({ "floors.shareToken": 1 }),
        db.collection("bills").createIndex({ propertyId: 1, billIso: 1 }, { unique: true }),
      ]);
      return db;
    })
    .catch((error) => {
      dbPromise = undefined;
      throw error;
    });
  return dbPromise;
};

const collection = async (name) => (await getDb()).collection(name);

module.exports = { collection };
