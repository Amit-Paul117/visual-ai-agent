const Screenshot = require("../models/Screenshot");
const { classifyPage } = require("../utils/classifier");
const { asyncHandler } = require("../middleware/errorHandler");

// @desc    Store a captured screenshot
// @route   POST /api/screenshot
const createScreenshot = asyncHandler(async (req, res) => {
  const { url, title, category, imageData, timestamp } = req.body;

  if (!url || !imageData) {
    res.status(400);
    throw new Error("url and imageData are required to store a screenshot");
  }

  const resolvedCategory = category || classifyPage(url, title).category;

  const screenshot = await Screenshot.create({
    url,
    title: title || "Untitled",
    category: resolvedCategory,
    imageData,
    timestamp: timestamp ? new Date(timestamp) : new Date()
  });

  // Don't echo the full base64 payload back in the response for a snappier UI
  const { imageData: _omit, ...rest } = screenshot.toObject();

  res.status(201).json({ success: true, data: rest });
});

// @desc    List screenshots (most recent first)
// @route   GET /api/screenshots
const getScreenshots = asyncHandler(async (req, res) => {
  const { limit = 24, page = 1 } = req.query;

  const limitNum = Math.min(Number(limit) || 24, 100);
  const pageNum = Math.max(Number(page) || 1, 1);

  const [screenshots, total] = await Promise.all([
    Screenshot.find()
      .sort({ timestamp: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Screenshot.countDocuments()
  ]);

  res.json({
    success: true,
    count: screenshots.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    data: screenshots
  });
});

module.exports = { createScreenshot, getScreenshots };
