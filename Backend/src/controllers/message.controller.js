const Conversation = require("../models/conversation.model");
const Message = require("../models/message.model");
const User = require("../models/user.model");
const HttpError = require("../utils/httpError");
const { requireString, requireObjectId } = require("../utils/validate");
const { emitToUser } = require("../realtime/hub");

const between = (a, b) => ({ members: { $all: [a, b], $size: 2 } });

exports.sendMessage = async (req, res) => {
  const sender = req.user._id;
  const receiver = requireObjectId(req.body?.receiver, "receiver ID");
  const text = requireString(req.body?.message, "Message", { max: 2000 });

  if (receiver === String(sender)) throw new HttpError(400, "You cannot message yourself");
  if (!(await User.exists({ _id: receiver }))) throw new HttpError(404, "User not found");

  const conversation =
    (await Conversation.findOne(between(sender, receiver))) ||
    (await Conversation.create({ members: [sender, receiver] }));

  const message = await Message.create({
    conversationId: conversation._id,
    sender,
    receiver,
    message: text,
  });

  conversation.lastMessage = text;
  await conversation.save();

  // Delivered by the server, from the stored message, so it cannot be forged.
  emitToUser(receiver, "receiveMessage", message);

  res.status(201).json(message);
};

exports.getMessages = async (req, res) => {
  const otherUser = requireObjectId(req.params.id, "user ID");

  const conversation = await Conversation.findOne(between(req.user._id, otherUser));
  if (!conversation) return res.json([]);

  res.json(await Message.find({ conversationId: conversation._id }).sort({ createdAt: 1 }));
};

exports.getConversations = async (req, res) => {
  const conversations = await Conversation.find({ members: req.user._id })
    .populate("members", "name avatar")
    .sort({ updatedAt: -1 });

  res.json(conversations);
};

exports.markSeen = async (req, res) => {
  const conversationId = requireObjectId(req.body?.conversationId, "conversation ID");
  const reader = req.user._id;

  const conversation = await Conversation.findOne({ _id: conversationId, members: reader });
  if (!conversation) throw new HttpError(404, "Conversation not found");

  const { modifiedCount } = await Message.updateMany(
    { conversationId: conversation._id, receiver: reader, seen: false },
    { seen: true }
  );

  if (modifiedCount) {
    conversation.members
      .filter((member) => !member.equals(reader))
      .forEach((sender) => emitToUser(sender, "messageSeen", { conversationId, sender }));
  }

  res.json({ success: true });
};
