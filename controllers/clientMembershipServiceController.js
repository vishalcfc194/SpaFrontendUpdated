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

    let clientId = client;

    // Validate and resolve client ID
    // If client is not a valid ObjectId, try to find by name via membershipBill
    if (!clientId || !require("mongoose").Types.ObjectId.isValid(clientId)) {
      try {
        const bill = await require("../models/Bill").findById(membershipBill);
        if (bill && bill.clientName) {
          // Try to find client by name
          const foundClient = await Client.findOne({
            name: bill.clientName,
          });
          if (foundClient) {
            clientId = foundClient._id;
          }
        }
      } catch (e) {
        // continue
      }
    }

    // Final validation: client must be a valid ObjectId
    if (!clientId || !require("mongoose").Types.ObjectId.isValid(clientId)) {
      // try more advanced resolution: case-insensitive name match or phone
      try {
        const bill = await require("../models/Bill").findById(membershipBill);
        if (bill) {
          const name = bill.clientName && String(bill.clientName).trim();
          const phone = bill.clientPhone && String(bill.clientPhone).trim();

          if (name) {
            // case-insensitive exact name match
            const foundByName = await Client.findOne({
              name: {
                $regex: `^${name.replace(
                  /[-\\/\\^$*+?.()|[\]{}]/g,
                  "\\$&"
                )} $`.replace(/ $/, "$"),
                $options: "i",
              },
            });
            if (foundByName) clientId = foundByName._id;
            else {
              // try simpler case-insensitive contains match
              const foundContains = await Client.findOne({
                name: { $regex: new RegExp(name, "i") },
              });
              if (foundContains) clientId = foundContains._id;
            }
          }

          if (!clientId && phone) {
            const foundByPhone = await Client.findOne({ phone });
            if (foundByPhone) clientId = foundByPhone._id;
          }

          // If still not found but we have a client name, create a new client record
          if (!clientId && name) {
            const newClient = new Client({
              name,
              phone: phone || undefined,
              address: bill.clientAddress || undefined,
            });
            await newClient.save();
            clientId = newClient._id;
            console.log(
              "Auto-created client from bill.clientName:",
              newClient._id
            );
          }
        }
      } catch (e) {
        console.error("Error resolving client from bill:", e.message || e);
      }
    }

    if (!clientId || !require("mongoose").Types.ObjectId.isValid(clientId)) {
      return res.status(400).json({
        error:
          "Unable to resolve client ID. Please ensure the client exists in the system.",
      });
    }

    const newService = new ClientMembershipService({
      client: clientId,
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
