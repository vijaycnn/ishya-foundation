const { rateLimit } = require("express-rate-limit");

const publicApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes

  limit: 300, // Example: 300 requests per IP per window

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const strictApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 30, // Example: 30 requests per IP per window

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

module.exports = {
  publicApiLimiter,
  strictApiLimiter,
};