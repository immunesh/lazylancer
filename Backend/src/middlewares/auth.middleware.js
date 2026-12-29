const authenticateToken = require("../utils/authenticateToken");

const authMiddleware = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "No token provided" });
  }

  const user = await authenticateToken(token);
  if (!user) return res.status(401).json({ message: "Unauthorized" });

  req.user = user;
  next();
};

module.exports = authMiddleware;
