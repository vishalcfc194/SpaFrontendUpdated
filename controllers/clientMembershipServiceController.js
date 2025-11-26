const ClientMembershipService = require("../models/ClientMembershipService");
const Client = require("../models/Client");
const Membership = require("../models/Membership");

// Fetch all client membership services
exports.getAll = async (req, res) => {
  try {
    const services = await ClientMembershipService.find()
      .populate("client")
      .populate("membership")
      .populate("membershipBill")
      .sort({ date: -1 });
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Fetch by client ID
exports.getByClient = async (req, res) => {
  try {
    const { clientId } = req.params;
    const services = await ClientMembershipService.find({ client: clientId })
      .populate("client")
      .populate("membership")
      .populate("membershipBill")
      .sort({ date: -1 });
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Fetch by membership bill ID
exports.getByMembershipBill = async (req, res) => {
  try {
    const { membershipBillId } = req.params;
    const services = await ClientMembershipService.find({
      membershipBill: membershipBillId,
    })
      .populate("client")
      .populate("membership")
      .populate("membershipBill")
      .sort({ date: -1 });
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create a new service log
exports.create = async (req, res) => {
  try {
    const {
      client,
      membership,
      membershipBill,
      serviceName,
      serviceLabel,
      date,
      fromTime,
      toTime,
      notes,
    } = req.body;

    const newService = new ClientMembershipService({
      client,
      membership,
      membershipBill,
      serviceName,
      serviceLabel,
      date,
      fromTime,
      toTime,
      notes,
    });

    await newService.save();
    await newService.populate("client");
    await newService.populate("membership");
    await newService.populate("membershipBill");

    res.json(newService);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update a service log
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      client,
      membership,
      membershipBill,
      serviceName,
      serviceLabel,
      date,
      fromTime,
      toTime,
      notes,
    } = req.body;

    const updated = await ClientMembershipService.findByIdAndUpdate(
      id,
      {
        client,
        membership,
        membershipBill,
        serviceName,
        serviceLabel,
        date,
        fromTime,
        toTime,
        notes,
      },
      { new: true }
    )
      .populate("client")
      .populate("membership")
      .populate("membershipBill");

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete a service log
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await ClientMembershipService.findByIdAndDelete(id);
    res.json({ message: "Service deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
