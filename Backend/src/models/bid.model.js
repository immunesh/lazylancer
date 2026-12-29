const mongoose = require("mongoose");

const BID_STATUSES = ["draft", "sent", "interview", "won", "lost"];

const bidSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    platform: { type: String, default: "" },
    url: { type: String, default: "" },
    amount: { type: Number, default: null },
    status: { type: String, enum: BID_STATUSES, default: "draft" },
    proposal: { type: String, default: "" },
    matchScore: { type: Number, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bid", bidSchema);
module.exports.BID_STATUSES = BID_STATUSES;
