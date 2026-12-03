# Servidor de Bumper Quest (Cloudflare)

Esta carpeta contiene el servidor del juego. Todavía está en fase de prueba.

## Qué hay aquí

- `src/index.js`: el servidor. Por ahora solo responde para confirmar que funciona.
- `wrangler.toml`: la configuración que le dice a Cloudflare cómo publicarlo.
- `schema.sql`: la estructura de la base de datos (cómo se guardan los jugadores).

## Estado

- El juego (`index.html`, `game.js`, `rpg.js`, etc.) todavía **no** usa este servidor.
- La base de datos **aún no está creada** en Cloudflare. Falta el identificador en `wrangler.toml`.
- No hay verificación de identidad de Telegram todavía.

## Pasos pendientes

1. Crear la base de datos en Cloudflare y pegar su identificador en `wrangler.toml`.
2. Aplicar `schema.sql` a esa base de datos.
3. Publicar el servidor y probar las dos direcciones: `/api/health` y `/api/db-check`.
