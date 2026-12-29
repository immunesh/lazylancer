const User = require("../models/user.model");
const Portfolio = require("../models/portfolio.model");

exports.getProfile = async (req, res) => {
  const portfolio = await Portfolio.findOne({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .select("-extractedText");

  res.json({ user: req.user, portfolio });
};

// The people a user can message. Email addresses stay private.
exports.getAllUsers = async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id } })
    .select("name avatar isOnline lastSeen")
    .sort({ name: 1 })
    .limit(200);

  res.json(users);
};
