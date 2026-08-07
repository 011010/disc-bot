const USER_AGENT = 'Devvex_Bot (Discord bot; +https://github.com/)';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status) {
  return status >= 500 || status === 429;
}

async function fetchWithRetry(url, options = {}) {
  const { timeoutMs = 10000, retries = 2, backoffMs = 500, headers, ...rest } = options;

  const mergedHeaders = { 'User-Agent': USER_AGENT, ...headers };

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...rest,
        headers: mergedHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (isRetryableStatus(response.status) && attempt < retries) {
        await sleep(backoffMs * 2 ** attempt);
        continue;
      }

      return response;
    } catch (err) {
      clearTimeout(timeoutId);

      if (attempt < retries) {
        await sleep(backoffMs * 2 ** attempt);
        continue;
      }

      throw err;
    }
  }
}

module.exports = { fetchWithRetry, sleep };
