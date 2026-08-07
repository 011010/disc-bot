const db = require('./db');

function setChannel(guildId, feature, channelId) {
  db.prepare(
    `INSERT INTO guild_config (guild_id, feature, channel_id)
     VALUES (?, ?, ?)
     ON CONFLICT (guild_id, feature) DO UPDATE SET channel_id = excluded.channel_id`,
  ).run(guildId, feature, channelId);
}

function setRole(guildId, feature, roleId) {
  db.prepare(
    `INSERT INTO guild_config (guild_id, feature, role_id)
     VALUES (?, ?, ?)
     ON CONFLICT (guild_id, feature) DO UPDATE SET role_id = excluded.role_id`,
  ).run(guildId, feature, roleId);
}

function listConfig(guildId) {
  return db.prepare('SELECT * FROM guild_config WHERE guild_id = ?').all(guildId);
}

function disableFeature(guildId, feature) {
  db.prepare(
    `INSERT INTO guild_config (guild_id, feature, enabled)
     VALUES (?, ?, 0)
     ON CONFLICT (guild_id, feature) DO UPDATE SET enabled = 0`,
  ).run(guildId, feature);
}

function enableFeature(guildId, feature) {
  db.prepare(
    `INSERT INTO guild_config (guild_id, feature, enabled)
     VALUES (?, ?, 1)
     ON CONFLICT (guild_id, feature) DO UPDATE SET enabled = 1`,
  ).run(guildId, feature);
}

function getConfig(guildId, feature) {
  return db.prepare('SELECT * FROM guild_config WHERE guild_id = ? AND feature = ?').get(guildId, feature);
}

function listEnabledByFeature(feature) {
  return db
    .prepare(
      'SELECT * FROM guild_config WHERE feature = ? AND enabled = 1 AND channel_id IS NOT NULL',
    )
    .all(feature);
}

module.exports = {
  setChannel,
  setRole,
  listConfig,
  disableFeature,
  enableFeature,
  getConfig,
  listEnabledByFeature,
};
