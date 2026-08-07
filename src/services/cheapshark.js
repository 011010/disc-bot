const { fetchWithRetry } = require('./http');

const BASE_URL = 'https://www.cheapshark.com/api/1.0';

// In-memory cache for store names, populated lazily on first getStoreName call.
let storeMap = null;

async function searchGames(title, limit = 5) {
  const url = `${BASE_URL}/games?title=${encodeURIComponent(title)}&limit=${limit}`;
  const response = await fetchWithRetry(url);
  const data = await response.json();

  if (data && data.error) return [];
  if (!Array.isArray(data)) return [];

  return data;
}

async function getGameDetails(gameID) {
  const url = `${BASE_URL}/games?id=${encodeURIComponent(gameID)}`;
  const response = await fetchWithRetry(url);
  const data = await response.json();

  if (data && data.error) {
    throw new Error(`CheapShark error fetching game details: ${data.error}`);
  }

  return data;
}

async function getTopDeals({ minDiscount = 50, limit = 10 } = {}) {
  const url = `${BASE_URL}/deals?onSale=1&sortBy=Deal%20Rating&pageSize=60`;
  const response = await fetchWithRetry(url);
  const data = await response.json();

  if (data && data.error) return [];
  if (!Array.isArray(data)) return [];

  return data.filter((deal) => parseFloat(deal.savings) >= minDiscount).slice(0, limit);
}

async function getStoreName(storeID) {
  if (!storeMap) {
    const response = await fetchWithRetry(`${BASE_URL}/stores`);
    const data = await response.json();
    storeMap = new Map();
    if (Array.isArray(data)) {
      for (const store of data) {
        storeMap.set(String(store.storeID), store.storeName);
      }
    }
  }

  return storeMap.get(String(storeID)) ?? `Tienda #${storeID}`;
}

function buildRedirectUrl(dealID) {
  return `https://www.cheapshark.com/redirect?dealID=${dealID}`;
}

module.exports = {
  searchGames,
  getGameDetails,
  getTopDeals,
  getStoreName,
  buildRedirectUrl,
};
