const express = require("express");
const { createScreenshot, getScreenshots } = require("../controllers/screenshotController");

const router = express.Router();

router.post("/screenshot", createScreenshot);
router.get("/screenshots", getScreenshots);

module.exports = router;
