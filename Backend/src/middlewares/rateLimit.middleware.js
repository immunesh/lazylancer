const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const env = require("../config/env");

const WINDOW_MS = 15 * 60 * 1000;

const createLimiter = (limit, keyGenerator) =>
  rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator,
    message: { message: "Too many attempts. Please try again later." },
  });

const byIp = (req) => ipKeyGenerator(req.ip);
const byUser = (req) => String(req.user._id);

exports.authLimiter = createLimiter(env.authRateLimit, byIp);
// Both must run after the auth middleware.
exports.passwordLimiter = createLimiter(env.authRateLimit, byUser);
exports.uploadLimiter = createLimiter(env.uploadRateLimit, byUser);
