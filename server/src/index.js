// Servidor de Bumper Quest (versión inicial de prueba).
// Por ahora solo sirve para comprobar que el servidor responde y que la base de datos está conectada.
// Todavía no guarda progreso de jugadores ni verifica identidad de Telegram.

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "GET") {
      return json({ error: "method_not_allowed" }, 405);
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

    return json({ error: "not_found" }, 404);
  },
};
