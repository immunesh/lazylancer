const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");
const { resumeUpload } = require("../middlewares/upload.middleware");
const { uploadLimiter } = require("../middlewares/rateLimit.middleware");
const portfolioController = require("../controllers/portfolio.controller");

router.use(authMiddleware);

router.post(
  "/upload",
  uploadLimiter,
  resumeUpload.single("portfolio"),
  portfolioController.uploadPortfolio
);
router.get("/my", portfolioController.getMyPortfolio);

module.exports = router;
