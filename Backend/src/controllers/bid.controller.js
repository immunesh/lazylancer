const Bid = require("../models/bid.model");
const { BID_STATUSES } = require("../models/bid.model");
const Portfolio = require("../models/portfolio.model");
const HttpError = require("../utils/httpError");
const { requireString, optionalString, requireObjectId } = require("../utils/validate");
const generateProposal = require("../services/proposalGenerator.service");

const MAX_AMOUNT = 10000000;

const parseUrl = (value) => {
  const text = optionalString(value, "Job link", { max: 2000 });
  if (!text) return "";
  // The link is shown as an anchor, so javascript: and similar are refused.
  if (!URL.canParse(text) || !["http:", "https:"].includes(new URL(text).protocol)) {
    throw new HttpError(400, "Job link must start with http:// or https://");
  }
  return text;
};

const parseNumber = (value, label, max) => {
  if (value === undefined || value === null || value === "") return null;
  const number = typeof value === "object" ? NaN : Number(value);
  if (!Number.isFinite(number) || number < 0 || number > max) {
    throw new HttpError(400, `${label} must be a number from 0 to ${max}`);
  }
  return number;
};

const parsers = {
  title: (value) => requireString(value, "Title", { max: 200 }),
  platform: (value) => optionalString(value, "Platform", { max: 100 }),
  url: parseUrl,
  amount: (value) => parseNumber(value, "Amount", MAX_AMOUNT),
  status: (value) => {
    if (!BID_STATUSES.includes(value)) throw new HttpError(400, "Invalid status");
    return value;
  },
  proposal: (value) => optionalString(value, "Proposal", { max: 10000 }),
  matchScore: (value) => parseNumber(value, "Match score", 100),
};

const parseFields = (body = {}) =>
  Object.fromEntries(
    Object.keys(parsers)
      .filter((field) => body[field] !== undefined)
      .map((field) => [field, parsers[field](body[field])])
  );

const summarise = (bids) => {
  const counts = Object.fromEntries(BID_STATUSES.map((status) => [status, 0]));
  bids.forEach((bid) => (counts[bid.status] += 1));
  const decided = counts.won + counts.lost;
  return {
    total: bids.length,
    counts,
    winRate: decided ? Math.round((counts.won / decided) * 100) : null,
  };
};

exports.listBids = async (req, res) => {
  const bids = await Bid.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ bids, stats: summarise(bids) });
};

exports.createBid = async (req, res) => {
  const fields = parseFields({ ...req.body, title: req.body?.title ?? "" });
  res.status(201).json(await Bid.create({ ...fields, userId: req.user._id }));
};

exports.updateBid = async (req, res) => {
  const bid = await Bid.findOneAndUpdate(
    { _id: requireObjectId(req.params.id, "bid ID"), userId: req.user._id },
    { $set: parseFields(req.body) },
    { returnDocument: "after" }
  );
  if (!bid) throw new HttpError(404, "Bid not found");
  res.json(bid);
};

exports.deleteBid = async (req, res) => {
  const { deletedCount } = await Bid.deleteOne({
    _id: requireObjectId(req.params.id, "bid ID"),
    userId: req.user._id,
  });
  if (!deletedCount) throw new HttpError(404, "Bid not found");
  res.json({ message: "Bid deleted" });
};

exports.draftProposal = async (req, res) => {
  const jobTitle = requireString(req.body?.jobTitle, "Job title", { max: 200 });
  const jobDescription = requireString(req.body?.jobDescription, "Job description", {
    max: 20000,
  });
  const clientName = optionalString(req.body?.clientName, "Client name", { max: 100 });

  const portfolio = await Portfolio.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
  if (!portfolio) {
    throw new HttpError(409, "Add your resume or portfolio on the Dashboard first");
  }

  res.json(
    generateProposal({ name: req.user.name, jobTitle, jobDescription, clientName, portfolio })
  );
};
