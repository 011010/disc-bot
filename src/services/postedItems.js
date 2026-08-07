const db = require('./db');

function isPosted(guildId, feature, itemId) {
  const row = db
    .prepare('SELECT 1 FROM posted_items WHERE guild_id = ? AND feature = ? AND item_id = ?')
    .get(guildId, feature, itemId);
  return Boolean(row);
}

function markPosted(guildId, feature, itemId) {
  db.prepare(
    `INSERT OR IGNORE INTO posted_items (guild_id, feature, item_id, posted_at)
     VALUES (?, ?, ?, ?)`,
  ).run(guildId, feature, itemId, Date.now());
}

module.exports = { isPosted, markPosted };
