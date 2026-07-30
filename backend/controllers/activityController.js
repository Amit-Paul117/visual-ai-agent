const Activity = require("../models/Activity");
const { classifyPage } = require("../utils/classifier");
const { asyncHandler } = require("../middleware/errorHandler");

// @desc    Record a new browser activity event
// @route   POST /api/activity
const createActivity = asyncHandler(async (req, res) => {
  const { url, title, category, confidence, eventType, timestamp } = req.body;

  if (!url) {
    res.status(400);
    throw new Error("URL is required to record an activity");
  }

  // Fall back to server-side classification if the client didn't send one
  const classification =
    category && typeof confidence === "number" ? { category, confidence } : classifyPage(url, title);

  const activity = await Activity.create({
    url,
    title: title || "Untitled",
    category: classification.category,
    confidence: classification.confidence,
    eventType: eventType || "url_change",
    timestamp: timestamp ? new Date(timestamp) : new Date()
  });

  res.status(201).json({ success: true, data: activity });
});

// @desc    List activities with optional search + pagination
// @route   GET /api/activities
const getActivities = asyncHandler(async (req, res) => {
  const { search, category, limit = 50, page = 1 } = req.query;

  const query = {};

  if (category && category !== "all") {
    query.category = category;
  }

  if (search) {
    const regex = new RegExp(search, "i");
    query.$or = [{ url: regex }, { title: regex }, { category: regex }];
  }

  const limitNum = Math.min(Number(limit) || 50, 200);
  const pageNum = Math.max(Number(page) || 1, 1);

  const [activities, total] = await Promise.all([
    Activity.find(query)
      .sort({ timestamp: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Activity.countDocuments(query)
  ]);

  res.json({
    success: true,
    count: activities.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    data: activities
  });
});

module.exports = { createActivity, getActivities };
