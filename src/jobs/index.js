const fs = require('node:fs');
const path = require('node:path');
const cron = require('node-cron');
const logger = require('../utils/logger');

// Cada archivo en src/jobs/ debe exportar { name, schedule, task: async (client) => {...} }
function loadJobs(client) {
  const jobsPath = __dirname;
  const jobFiles = fs
    .readdirSync(jobsPath)
    .filter((file) => file.endsWith('.js') && file !== 'index.js');

  const registeredNames = [];

  for (const file of jobFiles) {
    const job = require(path.join(jobsPath, file));

    if (!job || !job.name || !job.schedule || !job.task) {
      logger.warn(`[AVISO] El job en ${file} no tiene "name", "schedule" o "task".`);
      continue;
    }

    cron.schedule(job.schedule, async () => {
      try {
        await job.task(client);
      } catch (error) {
        logger.error(`Fallo el job "${job.name}":`, error);
      }
    });

    registeredNames.push(job.name);
  }

  if (registeredNames.length === 0) {
    logger.info('0 jobs programados');
  } else {
    logger.info(`${registeredNames.length} jobs programados: ${registeredNames.join(', ')}`);
  }
}

module.exports = { loadJobs };
