const rateLimit = require("express-rate-limit");

const cartLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // max 20 cart requests per minute per IP
  message: "Too many cart actions. Please slow down."
});

module.exports = cartLimiter;