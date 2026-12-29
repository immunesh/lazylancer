const pdfParse = require("pdf-parse");
const HttpError = require("../utils/httpError");

const MAX_PAGES = 30;
const MAX_TEXT_LENGTH = 200000;

const parsePDF = async (buffer) => {
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new HttpError(415, "Only PDF files are allowed");
  }
  try {
    // Copied because pdf-parse misreads small Buffers, which share memory.
    const data = await pdfParse(new Uint8Array(buffer), { max: MAX_PAGES });
    return data.text.slice(0, MAX_TEXT_LENGTH);
  } catch {
    throw new HttpError(422, "That PDF could not be read");
  }
};

module.exports = parsePDF;
