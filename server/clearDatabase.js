const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database(path.join(__dirname, "requests.db"));

db.run('DELETE FROM messages;', (err) => {
  if (err) {
    console.error('Error deleting data:', err.message);
  } else {
    console.log('All data from messages table has been deleted.');
  }
});
