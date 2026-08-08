const { fetchAllPosts } = require('./redditDeals');
const { fetchTechPosts } = require('./promoDescuentos');
const logger = require('../utils/logger');

async function fetchAllDealPosts() {
  const [redditResult, promoResult] = await Promise.allSettled([fetchAllPosts(40), fetchTechPosts()]);

  let redditPosts = [];
  if (redditResult.status === 'fulfilled') {
    redditPosts = redditResult.value;
  } else {
    logger.warn('No se pudieron obtener las ofertas de Reddit:', redditResult.reason);
  }

  let promoPosts = [];
  if (promoResult.status === 'fulfilled') {
    promoPosts = promoResult.value;
  } else {
    logger.warn('No se pudieron obtener las ofertas de PromoDescuentos:', promoResult.reason);
  }

  return [...redditPosts, ...promoPosts].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

module.exports = {
  fetchAllDealPosts,
};
