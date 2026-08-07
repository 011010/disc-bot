const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { setChannel, setRole, listConfig, disableFeature, enableFeature } = require('../../services/guildConfig');
const { buildEmbed } = require('../../utils/embeds');

const FEATURE_CHOICES = [
  { name: 'Juegos gratis de Epic Games', value: 'epic' },
  { name: 'Ofertas de juegos PC', value: 'ofertas' },
  { name: 'Ofertas de hardware/consolas', value: 'hardware' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configura las funciones del bot para este servidor')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('canal')
        .setDescription('Configura el canal de una función')
        .addStringOption((option) =>
          option
            .setName('feature')
            .setDescription('Función a configurar')
            .setRequired(true)
            .addChoices(...FEATURE_CHOICES),
        )
        .addChannelOption((option) =>
          option
            .setName('canal')
            .setDescription('Canal donde se publicará')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('rol')
        .setDescription('Configura el rol a mencionar de una función')
        .addStringOption((option) =>
          option
            .setName('feature')
            .setDescription('Función a configurar')
            .setRequired(true)
            .addChoices(...FEATURE_CHOICES),
        )
        .addRoleOption((option) =>
          option.setName('rol').setDescription('Rol a mencionar').setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName('ver').setDescription('Muestra la configuración actual del servidor'),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('off')
        .setDescription('Desactiva una función en este servidor')
        .addStringOption((option) =>
          option
            .setName('feature')
            .setDescription('Función a desactivar')
            .setRequired(true)
            .addChoices(...FEATURE_CHOICES),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('on')
        .setDescription('Reactiva una función en este servidor')
        .addStringOption((option) =>
          option
            .setName('feature')
            .setDescription('Función a reactivar')
            .setRequired(true)
            .addChoices(...FEATURE_CHOICES),
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'canal') {
      const feature = interaction.options.getString('feature');
      const canal = interaction.options.getChannel('canal');
      setChannel(interaction.guildId, feature, canal.id);
      return interaction.reply({
        content: `Canal de **${labelFor(feature)}** configurado a ${canal}.`,
        ephemeral: true,
      });
    }

    if (subcommand === 'rol') {
      const feature = interaction.options.getString('feature');
      const rol = interaction.options.getRole('rol');
      setRole(interaction.guildId, feature, rol.id);
      return interaction.reply({
        content: `Rol de **${labelFor(feature)}** configurado a ${rol}.`,
        ephemeral: true,
      });
    }

    if (subcommand === 'ver') {
      const rows = listConfig(interaction.guildId);

      if (rows.length === 0) {
        return interaction.reply({
          content: 'Este servidor todavía no tiene ninguna función configurada.',
          ephemeral: true,
        });
      }

      const embed = buildEmbed({
        category: 'config',
        title: 'Configuración del servidor',
        fields: rows.map((row) => ({
          name: labelFor(row.feature),
          value: [
            `Canal: ${row.channel_id ? `<#${row.channel_id}>` : 'sin configurar'}`,
            `Rol: ${row.role_id ? `<@&${row.role_id}>` : 'sin configurar'}`,
            `Activo: ${row.enabled ? 'sí' : 'no'}`,
          ].join('\n'),
        })),
      });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (subcommand === 'off') {
      const feature = interaction.options.getString('feature');
      disableFeature(interaction.guildId, feature);
      return interaction.reply({
        content: `Función **${labelFor(feature)}** desactivada en este servidor.`,
        ephemeral: true,
      });
    }

    if (subcommand === 'on') {
      const feature = interaction.options.getString('feature');
      enableFeature(interaction.guildId, feature);
      return interaction.reply({
        content: `Función **${labelFor(feature)}** reactivada en este servidor.`,
        ephemeral: true,
      });
    }
  },
};

function labelFor(feature) {
  return FEATURE_CHOICES.find((choice) => choice.value === feature)?.name ?? feature;
}
