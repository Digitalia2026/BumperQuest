// Servidor de Bumper Quest.
// Guarda y lee el progreso de cada jugador.
// - Jugador sin cuenta: se identifica con un código guardado en su navegador.
// - Jugador con cuenta de Telegram: inicia sesión con el botón de Telegram en la web,
//   o entra solo cuando el juego se abre desde Telegram. Telegram firma sus datos y aquí se verifican
//   con el token del bot (secreto BOT_TOKEN).

const ALLOWED_ORIGIN = "https://bumperquest.martinez-rosselyn2521.workers.dev";
const MAX_BYTES = 200 * 1024;
const ID_PATTERN = /^(tg-[0-9]{1,20}|[A-Za-z0-9-]{16,64})$/;
const AUTH_MAX_AGE = 24 * 60 * 60;
const BAG_LIMIT = 40;
const enc = new TextEncoder();

function corsHeaders() {
  return {
    "access-control-allow-origin": ALLOWED_ORIGIN,
    "access-control-allow-methods": "GET, PUT, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    "vary": "origin",
  };
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8" }, corsHeaders()),
  });
}

function toHex(bytes) {
  return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

async function hmacBytes(keyBytes, message) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function sha256Bytes(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

function freshAuth(authDate) {
  const t = Number(authDate);
  if (!t) return false;
  return Math.floor(Date.now() / 1000) - t < AUTH_MAX_AGE;
}

// Verifica los datos que entrega el botón "Iniciar sesión con Telegram" en la web.
async function verifyWidgetUser(fields, botToken) {
  const data = Object.assign({}, fields);
  const hash = String(data.hash || "");
  delete data.hash;
  const check = Object.keys(data)
    .filter(function (k) { return data[k] !== undefined && data[k] !== null; })
    .sort()
    .map(function (k) { return k + "=" + String(data[k]); })
    .join("\n");
  const secret = await sha256Bytes(botToken);
  return toHex(await hmacBytes(secret, check)) === hash;
}

// Verifica los datos que Telegram entrega cuando el juego se abre dentro de Telegram.
async function verifyWebAppUser(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash") || "";
  params.delete("hash");
  const check = Array.from(params.keys()).sort().map(function (k) { return k + "=" + params.get(k); }).join("\n");
  const secret = await hmacBytes(enc.encode("WebAppData"), botToken);
  if (toHex(await hmacBytes(secret, check)) !== hash) return null;
  if (!freshAuth(params.get("auth_date"))) return null;
  try {
    return JSON.parse(params.get("user") || "null");
  } catch (err) {
    return null;
  }
}

function num(v) {
  return typeof v === "number" && isFinite(v) ? v : 0;
}

function arr(v) {
  return Array.isArray(v) ? v : [];
}

// Une el progreso del navegador (anónimo) con el de la cuenta.
// Monedas y trofeos se suman. Héroes desbloqueados se unen. El equipo de la cuenta tiene prioridad.
function mergeProgress(anon, account) {
  if (!anon && !account) return null;
  if (!anon) return account;
  if (!account) return anon;

  const out = Object.assign({}, account);
  ["gold", "gems", "wheat", "wood", "iron", "chests", "trophies", "arenaTickets"].forEach(function (k) {
    out[k] = num(account[k]) + num(anon[k]);
  });
  out.maxWorldUnlocked = Math.max(1, num(account.maxWorldUnlocked), num(anon.maxWorldUnlocked));

  const accSkills = account.skills || {};
  const anonSkills = anon.skills || {};
  const skills = {};
  Object.keys(Object.assign({}, accSkills, anonSkills)).forEach(function (k) {
    skills[k] = Math.max(num(accSkills[k]), num(anonSkills[k]));
  });
  out.skills = skills;

  out.bag = arr(account.bag).concat(arr(anon.bag)).slice(0, BAG_LIMIT);

  const accHeroes = {};
  arr(account.heroes).forEach(function (h) { accHeroes[h.id] = h; });
  const anonHeroes = {};
  arr(anon.heroes).forEach(function (h) { anonHeroes[h.id] = h; });
  const ids = Object.keys(Object.assign({}, accHeroes, anonHeroes));
  out.heroes = ids.map(function (id) {
    const a = accHeroes[id] || {};
    const b = anonHeroes[id] || {};
    const accHasGear = a.gear && Object.keys(a.gear).some(function (s) { return !!a.gear[s]; });
    return {
      id: Number(id),
      unlocked: !!(a.unlocked || b.unlocked),
      activeInTeam: !!a.activeInTeam,
      gear: accHasGear ? a.gear : (b.gear || a.gear || null)
    };
  });
  return out;
}

async function readAccountProgress(env, id) {
  const row = await env.DB.prepare("SELECT progress FROM players WHERE id = ?").bind(id).first();
  return row && row.progress ? JSON.parse(row.progress) : null;
}

// Guarda la cuenta de Telegram con el progreso unido, y borra el progreso anónimo que ya se unió.
async function linkAccount(env, anonId, playerId, telegramId) {
  const accountProgress = await readAccountProgress(env, playerId);

  let anonExists = false;
  let anonProgress = null;
  if (anonId && !anonId.startsWith("tg-")) {
    const row = await env.DB.prepare("SELECT progress FROM players WHERE id = ?").bind(anonId).first();
    if (row) {
      anonExists = true;
      anonProgress = row.progress ? JSON.parse(row.progress) : null;
    }
  }

  const merged = mergeProgress(anonProgress, accountProgress);
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    "INSERT INTO players (id, telegram_id, progress, created_at, updated_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(id) DO UPDATE SET telegram_id = excluded.telegram_id, progress = excluded.progress, updated_at = excluded.updated_at"
  ).bind(playerId, telegramId, merged ? JSON.stringify(merged) : null, now, now).run();

  if (anonExists) {
    await env.DB.prepare("DELETE FROM players WHERE id = ?").bind(anonId).run();
  }
  return merged;
}

async function createSession(env, playerId) {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = toHex(bytes);
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("INSERT INTO sessions (token, player_id, created_at) VALUES (?, ?, ?)").bind(token, playerId, now).run();
  return token;
}

async function handleLogin(request, env, kind) {
  if (!env.BOT_TOKEN) return json({ error: "not_configured" }, 500);

  let body;
  try {
    body = JSON.parse(await request.text());
  } catch (err) {
    return json({ error: "invalid_json" }, 400);
  }
  const anonId = typeof body.anon_id === "string" && ID_PATTERN.test(body.anon_id) ? body.anon_id : null;

  let user = null;
  if (kind === "widget") {
    const u = body.user;
    if (!u || typeof u !== "object") return json({ error: "invalid_user" }, 400);
    const valid = (await verifyWidgetUser(u, env.BOT_TOKEN)) && freshAuth(u.auth_date);
    if (!valid) return json({ error: "invalid_signature" }, 401);
    user = u;
  } else {
    user = await verifyWebAppUser(String(body.initData || ""), env.BOT_TOKEN);
    if (!user) return json({ error: "invalid_signature" }, 401);
  }

  const telegramId = user && user.id !== undefined ? String(user.id) : "";
  if (!/^[0-9]{1,20}$/.test(telegramId)) return json({ error: "invalid_user" }, 400);

  try {
    const playerId = "tg-" + telegramId;
    const progress = await linkAccount(env, anonId, playerId, telegramId);
    const token = await createSession(env, playerId);
    return json({ token: token, player_id: playerId, progress: progress });
  } catch (err) {
    return json({ error: "database_unavailable" }, 500);
  }
}

function bearerToken(request) {
  const h = request.headers.get("authorization") || "";
  const m = h.match(/^Bearer\s+([A-Za-z0-9]{32,128})$/);
  return m ? m[1] : null;
}

async function getPlayer(env, id) {
  try {
    const progress = await readAccountProgress(env, id);
    return json({ progress: progress });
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
  try {
    await env.DB.prepare(
      "INSERT INTO players (id, progress, created_at, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(id) DO UPDATE SET progress = excluded.progress, updated_at = excluded.updated_at"
    ).bind(id, JSON.stringify(body.progress), now, now).run();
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

    if (url.pathname === "/api/auth/telegram" && request.method === "POST") {
      return handleLogin(request, env, "widget");
    }
    if (url.pathname === "/api/auth/webapp" && request.method === "POST") {
      return handleLogin(request, env, "webapp");
    }

    const match = url.pathname.match(/^\/api\/player\/([^/]+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (!ID_PATTERN.test(id)) return json({ error: "invalid_id" }, 400);

      if (id.startsWith("tg-")) {
        const token = bearerToken(request);
        let session = null;
        if (token) {
          try {
            session = await env.DB.prepare("SELECT player_id FROM sessions WHERE token = ?").bind(token).first();
          } catch (err) {
            return json({ error: "database_unavailable" }, 500);
          }
        }
        if (!session || session.player_id !== id) return json({ error: "unauthorized" }, 401);
      }

      if (request.method === "GET") return getPlayer(env, id);
      if (request.method === "PUT") return savePlayer(request, env, id);
      return json({ error: "method_not_allowed" }, 405);
    }

    return json({ error: "not_found" }, 404);
  },
};
