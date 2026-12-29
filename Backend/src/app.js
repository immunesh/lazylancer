const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const env = require("./config/env");
const passport = require("./config/passport");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const portfolioRoutes = require("./routes/portfolio.routes");
const profileRoutes = require("./routes/profile.routes");
const messageRoutes = require("./routes/message.routes");
const bidRoutes = require("./routes/bid.routes");
const { AVATAR_DIR, PUBLIC_PATH } = require("./services/avatarStorage.service");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.set("trust proxy", env.trustProxy);

app.use(cors({ origin: env.clientUrl }));
app.use(helmet());
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));
app.use(express.json());
app.use(passport.initialize());

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/bids", bidRoutes);

// Only avatars are public. The frontend runs on another origin, so these images
// (and nothing else) opt out of the same-origin resource policy.
app.use(
  PUBLIC_PATH,
  helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
  express.static(AVATAR_DIR, { index: false })
);

app.get("/", (req, res) => {
  res.json({ message: "LazyLancer Backend Running" });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
