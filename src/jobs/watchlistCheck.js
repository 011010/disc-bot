const { getGameDetails } = require('../services/cheapshark');
const { listAllWatches, removeWatch } = require('../services/watchlist');
const { buildEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

async function task(client) {
  const watches = listAllWatches();
  let notifiedCount = 0;

  for (const watch of watches) {
    let details;
    try {
      details = await getGameDetails(watch.game_id);
    } catch (error) {
      logger.error(`No se pudo consultar el juego "${watch.game_title}" (id ${watch.game_id}):`, error);
      continue;
    }

    const deals = details?.deals;
    if (!deals || deals.length === 0) continue;

    const precioMasBajo = Math.min(...deals.map((deal) => parseFloat(deal.price)));

    if (precioMasBajo <= watch.target_price) {
      try {
        const user = await client.users.fetch(watch.user_id);
        const embed = buildEmbed({
          category: 'ofertas',
          title: watch.game_title,
          description: `Bajó a $${precioMasBajo}, tu precio objetivo era $${watch.target_price}.`,
          footer: 'CheapShark',
        });
        await user.send({ embeds: [embed] });
        removeWatch(watch.id, watch.user_id);
        notifiedCount++;
      } catch (error) {
        logger.warn(`No se pudo notificar al usuario ${watch.user_id} sobre "${watch.game_title}":`, error);
      }
    }
  }

  logger.info(`[watchlist-check] ${watches.length} watch(es) revisado(s), ${notifiedCount} cumplido(s) y notificado(s).`);
}

module.exports = {
  name: 'watchlist-check',
  schedule: '0 12 * * *',
  task,
};
