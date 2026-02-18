const express = require("express");
const router = express.Router();
const controller = require("../controllers/adminMessageController");

router.post("/", controller.createMessage); 
router.get("/", controller.getMessagesForAdmin); 
router.patch("/:id", controller.updateMessageStatus);

module.exports = router;
