const { EmbedBuilder } = require('discord.js');

const CATEGORY_COLORS = {
  moderation: 0xed4245,
  utility: 0x5865f2,
  fun: 0xfee75c,
  ai: 0x57f287,
  config: 0x5865f2,
  ofertas: 0x2ecc71,
};

const DEFAULT_COLOR = 0x5865f2;

function buildEmbed({ category, title, description, fields, footer }) {
  const embed = new EmbedBuilder()
    .setColor(CATEGORY_COLORS[category] ?? DEFAULT_COLOR)
    .setTimestamp()
    .setFooter({ text: footer ?? 'Devvex_Bot' });

  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (fields) embed.addFields(fields);

  return embed;
}

module.exports = { buildEmbed, CATEGORY_COLORS };
