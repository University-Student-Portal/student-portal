// Saves each event before sending it, and retries until the Notification service accepts it
const crypto = require('crypto');
const { deliver } = require('./lib');
module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY, event TEXT)');
  const flush = async () => {
    for (const row of db.prepare('SELECT * FROM outbox LIMIT 20').all()) {
      if (!await deliver(JSON.parse(row.event))) break;
      db.prepare('DELETE FROM outbox WHERE id=?').run(row.id);
    }
  };
  setInterval(() => flush().catch(console.error), 5000).unref();
  return (type, to, message) => {
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO outbox VALUES(?,?)').run(id, JSON.stringify({ id, type, to, message }));
    return flush();
  };
};
