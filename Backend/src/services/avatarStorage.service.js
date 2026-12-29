const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");
const HttpError = require("../utils/httpError");
const env = require("../config/env");

const AVATAR_DIR = path.join(__dirname, "..", "..", "uploads", "avatars");
const PUBLIC_PATH = "/uploads/avatars";

// The extension comes from the file's content, not from what the client claims.
const detectExtension = (buffer) => {
  const hex = buffer.subarray(0, 8).toString("hex");
  const ascii = buffer.subarray(0, 12).toString("latin1");
  if (hex === "89504e470d0a1a0a") return "png";
  if (hex.startsWith("ffd8ff")) return "jpg";
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) return "gif";
  if (ascii.startsWith("RIFF") && ascii.slice(8) === "WEBP") return "webp";
  return null;
};

const saveAvatar = async (buffer) => {
  const extension = detectExtension(buffer);
  if (!extension) throw new HttpError(415, "Only PNG, JPEG, WebP or GIF images are allowed");

  const fileName = `${randomUUID()}.${extension}`;
  await fs.mkdir(AVATAR_DIR, { recursive: true });
  await fs.writeFile(path.join(AVATAR_DIR, fileName), buffer);
  return `${env.serverUrl}${PUBLIC_PATH}/${fileName}`;
};

// Removes a replaced avatar. Google pictures and other URLs are left alone.
const removeAvatar = async (url) => {
  const prefix = `${env.serverUrl}${PUBLIC_PATH}/`;
  if (!url || !url.startsWith(prefix)) return;
  const fileName = path.basename(url.slice(prefix.length));
  await fs.rm(path.join(AVATAR_DIR, fileName), { force: true });
};

module.exports = { AVATAR_DIR, PUBLIC_PATH, saveAvatar, removeAvatar };
