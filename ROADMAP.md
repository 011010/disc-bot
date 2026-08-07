# Roadmap de Devvex_Bot

Planeacion de las siguientes funciones. Nada de esto esta implementado todavia: este
documento define **que** se va a construir, **como** conviene hacerlo y en **que orden**.

Estado actual (v1.0.0): moderacion (`/kick`, `/ban`, `/timeout`), utilidad (`/ping`, `/ayuda`),
diversion (`/8ball`) e IA (`/preguntar` via Hermes/OpenRouter). Sin persistencia,
sin tareas programadas, solo el intent `Guilds`.

---

## Fase 0 - Base tecnica (hay que hacerla antes que el resto)

Casi todas las funciones de abajo necesitan tres cosas que el bot todavia no tiene.
Sale mas barato construirlas una vez que parchearlas feature por feature.

### 0.1 Persistencia por servidor

- **Que:** guardar configuracion por guild (canal de noticias, canal de ofertas, roles a
  mencionar, filtros activos) y estado (que noticia/oferta ya se publico, para no duplicar).
- **Como:** SQLite con `better-sqlite3` (sincrono, cero servidor, un archivo `data/bot.db`).
  Si algun dia el bot crece a muchos servidores, migrar a Postgres.
- **Tablas iniciales:**
  - `guild_config(guild_id, feature, channel_id, role_id, enabled, opciones_json)`
  - `posted_items(guild_id, feature, item_id, posted_at)` -> clave de deduplicacion
- **Comandos nuevos:** `/config canal <feature> <canal>`, `/config rol <feature> <rol>`,
  `/config ver`, `/config off <feature>`. Todos con permiso `ManageGuild`.
- Añadir `data/` al `.gitignore`.

### 0.2 Scheduler

- **Que:** ejecutar tareas cada X tiempo (revisar ofertas, feeds de noticias, etc.).
- **Como:** `node-cron`, con un cargador `src/jobs/` equivalente al de `commands/` y
  `events/` que ya existe en `index.js`.
- **Reglas:** cada job se envuelve en try/catch (un fallo de API no debe tumbar el bot),
  y respeta un intervalo minimo razonable para no abusar de las APIs externas.

### 0.3 Utilidades compartidas

- `src/services/http.js`: fetch con timeout, reintentos con backoff y User-Agent propio.
- `src/utils/embeds.js`: constructores de embeds con estilo consistente (color por
  categoria, footer, timestamp).
- `src/utils/logger.js`: logs con nivel y timestamp (ahora solo hay `console`).
- Manejo de errores centralizado en `interactionCreate.js` (ya deberia responder
  siempre algo al usuario aunque el comando reviente).

---

## Fase 1 - Ofertas y juegos gratis

Es la funcion con mejor relacion valor/esfuerzo: APIs publicas, estables y sin coste.

### 1.1 Juegos gratis de Epic Games

- **Fuente:** API publica de promociones de la Epic Games Store (sin API key ni auth).
- **Job:** revisar 1-2 veces al dia; publicar embed con portada, titulo, fechas de la
  promocion y enlace directo. Anunciar tambien los "proximos" juegos gratis.
- **Dedupe:** por id de oferta en `posted_items`.

### 1.2 Ofertas de juegos PC (`/oferta`, alertas automaticas)

