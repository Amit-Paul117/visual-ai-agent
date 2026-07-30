const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, "URL is required"],
      trim: true
    },
    title: {
      type: String,
      trim: true,
      default: "Untitled"
    },
    category: {
      type: String,
      enum: [
        "Coding",
        "Learning",
        "Shopping",
        "Entertainment",
        "Communication",
        "Professional",
        "Other"
      ],
      default: "Other"
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.4
    },
    eventType: {
      type: String,
      enum: ["url_change", "tab_switch", "window_focus", "monitoring_started"],
      default: "url_change"
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

activitySchema.index({ timestamp: -1 });
activitySchema.index({ category: 1 });

module.exports = mongoose.model("Activity", activitySchema);
