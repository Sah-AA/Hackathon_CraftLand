const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, 
  limit: 5, 
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      message: "Too many  attempts. Try again later.",
      retryAfter: Math.round(options.windowMs / 1000 / 60) + " minutes",
    });
  },
  skipSuccessfulRequests: false, 
});
const loggedLimiter = (req, res, next) => {
  loginLimiter(req, res, next);
};
module.exports = loggedLimiter;
