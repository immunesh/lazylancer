require("dotenv").config({ quiet: true });

const trimSlash = (url) => url.replace(/\/+$/, "");

const port = Number(process.env.PORT) || 5000;

const env = {
  port,
  isProduction: process.env.NODE_ENV === "production",
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: trimSlash(process.env.CLIENT_URL || "http://localhost:5173"),
  serverUrl: trimSlash(process.env.SERVER_URL || `http://localhost:${port}`),
  // Number of reverse proxies in front of the API (0 = none).
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  uploadRateLimit: Number(process.env.UPLOAD_RATE_LIMIT) || 15,
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  },
};

env.googleEnabled = Boolean(env.google.clientId && env.google.clientSecret);

env.assertRequired = () => {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. See .env.example.`
    );
  }
  if (env.isProduction && env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production.");
  }
};

module.exports = env;
