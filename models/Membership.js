const mongoose = require("mongoose");

const MembershipSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  timing: { type: String, default: "" }, // e.g., "60 Min."
  spa_sessions: { type: Number, default: 0 }, // e.g., 5
  jacuzzi: { type: Number, default: 0 }, // e.g., 1
  hamam: { type: Number, default: 0 }, // e.g., 1
  therapy_details: { type: String, default: "" }, // e.g., "45 Min. Therapy + 15 Min. Shower"
  therapy_type: { type: String, default: "" }, // e.g., "Cream/Gel/Premium Oil Therapy"
  durationMonths: { type: Number, default: 1 },
  sessions: { type: Number, default: 0 },
  sessionDuration: { type: Number, default: 60 },
  benefits: [{ type: String }],
  details: { type: String },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Membership", MembershipSchema);
