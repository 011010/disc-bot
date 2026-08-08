const { SlashCommandBuilder } = require('discord.js');
const { fetchAllDealPosts } = require('../../services/dealsAggregator');
const { filterByKeywords, CATEGORY_KEYWORDS } = require('../../services/dealsKeywords');
const { buildEmbed } = require('../../utils/embeds');
const logger = require('../../utils/logger');

const CATEGORY_CHOICES = [
  { name: 'Tarjetas gráficas', value: 'gpu' },
  { name: 'Almacenamiento SSD', value: 'ssd' },
  { name: 'Monitores', value: 'monitor' },
  { name: 'Consolas', value: 'consolas' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deals')
    .setDescription('Busca ofertas recientes de hardware y consolas')
    .addStringOption((option) =>
      option
        .setName('categoria')
        .setDescription('Categoría de la oferta')
        .setRequired(true)
        .addChoices(...CATEGORY_CHOICES),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const categoria = interaction.options.getString('categoria');
      const posts = await fetchAllDealPosts();
      const filtered = filterByKeywords(posts, CATEGORY_KEYWORDS[categoria]).slice(0, 10);

      if (filtered.length === 0) {
        return interaction.editReply('No encontré ofertas recientes de esa categoría.');
      }

      const embed = buildEmbed({
        category: 'ofertas',
        title: `Ofertas de ${labelFor(categoria)}`,
        fields: filtered.map((post) => ({
          name: post.title.length > 100 ? `${post.title.slice(0, 97)}...` : post.title,
          value: post.price
            ? `${post.price} — [Ver oferta](${post.purchaseLink})`
            : `[Ver oferta](${post.purchaseLink})`,
        })),
        footer: 'r/buildapcsales + r/GameDeals + PromoDescuentos',
      });

      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      logger.error(error);
      return interaction.editReply('Hubo un error al buscar las ofertas. Intenta de nuevo más tarde.');
    }
  },
};

function labelFor(categoria) {
  return CATEGORY_CHOICES.find((choice) => choice.value === categoria)?.name ?? categoria;
}
