/*
  Clear bills collection to apply new schema
  Usage:
    cd backend
    node scripts/clearBills.js
*/

require("dotenv").config();
const mongoose = require("mongoose");
const Bill = require("../models/Bill");

const MONGO = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/cindrella";

async function clearBills() {
  try {
    await mongoose.connect(MONGO);
    console.log("Connected to MongoDB");

    const result = await Bill.deleteMany({});
    console.log(`Deleted ${result.deletedCount} bills`);

    await mongoose.connection.close();
    console.log("Database connection closed");
    process.exit(0);
  } catch (err) {
    console.error("Error clearing bills:", err);
    process.exit(1);
  }
}

clearBills();
