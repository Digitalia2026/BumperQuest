// Servidor de Bumper Quest.
// Guarda y lee el progreso de cada jugador. Todavía no verifica la identidad de Telegram:
// por ahora el jugador se identifica con un código que vive en su navegador.

const ALLOWED_ORIGIN = "https://bumperquest.martinez-rosselyn2521.workers.dev";
const MAX_BYTES = 200 * 1024;
const ID_PATTERN = /^[A-Za-z0-9-]{16,64}$/;

function corsHeaders() {
  return {
    "access-control-allow-origin": ALLOWED_ORIGIN,
    "access-control-allow-methods": "GET, PUT, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "origin",
  };
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8" }, corsHeaders()),
  });
}

async function getPlayer(env, id) {
  try {
    const row = await env.DB.prepare("SELECT progress FROM players WHERE id = ?").bind(id).first();
    if (!row || !row.progress) return json({ progress: null });
    return json({ progress: JSON.parse(row.progress) });
  } catch (err) {
    return json({ error: "database_unavailable" }, 500);
  }
}

async function savePlayer(request, env, id) {
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: "too_large" }, 413);

  let body;
  try {
    body = JSON.parse(text);
  } catch (err) {
    return json({ error: "invalid_json" }, 400);
  }
  if (!body || typeof body.progress !== "object" || body.progress === null) {
    return json({ error: "invalid_progress" }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const progressText = JSON.stringify(body.progress);
  try {
    await env.DB.prepare(
      "INSERT INTO players (id, progress, created_at, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET progress = excluded.progress, updated_at = excluded.updated_at"
    ).bind(id, progressText, now, now).run();
    return json({ ok: true });
  } catch (err) {
    return json({ error: "database_unavailable" }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "bumperquest-api" });
    }

    if (url.pathname === "/api/db-check") {
      try {
        const row = await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: true, database: row });
      } catch (err) {
        return json({ ok: false, error: "database_unavailable" }, 500);
      }
    }

    const match = url.pathname.match(/^\/api\/player\/([^/]+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (!ID_PATTERN.test(id)) return json({ error: "invalid_id" }, 400);
      if (request.method === "GET") return getPlayer(env, id);
      if (request.method === "PUT") return savePlayer(request, env, id);
      return json({ error: "method_not_allowed" }, 405);
    }

    return json({ error: "not_found" }, 404);
  },
};
