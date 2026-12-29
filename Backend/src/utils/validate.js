const HttpError = require("./httpError");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID = /^[a-f\d]{24}$/i;

// Request bodies can hold objects such as {"$ne": null}. Everything that reaches
// a database query goes through these helpers, so only plain strings get there.
const requireString = (value, label, { min = 1, max = 200 } = {}) => {
  if (typeof value !== "string") throw new HttpError(400, `${label} is required`);
  const text = value.trim();
  if (text.length < min) {
    throw new HttpError(
      400,
      min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`
    );
  }
  if (text.length > max) {
    throw new HttpError(400, `${label} must be at most ${max} characters`);
  }
  return text;
};

const optionalString = (value, label, { max = 200 } = {}) => {
  if (value === undefined || value === null || value === "") return "";
  return requireString(value, label, { min: 0, max });
};

const requireEmail = (value) => {
  const email = requireString(value, "Email", { max: 254 }).toLowerCase();
  if (!EMAIL.test(email)) throw new HttpError(400, "Enter a valid email address");
  return email;
};

// Passwords are never trimmed. bcrypt ignores everything after 72 bytes.
const requireNewPassword = (value, label = "Password") => {
  if (typeof value !== "string" || value.length < 8) {
    throw new HttpError(400, `${label} must be at least 8 characters`);
  }
  if (Buffer.byteLength(value) > 72) {
    throw new HttpError(400, `${label} must be at most 72 bytes`);
  }
  return value;
};

const isObjectId = (value) => typeof value === "string" && OBJECT_ID.test(value);

const requireObjectId = (value, label) => {
  if (!isObjectId(value)) throw new HttpError(400, `Invalid ${label}`);
  return value;
};

module.exports = {
  requireString,
  optionalString,
  requireEmail,
  requireNewPassword,
  requireObjectId,
  isObjectId,
};
