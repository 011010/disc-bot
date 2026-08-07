const Parser = require('rss-parser');
const { fetchWithRetry, sleep } = require('./http');
const logger = require('../utils/logger');

const parser = new Parser();

const SUBREDDITS = ['buildapcsales', 'GameDeals'];

const CATEGORY_KEYWORDS = {
  gpu: ['gpu', 'graphics card', 'rtx', 'radeon', 'geforce', 'video card'],
  ssd: ['ssd', 'nvme', 'solid state', 'm.2'],
  monitor: ['monitor', 'display', 'oled'],
  consolas: ['ps5', 'playstation', 'xbox', 'nintendo switch', 'console', 'consola'],
};

const PURCHASE_LINK_REGEX = /<a href="([^"]+)">\s*\[link\]\s*<\/a>/i;

function extractPurchaseLink(contentHtml, fallbackLink) {
  const match = typeof contentHtml === 'string' ? contentHtml.match(PURCHASE_LINK_REGEX) : null;
  return match ? match[1] : fallbackLink;
}

async function fetchSubredditPosts(subreddit, limit = 25) {
  const response = await fetchWithRetry(`https://www.reddit.com/r/${subreddit}/new.rss?limit=${limit}`);
  const xml = await response.text();
  const feed = await parser.parseString(xml);

  return (feed.items ?? []).map((item) => ({
    id: item.id ?? item.guid ?? item.link,
    title: item.title,
    purchaseLink: extractPurchaseLink(item.content, item.link),
    threadLink: item.link,
    source: subreddit,
    publishedAt: item.isoDate ?? item.pubDate ?? null,
  }));
}

async function fetchAllPosts(limit = 25) {
  const allPosts = [];

  for (let i = 0; i < SUBREDDITS.length; i++) {
    const subreddit = SUBREDDITS[i];

    try {
      const posts = await fetchSubredditPosts(subreddit, limit);
      allPosts.push(...posts);
    } catch (error) {
      logger.warn(`No se pudieron obtener las ofertas de r/${subreddit}:`, error);
    }

    if (i < SUBREDDITS.length - 1) {
      await sleep(2000);
    }
  }

  return allPosts.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

function filterByKeywords(posts, keywords) {
  const lowerKeywords = (keywords ?? []).map((keyword) => keyword.toLowerCase());
  return posts.filter((post) => {
    const title = post.title.toLowerCase();
    return lowerKeywords.some((keyword) => title.includes(keyword));
  });
}

module.exports = {
  SUBREDDITS,
  CATEGORY_KEYWORDS,
  extractPurchaseLink,
  fetchSubredditPosts,
  fetchAllPosts,
  filterByKeywords,
};
