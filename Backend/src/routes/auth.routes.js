const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rateLimit.middleware");

router.post("/signup", authLimiter, authController.signup);
router.post("/login", authLimiter, authController.login);
router.post("/logout-all", authMiddleware, authController.logoutAll);

router.get("/google", authController.googleStart);
router.get("/google/callback", authController.googleCallback);
router.post("/google/exchange", authLimiter, authController.googleExchange);

module.exports = router;