- **Fuente:** [CheapShark](https://apidocs.cheapshark.com/) - gratis, sin API key, agrega
  Steam, GOG, Humble, Fanatical, GMG y 30+ tiendas. Devuelve precio, % de descuento,
  minimo historico y rating.
- **Comandos:**
  - `/oferta <juego>` - busca el mejor precio actual de un juego concreto.
  - `/ofertas top [descuento_minimo]` - las mejores rebajas del momento.
  - `/watchlist add <juego> <precio>` - avisa por DM cuando baje de ese precio
    (necesita la tabla de persistencia de la Fase 0).
- **Job automatico:** publicar en el canal configurado las ofertas que superen un umbral
  (ej. >75% de descuento o minimo historico), filtrables por guild.
- **Alternativa/complemento:** IsThereAnyDeal tiene mas tiendas pero requiere API key;
  dejarlo como fuente secundaria si CheapShark se queda corto.

### 1.3 Consolas y componentes gamer

Aqui **no existe una API publica y gratuita decente**. Las opciones reales, de mas a
menos recomendable:

1. **Feeds RSS de comunidades de ofertas** (recomendado para empezar): Reddit expone RSS
   nativo, p. ej. `r/buildapcsales`, `r/GameDeals`, `r/consoledeals`. Cero coste, cero
   scraping, y la comunidad ya filtra lo que vale la pena. Se puede filtrar por palabra
   clave (GPU, SSD, PS5, monitor...) antes de publicar.
2. **Keepa / Amazon PA-API** para precios de Amazon: Keepa es de pago y PA-API exige
   cuenta de afiliado con ventas previas. Solo si el bot llega a tener trafico real.
3. **Scraping directo de tiendas**: descartado por ahora - se rompe constantemente y
   entra en terreno gris con los terminos de uso de cada tienda.

**Decision:** empezar por RSS (opcion 1) con filtros por palabra clave configurables por
servidor. Comando `/deals gpu`, `/deals consolas`, y job automatico al canal de ofertas.

---

## Fase 2 - Noticias y updates

### 2.1 Motor de feeds generico

- **Como:** `rss-parser` + tabla de feeds suscritos por guild.
- **Comandos:** `/noticias add <url> [canal]`, `/noticias list`, `/noticias remove <id>`.
- **Dedupe** por GUID/link del item; publicar solo entradas posteriores al alta del feed
  (evita el spam de 50 mensajes al suscribirse).
- **Formato:** embed con titulo, fuente, imagen si el feed la trae y resumen recortado.
  Opcional: usar Hermes (`services/hermes.js`, ya existe) para resumir en 2 lineas.

### 2.2 Fuentes concretas a preconfigurar

- **Patch notes de Steam:** API oficial de noticias de Steam por AppID -> `/parchnotas <juego>`
  y seguimiento automatico de los juegos que siga el servidor.
- **Canales de YouTube:** YouTube publica RSS por canal; sirve para avisar de videos nuevos.
- **Blogs gaming / hardware:** cualquier sitio con RSS entra por el motor generico.
- **Nota:** X/Twitter ya no tiene RSS ni API gratis util; si se quiere seguir cuentas,
  la via practica es un mirror RSS de terceros, con la fragilidad que eso implica.

### 2.3 Anuncios propios

- `/anuncio <canal> <mensaje>` con editor de embed y mencion opcional de rol,
  para updates del propio servidor o del bot. Permiso `ManageMessages`.

---

## Fase 3 - Musica

Es la funcion mas pedida y tambien **la mas fragil de mantener**. Conviene entrar con
expectativas claras.

### Realidad del terreno

- discord.js por si solo no reproduce audio: hace falta `@discordjs/voice` mas un
  extractor de streams, o un servidor de audio externo.
- Groovy y Rythm cerraron en 2021 tras recibir cartas de cese de YouTube. Los bots que
  siguen funcionando extraen el audio de YouTube sin API oficial, lo que va contra sus
  terminos de servicio y se rompe cada vez que YouTube cambia algo.
- Spotify **no** permite reproducir su audio via API: los bots leen el titulo de la
  pista en Spotify y buscan el audio en otra fuente.

### Decision de arquitectura

- **Opcion elegida: Lavalink autohospedado** (servidor Java aparte) con un cliente de
  Node. Es lo mas estable a largo plazo: el audio se procesa fuera del proceso del bot,
  soporta varias fuentes via plugins y aguanta colas largas sin ahogar al bot.
- **Alternativa mas simple:** `discord-player` sobre `@discordjs/voice`, todo dentro del
  mismo proceso. Se monta en una tarde pero sufre mas con los bloqueos de YouTube y con
  el uso de CPU.
- **Fuentes:** priorizar SoundCloud y Bandcamp (mucho menos hostiles), tratar YouTube
  como fuente best-effort que puede caer en cualquier momento.

### Requisitos tecnicos

- Añadir el intent `GuildVoiceStates` en `index.js` y el permiso de Conectar/Hablar en la
  URL de invitacion.
- Java 17+ y el `.jar` de Lavalink corriendo (local o VPS) si se va por esa via.
- Estado de reproduccion por guild (cola, volumen, modo repeticion) en memoria,
  con limpieza al desconectar.

### Comandos

`/play <busqueda|url>`, `/skip`, `/stop`, `/pause`, `/resume`, `/queue`, `/nowplaying`,
`/volume`, `/loop`, `/shuffle`, `/seek`, `/disconnect`.
Extras: auto-desconexion tras X minutos inactivo, y panel con botones
(pausa/skip/stop) en el mensaje de "reproduciendo ahora".

---

## Fase 4 - Comunidad y "algunas cosas mas"

Ordenadas por lo que suele aportar mas a un servidor gamer:

- **Sistema de niveles/XP:** XP por mensaje con cooldown antispam, `/rank`, `/top`,
  roles automaticos por nivel. Necesita el intent privilegiado `MessageContent`
  (activarlo en el Developer Portal) y la persistencia de la Fase 0.
- **Sorteos (giveaways):** `/sorteo crear <premio> <duracion> <ganadores>` con boton de
  participacion, reroll y anuncio automatico. Muy usado para keys de juegos, encaja con
  la Fase 1.
- **Bienvenidas y despedidas:** mensaje configurable + rol automatico al entrar
  (intent `GuildMembers`).
- **Logs de moderacion:** canal de auditoria con kicks, bans, timeouts, mensajes
  borrados y ediciones. Complementa los comandos de moderacion que ya existen.
- **Automoderacion:** filtro de palabras, anti-invite, anti-spam de menciones,
  con warns acumulables y castigo escalonado.
- **Tickets de soporte:** boton que abre un canal privado, `/cerrar` con transcripcion.
- **Roles por reaccion / botones:** self-assign de roles de juego (LoL, Valorant, CS...),
  util para luego pingear solo a quien le interesa cada oferta o noticia.
- **Perfil de Steam:** `/steam <usuario>` con horas jugadas, logros y juegos recientes
  via la API publica de Steam.
- **Memoria en `/preguntar`:** ahora cada pregunta es independiente; guardar las ultimas
  N interacciones por usuario/canal para poder conversar.
- **Recordatorios:** `/recordar <tiempo> <texto>` con aviso por DM o en el canal.

---

## Orden de ejecucion propuesto

| # | Bloque | Por que en este orden | Esfuerzo |
|---|--------|----------------------|----------|
| 1 | Fase 0 (SQLite + cron + utils) | Todo lo demas depende de esto | Medio |
| 2 | Epic gratis + CheapShark | APIs gratis y estables, valor inmediato | Bajo |
| 3 | Motor RSS (noticias + deals de hardware) | Reutiliza el scheduler y el dedupe | Medio |
| 4 | Comunidad: niveles, sorteos, bienvenidas, logs | Alto impacto, sin dependencias externas | Medio |
| 5 | Musica | Lo mas caro de montar y de mantener | Alto |

La musica va al final a proposito: es la que mas ilusion hace y la que mas mantenimiento
va a exigir. Con las fases 1-4 el bot ya es util todos los dias sin depender de nada
que se pueda romper de un dia para otro.

---

## Dependencias nuevas previstas

```
better-sqlite3   -> persistencia
node-cron        -> tareas programadas
rss-parser       -> feeds de noticias y ofertas
@discordjs/voice -> audio (Fase 3)
+ cliente de Lavalink (o discord-player como alternativa)
```

## Variables de entorno nuevas previstas

```
DATABASE_PATH=data/bot.db
LAVALINK_HOST=
LAVALINK_PORT=
LAVALINK_PASSWORD=
STEAM_API_KEY=          # opcional, para /steam y patch notes
ITAD_API_KEY=           # opcional, fuente secundaria de ofertas
```
