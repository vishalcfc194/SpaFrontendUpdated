const mongoose = require("mongoose");

const BookingSchema = new mongoose.Schema({
  clientName: { type: String, required: true },
  clientPhone: { type: String, required: true },
  clientEmail: { type: String },
  clientAddress: { type: String },
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
  membership: { type: mongoose.Schema.Types.ObjectId, ref: "Membership" },
  itemType: { type: String, enum: ["service", "membership"], required: true },
  dateFrom: { type: Date, required: true },
  timeFrom: { type: String, required: true }, // HH:MM format
  timeTo: { type: String }, // HH:MM format
  status: { 
    type: String, 
    enum: ["pending", "confirmed", "cancelled", "completed"], 
    default: "pending" 
  },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
});

// Index for checking availability
BookingSchema.index({ dateFrom: 1, timeFrom: 1, timeTo: 1, status: 1 });

module.exports = mongoose.model("Booking", BookingSchema);

