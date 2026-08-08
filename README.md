# Devvex_Bot

Bot de Discord con comandos de moderacion, utilidad, diversion e integracion con IA (Hermes via OpenRouter).

## Estructura

```
src/
  index.js              -> punto de entrada, carga comandos y eventos
  deploy-commands.js    -> registra los slash commands en Discord
  commands/
    moderation/          kick, ban, timeout
    utility/              ping, ayuda
    fun/                  8ball
    ai/                   preguntar (Hermes)
    config/                config (canal, rol, ver, on, off)
    ofertas/               oferta, ofertas (top), watchlist (add, list, remove), deals
  events/
    ready.js
    interactionCreate.js
  services/
    hermes.js            -> cliente para OpenRouter
    db.js                -> conexion SQLite (data/bot.db)
    guildConfig.js        -> acceso a la tabla guild_config
    postedItems.js        -> dedupe de publicaciones automaticas
    watchlist.js           -> acceso a la tabla watchlist
    cheapshark.js          -> cliente para la API de CheapShark
    redditDeals.js         -> feed RSS de r/buildapcsales y r/GameDeals
    promoDescuentos.js      -> feed RSS de PromoDescuentos (Mexico/LatAm)
    dealsKeywords.js        -> categorias y filtro por palabra clave (ES/EN)
    dealsAggregator.js      -> combina las fuentes de ofertas de hardware
  jobs/
    index.js              -> carga y programa cada archivo { name, schedule, task } con node-cron
    epicFreeGames.js       -> juegos gratis de Epic Games Store
    ofertasTop.js          -> ofertas >=75% de descuento (CheapShark)
    watchlistCheck.js      -> avisa por DM cuando baja el precio de un juego vigilado
    hardwareDeals.js       -> ofertas de hardware/consolas desde Reddit
  utils/
    logger.js              -> logs con nivel y timestamp
    embeds.js               -> constructor de embeds con estilo consistente
```

## Configuracion

1. Instala dependencias:
   ```
   npm install
   ```

2. Copia `.env.example` a `.env` y completa los valores:
   - `DISCORD_TOKEN`: pestaña "Bot" del Developer Portal (Reset Token si no lo tienes guardado).
   - `CLIENT_ID`: el "Identificador de la aplicacion" (visible en Informacion general).
   - `GUILD_ID`: ID de tu servidor de pruebas (activa el modo desarrollador en Discord y clic derecho sobre el servidor > Copiar ID). Dejalo vacio para registrar comandos globalmente (tarda hasta 1h en propagarse).
   - `OPENROUTER_API_KEY`: crea una cuenta en openrouter.ai y genera una API key.
   - `HERMES_MODEL`: modelo de Hermes a usar (revisa el catalogo de OpenRouter, la disponibilidad de modelos gratuitos cambia).

3. En el Developer Portal, pestaña "Bot", activa los intents que necesites (por ahora solo se usan los basicos, no hace falta ninguno privilegiado).

4. Registra los comandos slash:
   ```
   npm run deploy
   ```

5. Inicia el bot:
   ```
   npm start
   ```

## Invitar el bot a un servidor

En el Developer Portal > OAuth2 > URL Generator, selecciona el scope `bot` y `applications.commands`, marca los permisos que necesites (Kick Members, Ban Members, Moderate Members, Send Messages...) y usa la URL generada para invitarlo.

## Comandos incluidos

- `/kick`, `/ban`, `/timeout` - moderacion (requieren permisos correspondientes)
- `/ping` - latencia del bot
- `/ayuda` - lista todos los comandos
- `/8ball` - bola magica
- `/preguntar` - le pregunta algo al modelo Hermes
- `/config canal|rol|ver|on|off` - configura canal/rol/estado por funcion en el servidor (requiere `ManageGuild`)
- `/oferta <juego>` - mejor precio actual de un juego (CheapShark)
- `/ofertas top [descuento_minimo]` - mejores rebajas del momento (CheapShark)
- `/watchlist add|list|remove` - avisa por DM cuando un juego baja del precio objetivo
- `/deals <categoria>` - ofertas recientes de hardware/consolas (gpu, ssd, monitor, consolas) desde Reddit y PromoDescuentos (Mexico/LatAm)

Ademas, con `/config canal <feature> <canal>` se pueden activar publicaciones automaticas por servidor:
juegos gratis de Epic Games (`epic`), ofertas con fuerte descuento (`ofertas`) y ofertas de hardware (`hardware`).

## Siguientes pasos

La planeacion de las proximas funciones (musica, noticias y updates, ofertas de juegos,
consolas y componentes gamer, niveles, sorteos y mas) esta en [ROADMAP.md](ROADMAP.md).
