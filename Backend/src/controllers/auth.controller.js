const bcrypt = require("bcryptjs");

const env = require("../config/env");
const passport = require("../config/passport");
const User = require("../models/user.model");
const HttpError = require("../utils/httpError");
const generateToken = require("../utils/generateToken");
const { requireString, requireEmail, requireNewPassword } = require("../utils/validate");
const { createCode, redeemCode, isValidNonce } = require("../services/oauthHandoff.service");
const { disconnectUser } = require("../realtime/hub");

const BCRYPT_ROUNDS = 10;
// Compared against when the email is unknown, so both cases take equally long.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", BCRYPT_ROUNDS);

exports.signup = async (req, res) => {
  const body = req.body || {};
  const name = requireString(body.name, "Name", { max: 100 });
  const email = requireEmail(body.email);
  const password = requireNewPassword(body.password);

  if (await User.exists({ email })) throw new HttpError(409, "User already exists");

  let user;
  try {
    user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, BCRYPT_ROUNDS),
    });
  } catch (error) {
    // Two sign-ups at the same moment: the unique index stops the second.
    if (error.code === 11000) throw new HttpError(409, "User already exists");
    throw error;
  }

  res.status(201).json({ message: "Signup successful", user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Email and password are required");
  }

  // Accounts created before emails were lower-cased still match exactly.
  const typed = email.trim();
  const user =
    (await User.findOne({ email: typed }).select("+password")) ||
    (await User.findOne({ email: typed.toLowerCase() }).select("+password"));

  const isMatch = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user?.password || !isMatch) throw new HttpError(400, "Invalid email or password");

  res.json({ message: "Login successful", token: generateToken(user), user });
};

// Signs the user out on every device, including this one.
exports.logoutAll = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  disconnectUser(req.user._id);
  res.json({ message: "Logged out on all devices" });
};

const redirectToLogin = (res, error) =>
  res.redirect(`${env.clientUrl}/login?error=${encodeURIComponent(error)}`);

exports.googleStart = (req, res, next) => {
  if (!env.googleEnabled) return redirectToLogin(res, "google_unavailable");
  if (!isValidNonce(req.query.nonce)) return redirectToLogin(res, "google_failed");

  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    // Must be an object: passport-oauth2 skips the state store for a string.
    state: { nonce: req.query.nonce },
  })(req, res, next);
};

exports.googleCallback = (req, res, next) => {
  if (!env.googleEnabled) return redirectToLogin(res, "google_unavailable");

  passport.authenticate("google", { session: false }, (error, user, info) => {
    if (error || !user) {
      if (error) console.error("Google login failed:", error.message);
      return redirectToLogin(res, "google_failed");
    }
    const code = createCode(user._id, info.state);
    res.redirect(`${env.clientUrl}/oauth-success?code=${code}`);
  })(req, res, next);
};

exports.googleExchange = async (req, res) => {
  const { code, nonce } = req.body || {};
  const userId =
    typeof code === "string" && isValidNonce(nonce) ? redeemCode(code, nonce) : null;
  const user = userId && (await User.findById(userId));
  if (!user) throw new HttpError(400, "Google login expired. Please try again.");

  res.json({ message: "Login successful", token: generateToken(user), user });
};
