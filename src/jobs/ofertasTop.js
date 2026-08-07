const { getTopDeals, buildRedirectUrl } = require('../services/cheapshark');
const { listEnabledByFeature } = require('../services/guildConfig');
const { isPosted, markPosted } = require('../services/postedItems');
const { buildEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

const FEATURE = 'ofertas';

async function task(client) {
  const deals = await getTopDeals({ minDiscount: 75, limit: 15 });
  const guildRows = listEnabledByFeature(FEATURE);
  let sentCount = 0;

  for (const row of guildRows) {
    for (const deal of deals) {
      if (isPosted(row.guild_id, FEATURE, deal.dealID)) continue;

      const embed = buildEmbed({
        category: 'ofertas',
        title: deal.title,
        fields: [
          {
            name: 'Precio',
            value: `$${deal.salePrice} (antes $${deal.normalPrice}, -${Math.round(parseFloat(deal.savings))}%)`,
          },
        ],
        footer: 'CheapShark',
      }).setURL(buildRedirectUrl(deal.dealID));

      if (deal.thumb) embed.setImage(deal.thumb);

      try {
        const channel = await client.channels.fetch(row.channel_id);
        await channel.send({
          content: row.role_id ? `<@&${row.role_id}>` : undefined,
          embeds: [embed],
        });
        markPosted(row.guild_id, FEATURE, deal.dealID);
        sentCount++;
      } catch (error) {
        logger.error(
          `No se pudo anunciar la oferta "${deal.title}" en el guild ${row.guild_id} (canal ${row.channel_id}):`,
          error,
        );
      }
    }
  }

  logger.info(`[ofertas-top] ${deals.length} oferta(s) encontrada(s), ${sentCount} anuncio(s) nuevo(s) enviado(s).`);
}

module.exports = {
  name: 'ofertas-top',
  schedule: '0 10 * * *',
  task,
};
