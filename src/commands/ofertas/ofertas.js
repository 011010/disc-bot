const { SlashCommandBuilder } = require('discord.js');
const { getTopDeals, buildRedirectUrl } = require('../../services/cheapshark');
const { buildEmbed } = require('../../utils/embeds');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ofertas')
    .setDescription('Consulta las mejores ofertas de juegos de PC')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('top')
        .setDescription('Muestra las mejores ofertas del momento')
        .addIntegerOption((option) =>
          option
            .setName('descuento_minimo')
            .setDescription('Porcentaje mínimo de descuento (por defecto 50)')
            .setMinValue(1)
            .setMaxValue(100),
        ),
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'top') {
      await interaction.deferReply();
      try {
        const descuentoMinimo = interaction.options.getInteger('descuento_minimo') ?? 50;
        const deals = await getTopDeals({ minDiscount: descuentoMinimo, limit: 10 });

        if (deals.length === 0) {
          return interaction.editReply(
            `No hay ofertas con al menos un ${descuentoMinimo}% de descuento en este momento.`,
          );
        }

        const embed = buildEmbed({
          category: 'ofertas',
          title: 'Mejores ofertas del momento',
          fields: deals.map((deal) => ({
            name: deal.title,
            value: `$${deal.salePrice} (antes $${deal.normalPrice}, -${Math.round(parseFloat(deal.savings))}%) — [Ver oferta](${buildRedirectUrl(deal.dealID)})`,
          })),
          footer: 'CheapShark',
        });

        return interaction.editReply({ embeds: [embed] });
      } catch (error) {
        logger.error(error);
        return interaction.editReply('Hubo un error al buscar las ofertas. Intenta de nuevo más tarde.');
      }
    }
  },
};
