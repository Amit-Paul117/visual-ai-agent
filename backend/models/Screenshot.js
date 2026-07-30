const mongoose = require("mongoose");

const screenshotSchema = new mongoose.Schema(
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
    imageData: {
      type: String, // base64 data URL (jpeg)
      required: [true, "Image data is required"]
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

screenshotSchema.index({ timestamp: -1 });

module.exports = mongoose.model("Screenshot", screenshotSchema);
