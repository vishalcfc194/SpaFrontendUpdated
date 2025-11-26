const Booking = require("../models/Booking");
const Service = require("../models/Service");
const Membership = require("../models/Membership");

// Helper function to convert time string (HH:MM) to minutes
const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
};

// Helper function to check if two time ranges overlap
const timeOverlaps = (from1, to1, from2, to2) => {
  const start1 = timeToMinutes(from1);
  const end1 = timeToMinutes(to1);
  const start2 = timeToMinutes(from2);
  const end2 = timeToMinutes(to2);
  
  // Check if ranges overlap
  return start1 < end2 && start2 < end1;
};

// @desc    Check availability for a time slot
// @route   POST /api/bookings/check-availability
// @access  Public
exports.checkAvailability = async (req, res) => {
  try {
    const { dateFrom, timeFrom, timeTo } = req.body;

    if (!dateFrom || !timeFrom || !timeTo) {
      return res.status(400).json({ 
        error: "Date, timeFrom, and timeTo are required" 
      });
    }

    // Convert date string to Date object
    const bookingDate = new Date(dateFrom);
    bookingDate.setHours(0, 0, 0, 0);

    // Find all bookings for this date with status not cancelled
    const existingBookings = await Booking.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      status: { $ne: "cancelled" },
    });

    // Check for time overlaps
    const hasConflict = existingBookings.some((booking) => {
      return timeOverlaps(
        timeFrom,
        timeTo,
        booking.timeFrom,
        booking.timeTo || booking.timeFrom
      );
    });

    // Also check in bills table for confirmed bookings
    const Bill = require("../models/Bill");
    const existingBills = await Bill.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      timeFrom: { $exists: true },
      timeTo: { $exists: true },
    });

    const hasBillConflict = existingBills.some((bill) => {
      return timeOverlaps(
        timeFrom,
        timeTo,
        bill.timeFrom,
        bill.timeTo || bill.timeFrom
      );
    });

    res.json({
      available: !hasConflict && !hasBillConflict,
      message: hasConflict || hasBillConflict 
        ? "This time slot is already booked" 
        : "Time slot is available",
    });
  } catch (error) {
    console.error("Check availability error:", error);
    res.status(500).json({ error: "Server error checking availability" });
  }
};

// @desc    Get available time slots for a date
// @route   GET /api/bookings/available-times
// @access  Public
exports.getAvailableTimes = async (req, res) => {
  try {
    const { date, duration } = req.query; // duration in minutes

    if (!date || !duration) {
      return res.status(400).json({ 
        error: "Date and duration are required" 
      });
    }

    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);

    // Get all bookings and bills for this date
    const Booking = require("../models/Booking");
    const Bill = require("../models/Bill");

    const bookings = await Booking.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      status: { $ne: "cancelled" },
    });

    const bills = await Bill.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      timeFrom: { $exists: true },
      timeTo: { $exists: true },
    });

    // Generate time slots from 9 AM to 9 PM based on service duration
    const availableSlots = [];
    const startHour = 9;
    const endHour = 21;
    const durationNum = Number(duration) || 60;
    
    // Use service duration as interval (if 45 min service, show 45 min slots)
    const intervalMinutes = durationNum;

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        const timeFrom = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
        const totalMinutes = timeToMinutes(timeFrom) + durationNum;
        const timeToHour = Math.floor(totalMinutes / 60);
        const timeToMin = totalMinutes % 60;
        const timeTo = `${String(timeToHour).padStart(2, "0")}:${String(timeToMin).padStart(2, "0")}`;

        if (timeToHour >= endHour) continue; // Skip if ends after closing

        // Check if this slot conflicts with existing bookings/bills
        const hasConflict = [...bookings, ...bills].some((item) => {
          return timeOverlaps(
            timeFrom,
            timeTo,
            item.timeFrom,
            item.timeTo || item.timeFrom
          );
        });

        if (!hasConflict) {
          availableSlots.push({
            timeFrom,
            timeTo,
          });
        }
      }
    }

    res.json({ availableSlots });
  } catch (error) {
    console.error("Get available times error:", error);
    res.status(500).json({ error: "Server error getting available times" });
  }
};

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Public
exports.createBooking = async (req, res) => {
  try {
    const {
      clientName,
      clientPhone,
      clientEmail,
      clientAddress,
      serviceId,
      membershipId,
      itemType,
      dateFrom,
      timeFrom,
      timeTo,
      notes,
    } = req.body;

    // Validate required fields
    if (!clientName || !clientPhone || !itemType || !dateFrom || !timeFrom) {
      return res.status(400).json({ 
        error: "Missing required fields" 
      });
    }

    // Calculate timeTo if not provided
    let calculatedTimeTo = timeTo;
    if (!calculatedTimeTo) {
      let duration = 60; // default 60 minutes
      
      if (itemType === "service" && serviceId) {
        const service = await Service.findById(serviceId);
        if (service && service.durationMinutes) {
          duration = service.durationMinutes;
        }
      } else if (itemType === "membership" && membershipId) {
        duration = 90; // default 90 minutes for memberships
      }

      // Calculate timeTo
      const [hours, minutes] = timeFrom.split(":").map(Number);
      const totalMinutes = hours * 60 + minutes + duration;
      const endHours = Math.floor(totalMinutes / 60);
      const endMins = totalMinutes % 60;
      calculatedTimeTo = `${String(endHours).padStart(2, "0")}:${String(endMins).padStart(2, "0")}`;
    }

    // Check if time slot is available
    const bookingDate = new Date(dateFrom);
    bookingDate.setHours(0, 0, 0, 0);

    const Bill = require("../models/Bill");

    const existingBookings = await Booking.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      status: { $ne: "cancelled" },
    });

    const existingBills = await Bill.find({
      dateFrom: {
        $gte: bookingDate,
        $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000),
      },
      timeFrom: { $exists: true },
      timeTo: { $exists: true },
    });

    const hasConflict = [...existingBookings, ...existingBills].some((item) => {
      return timeOverlaps(
        timeFrom,
        calculatedTimeTo,
        item.timeFrom,
        item.timeTo || item.timeFrom
      );
    });

    if (hasConflict) {
      return res.status(409).json({ 
        error: "This time slot is already booked. Please choose another time." 
      });
    }

    const booking = new Booking({
      clientName,
      clientPhone,
      clientEmail,
      clientAddress,
      service: itemType === "service" ? serviceId : null,
      membership: itemType === "membership" ? membershipId : null,
      itemType,
      dateFrom: new Date(dateFrom),
      timeFrom,
      timeTo: calculatedTimeTo || timeTo,
      notes,
      status: "pending",
    });

    await booking.save();
    
    // Populate service/membership
    await booking.populate([
      { path: 'service' },
      { path: 'membership' }
    ]);

    res.status(201).json(booking);
  } catch (error) {
    console.error("Create booking error:", error);
    res.status(500).json({ error: "Server error creating booking" });
  }
};

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Public (can be protected later)
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("service")
      .populate("membership")
      .sort({ dateFrom: -1, timeFrom: -1 });
    res.json(bookings);
  } catch (error) {
    console.error("Get bookings error:", error);
    res.status(500).json({ error: "Server error getting bookings" });
  }
};

