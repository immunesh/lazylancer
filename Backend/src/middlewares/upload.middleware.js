const multer = require("multer");
const HttpError = require("../utils/httpError");

const MB = 1024 * 1024;

// Files stay in memory until their content has been checked, so nothing the
// client names or types ever reaches the disk directly.
const createUpload = (mimeTypes, maxSize, message) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxSize, files: 1, fields: 10, fieldSize: 10 * 1024 },
    fileFilter: (req, file, cb) => {
      if (mimeTypes.includes(file.mimetype)) return cb(null, true);
      cb(new HttpError(415, message));
    },
  });

exports.resumeUpload = createUpload(["application/pdf"], 5 * MB, "Only PDF files are allowed");

exports.avatarUpload = createUpload(
  ["image/png", "image/jpeg", "image/webp", "image/gif"],
  2 * MB,
  "Only PNG, JPEG, WebP or GIF images are allowed"
);
