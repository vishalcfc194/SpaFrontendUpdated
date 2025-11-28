const Bill = require("../models/Bill");

// Helper to safely extract aggregation total
const aggTotal = (agg) => (agg && agg.length > 0 && agg[0].total) || 0;

exports.getSummary = async (req, res) => {
  try {
    const itemType = req.query.itemType; // optional: 'service' | 'membership' | undefined => all
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const startWeek = new Date(startOfToday);
    startWeek.setDate(startOfToday.getDate() - 6); // last 7 days including today

    const startMonth = new Date(startOfToday);
    startMonth.setMonth(startOfToday.getMonth() - 1);

    const startYear = new Date(startOfToday);
    startYear.setFullYear(startOfToday.getFullYear() - 1);

    // Aggregate strictly by `dateFrom` (scheduled billing date). Only include
    // bills that have a `dateFrom` value. Optionally filter by itemType if
    // provided (keeps previous behavior).
    const makePipeline = (startDate) => {
      const match = { dateFrom: { $gte: startDate } };
      if (itemType) match["items.itemType"] = itemType;
      return [
        { $match: match },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ];
    };

    const [dayAgg, weekAgg, monthAgg, yearAgg] = await Promise.all([
      Bill.aggregate(makePipeline(startOfToday)),
      Bill.aggregate(makePipeline(startWeek)),
      Bill.aggregate(makePipeline(startMonth)),
      Bill.aggregate(makePipeline(startYear)),
    ]);

    res.json({
      day: aggTotal(dayAgg),
      week: aggTotal(weekAgg),
      month: aggTotal(monthAgg),
      year: aggTotal(yearAgg),
    });
  } catch (err) {
    console.error("dashboard getSummary error", err);
    res.status(500).json({ message: err.message });
  }
};

exports.getDaily = async (req, res) => {
  try {
    const itemType = req.query.itemType; // optional filter
    const days = parseInt(req.query.days, 10) || 30;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - (days - 1));

    // Aggregate totals grouped by YYYY-MM-DD
    // Match only bills with `dateFrom` within the requested window. Group by
    // the `dateFrom` value (local timezone can be set via `timezone` param).
    const match = { dateFrom: { $gte: start } };
    if (itemType) match["items.itemType"] = itemType;

    // Optional timezone for dateToString grouping (e.g., "+05:30"). If not
    // provided, MongoDB will use UTC which may shift dates depending on locale.
    const timezone = req.query.timezone || null;

    const dateToStringExpr = timezone
      ? { format: "%Y-%m-%d", date: "$dateFrom", timezone }
      : { format: "%Y-%m-%d", date: "$dateFrom" };

    const agg = await Bill.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: dateToStringExpr },
          total: { $sum: "$total" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const map = {};
    agg.forEach((a) => {
      map[a._id] = a.total;
    });

    const result = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const ymd = d.toISOString().slice(0, 10);
      result.push({ iso: ymd, date: ymd, income: map[ymd] || 0 });
    }

    res.json(result);
  } catch (err) {
    console.error("dashboard getDaily error", err);
    res.status(500).json({ message: err.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const now = new Date();

    // ------------------ DATE RANGES ------------------
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1
    );

    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const endOfYear = new Date(now.getFullYear() + 1, 0, 1);

    // ------------------ COMMON AGG FUNCTION ------------------
    const calcIncome = async (start, end) => {
      const result = await Bill.aggregate([
        { $match: { dateFrom: { $gte: start, $lt: end } } },
        { $group: { _id: null, totalIncome: { $sum: "$total" } } },
      ]);

      return result.length ? result[0].totalIncome : 0;
    };

    // ------------------ PARALLEL EXECUTION ------------------
    const [todayIncome, weeklyIncome, monthlyIncome, yearlyIncome] =
      await Promise.all([
        calcIncome(startOfToday, endOfToday),
        calcIncome(startOfWeek, endOfWeek),
        calcIncome(startOfMonth, endOfMonth),
        calcIncome(startOfYear, endOfYear),
      ]);

    // ------------------ DAILY WISE INCOME ------------------
    const dailyIncome = await Bill.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$dateFrom" } },
          totalIncome: { $sum: "$total" },
          date: { $first: "$dateFrom" },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const formattedDailyIncome = dailyIncome.map((d) => ({
      date: d._id,
      income: d.totalIncome,
      day: new Date(d.date).toLocaleDateString("en-US", { weekday: "long" }),
    }));

    // ------------------ MEMBERSHIP SALES ANALYTICS ------------------
    const membershipSales = await Bill.aggregate([
      { $unwind: "$items" },

      {
        $match: {
          "items.itemType": "membership", // matching your structure
        },
      },

      // JOIN with membership plan table
      {
        $lookup: {
          from: "memberships", // <-- CHANGE THIS to your actual collection name
          localField: "items.membershipId",
          foreignField: "_id",
          as: "membershipInfo",
        },
      },

      { $unwind: "$membershipInfo" },

      {
        $group: {
          _id: "$items.membershipId",
          // Prefer the `name` field, fall back to `title` if present.
          membershipName: {
            $first: {
              $ifNull: ["$membershipInfo.name", "$membershipInfo.title"],
            },
          },
          soldCount: { $sum: 1 },
        },
      },

      { $sort: { soldCount: -1 } },
    ]);

    // Best & Worst Selling Membership
    const mostSelling = membershipSales[0] || null;
    const leastSelling = membershipSales[membershipSales.length - 1] || null;

    // ------------------ FINAL RESPONSE ------------------
    return res.status(200).json({
      success: true,
      todayIncome,
      weeklyIncome,
      monthlyIncome,
      yearlyIncome,
      dailyIncome: formattedDailyIncome,

      // New Membership Data
      membershipSales, // All memberships with sale count
      mostSelling, // Highest sold membership
      leastSelling, // Lowest sold membership
    });
  } catch (error) {
    console.error("Dashboard Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
