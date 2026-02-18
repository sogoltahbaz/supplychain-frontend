const db = require("../config/db");

exports.create = (data, callback) => {
  const { walletAddress, requestType, targetRole, subject, message, productId } = data;
  db.run(
    `INSERT INTO messages (walletAddress, requestType, targetRole, subject, message, productId)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [walletAddress, requestType, targetRole || null, subject || null, message, productId || null],
    function (err) {
      if (err) return callback(err);
      callback(null, this.lastID);
    }
  );
};

exports.findAll = (filters, callback) => {
  const { status, productId } = filters || {};
  let sql = `SELECT * FROM messages`;
  const params = [];
  const where = [];
  if (status) { where.push(`status = ?`); params.push(status); }
  if (productId) { where.push(`productId = ?`); params.push(productId); }
  if (where.length) sql += ` WHERE ` + where.join(" AND ");
  sql += ` ORDER BY createdAt DESC`;
  db.all(sql, params, (err, rows) => {
    if (err) return callback(err);
    callback(null, rows);
  });
};

exports.findById = (id, callback) => {
  db.get(`SELECT * FROM messages WHERE id = ?`, [id], (err, row) => {
    if (err) return callback(err);
    callback(null, row);
  });
};

exports.updateStatus = (id, status, callback) => {
  db.run(`UPDATE messages SET status = ? WHERE id = ?`, [status, id], function (err) {
    if (err) return callback(err);
    callback(null, this.changes);
  });
};

exports.addAdminReply = (walletAddress, message, parentId, productId, callback) => {
  db.run(
    `INSERT INTO messages (walletAddress, requestType, message, status, parentId, productId)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [walletAddress, "admin_reply", message, "read", parentId, productId || null],
    function (err) {
      if (err) return callback(err);
      callback(null, this.lastID);
    }
  );
};
