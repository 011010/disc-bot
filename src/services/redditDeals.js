const { fetchWithRetry, sleep } = require('./http');
const logger = require('../utils/logger');

// Reddit bloquea su RSS público desde IPs de datacenter (429/403), así que se
// usa la API oficial con un token de aplicación (client_credentials).
// Requiere REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET de una app tipo "script".

const SUBREDDITS = ['buildapcsales', 'GameDeals'];
const TOKEN_URL = 'https://www.reddit.com/api/v1/access_token';
const API_BASE = 'https://oauth.reddit.com';

let cachedToken = null;

function credentials() {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

async function requestToken() {
  const creds = credentials();
  if (!creds) {
    throw new Error('Faltan REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET en el entorno');
  }

  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const response = await fetchWithRetry(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error(`Reddit OAuth respondio ${response.status}`);
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new Error('Reddit OAuth no devolvio access_token');
  }

  const ttlMs = (data.expires_in ?? 3600) * 1000;
  cachedToken = { value: data.access_token, expiresAt: Date.now() + ttlMs };
  return cachedToken.value;
}

async function getToken(force = false) {
  if (!force && cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }
  return requestToken();
}

function mapPost(child, subreddit) {
  const post = child?.data;
  if (!post?.title) return null;

  const threadLink = post.permalink ? `https://www.reddit.com${post.permalink}` : null;
  const externalUrl = post.url_overridden_by_dest ?? null;
  const purchaseLink = externalUrl || (post.is_self ? threadLink : post.url || threadLink);

  return {
    id: post.name ?? threadLink,
    title: post.title,
    purchaseLink,
    threadLink,
    source: subreddit,
    publishedAt: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
  };
}

async function fetchSubredditPosts(subreddit, limit = 25) {
  const url = `${API_BASE}/r/${subreddit}/new?limit=${limit}&raw_json=1`;

  let response = await fetchWithRetry(url, {
    headers: { Authorization: `Bearer ${await getToken()}` },
  });

  // El token pudo expirar entre la validación y la llamada.
  if (response.status === 401) {
    response = await fetchWithRetry(url, {
      headers: { Authorization: `Bearer ${await getToken(true)}` },
    });
  }

  if (!response.ok) {
    throw new Error(`Reddit respondio ${response.status} para r/${subreddit}`);
  }

  const json = await response.json();
  return (json?.data?.children ?? []).map((child) => mapPost(child, subreddit)).filter(Boolean);
}

async function fetchAllPosts(limit = 25) {
  const allPosts = [];

  if (!credentials()) {
    logger.info('Reddit deshabilitado: faltan REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET');
    return allPosts;
  }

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

module.exports = {
  SUBREDDITS,
  fetchSubredditPosts,
  fetchAllPosts,
};
