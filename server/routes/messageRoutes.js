const express = require("express");
const router = express.Router();
const controller = require("../controllers/messageController");

router.post("/", controller.createMessage);
router.get("/", controller.getMessages);
router.patch("/:id", controller.updateMessageStatus);

module.exports = router;
