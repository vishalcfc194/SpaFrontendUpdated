/*
  Seed script to populate services and memberships for Cindrella The Family Spa.
  Usage:
    cd backend
    npm run seed
*/

require("dotenv").config();
const mongoose = require("mongoose");
const Service = require("../models/Service");
const Membership = require("../models/Membership");

const MONGO = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/cindrella";

const services = [
  {
    title: "Dry Therapy",
    description: "Dry therapy",
    price: 999,
    durationMinutes: 30,
  },
  {
    title: "Dry + Steam (45+15)",
    description: "Dry 45 min + Steam 15 min",
    price: 1499,
    durationMinutes: 60,
  },
  {
    title: "Aroma Oil Therapy",
    description: "Aroma 45 min + 15 min shower",
    price: 1499,
    durationMinutes: 60,
  },
  {
    title: "Ayurveda Oil Therapy",
    description: "Ayurveda oil 45 min + 15 min shower",
    price: 1599,
    durationMinutes: 60,
  },
  {
    title: "Olive Oil Therapy",
    description: "Olive oil 45 min + 15 min shower",
    price: 1699,
    durationMinutes: 60,
  },
  {
    title: "Steam with Tan Removal",
    description: "Steam with tan removal",
    price: 1999,
    durationMinutes: 45,
  },
  {
    title: "Turkish Hamam",
    description: "Turkish Hamam therapy",
    price: 1799,
    durationMinutes: 50,
  },
  {
    title: "Jacuzzi Relax Therapy",
    description: "Jacuzzi relax therapy",
    price: 2499,
    durationMinutes: 70,
  },
  {
    title: "Jacuzzi Four Hand Therapy",
    description: "Jacuzzi four hand therapy",
    price: 3999,
    durationMinutes: 70,
  },
  {
    title: "Couple Special Day Massage",
    description: "Couple special day massage",
    price: 1999,
    durationMinutes: 60,
  },
  {
    title: "Cindrella Couple Special",
    description: "Cindrella couple special",
    price: 2999,
    durationMinutes: 60,
  },
  {
    title: "Head Massage",
    description: "Head massage",
    price: 499,
    durationMinutes: 20,
  },
  {
    title: "Head and Foot",
    description: "Head and foot",
    price: 699,
    durationMinutes: 30,
  },
  {
    title: "Body Straightening & Dry",
    description: "Body straightening & dry 30 min",
    price: 899,
    durationMinutes: 30,
  },
  {
    title: "Chocho Cream Massage",
    description: "Chocho cream massage 45 min",
    price: 1299,
    durationMinutes: 45,
  },
  {
    title: "Full Body Scrub and Cream",
    description: "Full body scrub and cream 45 min",
    price: 1499,
    durationMinutes: 45,
  },
  {
    title: "Balm Oil Massage",
    description: "Balm oil massage (pain relief)",
    price: 1799,
    durationMinutes: 45,
  },
  {
    title: "Hot Oil Stone Massage",
    description: "Hot oil stone massage (winter special)",
    price: 1799,
    durationMinutes: 45,
  },
];

const memberships = [
  {
    name: "Cream/Gel/Premium Oil Therapy",
    price: 5999,
    timing: "60 Min.",
    spa_sessions: 5,
    jacuzzi: 0,
    hamam: 0,
    therapy_details: "45 Min. Therapy + 15 Min. Shower",
    therapy_type: "Cream/Gel/Premium Oil Therapy",
    durationMonths: 1,
    sessions: 5,
    benefits: ["5 SPA sessions", "45 Min Therapy + 15 Min Shower"],
  },
  {
    name: "Cream/Gel/Premium Oil Therapy",
    price: 7999,
    timing: "60 Min.",
    spa_sessions: 5,
    jacuzzi: 1,
    hamam: 1,
    therapy_details: "45 Min. Therapy + 15 Min. Shower",
    therapy_type: "Cream/Gel/Premium Oil Therapy",
    durationMonths: 1,
    sessions: 5,
    benefits: [
      "5 SPA sessions",
      "45 Min Therapy + 15 Min Shower",
      "1 Jacuzzi + 1 Hamam Include",
    ],
  },
  {
    name: "Cream/Gel/Premium Oil Therapy",
    price: 9999,
    timing: "60 Min.",
    spa_sessions: 8,
    jacuzzi: 1,
    hamam: 1,
    therapy_details: "45 Min. Therapy + 15 Min. Shower",
    therapy_type: "Cream/Gel/Premium Oil Therapy",
    durationMonths: 3,
    sessions: 8,
    benefits: [
      "8 SPA sessions",
      "45 Min Therapy + 15 Min Shower",
      "1 Jacuzzi + 1 Hamam Include",
    ],
  },
  {
    name: "Cream/Gel/Premium Oil Therapy",
    price: 14999,
    timing: "60 Min.",
    spa_sessions: 8,
    jacuzzi: 2,
    hamam: 2,
    therapy_details: "45 Min. Therapy + 15 Min. Shower",
    therapy_type: "Cream/Gel/Premium Oil Therapy",
    durationMonths: 6,
    sessions: 8,
    benefits: [
      "8 SPA sessions",
      "45 Min Therapy + 15 Min Shower",
      "2 Jacuzzi + 2 Hamam Include",
    ],
  },
  {
    name: "Cream/Gel/Premium Oil Therapy",
    price: 16999,
    timing: "60 Min.",
    spa_sessions: 10,
    jacuzzi: 2,
    hamam: 2,
    therapy_details: "45 Min. Therapy + 15 Min. Shower",
    therapy_type: "Cream/Gel/Premium Oil Therapy",
    durationMonths: 12,
    sessions: 10,
    benefits: [
      "10 SPA sessions",
      "45 Min Therapy + 15 Min Shower",
      "2 Jacuzzi + 2 Hamam Include",
    ],
  },
];

async function run() {
  try {
    console.log("Connecting to MongoDB...", MONGO);
    await mongoose.connect(MONGO, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected.");

    // Upsert services
    for (const s of services) {
      const res = await Service.findOneAndUpdate(
        { title: s.title },
        { $set: s },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`Upserted service: ${res.title} (${res.price})`);
    }

    // Upsert memberships
    for (const m of memberships) {
      const res = await Membership.findOneAndUpdate(
        { name: m.name },
        { $set: m },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`Upserted membership: ${res.name} (${res.price})`);
    }

    console.log("Seeding complete.");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
}

run();
