const { fetchWithRetry } = require('./http');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = process.env.HERMES_MODEL || 'nousresearch/hermes-3-llama-3.1-405b:free';

async function preguntarHermes(prompt) {
  const response = await fetchWithRetry(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const detalle = await response.text();
    throw new Error(`OpenRouter respondio ${response.status}: ${detalle}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() ?? 'No obtuve respuesta del modelo.';
}

module.exports = { preguntarHermes };
