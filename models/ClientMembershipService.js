const mongoose = require("mongoose");

const ClientMembershipServiceSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Client",
    required: true,
  },
  membership: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Membership",
    required: true,
  },
  membershipBill: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Bill",
    required: true,
  },
  serviceName: { type: String, required: true }, // e.g., "SPA", "Jacuzzi", "Hamam"
  serviceLabel: { type: String, default: "" }, // e.g., "SPA Session 1"
  date: { type: Date, required: true },
  fromTime: { type: String, default: "" }, // e.g., "14:30"
  toTime: { type: String, default: "" }, // e.g., "15:30"
  notes: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model(
  "ClientMembershipService",
  ClientMembershipServiceSchema
);
