const Activity = require("../models/Activity");
const Screenshot = require("../models/Screenshot");
const { asyncHandler } = require("../middleware/errorHandler");

// @desc    Aggregate dashboard statistics
// @route   GET /api/stats
const getStats = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    activitiesToday,
    screenshotsToday,
    totalActivities,
    totalScreenshots,
    categoryBreakdown,
    mostVisited,
    latestActivity,
    firstActivityToday
  ] = await Promise.all([
    Activity.countDocuments({ timestamp: { $gte: startOfToday } }),
    Screenshot.countDocuments({ timestamp: { $gte: startOfToday } }),
    Activity.countDocuments(),
    Screenshot.countDocuments(),
    Activity.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    Activity.aggregate([
      { $group: { _id: "$url", count: { $sum: 1 }, title: { $first: "$title" } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]),
    Activity.findOne().sort({ timestamp: -1 }),
    Activity.findOne({ timestamp: { $gte: startOfToday } }).sort({ timestamp: 1 })
  ]);

  const categories = {
    Coding: 0,
    Learning: 0,
    Shopping: 0,
    Entertainment: 0,
    Communication: 0,
    Professional: 0,
    Other: 0
  };

  categoryBreakdown.forEach((entry) => {
    if (entry._id && categories.hasOwnProperty(entry._id)) {
      categories[entry._id] = entry.count;
    }
  });

  let sessionDurationMinutes = 0;
  if (firstActivityToday && latestActivity) {
    const diffMs = new Date(latestActivity.timestamp) - new Date(firstActivityToday.timestamp);
    sessionDurationMinutes = Math.max(0, Math.round(diffMs / 60000));
  }

  const avgFrequencyPerHour =
    sessionDurationMinutes > 0
      ? Number((activitiesToday / (sessionDurationMinutes / 60)).toFixed(1))
      : activitiesToday;

  res.json({
    success: true,
    data: {
      activitiesToday,
      screenshotsToday,
      totalActivities,
      totalScreenshots,
      sessionDurationMinutes,
      avgFrequencyPerHour,
      mostVisited: mostVisited[0]
        ? { url: mostVisited[0]._id, title: mostVisited[0].title, visits: mostVisited[0].count }
        : null,
      categories,
      lastUpdated: latestActivity ? latestActivity.timestamp : null,
      currentCategory: latestActivity ? latestActivity.category : null,
      currentUrl: latestActivity ? latestActivity.url : null
    }
  });
});

module.exports = { getStats };
