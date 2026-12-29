const jwt = require("jsonwebtoken");
const env = require("../config/env");

// "tv" is the user's token version. Raising it on the user record revokes every
// token issued before.
const generateToken = (user) =>
  jwt.sign({ id: user._id, tv: user.tokenVersion || 0 }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: "7d",
  });

module.exports = generateToken;
