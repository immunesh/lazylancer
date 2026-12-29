const mongoose = require("mongoose");

const PRIVATE_FIELDS = ["password", "tokenVersion", "googleId", "__v"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: { type: String, required: true, unique: true },

    // Never loaded unless a query asks for it with .select("+password").
    // Google accounts have no password.
    password: {
      type: String,
      select: false,
      required() {
        return this.provider === "local";
      },
    },

    provider: { type: String, enum: ["local", "google"], default: "local" },

    googleId: { type: String, index: { unique: true, sparse: true } },

    tokenVersion: { type: Number, default: 0 },

    avatar: { type: String, default: "" },

    phone: { type: String, default: "" },

    bio: { type: String, default: "" },

    isOnline: { type: Boolean, default: false },

    lastSeen: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        PRIVATE_FIELDS.forEach((field) => delete ret[field]);
        return ret;
      },
    },
  }
);

module.exports = mongoose.model("User", userSchema);
