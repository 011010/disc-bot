# syntax=docker/dockerfile:1
# Bot de Discord: proceso de larga duración, no expone puertos.

FROM node:24-alpine AS deps
WORKDIR /app

# better-sqlite3 es nativo: en Alpine necesita toolchain para compilar
# si no hay prebuild para musl.
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine AS runner
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /root/.cache/node/corepack
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S nodejs && adduser -S bot -G nodejs

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

# La base SQLite vive en /app/data y debe sobrevivir a los rebuilds.
RUN mkdir -p /app/data && chown -R bot:nodejs /app/data

USER bot
VOLUME ["/app/data"]
CMD ["node", "src/index.js"]
