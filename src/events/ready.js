const { Events } = require('discord.js');
const { loadJobs } = require('../jobs');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    logger.info(`Conectado como ${client.user.tag}`);
    loadJobs(client);
  },
};
