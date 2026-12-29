const User = require("../models/user.model");
const HttpError = require("../utils/httpError");
const { disconnectUser } = require("../realtime/hub");

// Finds or creates the user for a Google profile.
const resolveGoogleUser = async (profile) => {
  const primary = profile.emails?.[0];
  const email = primary?.value?.toLowerCase();
  const verified = primary?.verified === true || profile._json?.email_verified === true;
  const avatar = profile.photos?.[0]?.value || "";

  const known = await User.findOne({ googleId: profile.id });
  if (known) return known;

  if (!email || !verified) throw new HttpError(403, "Google email is not verified");

  const existing =
    (await User.findOne({ email })) || (await User.findOne({ email: primary.value }));

  if (!existing) {
    return User.create({
      name: profile.displayName || email,
      email,
      provider: "google",
      googleId: profile.id,
      avatar,
    });
  }

  if (existing.googleId) {
    throw new HttpError(409, "This email belongs to another Google account");
  }

  // Password sign-ups never prove that they own their email address, so someone
  // else may have registered this one. Google has proved it: the account goes to
  // the Google user, and the old password and sessions stop working.
  existing.provider = "google";
  existing.googleId = profile.id;
  existing.password = undefined;
  existing.tokenVersion = (existing.tokenVersion || 0) + 1;
  existing.avatar = existing.avatar || avatar;
  await existing.save();
  disconnectUser(existing._id);
  return existing;
};

module.exports = resolveGoogleUser;
