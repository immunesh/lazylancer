const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");
const bidController = require("../controllers/bid.controller");

router.use(authMiddleware);

router.get("/", bidController.listBids);
router.post("/", bidController.createBid);
router.post("/proposal", bidController.draftProposal);
router.patch("/:id", bidController.updateBid);
router.delete("/:id", bidController.deleteBid);

module.exports = router;
