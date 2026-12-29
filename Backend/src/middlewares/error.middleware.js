const multer = require("multer");
const HttpError = require("../utils/httpError");

exports.notFound = (req, res) => {
  res.status(404).json({ message: "Not found" });
};

// Express identifies error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    return res
      .status(tooLarge ? 413 : 400)
      .json({ message: tooLarge ? "File is too large" : "Invalid upload" });
  }

  // Errors raised by Express itself, such as malformed JSON.
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: "Invalid request" });
  }

  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
};
