const db = require("../models/feedbackModel");

exports.saveFeedback = (req, res) => {
  const { productId, userId, comment } = req.body;

  if (!productId || !userId || !comment) {
    return res.status(400).json({ error: "productId, userId, and comment are required." });
  }

  const sql = `INSERT INTO feedbacks (productId, userId, comment) VALUES (?, ?, ?)`;
  const params = [productId, userId, comment];

  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, id: this.lastID });
  });
};

exports.getFeedbacks = (req, res) => {
  const { productId } = req.params;

  const sql = `SELECT * FROM feedbacks WHERE productId = ?`;
  const params = [productId];

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
};
