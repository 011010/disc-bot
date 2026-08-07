const { fetchWithRetry } = require('../services/http');
const { listEnabledByFeature } = require('../services/guildConfig');
const { isPosted, markPosted } = require('../services/postedItems');
const { buildEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

const FEATURE = 'epic';
const API_URL =
  'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=US&allowCountries=US';
const FALLBACK_STORE_URL = 'https://store.epicgames.com/es-ES/free-games';

function pickImageUrl(element) {
  const keyImages = element.keyImages || [];
  const wide = keyImages.find((img) => img.type === 'OfferImageWide');
  if (wide) return wide.url;
  const thumbnail = keyImages.find((img) => img.type === 'Thumbnail');
  if (thumbnail) return thumbnail.url;
  return null;
}

function pickSlug(element) {
  const offerMappingSlug = element.offerMappings?.[0]?.pageSlug;
  if (offerMappingSlug) return offerMappingSlug;

  const catalogSlug = element.catalogNs?.mappings?.[0]?.pageSlug;
  if (catalogSlug) return catalogSlug;

  if (element.productSlug) {
    return element.productSlug.replace(/\/home$/, '');
  }

  if (element.urlSlug) return element.urlSlug;

  return null;
}

function buildStoreUrl(element) {
  const slug = pickSlug(element);
  if (!slug) return FALLBACK_STORE_URL;
  return `https://store.epicgames.com/es-ES/p/${slug}`;
}

function truncateDescription(description) {
  if (!description) return '';
  return description.length > 200 ? `${description.slice(0, 200)}…` : description;
}

function toLightGame(element, { startDate, endDate }) {
  return {
    id: element.id,
    title: element.title,
    description: truncateDescription(element.description),
    imageUrl: pickImageUrl(element),
    url: buildStoreUrl(element),
    originalPrice: element.price?.totalPrice?.fmtPrice?.originalPrice ?? null,
    startDate: startDate ?? null,
    endDate: endDate ?? null,
  };
}

function classifyElements(elements) {
  const current = [];
  const upcoming = [];

  for (const element of elements) {
    if (!element.id) continue;

    const promotions = element.promotions;
    if (!promotions) continue;

    const activeOffers = promotions.promotionalOffers || [];
    const hasActive = activeOffers.some((po) => po.promotionalOffers?.length > 0);

    if (hasActive) {
      const firstOffer = activeOffers.find((po) => po.promotionalOffers?.length > 0)
        .promotionalOffers[0];
      current.push(
        toLightGame(element, { startDate: firstOffer.startDate, endDate: firstOffer.endDate }),
      );
      continue;
    }

    const upcomingOffers = promotions.upcomingPromotionalOffers || [];
    const hasUpcoming = upcomingOffers.some((po) => po.promotionalOffers?.length > 0);

    if (hasUpcoming) {
      const firstOffer = upcomingOffers.find((po) => po.promotionalOffers?.length > 0)
        .promotionalOffers[0];
      upcoming.push(
        toLightGame(element, { startDate: firstOffer.startDate, endDate: firstOffer.endDate }),
      );
    }
  }

  return { current, upcoming };
}

function formatDate(isoDate) {
  if (!isoDate) return 'Fecha no disponible';
  return new Date(isoDate).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

async function announce({ client, game, guildRows, dedupeSuffix, titlePrefix, dateFieldName, dateValue }) {
  const dedupeKey = `${game.id}-${dedupeSuffix}`;
  let sentCount = 0;

  for (const row of guildRows) {
    if (isPosted(row.guild_id, FEATURE, dedupeKey)) continue;

    const embed = buildEmbed({
      category: 'ofertas',
      title: `${titlePrefix}${game.title}`,
      description: game.description,
      footer: 'Epic Games Store',
      fields: [
        { name: dateFieldName, value: formatDate(dateValue) },
        { name: 'Precio normal', value: game.originalPrice ?? 'N/D' },
      ],
    });

    if (game.imageUrl) embed.setImage(game.imageUrl);
    embed.setURL(game.url);

    try {
      const channel = await client.channels.fetch(row.channel_id);
      await channel.send({
        content: row.role_id ? `<@&${row.role_id}>` : undefined,
        embeds: [embed],
      });
      markPosted(row.guild_id, FEATURE, dedupeKey);
      sentCount++;
    } catch (error) {
      logger.error(
        `No se pudo anunciar "${game.title}" en el guild ${row.guild_id} (canal ${row.channel_id}):`,
        error,
      );
    }
  }

  return sentCount;
}

async function task(client) {
  const response = await fetchWithRetry(API_URL);

  if (!response.ok) {
    throw new Error(`Epic Games API respondió ${response.status}`);
  }

  const payload = await response.json();
  const elements = payload?.data?.Catalog?.searchStore?.elements || [];
  const { current, upcoming } = classifyElements(elements);
  const guildRows = listEnabledByFeature(FEATURE);

  let totalSent = 0;

  for (const game of current) {
    totalSent += await announce({
      client,
      game,
      guildRows,
      dedupeSuffix: 'current',
      titlePrefix: '',
      dateFieldName: 'Gratis hasta',
      dateValue: game.endDate,
    });
  }

  for (const game of upcoming) {
    totalSent += await announce({
      client,
      game,
      guildRows,
      dedupeSuffix: 'upcoming',
      titlePrefix: 'Próximamente gratis: ',
      dateFieldName: 'Disponible desde',
      dateValue: game.startDate,
    });
  }

  logger.info(
    `[epic-free-games] ${current.length} juego(s) gratis ahora, ${upcoming.length} próximo(s), ${totalSent} anuncio(s) nuevo(s) enviado(s).`,
  );
}

module.exports = {
  name: 'epic-free-games',
  schedule: '0 9,21 * * *',
  task,
};
