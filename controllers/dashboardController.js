const Bill = require("../models/Bill");

// Helper to safely extract aggregation total
const aggTotal = (agg) => (agg && agg.length > 0 && agg[0].total) || 0;

exports.getSummary = async (req, res) => {
  try {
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

    const [dayAgg, weekAgg, monthAgg, yearAgg] = await Promise.all([
      Bill.aggregate([
        { $match: { date: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Bill.aggregate([
        { $match: { date: { $gte: startWeek } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Bill.aggregate([
        { $match: { date: { $gte: startMonth } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Bill.aggregate([
        { $match: { date: { $gte: startYear } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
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
    const days = parseInt(req.query.days, 10) || 30;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - (days - 1));

    // Aggregate totals grouped by YYYY-MM-DD
    const agg = await Bill.aggregate([
      { $match: { date: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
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
      result.push({ date: ymd, income: map[ymd] || 0 });
    }

    res.json(result);
  } catch (err) {
    console.error("dashboard getDaily error", err);
    res.status(500).json({ message: err.message });
  }
};
