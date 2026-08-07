const { SlashCommandBuilder } = require('discord.js');

const respuestas = [
  'Si, definitivamente.',
  'Es cierto.',
  'Sin duda.',
  'Muy probable.',
  'Las senales apuntan a que si.',
  'Pregunta de nuevo mas tarde.',
  'Mejor no te lo digo ahora.',
  'No puedo predecirlo.',
  'No cuentes con ello.',
  'Mi respuesta es no.',
  'Mis fuentes dicen que no.',
  'Muy dudoso.',
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Hazle una pregunta a la bola magica')
    .addStringOption((option) =>
      option.setName('pregunta').setDescription('Tu pregunta').setRequired(true),
    ),

  async execute(interaction) {
    const pregunta = interaction.options.getString('pregunta');
    const respuesta = respuestas[Math.floor(Math.random() * respuestas.length)];
    return interaction.reply(`🎱 **Pregunta:** ${pregunta}\n**Respuesta:** ${respuesta}`);
  },
};
