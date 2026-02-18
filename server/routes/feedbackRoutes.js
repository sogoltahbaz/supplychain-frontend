const express = require("express");
const router = express.Router();
const { saveFeedback, getFeedbacks } = require("../controllers/feedbackController");

router.post("/", saveFeedback); 
router.get("/:productId", getFeedbacks); 

module.exports = router;
