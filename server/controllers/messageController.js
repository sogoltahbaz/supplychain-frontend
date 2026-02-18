const Message = require("../models/messageModel");

exports.createMessage = (req, res) => {
  const { walletAddress, requestType, targetRole, subject, message, productId } = req.body || {};
  if (!walletAddress || !requestType || !message) {
    return res.status(400).json({ error: "walletAddress, requestType, message الزامی است" });
  }
  Message.create({ walletAddress, requestType, targetRole, subject, message, productId }, (err, id) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id });
  });
};

exports.getMessages = (req, res) => {
  const { status, productId } = req.query;
  Message.findAll({ status, productId }, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
};

exports.updateMessageStatus = (req, res) => {
  const { id } = req.params;
  const { status, adminReplyText } = req.body || {};
  if (!["pending", "read", "resolved", "approved", "rejected"].includes(status || "")) {
    return res.status(400).json({ error: "invalid status" });
  }

  Message.findById(id, (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "not found" });

    Message.updateStatus(id, status, (err2) => {
      if (err2) return res.status(500).json({ error: err2.message });

      if (status === "approved" || status === "rejected") {
        const fallback = status === "approved"
          ? "درخواست شما توسط ادمین تأیید شد ✅"
          : "درخواست شما توسط ادمین رد شد ❌";
        const msg = (adminReplyText || "").trim() || fallback;

        Message.addAdminReply(row.walletAddress, msg, id, row.productId, (err3, replyId) => {
          if (err3) return res.status(500).json({ error: err3.message });
          res.json({ success: true, replyId });
        });
      } else {
        res.json({ success: true });
      }
    });
  });
};
