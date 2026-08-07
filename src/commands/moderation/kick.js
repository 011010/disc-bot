const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulsa a un usuario del servidor')
    .addUserOption((option) =>
      option.setName('usuario').setDescription('Usuario a expulsar').setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('razon').setDescription('Razon de la expulsion').setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const razon = interaction.options.getString('razon') ?? 'Sin razon especificada';
    const member = await interaction.guild.members.fetch(usuario.id).catch(() => null);

    if (!member) {
      return interaction.reply({ content: 'Ese usuario no esta en el servidor.', ephemeral: true });
    }
    if (!member.kickable) {
      return interaction.reply({ content: 'No tengo permisos para expulsar a este usuario.', ephemeral: true });
    }

    await member.kick(razon);
    return interaction.reply(`${usuario.tag} fue expulsado. Razon: ${razon}`);
  },
};
