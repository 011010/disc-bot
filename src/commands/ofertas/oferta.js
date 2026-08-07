const { SlashCommandBuilder } = require('discord.js');
const { searchGames, getGameDetails, getStoreName, buildRedirectUrl } = require('../../services/cheapshark');
const { buildEmbed } = require('../../utils/embeds');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('oferta')
    .setDescription('Busca el mejor precio actual de un juego en CheapShark')
    .addStringOption((option) =>
      option.setName('juego').setDescription('Nombre del juego a buscar').setRequired(true),
    ),

  async execute(interaction) {
    await interaction.deferReply();
    try {
      const juego = interaction.options.getString('juego');
      const results = await searchGames(juego, 1);

      if (results.length === 0) {
        return interaction.editReply(`No encontré ofertas para **${juego}**.`);
      }

      const result = results[0];
      const details = await getGameDetails(result.gameID);
      const { info, cheapestPriceEver, deals } = details;

      if (!deals || deals.length === 0) {
        return interaction.editReply(`**${result.external}** no tiene ofertas activas en ninguna tienda ahora mismo.`);
      }

      const bestDeal = deals.reduce((lowest, deal) =>
        parseFloat(deal.price) < parseFloat(lowest.price) ? deal : lowest,
      );
      const tienda = await getStoreName(bestDeal.storeID);
      const savings = Math.round(parseFloat(bestDeal.savings));

      const fields = [
        {
          name: 'Mejor precio',
          value: `$${bestDeal.price} en ${tienda} (-${savings}%)`,
        },
        {
          name: 'Precio normal',
          value: `$${bestDeal.retailPrice}`,
        },
      ];

      if (cheapestPriceEver && cheapestPriceEver.date > 0) {
        const fecha = new Date(cheapestPriceEver.date * 1000).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        fields.push({
          name: 'Mínimo histórico',
          value: `$${cheapestPriceEver.price} (${fecha})`,
        });
      }

      const embed = buildEmbed({
        category: 'ofertas',
        title: result.external,
        fields,
        footer: 'CheapShark',
      }).setURL(buildRedirectUrl(bestDeal.dealID));

      if (info && info.thumb) embed.setImage(info.thumb);

      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      logger.error(error);
      return interaction.editReply('Hubo un error al buscar la oferta. Intenta de nuevo más tarde.');
    }
  },
};
