// One-time script to populate missing createdAt on Bill documents
// Usage: node scripts/populateCreatedAtFromObjectId.js

const mongoose = require("mongoose");
const Bill = require("../models/Bill");
require("dotenv").config();

const MONGO =
  process.env.MONGO_URI || process.env.MONGO || "mongodb://localhost:27017/spa";

async function oidTimestamp(oid) {
  try {
    if (!oid) return null;
    const s = String(oid);
    if (!/^[0-9a-fA-F]{24}$/.test(s)) return null;
    const ts = parseInt(s.substring(0, 8), 16) * 1000;
    return new Date(ts);
  } catch (e) {
    return null;
  }
}

async function run() {
  await mongoose.connect(MONGO, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  console.log("Connected to", MONGO);
  try {
    const cursor = Bill.find({ createdAt: { $exists: false } }).cursor();
    let updated = 0;
    for (
      let doc = await cursor.next();
      doc != null;
      doc = await cursor.next()
    ) {
      const ts = await oidTimestamp(doc._id);
      if (ts) {
        doc.createdAt = ts;
        doc.updatedAt = ts;
        await doc.save();
        updated++;
        console.log("Updated", doc._id.toString());
      }
    }
    console.log("Done. Updated", updated, "documents");
  } catch (e) {
    console.error(e);
  } finally {
    mongoose.disconnect();
  }
}

run();
