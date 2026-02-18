const Message = require("../models/adminMessageModel");

exports.createMessage = (req, res) => {
  const { walletAddress, requestType, targetRole, subject, message, adminList, productId } = req.body;

  console.log('Received data in createMessage:', JSON.stringify(req.body, null, 2));

  if (!walletAddress || !requestType || !message || !adminList) {
    return res.status(400).json({ error: "walletAddress, requestType, message, and adminList are required" });
  }

  Message.create({ walletAddress, requestType, targetRole, subject, message, adminList, productId }, (err, id) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id });
  });
};

exports.getMessagesForAdmin = (req, res) => {
  const { senderRole, receiverRole, adminAddress } = req.query;
  console.log('Received request with params:', senderRole, receiverRole, adminAddress);

  if (!adminAddress) {
    return res.status(400).json({ error: "adminAddress is required" });
  }
  if (!senderRole) {
    return res.status(400).json({ error: "senderRole is required" });
  }
  if (!receiverRole) {
    return res.status(400).json({ error: "receiverRole is required" });
  }

  Message.getMessagesForAdmin(adminAddress, senderRole, receiverRole, (err, messages) => {
    if (err) {
      console.error("Error fetching messages:", err);  
      return res.status(500).json({ error: err.message });
    }

    console.log('Fetched messages for admin:', JSON.stringify(messages, null, 2)); 

    res.json(messages);  
  });
};

exports.updateMessageStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  console.log('Received data in updateMessageStatus:', { id, status });

  if (!["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  Message.updateMessageStatus(id, status, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result === 0) return res.status(404).json({ error: "Message not found" });
    res.json({ success: true });
  });
};

