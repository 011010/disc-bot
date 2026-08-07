const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Banea a un usuario del servidor')
    .addUserOption((option) =>
      option.setName('usuario').setDescription('Usuario a banear').setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('razon').setDescription('Razon del baneo').setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const razon = interaction.options.getString('razon') ?? 'Sin razon especificada';
    const member = await interaction.guild.members.fetch(usuario.id).catch(() => null);

    if (member && !member.bannable) {
      return interaction.reply({ content: 'No tengo permisos para banear a este usuario.', ephemeral: true });
    }

    await interaction.guild.members.ban(usuario.id, { reason: razon });
    return interaction.reply(`${usuario.tag} fue baneado. Razon: ${razon}`);
  },
};
