const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Silencia temporalmente a un usuario')
    .addUserOption((option) =>
      option.setName('usuario').setDescription('Usuario a silenciar').setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('minutos')
        .setDescription('Duracion del silencio en minutos (max 40320)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320),
    )
    .addStringOption((option) =>
      option.setName('razon').setDescription('Razon del silencio').setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const minutos = interaction.options.getInteger('minutos');
    const razon = interaction.options.getString('razon') ?? 'Sin razon especificada';
    const member = await interaction.guild.members.fetch(usuario.id).catch(() => null);

    if (!member) {
      return interaction.reply({ content: 'Ese usuario no esta en el servidor.', ephemeral: true });
    }
    if (!member.moderatable) {
      return interaction.reply({ content: 'No tengo permisos para silenciar a este usuario.', ephemeral: true });
    }

    await member.timeout(minutos * 60 * 1000, razon);
    return interaction.reply(`${usuario.tag} fue silenciado por ${minutos} minuto(s). Razon: ${razon}`);
  },
};
