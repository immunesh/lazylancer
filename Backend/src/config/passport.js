const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

const env = require("./env");
const resolveGoogleUser = require("../services/googleAccount.service");
const { stateStore } = require("../services/oauthHandoff.service");

// Google login is optional: without credentials the rest of the API still runs.
if (env.googleEnabled) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.google.clientId,
        clientSecret: env.google.clientSecret,
        callbackURL: `${env.serverUrl}/api/auth/google/callback`,
        store: stateStore,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          done(null, await resolveGoogleUser(profile));
        } catch (error) {
          done(error);
        }
      }
    )
  );
}

module.exports = passport;
