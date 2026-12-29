const express = require("express");
const router = express.Router();

const {
  updateProfile,
  uploadAvatar,
  changePassword,
} = require("../controllers/profile.controller");

const authMiddleware = require("../middlewares/auth.middleware");
const { avatarUpload } = require("../middlewares/upload.middleware");
const { passwordLimiter, uploadLimiter } = require("../middlewares/rateLimit.middleware");

router.use(authMiddleware);

router.put("/update", updateProfile);
router.post("/avatar", uploadLimiter, avatarUpload.single("avatar"), uploadAvatar);
router.put("/change-password", passwordLimiter, changePassword);

module.exports = router;
