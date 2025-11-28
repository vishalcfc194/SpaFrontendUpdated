const Bill = require("../models/Bill");
const Client = require("../models/Client");
const mongoose = require("mongoose");

exports.getAllBills = async (req, res) => {
  try {
    // Sort bills by scheduled billing date (`dateFrom`) descending so the
    // billing UI shows bills ordered by their billing date. Fallback to
    // `timeFrom` (if provided), then `createdAt`, then `_id` for stability.
    const bills = await Bill.find()
      .sort({ dateFrom: -1, timeFrom: -1, createdAt: -1, _id: -1 })
      .populate("client")
      .populate("staff")
      .populate("items.service")
      .populate("items.membership");
    res.json(bills);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBillById = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate("client")
      .populate("staff")
      .populate("items.service")
      .populate("items.membership");
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createBill = async (req, res) => {
  try {
    const body = { ...req.body };
    // If client id provided, try to enrich the bill snapshot (name/phone/address)
    if (body.client && mongoose.Types.ObjectId.isValid(body.client)) {
      try {
        const client = await Client.findById(body.client);
        if (client) {
          if (!body.clientName) body.clientName = client.name;
          if (!body.clientPhone) body.clientPhone = client.phone;
          if (!body.clientAddress) body.clientAddress = client.address;
        }
      } catch (err) {
        // if lookup fails, continue; validation will handle missing required later
      }
    }

    const bill = new Bill(body);
    await bill.save();
    res.status(201).json(bill);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateBill = async (req, res) => {
  try {
    const bill = await Bill.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json(bill);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteBill = async (req, res) => {
  try {
    const bill = await Bill.findByIdAndDelete(req.params.id);
    if (!bill) return res.status(404).json({ message: "Bill not found" });
    res.json({ message: "Bill deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
