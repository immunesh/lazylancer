const bcrypt = require("bcryptjs");

const User = require("../models/user.model");
const HttpError = require("../utils/httpError");
const generateToken = require("../utils/generateToken");
const {
  requireString,
  optionalString,
  requireEmail,
  requireNewPassword,
} = require("../utils/validate");
const { saveAvatar, removeAvatar } = require("../services/avatarStorage.service");
const { disconnectUser } = require("../realtime/hub");

// Only the fields that are sent are changed.
exports.updateProfile = async (req, res) => {
  const { name, email, phone, bio } = req.body || {};
  const user = req.user;

  if (name !== undefined) user.name = requireString(name, "Name", { max: 100 });
  if (phone !== undefined) user.phone = optionalString(phone, "Phone", { max: 30 });
  if (bio !== undefined) user.bio = optionalString(bio, "Bio", { max: 1000 });

  if (email !== undefined) {
    const newEmail = requireEmail(email);
    if (newEmail !== user.email.toLowerCase()) {
      if (user.provider === "google") {
        throw new HttpError(400, "Google users cannot change their email");
      }
      if (await User.exists({ email: newEmail })) {
        throw new HttpError(409, "That email is already in use");
      }
      user.email = newEmail;
    }
  }

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, "That email is already in use");
    throw error;
  }

  res.json({ message: "Profile updated", user });
};

exports.uploadAvatar = async (req, res) => {
  if (!req.file) throw new HttpError(400, "Choose an image to upload");

  const previous = req.user.avatar;
  req.user.avatar = await saveAvatar(req.file.buffer);
  await req.user.save();
  await removeAvatar(previous);

  res.json({ message: "Avatar updated", user: req.user });
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};

  if (req.user.provider === "google") {
    throw new HttpError(400, "Google users cannot change password");
  }
  if (typeof currentPassword !== "string") {
    throw new HttpError(400, "Current password is required");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Current password is incorrect");
  }

  requireNewPassword(newPassword, "New password");
  if (newPassword !== confirmPassword) throw new HttpError(400, "Passwords do not match");
  if (currentPassword === newPassword) {
    throw new HttpError(400, "New password must be different");
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  disconnectUser(user._id);

  // Every other session has just ended; this one continues with a new token.
  res.json({ message: "Password updated successfully", token: generateToken(user) });
};
