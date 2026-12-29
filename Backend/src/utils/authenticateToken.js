const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/user.model");

// Returns the user a token belongs to, or null. Shared by HTTP and sockets.
const authenticateToken = async (token) => {
  if (typeof token !== "string" || !token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }

  const user = await User.findById(decoded.id);
  if (!user) return null;
  if ((decoded.tv || 0) !== (user.tokenVersion || 0)) return null;
  return user;
};

module.exports = authenticateToken;
