const db = require('./db');

function addWatch(userId, gameId, gameTitle, targetPrice) {
  const result = db
    .prepare(
      `INSERT INTO watchlist (user_id, game_id, game_title, target_price, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(userId, gameId, gameTitle, targetPrice, Date.now());
  return result.lastInsertRowid;
}

function listWatchesByUser(userId) {
  return db
    .prepare('SELECT * FROM watchlist WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);
}

function removeWatch(id, userId) {
  const result = db.prepare('DELETE FROM watchlist WHERE id = ? AND user_id = ?').run(id, userId);
  return result.changes > 0;
}

function listAllWatches() {
  return db.prepare('SELECT * FROM watchlist').all();
}

module.exports = { addWatch, listWatchesByUser, removeWatch, listAllWatches };
