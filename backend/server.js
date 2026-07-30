require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const connectDB = require("./config/db");
const activityRoutes = require("./routes/activityRoutes");
const screenshotRoutes = require("./routes/screenshotRoutes");
const statsRoutes = require("./routes/statsRoutes");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "10mb" })); // large limit to accommodate base64 screenshots
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// ---------------------------------------------------------------------------
// Static dashboard (served at http://localhost:5000)
// ---------------------------------------------------------------------------
app.use(express.static(path.join(__dirname, "..", "dashboard")));

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------
app.use("/api", activityRoutes);
app.use("/api", screenshotRoutes);
app.use("/api", statsRoutes);

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Visual AI Agent API is running" });
});

// Fallback to dashboard index for any non-API GET route (simple SPA-style routing)
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(__dirname, "..", "dashboard", "index.html"));
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------
app.use(notFound);
app.use(errorHandler);

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------
async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Visual AI Agent API running on http://localhost:${PORT}`);
    console.log(`Dashboard available at http://localhost:${PORT}`);
  });
}

start();

module.exports = app;
