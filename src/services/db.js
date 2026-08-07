const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', '..', 'data', 'bot.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS guild_config (
    guild_id TEXT NOT NULL,
    feature TEXT NOT NULL,
    channel_id TEXT,
    role_id TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    opciones_json TEXT,
    PRIMARY KEY (guild_id, feature)
  );

  CREATE TABLE IF NOT EXISTS posted_items (
    guild_id TEXT NOT NULL,
    feature TEXT NOT NULL,
    item_id TEXT NOT NULL,
    posted_at INTEGER NOT NULL,
    PRIMARY KEY (guild_id, feature, item_id)
  );

  CREATE TABLE IF NOT EXISTS watchlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    game_id TEXT NOT NULL,
    game_title TEXT NOT NULL,
    target_price REAL NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

module.exports = db;
