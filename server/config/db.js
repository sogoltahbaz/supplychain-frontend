const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database(path.join(__dirname, "../requests.db"));

db.serialize(() => {
  db.run("PRAGMA foreign_keys=off;", (err) => {
    if (err) {
      console.error('Error turning off foreign keys:', err.message);
    }
  });

  db.run("ALTER TABLE messages ADD COLUMN adminReplyText TEXT;", (err) => {
    if (err) {
      console.error('Error adding column adminReplyText:', err.message);
    } else {
      console.log('Column "adminReplyText" added successfully.');
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      walletAddress TEXT NOT NULL,
      requestType TEXT NOT NULL,
      targetRole TEXT,
      subject TEXT,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      parentId INTEGER,
      productId INTEGER,
      senderRole TEXT NOT NULL,
      receiverRole TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      adminList TEXT,
      adminReplyText TEXT,  -- اضافه کردن ستون adminReplyText
      FOREIGN KEY (parentId) REFERENCES messages(id)
    );
  `, (err) => {
    if (err) {
      console.error('Error creating messages table:', err.message);
      return;
    }
    console.log('Table "messages" created or already exists.');
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER,
      walletAddress TEXT NOT NULL,
      comment TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `, (err) => {
    if (err) {
      console.error('Error creating feedbacks table:', err.message);
      return;
    }
    console.log('Table "feedbacks" created or already exists.');
  });

  db.run("PRAGMA foreign_keys=on;", (err) => {
    if (err) {
      console.error('Error turning on foreign keys:', err.message);
    }
  });
});

module.exports = db;
