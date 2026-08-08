const Parser = require('rss-parser');
const { fetchWithRetry } = require('./http');

const FEED_URL = 'https://www.promodescuentos.com/rss/todas';
const TARGET_CATEGORY = 'Tecnología';

const parser = new Parser({
  customFields: {
    item: [
      ['pepper:merchant', 'merchant'],
      ['media:thumbnail', 'thumbnail'],
    ],
  },
});

function categoryLabel(category) {
  if (typeof category === 'string') return category;
  return category?._ ?? '';
}

function hasTargetCategory(item) {
  return (item.categories ?? []).some((category) => categoryLabel(category) === TARGET_CATEGORY);
}

async function fetchTechPosts() {
  const response = await fetchWithRetry(FEED_URL);
  const xml = await response.text();
  const feed = await parser.parseString(xml);

  return (feed.items ?? [])
    .filter(hasTargetCategory)
    .map((item) => ({
      id: item.guid ?? item.link,
      title: item.title,
      purchaseLink: item.link,
      threadLink: item.link,
      source: item.merchant?.$?.name ? `PromoDescuentos (${item.merchant.$.name})` : 'PromoDescuentos',
      price: item.merchant?.$?.price ?? null,
      imageUrl: item.thumbnail?.$?.url ?? null,
      publishedAt: item.isoDate ?? item.pubDate ?? null,
    }))
    .filter((post) => post.id && post.title);
}

module.exports = {
  FEED_URL,
  TARGET_CATEGORY,
  fetchTechPosts,
};
