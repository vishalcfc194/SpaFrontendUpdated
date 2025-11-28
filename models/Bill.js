const mongoose = require("mongoose");

const BillItemSchema = new mongoose.Schema({
  // item can be either a service or a membership plan
  itemType: { type: String, enum: ["service", "membership"], required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
  membership: { type: mongoose.Schema.Types.ObjectId, ref: "Membership" },
  membershipName: { type: String },
  membershipId: { type: mongoose.Schema.Types.ObjectId, ref: "Membership" },
  title: { type: String },
  quantity: { type: Number, default: 1 },
  price: { type: Number, required: true },
  sessions: { type: Number, default: 0 },
  spa_sessions: { type: Number, default: 0 },
  jacuzzi: { type: Number, default: 0 },
  hamam: { type: Number, default: 0 },
});

const BillSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    clientName: { type: String },
    clientPhone: { type: String },
    clientAddress: { type: String },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
    membershipPurchaseId: { type: mongoose.Schema.Types.ObjectId, ref: "Bill" },
    items: [BillItemSchema],
    total: { type: Number, required: true },
    paid: { type: Boolean, default: false },
    // optional appointment/service window
    date: { type: Date, default: Date.now },
    dateFrom: { type: Date },
    timeFrom: { type: String },
    timeTo: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bill", BillSchema);
