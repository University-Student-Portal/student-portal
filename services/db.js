// One SQLite database per service (database-per-service pattern)
const { DatabaseSync } = require('node:sqlite');
module.exports = schema => {
  const db = new DatabaseSync(process.env.DB || `/data/${process.env.SERVICE}.db`);
  db.exec(schema);
  return db;
};
