const db = require("../config/db"); 

const Message = {
create: (data, callback) => {
  const { walletAddress, requestType, targetRole, subject, message, adminList, productId, adminReplyText } = data;

  const adminListString = Array.isArray(adminList) ? adminList.join(",") : adminList;

db.run(
  `INSERT INTO messages (walletAddress, requestType, targetRole, subject, message, adminList, productId, adminReplyText)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  [walletAddress, requestType, targetRole || null, subject || null, message, adminListString, productId || null, adminReplyText || null], 
  function (err) {
    if (err) {
      console.error("Error inserting message:", err);
      return callback(err); 
    }
    callback(null, this.lastID); 
  }
);
},

getMessagesForAdmin: (adminAddress, senderRole, receiverRole, callback) => {
    if (!adminAddress || !senderRole || !receiverRole) {
      return callback(new Error("تمامی پارامترها (adminAddress, senderRole, receiverRole) الزامی هستند"));
    }

db.all(
  `SELECT * FROM messages WHERE adminList LIKE ?`,
  [`%${adminAddress}%`], 
  (err, rows) => {
    if (err) {
      console.error("Error fetching messages:", err); 
      return callback(err); 
    }
    callback(null, rows); 
  }
);
},

updateMessageStatus: (id, status, adminReplyText, callback) => {
  if (!["pending", "approved", "rejected"].includes(status)) {
    return callback(new Error("وضعیت پیام معتبر نیست"));
  }

  db.run(
    `UPDATE messages SET status = ?, adminReplyText = ? WHERE id = ?`,
    [status, adminReplyText, id],
    function (err) {
      if (err) {
        console.error("Error updating message status:", err); 
        return callback(err); 
      }
      callback(null, this.changes);
    }
  );
},
};

module.exports = Message;
