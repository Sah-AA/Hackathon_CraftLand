const express = require("express");
const HealthRouter = express.Router();
// ─── HEALTH CHECK ENDPOINT ───
HealthRouter.get("/health-check", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() , version: "2.0.0"});
});

module.exports = HealthRouter;