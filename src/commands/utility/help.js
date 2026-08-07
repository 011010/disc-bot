const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('ayuda').setDescription('Muestra todos los comandos disponibles'),

  async execute(interaction) {
    const comandos = [...interaction.client.commands.values()]
      .map((cmd) => `**/${cmd.data.name}** - ${cmd.data.description}`)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle('Comandos disponibles')
      .setDescription(comandos)
      .setColor(0x5865f2);

    return interaction.reply({ embeds: [embed] });
  },
};
