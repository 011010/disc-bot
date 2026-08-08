const { fetchAllDealPosts } = require('../services/dealsAggregator');
const { filterByKeywords, CATEGORY_KEYWORDS } = require('../services/dealsKeywords');
const { listEnabledByFeature } = require('../services/guildConfig');
const { isPosted, markPosted } = require('../services/postedItems');
const { buildEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

const FEATURE = 'hardware';
const ALL_KEYWORDS = Object.values(CATEGORY_KEYWORDS).flat();

async function task(client) {
  const posts = await fetchAllDealPosts();
  const filtered = filterByKeywords(posts, ALL_KEYWORDS);
  const guildRows = listEnabledByFeature(FEATURE);
  let sentCount = 0;

  for (const row of guildRows) {
    for (const post of filtered) {
      try {
        if (isPosted(row.guild_id, FEATURE, post.id)) continue;

        const title = post.title.length > 250 ? `${post.title.slice(0, 250)}...` : post.title;
        const embed = buildEmbed({
          category: 'ofertas',
          title,
          fields: post.price ? [{ name: 'Precio', value: post.price }] : undefined,
          footer: post.source,
        }).setURL(post.purchaseLink);

        const channel = await client.channels.fetch(row.channel_id);
        await channel.send({
          content: row.role_id ? `<@&${row.role_id}>` : undefined,
          embeds: [embed],
        });
        markPosted(row.guild_id, FEATURE, post.id);
        sentCount++;
      } catch (error) {
        logger.error(
          `No se pudo anunciar la oferta "${post.title}" en el guild ${row.guild_id} (canal ${row.channel_id}):`,
          error,
        );
      }
    }
  }

  logger.info(
    `[hardware-deals] ${posts.length} post(s) encontrado(s), ${filtered.length} tras filtro, ${sentCount} anuncio(s) nuevo(s) enviado(s).`,
  );
}

module.exports = {
  name: 'hardware-deals',
  schedule: '0 11 * * *',
  task,
};
