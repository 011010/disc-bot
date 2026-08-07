const { SlashCommandBuilder } = require('discord.js');
const { searchGames } = require('../../services/cheapshark');
const { addWatch, listWatchesByUser, removeWatch } = require('../../services/watchlist');
const { buildEmbed } = require('../../utils/embeds');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('watchlist')
    .setDescription('Gestiona tu lista de juegos a vigilar')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('add')
        .setDescription('Agrega un juego a tu watchlist')
        .addStringOption((option) =>
          option.setName('juego').setDescription('Nombre del juego a vigilar').setRequired(true),
        )
        .addNumberOption((option) =>
          option
            .setName('precio')
            .setDescription('Precio objetivo')
            .setRequired(true)
            .setMinValue(0),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName('list').setDescription('Muestra tu watchlist'),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('remove')
        .setDescription('Saca un juego de tu watchlist')
        .addIntegerOption((option) =>
          option.setName('id').setDescription('Id del watch a eliminar').setRequired(true),
        ),
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'add') {
      await interaction.deferReply({ ephemeral: true });
      try {
        const juego = interaction.options.getString('juego');
        const precio = interaction.options.getNumber('precio');
        const results = await searchGames(juego, 1);

        if (results.length === 0) {
          return interaction.editReply(`No encontré ningún juego llamado **${juego}**.`);
        }

        const result = results[0];
        addWatch(interaction.user.id, result.gameID, result.external, precio);

        return interaction.editReply(
          `Te voy a avisar por DM cuando **${result.external}** baje de $${precio}.`,
        );
      } catch (error) {
        logger.error(error);
        return interaction.editReply('Hubo un error al agregar el juego a tu watchlist. Intenta de nuevo más tarde.');
      }
    }

    if (subcommand === 'list') {
      await interaction.deferReply({ ephemeral: true });
      try {
        const watches = listWatchesByUser(interaction.user.id);

        if (watches.length === 0) {
          return interaction.editReply('No tenés ningún juego en tu watchlist.');
        }

        const embed = buildEmbed({
          category: 'ofertas',
          title: 'Tu watchlist',
          fields: watches.map((watch) => ({
            name: watch.game_title,
            value: `Objetivo: $${watch.target_price} — id: ${watch.id}`,
          })),
          footer: 'CheapShark',
        });

        return interaction.editReply({ embeds: [embed] });
      } catch (error) {
        logger.error(error);
        return interaction.editReply('Hubo un error al consultar tu watchlist. Intenta de nuevo más tarde.');
      }
    }

    if (subcommand === 'remove') {
      await interaction.deferReply({ ephemeral: true });
      try {
        const id = interaction.options.getInteger('id');
        const removed = removeWatch(id, interaction.user.id);

        if (removed) {
          return interaction.editReply('Listo, lo saqué de tu watchlist.');
        }

        return interaction.editReply('No encontré ese id en tu watchlist.');
      } catch (error) {
        logger.error(error);
        return interaction.editReply('Hubo un error al eliminar el juego de tu watchlist. Intenta de nuevo más tarde.');
      }
    }
  },
};
