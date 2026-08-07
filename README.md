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
  events/
    ready.js
    interactionCreate.js
  services/
    hermes.js            -> cliente para OpenRouter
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

## Siguientes pasos sugeridos

- Sistema de logs de moderacion en un canal.
- Auto-moderacion (filtro de palabras, anti-spam).
- Persistencia (base de datos) para configuracion por servidor.
- Conversacion con memoria para `/preguntar` (actualmente cada pregunta es independiente).
