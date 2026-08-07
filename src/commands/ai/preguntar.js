const { SlashCommandBuilder } = require('discord.js');
const { preguntarHermes } = require('../../services/hermes');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('preguntar')
    .setDescription('Hazle una pregunta a la IA (Hermes)')
    .addStringOption((option) =>
      option.setName('mensaje').setDescription('Que quieres preguntar').setRequired(true),
    ),

  async execute(interaction) {
    await interaction.deferReply();
    try {
      const respuesta = await preguntarHermes(interaction.options.getString('mensaje'));
      const truncada = respuesta.length > 1900 ? `${respuesta.slice(0, 1900)}...` : respuesta;
      return interaction.editReply(truncada);
    } catch (error) {
      logger.error(error);
      return interaction.editReply('Hubo un error al consultar a la IA. Intenta de nuevo mas tarde.');
    }
  },
};
