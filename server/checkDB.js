const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "requests.db"); 
const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    return console.error("❌ خطا در باز کردن دیتابیس:", err.message);
  }
  console.log("✅ دیتابیس باز شد:", dbPath);
});

db.all("SELECT * FROM messages", (err, rows) => {
  if (err) {
    return console.error("❌ خطا در خواندن جدول:", err.message);
  }
  console.log("📌 پیام‌های ذخیره شده:");
  console.log(JSON.stringify(rows, null, 2));
});