 let state = {
  gold: 120, gems: 10, wheat: 15, wood: 30, iron: 25,
  chests: 2, trophies: 0, arenaTickets: 5,
  isVip: false,
  soundOn: true, volume: 70,
  currentWorld: 1, maxWorldUnlocked: 1, wave: 1, missionKills: 0, missionTarget: 30,
  skills: {},
  bag: [],
  myListings: [],
  heroes: GAME_DATA.heroes.map(h => ({
    ...h,
    currentHp: h.maxHp,
    activeInTeam: h.id === 0,
    gear: { weapon: null, helmet: null, shield: null, boots: null }
  }))
};

const TIER_ORDER = ["Común", "Raro", "Épico", "Legendario", "Mítico"];
const TIER_COST_MULT = { "Común": 1, "Raro": 2, "Épico": 3, "Legendario": 5, "Mítico": 8 };
const CLASS_LABELS = {
  warrior: "Guerrero",
  archer: "Arquero",
  knight: "Caballero",
  healer: "Mago Curador",
  mage: "Mago Elemental"
};

// ====== TIENDA GRAM ======
// El pago está en modo SIMULADO mientras estamos en pruebas.
// Cuando estemos listos para cobrar de verdad, se activa el envío real.
const WALLET_RECEIVER = "UQBQewGESnxUTWHqJN5OF0CBDupFMAx9nwDLzxkH8i8lc6bD";
const PAYMENT_MODE = "simulated"; // "simulated" o "real"

const GRAM_PACKAGES = [
  { id: "vip",       name: "👑 VIP Mensual",     gram: 5, gems: 0,    badge: "VIP +50% Drops",     isVip: true },
  { id: "handful",   name: "💎 Puñado de Gemas", gram: 1, gems: 300,  badge: null },
  { id: "bag",       name: "💎 Bolsa de Gemas",  gram: 3, gems: 900,  badge: null },
  { id: "kingchest", name: "👑 Cofre del Rey",   gram: 7, gems: 3000, badge: "30% OFF (antes 10 GRAM)" }
];

const RANKING_BOTS = [
  { name: "DragonSlayer", trophies: 3250, power: 140 },
  { name: "LunaArcana", trophies: 1850, power: 95 },
  { name: "Kaelen_99", trophies: 1120, power: 68 },
  { name: "ValkiriaPRO", trophies: 640, power: 45 },
  { name: "SombraVeloz", trophies: 410, power: 32 },
  { name: "GranjeroRex", trophies: 180, power: 18 },
  { name: "NovatoFeliz", trophies: 75, power: 10 },
  { name: "SlimeMaster", trophies: 25, power: 6 }
];

function getLeagueName(t) {
  if (t >= 3000) return "👑 Liga Leyenda";
  if (t >= 1500) return "💎 Liga Diamante";
  if (t >= 800) return "🥇 Liga Oro";
  if (t >= 300) return "🥈 Liga Plata";
  return "🥉 Liga Bronce";
}

function getGearPower(item) {
  if (!item) return 0;
  // Valores por defecto para objetos viejos o de prueba que no traen base/lvl/tier (evita NaN).
  const tierMult = (GAME_DATA.tiers[item.tier] || GAME_DATA.tiers["Común"]).mult;
  const base = Number(item.base) || 3;
  const lvl = Number(item.lvl) || 1;
  return Math.round((base + (lvl - 1) * 2) * tierMult);
}

function getTeamPower() {
  let total = 0;
  state.heroes.forEach(h => {
    if (!h.unlocked || !h.activeInTeam) return;
    total += Math.round((h.maxHp / 10) + h.baseAtk + h.baseDef);
    ['weapon', 'helmet', 'shield', 'boots'].forEach(s => { total += getGearPower(h.gear[s]); });
  });
  const atkBonus = 1 + (getSkillLvl("atk") * 0.08) + (getSkillLvl("pvpPower") * 0.06);
  return Math.round(total * atkBonus);
}

function toggleVip() {
  state.isVip = !state.isVip;
  updateUI();
}

function openInBrowser() {
  const urlActual = window.location.href;

  if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openLink) {
    try {
      window.Telegram.WebApp.openLink(urlActual, { try_browser: true, external: true });
    } catch (e) {
      window.open(urlActual, '_blank');
    }
  } else {
    window.open(urlActual, '_blank');
  }
}

// ====== PERFIL Y SONIDO ======
let audioCtx = null;
let lastHitSound = 0;

function loadSoundSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('bq_sound') || 'null');
    if (saved) {
      state.soundOn = saved.soundOn !== false;
      if (typeof saved.volume === 'number') state.volume = saved.volume;
    }
  } catch (e) { /* si no se puede leer, se usan los valores por defecto */ }
}

function saveSoundSettings() {
  try {
    localStorage.setItem('bq_sound', JSON.stringify({ soundOn: state.soundOn, volume: state.volume }));
  } catch (e) { /* si no se puede guardar, el ajuste dura solo esta sesión */ }
}

// Sonidos creados con el propio navegador (no necesita archivos de audio).
function playSound(kind) {
  if (!state.soundOn || state.volume <= 0) return;
  if (kind === "hit") {
    const now = Date.now();
    if (now - lastHitSound < 90) return;
    lastHitSound = now;
  }
  const notes = {
    hit:   [[220, 0.06, "square"]],
    click: [[880, 0.05, "sine"]],
    chest: [[523, 0.10, "triangle"], [659, 0.10, "triangle"], [784, 0.16, "triangle"]],
    win:   [[523, 0.12, "sine"], [659, 0.12, "sine"], [784, 0.20, "sine"]],
    lose:  [[330, 0.15, "sawtooth"], [196, 0.30, "sawtooth"]]
  };
  const seq = notes[kind];
  if (!seq) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const vol = (state.volume / 100) * 0.15;
    let t = audioCtx.currentTime;
    seq.forEach(([freq, dur, type]) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur);
      t += dur;
    });
  } catch (e) { /* si el navegador no tiene audio, el juego sigue igual */ }
}

function openProfile() {
  renderProfile();
  document.getElementById('profile-modal').style.display = 'flex';
  playSound("click");
}

function closeProfile() {
  document.getElementById('profile-modal').style.display = 'none';
}

function renderProfile() {
  const tgUser = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user) || null;
  const who = (session && session.user) ? session.user : tgUserInfo(tgUser);
  const avatar = document.getElementById('profile-avatar');
  avatar.textContent = "";
  if (who && who.photo) {
    const img = document.createElement('img');
    img.src = who.photo;
    img.alt = "Foto de perfil";
    avatar.appendChild(img);
  } else {
    avatar.textContent = "🙂";
  }
  document.getElementById('profile-name').innerText = who ? who.name : "Jugador";
  document.getElementById('profile-league').innerText = getLeagueName(state.trophies);
  document.getElementById('profile-trophies').innerText = state.trophies + " 🏆";
  document.getElementById('sound-toggle').innerText = state.soundOn ? "Sonido: ON" : "Sonido: OFF";
  document.getElementById('volume-range').value = state.volume;
  document.getElementById('volume-label').innerText = state.volume + "%";
  renderAccount();
}

function renderAccount() {
  const info = document.getElementById('account-info');
  const box = document.getElementById('tg-login');
  if (session) {
    info.innerText = "Sesión iniciada con Telegram. Tu progreso se guarda en tu cuenta.";
    box.innerHTML = "";
  } else if (inTelegram()) {
    info.innerText = "Entraste desde Telegram: tu cuenta se conecta automáticamente.";
    box.innerHTML = "";
  } else {
    info.innerText = "Sin cuenta. Inicia sesión con Telegram para guardar tu progreso en tu cuenta.";
    mountWidget(box);
  }
}

function mountWidget(box) {
  if (!box || box.hasChildNodes()) return;
  const s = document.createElement('script');
  s.src = "https://telegram.org/js/telegram-widget.js?22";
  s.async = true;
  s.setAttribute('data-telegram-login', 'BumperQuestGameBot');
  s.setAttribute('data-size', 'large');
  s.setAttribute('data-radius', '12');
  s.setAttribute('data-request-access', 'write');
  s.setAttribute('data-onauth', 'onTelegramAuth(user)');
  box.appendChild(s);
}

function showLoginScreen() {
  document.body.classList.add('logged-out');
  document.getElementById('login-screen').style.display = 'flex';
  const note = document.getElementById('login-note');
  if (inTelegram()) {
    note.innerText = "No se pudo conectar tu cuenta de Telegram. Vuelve a abrir el juego.";
  } else {
    note.innerText = "";
    mountWidget(document.getElementById('login-tg'));
  }
}

let gameLoading = false;
// true cuando los recursos ya se cargaron en esta página (F5, recargar o abrir la pestaña de nuevo reinician esto)
let gameAssetsReady = false;
async function enterGame() {
  if (gameAssetsReady) {
    // Ya cargado: no mostrar la pantalla de carga otra vez
    document.getElementById('login-screen').style.display = 'none';
    document.body.classList.remove('logged-out');
    if (typeof startGame === 'function') startGame();
    return;
  }
  if (gameLoading) return;
  gameLoading = true;

  const loadingScreen = document.getElementById('loading-screen');
  const loadingMessage = document.getElementById('loading-message');
  const retryButton = document.getElementById('loading-retry');
  document.getElementById('login-screen').style.display = 'none';
  loadingScreen.style.display = 'flex';
  loadingMessage.innerText = "Cargando los recursos del juego...";
  retryButton.style.display = 'none';
  updateLoadingProgress(0);

  try {
    await preloadGameAssets(updateLoadingProgress);
    gameAssetsReady = true;
    updateLoadingProgress(100);
    await new Promise(resolve => setTimeout(resolve, 250));
    document.body.classList.remove('logged-out');
    loadingScreen.style.display = 'none';
    if (typeof startGame === 'function') startGame();
  } catch (e) {
    console.error("No se pudieron cargar los recursos del juego.", e);
    loadingMessage.innerText = "No se pudieron cargar los sprites. Comprueba tu conexión e inténtalo de nuevo.";
    retryButton.style.display = 'inline-block';
  } finally {
    gameLoading = false;
  }
}

function updateLoadingProgress(percent) {
  document.getElementById('loading-progress').value = percent;
  document.getElementById('loading-percent').innerText = percent + "%";
}

function retryGameLoading() {
  enterGame();
}

document.addEventListener('visibilitychange', () => {
  // Solo reintenta si la carga inicial no terminó; al cambiar de pestaña no se vuelve a mostrar la carga
  if (document.visibilityState === 'visible' && session && !gameAssetsReady && !document.body.classList.contains('logged-out')) {
    enterGame();
  }
});

function showLoginError(msg) {
  const note = document.getElementById('login-note');
  if (note) note.innerText = msg;
}

function comingSoon(name) {
  playSound("click");
  alert(`🚧 ${name}: próximamente.`);
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  saveSoundSettings();
  renderProfile();
  playSound("click");
}

function setVolume(v) {
  state.volume = Number(v);
  saveSoundSettings();
  document.getElementById('volume-label').innerText = state.volume + "%";
}

loadSoundSettings();

// ====== CUENTA Y PROGRESO EN EL SERVIDOR ======
const API_BASE = "https://bumperquest-api.martinez-rosselyn2521.workers.dev";
const SESSION_KEY = "bq_session";
const ANON_KEY = "bq_player_id";
let session = readSession();
let playerId = session ? session.player_id : getAnonId();
let progressReady = false;
let saveTimer = null;

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
}

function makeId() {
  return (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : "p" + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

function getAnonId() {
  let id = null;
  try { id = localStorage.getItem(ANON_KEY); } catch (e) {}
  if (!id) {
    id = makeId();
    try { localStorage.setItem(ANON_KEY, id); } catch (e) {}
  }
  return id;
}

function authHeaders() {
  return session ? { authorization: "Bearer " + session.token } : {};
}

function inTelegram() {
  return !!(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData);
}

function tgUserInfo(u) {
  return u ? { name: u.first_name || "Jugador", photo: u.photo_url || null } : null;
}

function buildProgress() {
  return {
    gold: state.gold, gems: state.gems, wheat: state.wheat, wood: state.wood, iron: state.iron,
    chests: state.chests, trophies: state.trophies, arenaTickets: state.arenaTickets,
    currentWorld: state.currentWorld, maxWorldUnlocked: state.maxWorldUnlocked,
    missionKills: state.missionKills, missionTarget: state.missionTarget,
    skills: state.skills, bag: state.bag, myListings: state.myListings,
    heroes: state.heroes.map(h => ({ id: h.id, unlocked: h.unlocked, activeInTeam: h.activeInTeam, gear: h.gear }))
  };
}

function applyProgress(p) {
  ["gold", "gems", "wheat", "wood", "iron", "chests", "trophies", "arenaTickets", "currentWorld", "maxWorldUnlocked", "missionKills", "missionTarget"].forEach(k => {
    if (typeof p[k] === "number") state[k] = p[k];
  });
  if (p.skills && typeof p.skills === "object") state.skills = p.skills;
  if (Array.isArray(p.bag)) state.bag = p.bag;
  if (Array.isArray(p.myListings)) state.myListings = p.myListings;
  if (Array.isArray(p.heroes)) {
    p.heroes.forEach(saved => {
      const hero = state.heroes.find(h => h.id === saved.id);
      if (!hero) return;
      hero.unlocked = hero.id === 0 ? true : !!saved.unlocked;
      hero.activeInTeam = !!saved.activeInTeam;
      if (saved.gear && typeof saved.gear === "object") hero.gear = saved.gear;
    });
  }
}

function refreshAfterProgress() {
  spawnWave(true);
  syncEntities();
  renderHeroes();
  renderBag();
  renderUpgradeList();
  renderSkills();
  updateUI();
}

// TEMPORAL (prueba): saldo de gemas de prueba para probar todos los personajes.
// Se da una vez por pestaña. Para quitarlo: borrar este bloque y la línea marcada como TEMPORAL en loadProgress.
const TEST_GEMS_TEMP = 5000;
function applyTestGemsOnce() {
  const key = "bq_test_gems_" + playerId;
  if (sessionStorage.getItem(key)) return;
  state.gems += TEST_GEMS_TEMP;
  sessionStorage.setItem(key, "1");
  scheduleSave();
}
// FIN TEMPORAL

async function loadProgress() {
  try {
    const res = await fetch(API_BASE + "/api/player/" + playerId, { headers: authHeaders() });
    if (res.status === 401) {
      localStorage.removeItem(SESSION_KEY);
      session = null;
      showLoginScreen();
      return;
    }
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (data.progress) applyProgress(data.progress);
    applyTestGemsOnce(); // TEMPORAL (prueba) — quitar esta línea junto con el bloque de abajo
    progressReady = true;
    refreshAfterProgress();
    saveProgressNow();
    enterGame();
  } catch (e) {
    console.warn("No se pudo conectar con el servidor.", e);
    showLoginScreen();
    showLoginError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
  }
}

function saveProgressNow() {
  if (!progressReady || !session) return Promise.resolve();
  clearTimeout(saveTimer);
  return fetch(API_BASE + "/api/player/" + playerId, {
    method: "PUT",
    headers: Object.assign({ "content-type": "application/json" }, authHeaders()),
    body: JSON.stringify({ progress: buildProgress() }),
    keepalive: true
  }).catch(e => console.warn("No se pudo guardar el progreso.", e));
}

function scheduleSave() {
  if (!progressReady) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveProgressNow, 1500);
}

// Inicia sesión con Telegram: une el progreso del navegador con la cuenta.
async function authenticate(path, payload, who) {
  try {
    await saveProgressNow();
    const res = await fetch(API_BASE + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ anon_id: getAnonId() }, payload))
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    session = { token: data.token, player_id: data.player_id, user: who };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) {}
    playerId = data.player_id;
    if (data.progress) applyProgress(data.progress);
    progressReady = true;
    refreshAfterProgress();
    if (!data.progress) saveProgressNow();
    enterGame();
    return true;
  } catch (e) {
    console.warn("No se pudo iniciar sesión con Telegram.", e);
    showLoginError("No se pudo iniciar sesión. Inténtalo de nuevo.");
    return false;
  }
}

// Dentro de Telegram, el inicio de sesión es automático.
async function initProgress() {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!session && inTelegram()) {
    const ok = await authenticate("/api/auth/webapp", { initData: tg.initData },
      tgUserInfo(tg.initDataUnsafe && tg.initDataUnsafe.user));
    if (ok) { renderProfile(); return; }
    showLoginScreen();
    return;
  }
  if (session) {
    await loadProgress();
    return;
  }
  showLoginScreen();
}

// Lo llama el botón de Telegram en la web.
window.onTelegramAuth = function (user) {
  authenticate("/api/auth/telegram", { user: user }, tgUserInfo(user)).then(ok => {
    if (ok) renderProfile();
  });
};

function logout() {
  if (!session) { showLoginScreen(); return; }
  if (!confirm("¿Cerrar sesión?")) return;
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.setItem(ANON_KEY, makeId());
  } catch (e) {}
  location.reload();
}

window.addEventListener('beforeunload', saveProgressNow);

function updateUI() {
  document.getElementById('res-gold').innerText = state.gold.toLocaleString();
  const gemsEl = document.getElementById('res-gems');
  if (gemsEl) gemsEl.innerText = state.gems.toLocaleString();
  document.getElementById('res-wheat').innerText = state.wheat.toLocaleString();
  document.getElementById('res-wood').innerText = state.wood.toLocaleString();
  document.getElementById('res-iron').innerText = state.iron.toLocaleString();
  document.getElementById('league-name').innerText = getLeagueName(state.trophies);
  document.getElementById('league-trophies').innerText = state.trophies + " 🏆";

  const vipBtn = document.getElementById('vip-badge');
  if (vipBtn) {
    vipBtn.innerText = state.isVip ? "👑 VIP ON (+50% Drop)" : "👑 Activar VIP";
    vipBtn.style.background = state.isVip ? "#fbbf24" : "#334155";
    vipBtn.style.color = state.isVip ? "#000" : "#fff";
  }

  const wData = GAME_DATA.worlds[state.currentWorld - 1];
  document.getElementById('world-name').innerText = wData.name;
  document.getElementById('wave-info').innerText = (state.wave === 10 ? "👑 JEFE " : "Oleada ") + state.wave + "/10";

  const wrap = document.getElementById('arena-wrap');
  if (wrap) { wrap.style.background = wData.bg; wrap.style.borderColor = wData.border; }

  const chestBadge = document.getElementById('chest-count');
  if (chestBadge) chestBadge.innerText = state.chests;

  const ticketEl = document.getElementById('arena-tickets');
  if (ticketEl) ticketEl.innerText = state.arenaTickets;

  const powerEl = document.getElementById('team-power');
  if (powerEl) powerEl.innerText = getTeamPower();
  scheduleSave();

  renderHeroes();
  renderBag();
  renderUpgradeList();
  renderRanking();
  renderShop();
  if (typeof renderSkills === "function") renderSkills();
}

function changeWorld(dir) {
  const next = state.currentWorld + dir;
  if (next < 1 || next > 10) return;
  if (next > state.maxWorldUnlocked) {
    alert("🔒 Derrota al Jefe de la Oleada 10 del Mundo " + state.maxWorldUnlocked + " para desbloquearlo.");
    return;
  }
  state.currentWorld = next; state.wave = 1;
  if (typeof spawnWave === "function") spawnWave(true);
  updateUI();
}

// ===== ESCUADRÓN: tarjetas con retrato, 4 cuadros de equipo y botón "Ver" =====
const HR_SLOTS = [["weapon", "Arma"], ["helmet", "Casco"], ["shield", "Escudo/Orbe"], ["boots", "Botas"]];
const HR_ICON = {
  sword: '<svg viewBox="0 0 24 24"><rect x="11" y="1" width="2.6" height="15" transform="rotate(45 12 12)"/><rect x="6.5" y="15" width="11" height="2.6" transform="rotate(45 12 12)"/><rect x="10.5" y="19" width="3" height="4" rx="1" transform="rotate(45 12 12)"/></svg>',
  bow: '<svg viewBox="0 0 24 24"><path d="M6 2Q22 12 6 22" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="6" y1="2" x2="6" y2="22" stroke="currentColor" stroke-width="1"/><line x1="2" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2"/></svg>',
  staff: '<svg viewBox="0 0 24 24"><line x1="8" y1="23" x2="16" y2="8" stroke="currentColor" stroke-width="2.4"/><circle cx="16.5" cy="6" r="4"/></svg>',
  helmet: '<svg viewBox="0 0 24 24"><path d="M3 17A9 9 0 0 1 21 17V19H3Z"/><rect x="6" y="14" width="12" height="2.4" fill="#0f172a" opacity=".45"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2L20 5V11C20 16 16.5 20 12 22C7.5 20 4 16 4 11V5Z"/></svg>',
  boots: '<svg viewBox="0 0 24 24"><path d="M7 2H13V13H20C21 13 21 14 21 15V19H7Z"/></svg>'
};
function hrIcon(slotKey, heroType) {
  if (slotKey === "weapon") return HR_ICON[heroType === "archer" ? "bow" : (heroType === "mage" || heroType === "healer") ? "staff" : "sword"];
  return HR_ICON[slotKey];
}

function hrSlot(h, slotKey, title) {
  const item = h.gear[slotKey];
  const tierAttr = item ? ' data-tier="' + item.tier + '"' : '';
  const tip = item ? item.name + " · " + item.tier + " Lvl " + item.lvl + " (+" + getGearPower(item) + ")" : title + " · vacío";
  const unequip = item
    ? '<button class="hr-unequip" title="Desequipar a la mochila" onclick="unequipToBag(' + h.id + ', \'' + slotKey + '\')">✕</button>'
    : '';
  return '<div class="hr-slot">'
    + '<div class="hr-slot-title">' + title + '</div>'
    + '<div class="hr-box-wrap">'
    + '<div class="hr-box' + (item ? ' equipped' : '') + '"' + tierAttr + ' title="' + tip + '">' + hrIcon(slotKey, h.type) + '</div>'
    + unequip + '</div>'
    + '<div class="hr-slot-lvl">' + (item ? 'Lvl ' + item.lvl + ' (+' + getGearPower(item) + ')' : '') + '</div>'
    + '</div>';
}

function renderHeroes() {
  const list = document.getElementById('heroes-list');
  if (!list) return;
  list.innerHTML = '';
  state.heroes.forEach(h => {
    const div = document.createElement('div');
    div.className = 'card hero-card';
    const verBtn = '<button class="hr-ver" onclick="openHeroDetail(' + h.id + ')">👁️ Ver</button>';

    if (!h.unlocked) {
      div.innerHTML = '<div class="hr-head"><b class="hr-name">🔒 ' + h.name + '</b>'
        + '<div class="hr-btns">' + verBtn
        + '<button class="btn btn-blue hr-recruit" onclick="unlockHero(' + h.id + ')">Reclutar (' + h.cost + ' 💎)</button></div></div>'
        + '<div class="hr-body"><canvas class="hr-portrait" id="hp-' + h.id + '" width="192" height="192"></canvas>'
        + '<p class="hr-desc">' + h.desc + '</p></div>';
    } else {
      const teamBtn = '<button class="hr-team' + (h.activeInTeam ? ' on' : '') + '" onclick="toggleTeam(' + h.id + '); renderHeroes();">'
        + (h.activeInTeam ? '✅ En Equipo' : '➕ Usar en Arena') + '</button>';
      div.innerHTML = '<div class="hr-head"><b class="hr-name" style="color:' + h.color + '">● ' + h.name + '</b>'
        + '<div class="hr-btns">' + verBtn + teamBtn + '</div></div>'
        + '<div class="hr-body"><canvas class="hr-portrait" id="hp-' + h.id + '" width="192" height="192"></canvas>'
        + '<div class="hr-slots">' + HR_SLOTS.map(sl => hrSlot(h, sl[0], sl[1])).join('') + '</div></div>';
    }
    list.appendChild(div);
  });
  drawRosterPortraits();
}

// Dibuja el primer cuadro de cada héroe (PNG actual del repo) dentro de su retrato
function drawRosterPortraits() {
  state.heroes.forEach(h => {
    const c = document.getElementById('hp-' + h.id);
    if (!c) return;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const img = (typeof heroSpriteImgs !== 'undefined') ? heroSpriteImgs[h.type] : null;
    if (!img) return;
    const fw = img.width / 4, fh = img.height / 2;
    const sc = Math.min((c.width - 12) / fw, (c.height - 12) / fh);
    const dw = fw * sc, dh = fh * sc;
    g.imageSmoothingEnabled = false;
    g.filter = h.unlocked ? 'none' : 'grayscale(1) brightness(0.6)';
    g.drawImage(img, 0, 0, fw, fh, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    g.filter = 'none';
  });
}

function unlockHero(id) {
  const h = state.heroes[id];
  if (state.gems >= h.cost) {
    state.gems -= h.cost;
    h.unlocked = true;
    if (state.heroes.filter(x => x.activeInTeam).length < 3) h.activeInTeam = true;
    if (typeof syncEntities === "function") syncEntities();
    updateUI();
  } else {
    alert(`💎 Necesitas ${h.cost} Gemas para reclutar a ${h.name}.`);
  }
}

function toggleTeam(id) {
  const h = state.heroes[id];
  if (h.activeInTeam) {
    if (state.heroes.filter(x => x.activeInTeam).length <= 1) return alert("Mínimo 1 héroe activo.");
    h.activeInTeam = false;
  } else {
    if (state.heroes.filter(x => x.activeInTeam).length >= 3) return alert("Máximo 3 héroes en equipo.");
    h.activeInTeam = true;
  }
  if (typeof syncEntities === "function") syncEntities();
  updateUI();
}

function rollChestTier() {
  const r = Math.random() * 100;
  const luckBonus = (state.currentWorld * 2) + (getSkillLvl("mythicLuck") * 3);
  if (r < Math.max(15, 48 - luckBonus)) return "Común";
  if (r < Math.max(38, 78 - luckBonus)) return "Raro";
  if (r < Math.max(65, 92 - luckBonus)) return "Épico";
  if (r < Math.max(88, 97 - getSkillLvl("mythicLuck"))) return "Legendario";
  return "Mítico";
}

function openLootChest() {
  if (state.chests <= 0) {
    document.getElementById('craft-log').innerText = "❌ No tienes Cofres. ¡Derrota enemigos para conseguir!";
    return;
  }
  const maxBag = getMaxBagSize();
  if (state.bag.length >= maxBag) {
    document.getElementById('craft-log').innerText = `🎒 ¡Mochila llena (${state.bag.length}/${maxBag})! Libera espacio primero.`;
    return;
  }

  state.chests--;
  playSound("chest");
  const gearDropChance = state.isVip ? 9 : 6;
  const gemDropChance  = state.isVip ? 10.5 : 7;
  const roll = Math.random() * 100;

  if (roll < gearDropChance) {
    const allClasses = ['warrior', 'archer', 'knight', 'healer', 'mage'];
    const allSlots = ['weapon', 'helmet', 'shield', 'boots'];
    const heroType = allClasses[Math.floor(Math.random() * allClasses.length)];
    const slot = allSlots[Math.floor(Math.random() * allSlots.length)];
    const tier = rollChestTier();
    const itemName = GAME_DATA.classGearNames[heroType][slot];
    const heroClassLabel = CLASS_LABELS[heroType];

    state.bag.push({ id: Date.now() + Math.random(), name: itemName, slot: slot, heroType: heroType, tier: tier, lvl: 1, base: 3 });
    document.getElementById('craft-log').innerHTML = `🎉 ¡BOTÍN RARO! Encontraste <b>${itemName} [${heroClassLabel}] (${tier})</b>`;
  } else if (roll < gearDropChance + gemDropChance) {
    state.gems += 1;
    document.getElementById('craft-log').innerHTML = `💎 ¡El Cofre contenía <b>+1 Gema</b>!`;
  } else if (roll < 70) {
    const woodWon = 12 * state.currentWorld;
    const ironWon = 10 * state.currentWorld;
    state.wood += woodWon; state.iron += ironWon;
    document.getElementById('craft-log').innerHTML = `🪵 ¡El Cofre contenía <b>+${woodWon} Madera</b> y <b>+${ironWon} Piedra</b>!`;
  } else {
    const goldWon = 55 * state.currentWorld;
    state.gold += goldWon;
    document.getElementById('craft-log').innerHTML = `🪙 ¡El Cofre contenía <b>+${goldWon} Oro</b>!`;
  }
  updateUI();
}
// La Forja (Yunque + cuadrícula de equipo y mochila) se dibuja en renderForgeHub.
function renderBag() { renderForgeHub(); }

function equipFromBag(idx) {
  const item = state.bag[idx];
  const target = state.heroes.find(h => h.type === item.heroType);
  if (!target || !target.unlocked) {
    const heroName = CLASS_LABELS[item.heroType] || "esa clase";
    return alert(`🔒 Este objeto es exclusivo para [${heroName}]. ¡Reclútalo con Gemas primero!`);
  }

  const oldGear = target.gear[item.slot];
  target.gear[item.slot] = item;
  state.bag.splice(idx, 1);
  if (oldGear) state.bag.push(oldGear);
  if (typeof syncEntities === "function") syncEntities();
  updateUI();
}

// Desequipar: el objeto del slot vuelve a la mochila (si hay espacio)
function unequipToBag(heroId, slotKey) {
  const h = state.heroes.find(x => x.id === heroId);
  if (!h || !h.gear[slotKey]) return;
  const max = getMaxBagSize();
  if (state.bag.length >= max) {
    return alert(`🎒 Mochila llena (${state.bag.length}/${max}). Libera espacio para desequipar.`);
  }
  state.bag.push(h.gear[slotKey]);
  h.gear[slotKey] = null;
  if (typeof syncEntities === "function") syncEntities();
  updateUI();
  if (heroDetailId !== null && state.heroes[heroDetailId] === h) renderHeroDetail();
}

function fuseItems(name, tier, slot, heroType) {
  const nextTier = TIER_ORDER[TIER_ORDER.indexOf(tier) + 1];
  let removed = 0;
  state.bag = state.bag.filter(x => {
    if (removed < 3 && x.name === name && x.tier === tier) { removed++; return false; }
    return true;
  });
  state.bag.push({ id: Date.now() + Math.random(), name: name, slot: slot, heroType: heroType, tier: nextTier, lvl: 1, base: 3 });
  alert(`✨ ¡Fusión exitosa! Obtuviste: ${name} [${CLASS_LABELS[heroType]}] (${nextTier})`);
  updateUI();
}

function sellFromBag(idx) {
  const item = state.bag[idx];
  const mult = 1 + (getSkillLvl("sellBonus") * 0.15);
  const val = Math.round((TIER_ORDER.indexOf(item.tier) + 1) * 15 * mult);
  state.gold += val;
  state.bag.splice(idx, 1);
  updateUI();
}

function getForgeCost(item) {
  const mult = TIER_COST_MULT[item.tier] || 1;
  const matDiscount = Math.max(0.5, 1 - (getSkillLvl("forgeCost") * 0.05));
  const rawGems = Math.max(1, Math.floor((item.lvl * mult) / 2));
  return {
    wood: Math.max(1, Math.round(item.lvl * 6 * mult * matDiscount)),
    iron: Math.max(1, Math.round(item.lvl * 5 * mult * matDiscount)),
    gems: Math.max(1, rawGems - getSkillLvl("gemSave"))
  };
}

function renderUpgradeList() { renderForgeHub(); }

function forgeEquipped(heroId, slot) {
  const item = state.heroes[heroId].gear[slot];
  if (!item) return;
  const cost = getForgeCost(item);
  if (state.wood >= cost.wood && state.iron >= cost.iron && state.gems >= cost.gems) {
    state.wood -= cost.wood; state.iron -= cost.iron; state.gems -= cost.gems;
    item.lvl++;
    if (typeof syncEntities === "function") syncEntities();
    document.getElementById('yunque-msg').innerHTML = `🔨 ¡Forjaste <b>${item.name} [${CLASS_LABELS[item.heroType]}]</b> a <b>Lvl ${item.lvl}</b>!`;
    updateUI();
  } else {
    document.getElementById('yunque-msg').innerText = `❌ Faltan materiales: ${cost.wood} 🪵 Madera, ${cost.iron} ⛏️ Piedra y ${cost.gems} 💎 Gemas.`;
  }
}

function forgeBagItem(idx) {
  const item = state.bag[idx];
  if (!item) return;
  const cost = getForgeCost(item);
  if (state.wood >= cost.wood && state.iron >= cost.iron && state.gems >= cost.gems) {
    state.wood -= cost.wood; state.iron -= cost.iron; state.gems -= cost.gems;
    item.lvl++;
    document.getElementById('yunque-msg').innerHTML = `🔨 ¡Forjaste <b>${item.name} [${CLASS_LABELS[item.heroType]}]</b> a <b>Lvl ${item.lvl}</b>!`;
    updateUI();
  } else {
    document.getElementById('yunque-msg').innerText = `❌ Faltan materiales: ${cost.wood} 🪵 Madera, ${cost.iron} ⛏️ Piedra y ${cost.gems} 💎 Gemas.`;
  }
}

// ===== FORJA: Yunque + cuadrícula de Equipo y Mochila (solo presentación) =====
const YQ_ANVIL = '<svg viewBox="0 0 24 24"><path d="M3 7h18v4h-4v3l3 3H4l3-3v-3H3z"/></svg>';
let forgeSel = null;
let forgeFilter = "all";
let forgeList = [];

function forgeSame(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  return a.kind === "eq" ? (a.heroId === b.heroId && a.slot === b.slot) : a.idx === b.idx;
}

function forgeAll() {
  const list = [];
  state.heroes.forEach(h => {
    if (!h.unlocked) return;
    ["weapon", "helmet", "shield", "boots"].forEach(slot => {
      const it = h.gear[slot];
      if (it) list.push({ kind: "eq", heroId: h.id, slot: slot, item: it });
    });
  });
  state.bag.forEach((it, idx) => list.push({ kind: "bag", idx: idx, item: it }));
  return list;
}

function renderForgeHub() {
  forgeList = forgeAll();
  const cur = forgeList.find(x => forgeSame(x, forgeSel));
  forgeSel = cur || forgeList[0] || null;
  renderYunque(forgeSel);
  renderYqGrid();
}

function pickForge(i) {
  forgeSel = forgeList[i] || null;
  renderForgeHub();
}

function setForgeFilter(f) {
  forgeFilter = f;
  renderYqGrid();
}

function yunqueForge() {
  const sel = forgeSel;
  if (!sel) return;
  const btn = document.getElementById("yq-forge");
  if (btn) btn.classList.add("hit");
  setTimeout(() => {
    if (sel.kind === "eq") forgeEquipped(sel.heroId, sel.slot);
    else forgeBagItem(sel.idx);
    renderForgeHub();
  }, 320);
}

function renderYunque(sel) {
  const box = document.getElementById("yunque");
  if (!box) return;
  const head = '<div class="yq-anvil-head"><span class="yq-anvil-icon">' + YQ_ANVIL + '</span><span>Yunque de Forja</span></div>';
  if (!sel) {
    box.innerHTML = head + '<div class="yq-empty">No tienes equipo para forjar. Abre cofres o equipa algo primero.</div>';
    return;
  }
  const it = sel.item;
  const cost = getForgeCost(it);
  const nextLvl = it.lvl + 1;
  const pow = getGearPower(it);
  const powNext = getGearPower(Object.assign({}, it, { lvl: nextLvl }));
  const mat = (ok, icon, label, v) => '<div class="yq-mat ' + (ok ? "ok" : "no") + '">'
    + '<span>' + icon + '</span><b>' + v.toLocaleString() + '</b><small>' + label + '</small></div>';
  box.innerHTML = head
    + '<div class="yq-item">'
    +   '<div class="yq-frame" data-tier="' + it.tier + '">' + hrIcon(it.slot, it.heroType) + '</div>'
    +   '<div class="yq-info">'
    +     '<div class="yq-name">' + it.name + '</div>'
    +     '<div class="yq-sub">' + (CLASS_LABELS[it.heroType] || "") + ' · ' + it.tier + ' · '
    +       (sel.kind === "eq" ? '<span class="yq-eq">Equipado</span>' : 'En mochila') + '</div>'
    +   '</div>'
    + '</div>'
    + '<div class="yq-compare">'
    +   '<div class="yq-col"><small>Nivel</small><b>Lvl ' + it.lvl + ' ➔ Lvl ' + nextLvl + '</b></div>'
    +   '<div class="yq-col"><small>Poder</small><b>+' + pow + ' ➔ +' + powNext + '</b></div>'
    + '</div>'
    + '<div class="yq-mats">'
    +   mat(state.wood >= cost.wood, "🪵", "Madera", cost.wood)
    +   mat(state.iron >= cost.iron, "⛏️", "Piedra", cost.iron)
    +   mat(state.gems >= cost.gems, "💎", "Gemas", cost.gems)
    + '</div>'
    + '<button id="yq-forge" class="yq-forge" onclick="yunqueForge()">🔥 Forjar +1 Lvl</button>';
}

function renderYqGrid() {
  const tabsBox = document.getElementById("yq-tabs");
  const grid = document.getElementById("yq-grid");
  if (!tabsBox || !grid) return;
  const eqCount = forgeList.filter(x => x.kind === "eq").length;
  const tabs = [["all", "Todos (" + forgeList.length + ")"], ["eq", "Equipados (" + eqCount + ")"], ["bag", "Mochila (" + state.bag.length + "/" + getMaxBagSize() + ")"]];
  tabsBox.innerHTML = tabs.map(t => '<button class="mk-chip' + (forgeFilter === t[0] ? " active" : "") + '" onclick="setForgeFilter(\'' + t[0] + '\')">' + t[1] + '</button>').join("");

  const shown = forgeList.map((x, i) => ({ x: x, i: i })).filter(o => forgeFilter === "all" || o.x.kind === forgeFilter);
  if (shown.length === 0) {
    grid.innerHTML = '<div class="yq-empty">Sin ítems en esta vista.</div>';
    return;
  }
  grid.innerHTML = shown.map(o => {
    const x = o.x, it = x.item;
    const selected = forgeSame(x, forgeSel) ? " sel" : "";
    const tag = x.kind === "eq" ? '<span class="yq-tag eq">EQ</span>' : '<span class="yq-tag bag">Mochila</span>';
    let btns = "";
    if (x.kind === "bag") {
      const sameCount = state.bag.filter(b => b.name === it.name && b.tier === it.tier).length;
      const canFuse = sameCount >= 3 && it.tier !== "Mítico";
      btns = '<div class="yq-card-btns">'
        + '<button class="yq-btn-eq" onclick="event.stopPropagation(); equipFromBag(' + x.idx + ')">Equipar</button>'
        + (canFuse ? '<button class="yq-btn-fuse" onclick="event.stopPropagation(); fuseItems(\'' + it.name + '\',\'' + it.tier + '\',\'' + it.slot + '\',\'' + it.heroType + '\')">Fusionar (3)</button>' : '')
        + '<button class="yq-btn-sell" onclick="event.stopPropagation(); sellFromBag(' + x.idx + ')">Vender</button>'
        + '</div>';
    }
    return '<div class="yq-card' + selected + '" data-tier="' + it.tier + '" onclick="pickForge(' + o.i + ')">'
      + '<div class="yq-card-icon">' + hrIcon(it.slot, it.heroType) + '</div>'
      + '<div class="yq-card-name">' + it.name + '</div>'
      + '<div class="yq-card-meta"><span>Lvl ' + it.lvl + '</span>' + tag + '</div>'
      + btns
      + '</div>';
  }).join("");
}

function renderRanking() {
  const podium = document.getElementById('ranking-podium');
  const list = document.getElementById('ranking-list');
  const leagueEl = document.getElementById('arena-league');
  if (leagueEl) leagueEl.innerText = getLeagueName(state.trophies);
  if (!list) return;
  const all = [...RANKING_BOTS, { name: "★ TÚ", trophies: state.trophies, isMe: true }];
  all.sort((a, b) => b.trophies - a.trophies);

  // Podio: los 3 primeros, en orden 1, 2, 3 (el CSS los acomoda como 2-1-3)
  const podMedals = ["🥇", "🥈", "🥉"];
  const podClass = ["pod-gold", "pod-silver", "pod-bronze"];
  if (podium) {
    podium.innerHTML = '';
    all.slice(0, 3).forEach((p, i) => {
      const card = document.createElement('div');
      card.className = `arena-pod pod-${i + 1} ${podClass[i]}${p.isMe ? ' is-me' : ''}`;
      card.innerHTML = `<div class="pod-medal">${podMedals[i]}</div>
        <div class="pod-rank">#${i + 1}</div>
        <div class="pod-name">${p.name}</div>
        <div class="pod-tro">${p.trophies} 🏆</div>`;
      podium.appendChild(card);
    });
  }

  // Resto de la clasificación (#4 en adelante)
  list.innerHTML = '';
  all.slice(3).forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'arena-row' + (p.isMe ? ' is-me' : '');
    row.innerHTML = `<span class="arena-rank">#${i + 4}</span>
      <span class="arena-name">${p.name}</span>
      <span class="arena-lg" title="${getLeagueName(p.trophies)}">${getLeagueName(p.trophies).split(' ')[0]}</span>
      <span class="arena-tro">${p.trophies} 🏆</span>`;
    list.appendChild(row);
  });
}

// ====== TIENDA GRAM ======
// ====== MERCADO P2P (PRUEBA) ======
// Solo interfaz con botones de prueba. Gemas de prueba. Las ventas de otros jugadores son simuladas.
// No hay dinero real ni servidor involucrado en el mercado.
const MARKET_FEE = 0.05;
const MOCK_LISTINGS = [
  { id: "demo1", seller: "Jugador Demo A", item: { name: "Espada Guerrero", tier: "Raro", lvl: 2, base: 3, slot: "weapon", heroType: "warrior" }, price: 400 },
  { id: "demo2", seller: "Jugador Demo B", item: { name: "Arco Arquero", tier: "Épico", lvl: 1, base: 3, slot: "weapon", heroType: "archer" }, price: 900 },
  { id: "demo3", seller: "Jugador Demo C", item: { name: "Escudo Caballero", tier: "Común", lvl: 3, base: 3, slot: "shield", heroType: "knight" }, price: 150 },
  { id: "demo4", seller: "Jugador Demo D", item: { name: "Grimorio Elemental", tier: "Legendario", lvl: 2, base: 3, slot: "weapon", heroType: "mage" }, price: 500 },
  { id: "demo5", seller: "Jugador Demo E", item: { name: "Báculo Curador", tier: "Raro", lvl: 1, base: 3, slot: "weapon", heroType: "healer" }, price: 200 },
  { id: "demo6", seller: "Jugador Demo F", item: { name: "Sombrero Arcano", tier: "Común", lvl: 2, base: 3, slot: "helmet", heroType: "mage" }, price: 120 },
  { id: "demo7", seller: "Jugador Demo G", item: { name: "Lanza Caballero", tier: "Mítico", lvl: 1, base: 3, slot: "weapon", heroType: "knight" }, price: 1200 }
];
let marketSoldDemo = [];

function marketSuggestedPrice(item) {
  return 100 * (TIER_ORDER.indexOf(item.tier) + 1) * item.lvl;
}

function marketPublish(idx) {
  const input = document.getElementById('price-' + idx);
  const price = parseInt(input ? input.value : "", 10);
  if (!price || price < 1) { alert("Escribe un precio de prueba mayor a 0."); return; }
  const item = state.bag.splice(idx, 1)[0];
  state.myListings.push({ id: makeId(), item: item, price: price });
  playSound("click");
  updateUI();
  renderBag();
  renderMarket();
}

function marketCancel(id) {
  const idx = state.myListings.findIndex(l => l.id === id);
  if (idx < 0) return;
  if (state.bag.length >= getMaxBagSize()) { alert("Tu mochila está llena. Libera espacio primero."); return; }
  const listing = state.myListings.splice(idx, 1)[0];
  state.bag.push(listing.item);
  updateUI();
  renderBag();
  renderMarket();
}

function marketSimulateSale(id) {
  const idx = state.myListings.findIndex(l => l.id === id);
  if (idx < 0) return;
  const listing = state.myListings.splice(idx, 1)[0];
  const received = Math.round(listing.price * (1 - MARKET_FEE));
  state.gems += received;
  marketLog("sell", listing.item, listing.price, "Jugador Demo H");
  alert("🧪 [PRUEBA] Vendiste " + listing.item.name + ". Recibes " + received + " gemas de prueba (comisión 5%).");
  updateUI();
  renderMarket();
}

function marketBuyDemo(id) {
  const offer = MOCK_LISTINGS.find(o => o.id === id);
  if (!offer || marketSoldDemo.includes(id)) return;
  if (state.gems < offer.price) { alert("No tienes gemas de prueba suficientes."); return; }
  if (state.bag.length >= getMaxBagSize()) { alert("Tu mochila está llena. Libera espacio primero."); return; }
  state.gems -= offer.price;
  state.bag.push(Object.assign({}, offer.item));
  marketSoldDemo.push(id);
  marketLog("buy", offer.item, offer.price, offer.seller);
  alert("🧪 [PRUEBA] Compraste " + offer.item.name + " por " + offer.price + " gemas de prueba.");
  updateUI();
  renderBag();
  renderMarket();
}

// ===== MERCADO P2P (PRUEBA) — vista con pestañas, filtros y tarjetas =====
let marketView = "buy";          // buy | sell | deals | history
let marketClassFilter = "all";
let marketTierFilter = "all";
let marketSort = "recent";        // recent | low | high
let marketHistory = [];

function marketLog(type, item, price, who) {
  marketHistory.unshift({ type: type, name: item.name, tier: item.tier, lvl: item.lvl, heroType: item.heroType, price: price, who: who, ts: Date.now() });
  if (marketHistory.length > 50) marketHistory.length = 50;
}

const MK_CLASS_FILTERS = [["all", "Todos"], ["warrior", "Guerrero"], ["archer", "Arquero"], ["mage", "Mago"], ["knight", "Caballero"], ["healer", "Curador"]];
const MK_SLOT_ICON = { weapon: { warrior: "🗡️", archer: "🏹", knight: "🔱", healer: "🪄", mage: "📖" }, helmet: "🪖", shield: "🛡️", boots: "👢" };
function marketIcon(item) {
  const m = MK_SLOT_ICON[item.slot];
  if (typeof m === "string") return m;
  return (m && m[item.heroType]) || "⚔️";
}

function setMarketView(v) { marketView = v; renderMarket(); }
function setMarketClass(c) { marketClassFilter = c; renderMarket(); }
function setMarketTier(t) { marketTierFilter = t; renderMarket(); }
function setMarketSort(s) { marketSort = s; renderMarket(); }

function marketSortList(list) {
  const arr = list.slice();
  if (marketSort === "low") arr.sort((a, b) => a.price - b.price);
  else if (marketSort === "high") arr.sort((a, b) => b.price - a.price);
  else arr.reverse(); // más reciente: los últimos anuncios de la lista
  return arr;
}

function marketCard(item, extraHtml, priceHtml, actionHtml) {
  return '<div class="mk-card" data-tier="' + item.tier + '">'
    + '<div class="mk-head">'
    +   '<div class="mk-icon" data-tier="' + item.tier + '">' + marketIcon(item) + '</div>'
    +   '<div class="mk-info">'
    +     '<div class="mk-name">' + item.name + '</div>'
    +     '<div class="mk-tag">[' + (CLASS_LABELS[item.heroType] || "") + ' • ' + item.tier + ' • Lvl ' + item.lvl + ']</div>'
    +     (extraHtml || '')
    +   '</div>'
    + '</div>'
    + '<div class="mk-foot">' + priceHtml + actionHtml + '</div>'
    + '</div>';
}

function marketBuyCard(o) {
  const sold = marketSoldDemo.includes(o.id);
  const ratio = o.price / marketSuggestedPrice(o.item);
  const deal = ratio < 1 ? '<span class="mk-deal">-' + Math.round((1 - ratio) * 100) + '% vs sugerido</span>' : '';
  return marketCard(o.item,
    '<div class="mk-seller">👤 Vendedor: ' + o.seller + '</div>' + deal,
    '<div class="mk-price">💎 ' + o.price.toLocaleString() + '</div>',
    sold ? '<span class="mk-sold">Vendido</span>'
         : '<button class="mk-buy" onclick="marketBuyDemo(\'' + o.id + '\')">Comprar</button>');
}

function marketGrid(cards) {
  return '<div class="mk-grid">' + cards.join('') + '</div>';
}

function renderMarket() {
  const box = document.getElementById('market-section');
  if (!box) return;

  const tabs = [["buy", "🛒 Comprar"], ["sell", "⚔️ Vender"], ["deals", "✨ Ofertas"], ["history", "📜 Ventas recientes"]];
  let html = '<h3 class="mk-title">🏪 Mercado P2P (PRUEBA: gemas de prueba, sin dinero real)</h3>';
  html += '<div class="mk-tabs">' + tabs.map(t =>
    '<button class="mk-tab' + (marketView === t[0] ? ' active' : '') + '" onclick="setMarketView(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>';

  if (marketView === "buy") {
    const tierOpts = ['<option value="all">Todas</option>'].concat(TIER_ORDER.map(t =>
      '<option value="' + t + '"' + (marketTierFilter === t ? ' selected' : '') + '>' + t + '</option>')).join('');
    html += '<div class="mk-filters">'
      + MK_CLASS_FILTERS.map(f => '<button class="mk-chip' + (marketClassFilter === f[0] ? ' active' : '') + '" onclick="setMarketClass(\'' + f[0] + '\')">' + f[1] + '</button>').join('')
      + '<select class="mk-select" onchange="setMarketTier(this.value)">' + tierOpts + '</select>'
      + '<select class="mk-select" onchange="setMarketSort(this.value)">'
      +   '<option value="recent"' + (marketSort === "recent" ? ' selected' : '') + '>Más reciente</option>'
      +   '<option value="low"' + (marketSort === "low" ? ' selected' : '') + '>Precio: más bajo</option>'
      +   '<option value="high"' + (marketSort === "high" ? ' selected' : '') + '>Precio: más alto</option>'
      + '</select></div>';

    const list = marketSortList(MOCK_LISTINGS.filter(o =>
      (marketClassFilter === "all" || o.item.heroType === marketClassFilter) &&
      (marketTierFilter === "all" || o.item.tier === marketTierFilter)));
    html += list.length
      ? marketGrid(list.map(marketBuyCard))
      : '<div class="card mk-empty">No hay ítems con esos filtros.</div>';
  }

  else if (marketView === "sell") {
    html += '<p class="mk-sub">Mochila: <b>' + state.bag.length + '/' + getMaxBagSize() + '</b> · Pon tu equipo a la venta con gemas de prueba.</p>';
    if (state.bag.length === 0) {
      html += '<div class="card mk-empty"><p>Tu mochila está vacía. Abre cofres o juega una partida para conseguir equipo.</p>'
        + '<div class="mk-empty-actions">'
        + '<button class="btn" onclick="switchTab(\'craft\', document.querySelectorAll(\'.nav-btn\')[3])">📦 Ir a abrir cofres</button>'
        + '<button class="btn btn-blue" onclick="switchTab(\'farm\', document.querySelectorAll(\'.nav-btn\')[0])">⚔️ Ir a jugar</button>'
        + '</div></div>';
    } else {
      html += marketGrid(state.bag.map((item, idx) => marketCard(item,
        '<div class="mk-seller">👤 Tú</div>',
        '<input id="price-' + idx + '" type="number" min="1" value="' + marketSuggestedPrice(item) + '" class="mk-input">',
        '<button class="mk-buy" onclick="marketPublish(' + idx + ')">Publicar (prueba)</button>')));
    }

    html += '<h4 class="mk-sub-title">📋 Mis ventas activas</h4>';
    html += state.myListings.length
      ? marketGrid(state.myListings.map(l => marketCard(l.item,
          '<div class="mk-seller">👤 Tú</div>',
          '<div class="mk-price">💎 ' + l.price.toLocaleString() + '</div>',
          '<span class="mk-mini">'
          + '<button class="mk-mini-btn gold" onclick="marketSimulateSale(\'' + l.id + '\')">Simular venta</button>'
          + '<button class="mk-mini-btn red" onclick="marketCancel(\'' + l.id + '\')">Cancelar</button></span>')))
      : '<div class="card mk-empty">No tienes ventas activas.</div>';
  }

  else if (marketView === "deals") {
    const gangas = MOCK_LISTINGS
      .filter(o => o.price < marketSuggestedPrice(o.item))
      .sort((a, b) => (a.price / marketSuggestedPrice(a.item)) - (b.price / marketSuggestedPrice(b.item)));
    const raras = MOCK_LISTINGS
      .filter(o => TIER_ORDER.indexOf(o.item.tier) >= 2)
      .sort((a, b) => TIER_ORDER.indexOf(b.item.tier) - TIER_ORDER.indexOf(a.item.tier));
    html += '<h4 class="mk-sub-title">🔥 Mejores gangas (por debajo del precio sugerido)</h4>';
    html += gangas.length ? marketGrid(gangas.map(marketBuyCard)) : '<div class="card mk-empty">Hoy no hay gangas.</div>';
    html += '<h4 class="mk-sub-title">💠 Alta rareza (Épico o superior)</h4>';
    html += raras.length ? marketGrid(raras.map(marketBuyCard)) : '<div class="card mk-empty">No hay ítems de alta rareza.</div>';
  }

  else if (marketView === "history") {
    html += '<h4 class="mk-sub-title">📜 Últimas transacciones de prueba</h4>';
    if (marketHistory.length === 0) {
      html += '<div class="card mk-empty">Aún no hay transacciones de prueba.</div>';
    } else {
      html += '<div class="mk-history">' + marketHistory.map(h => {
        const isBuy = h.type === "buy";
        const time = new Date(h.ts).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
        return '<div class="mk-hist-row" data-tier="' + h.tier + '">'
          + '<span class="mk-hist-type">' + (isBuy ? "🛒 Compraste" : "💰 Vendiste") + '</span>'
          + '<span class="mk-hist-item">' + h.name + ' <small>[' + h.tier + ' • Lvl ' + h.lvl + ']</small></span>'
          + '<span class="mk-hist-price">💎 ' + h.price.toLocaleString() + '</span>'
          + '<span class="mk-hist-who">' + (isBuy ? "Vendedor" : "Comprador") + ': ' + h.who + '</span>'
          + '<span class="mk-hist-time">' + time + '</span>'
          + '</div>';
      }).join('') + '</div>';
    }
  }

  box.innerHTML = html;
}

// Iconos provisionales (SVG dibujados a mano, sin imágenes externas)
function gramGemSvg(cx, cy, s, color) {
  const pts = `${cx},${cy - s} ${cx + s * 0.8},${cy} ${cx},${cy + s} ${cx - s * 0.8},${cy}`;
  return `<polygon points="${pts}" fill="${color}" stroke="#0c4a6e" stroke-width="1.5" stroke-linejoin="round"/>`
       + `<polygon points="${cx - s * 0.3},${cy - s * 0.5} ${cx},${cy - s} ${cx - s * 0.2},${cy - s * 0.1}" fill="#e0f2fe" opacity=".8"/>`;
}
const GRAM_ICONS = {
  handful: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <ellipse cx="32" cy="52" rx="26" ry="7" fill="#1e3a8a" opacity=".5"/>
    ${gramGemSvg(20, 44, 10, "#38bdf8")}${gramGemSvg(44, 44, 10, "#0ea5e9")}${gramGemSvg(32, 30, 12, "#7dd3fc")}
  </svg>`,
  bag: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M18 26 Q18 20 26 20 L38 20 Q46 20 46 26 Q55 40 53 50 Q51 58 32 58 Q13 58 11 50 Q9 40 18 26 Z" fill="#a0703a" stroke="#3b2412" stroke-width="3"/>
    <path d="M26 20 Q32 12 38 20" fill="none" stroke="#3b2412" stroke-width="3"/>
    ${gramGemSvg(26, 20, 6, "#38bdf8")}${gramGemSvg(37, 18, 7, "#0ea5e9")}${gramGemSvg(43, 24, 5, "#7dd3fc")}
    <rect x="22" y="38" width="20" height="5" rx="2" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/>
  </svg>`,
  kingchest: `<svg viewBox="0 0 64 64" aria-hidden="true">
    ${gramGemSvg(18, 22, 7, "#38bdf8")}${gramGemSvg(32, 17, 8, "#0ea5e9")}${gramGemSvg(46, 22, 7, "#7dd3fc")}
    <path d="M6 36 Q6 24 32 24 Q58 24 58 36 Z" fill="#a0703a" stroke="#3b2412" stroke-width="3"/>
    <rect x="6" y="36" width="52" height="22" rx="4" fill="#8b5a2b" stroke="#3b2412" stroke-width="3"/>
    <rect x="6" y="41" width="52" height="4" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/>
    <rect x="28" y="38" width="8" height="9" rx="2" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/>
  </svg>`,
  vip: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="8,44 12,18 22,32 32,14 42,32 52,18 56,44" fill="#fbbf24" stroke="#92400e" stroke-width="3" stroke-linejoin="round"/>
    <rect x="8" y="44" width="48" height="9" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>
    <circle cx="12" cy="18" r="3" fill="#fde68a"/><circle cx="32" cy="14" r="3" fill="#38bdf8"/><circle cx="52" cy="18" r="3" fill="#fde68a"/>
  </svg>`
};
const GRAM_CARD_ORDER = ["handful", "bag", "kingchest", "vip"];
const GRAM_CARD_NAMES = { handful: "Puñado de Gemas", bag: "Bolsa de Gemas", kingchest: "Cofre del Rey", vip: "VIP Mensual" };

function renderShop() {
  const box = document.getElementById('shop-list');
  if (!box) return;

  const balEl = document.getElementById('gram-balance');
  if (balEl) balEl.innerText = state.gems.toLocaleString();
  const testEl = document.getElementById('gram-test');
  if (testEl) testEl.style.display = PAYMENT_MODE === "simulated" ? "" : "none";
  const footEl = document.getElementById('gram-foot');
  if (footEl) footEl.innerText = PAYMENT_MODE === "simulated"
    ? ""
    : "Pagos procesados vía Telegram Wallet (GRAM). Los paquetes se acreditan al confirmar la transacción.";

  box.innerHTML = '';
  GRAM_CARD_ORDER.forEach(id => {
    const pkg = GRAM_PACKAGES.find(p => p.id === id);
    if (!pkg) return;
    const featured = id === "kingchest";
    const isVip = !!pkg.isVip;
    const card = document.createElement('div');
    card.className = 'gram-card' + (featured ? ' gram-featured' : '') + (isVip ? ' gram-vip' : '');
    const tag = featured ? `<span class="gram-tag">30% OFF</span>` : "";
    const line = isVip
      ? `<div class="gram-sub">+50% Drops</div>`
      : `<div class="gram-gems">+${pkg.gems.toLocaleString()} 💎</div>`;
    card.innerHTML = `
      ${tag}
      <div class="gram-ico">${GRAM_ICONS[id]}</div>
      <div class="gram-name">${GRAM_CARD_NAMES[id]}</div>
      ${line}
      <button class="btn ${isVip ? 'btn-purple gram-buy-gold' : 'btn-purple'} gram-buy" onclick="buyGramPackage('${pkg.id}')">${pkg.gram} GRAM</button>`;
    box.appendChild(card);
  });
}

async function buyGramPackage(pkgId) {
  const pkg = GRAM_PACKAGES.find(p => p.id === pkgId);
  if (!pkg) return;

  const gemStr = pkg.isVip ? "VIP activo por 30 días" : "+" + pkg.gems.toLocaleString() + " Gemas";
  const confirmMsg = `¿Confirmas la compra?\n\n${pkg.name}\n${gemStr}\nTotal: ${pkg.gram} GRAM`;
  if (!confirm(confirmMsg)) return;

  // === MODO SIMULADO ===
  if (PAYMENT_MODE === "simulated") {
    if (pkg.isVip) {
      state.isVip = true;
      alert(`🧪 [PRUEBA] VIP activado. No se envió GRAM real.`);
    } else {
      state.gems += pkg.gems;
      alert(`🧪 [PRUEBA] +${pkg.gems.toLocaleString()} Gemas acreditadas. No se envió GRAM real.`);
    }
    updateUI();
    return;
  }

  // === MODO REAL ===
  if (!window.bumperQuestWallet) {
    alert("⚠️ Wallet no disponible. Conecta tu wallet primero.");
    return;
  }

  try {
    const nanoAmount = Math.round(pkg.gram * 1e9).toString();
    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 300,
      messages: [{
        address: WALLET_RECEIVER,
        amount: nanoAmount
      }]
    };

    if (window.bumperQuestWallet.sendTransaction) {
      await window.bumperQuestWallet.sendTransaction(transaction);
    } else if (window.bumperQuestWallet.sendTransactionByWallet) {
      await window.bumperQuestWallet.sendTransactionByWallet(transaction);
    } else {
      alert("⚠️ La wallet no soporta pagos automáticos aún. Contacta al soporte.");
      return;
    }

    if (pkg.isVip) {
      state.isVip = true;
      alert(`👑 ¡VIP activado! Disfruta +50% en drops por 30 días.`);
    } else {
      state.gems += pkg.gems;
      alert(`✅ ¡Compra exitosa! +${pkg.gems.toLocaleString()} Gemas`);
    }
    updateUI();
  } catch (err) {
    console.error("Error en compra GRAM:", err);
    alert("❌ La compra no se completó. Inténtalo de nuevo.");
  }
}

// Paneles laterales: progreso de oleada, recompensas, misión, botín y escuadrón.
const WORLD_RES_ICON = { wood: ["🪵", "Madera"], wheat: ["🌾", "Trigo"], iron: ["⛏️", "Piedra"] };
const MISSION_REWARD_GEMS = 20;
const MISSION_STEP = 30;

function renderSidePanels() {
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
  const who = document.getElementById('profile-name');
  setText('hud-name', who ? who.innerText : 'Jugador');

  // Progreso de oleada (lee el texto "Oleada X/Y" que ya muestra el juego)
  const wave = document.getElementById('wave-info');
  const m = wave ? wave.innerText.match(/(\d+)\s*\/\s*(\d+)/) : null;
  const cur = m ? +m[1] : 1, max = m ? +m[2] : 10;
  setText('wave-side', cur + "/" + max);
  const fill = document.getElementById('wave-bar-fill');
  if (fill) fill.style.width = Math.min(100, (cur / max) * 100) + "%";
  setText('enemy-count', (typeof entities !== 'undefined') ? entities.filter(e => e.isEnemy).length : 0);

  // Recompensas del mundo y probabilidad de cofre
  const world = GAME_DATA.worlds[state.currentWorld - 1];
  const drops = document.getElementById('world-drops');
  if (drops && world) {
    const res = (world.resLayout || []).filter((v, i, a) => a.indexOf(v) === i);
    drops.innerHTML = '<span class="drop-chip">🪙 Oro</span>'
      + res.map(r => WORLD_RES_ICON[r] ? '<span class="drop-chip">' + WORLD_RES_ICON[r][0] + ' ' + WORLD_RES_ICON[r][1] + '</span>' : '').join('')
      + '<span class="drop-chip">📦 Cofre</span>';
  }
  const normal = (0.06 + getSkillLvl("chestDrop") * 0.01) * 100;
  const boss = (0.35 + getSkillLvl("bossChest") * 0.05) * 100;
  setText('chest-odds', "Cofre: " + normal.toFixed(0) + "% por enemigo · " + boss.toFixed(0) + "% por jefe");

  // Misión rápida
  const kills = state.missionKills || 0, target = state.missionTarget || MISSION_STEP;
  setText('mission-text', "Derrota " + target + " enemigos · Recompensa " + MISSION_REWARD_GEMS + " 💎");
  setText('mission-prog', Math.min(kills, target) + "/" + target);
  const mf = document.getElementById('mission-fill');
  if (mf) mf.style.width = Math.min(100, (kills / target) * 100) + "%";
  const mb = document.getElementById('mission-btn');
  if (mb) mb.disabled = kills < target;

  // Botín: contador de cofres
  setText('chest-badge', state.chests || 0);
  const chestBtn = document.getElementById('chest-btn');
  if (chestBtn) chestBtn.classList.toggle('empty', !(state.chests > 0));
  setText('loot-count', state.chests || 0);
  setText('bag-side', state.bag.length + '/' + getMaxBagSize());
  setText('team-power-side', Number(getTeamPower() || 0).toLocaleString());

  // Escuadrón
  const team = state.heroes.filter(h => h.unlocked && h.activeInTeam);
  setText('team-count', team.length ? team.length + ' activos' : '');
  const box = document.getElementById('team-side');
  if (!box) return;
  if (!team.length) {
    box.innerHTML = '<p class="panel-line">Sin héroes activos. Actívalos en Héroes.</p>';
    return;
  }
  box.innerHTML = team.map(h => {
    const ball = (typeof heroBalls !== 'undefined') ? heroBalls.find(b => b.hero === h) : null;
    const pct = ball && ball.maxHp ? Math.max(0, ball.hp / ball.maxHp * 100) : 100;
    const hpText = ball ? Math.max(0, Math.round(ball.hp)) + ' / ' + ball.maxHp + ' HP' : 'Listo';
    const dead = ball && ball.isDead;
    return '<div class="team-card" style="border-color:' + h.color + '">' +
      '<div class="team-name">' + h.name + (dead ? ' 💀' : '') + '</div>' +
      '<div class="team-bar"><div style="width:' + (dead ? 0 : pct) + '%"></div></div>' +
      '<div class="team-sub">' + hpText + '</div></div>';
  }).join('');
}

// Misión rápida: reclamar premio en gemas y subir la meta
function claimMission() {
  const target = state.missionTarget || MISSION_STEP;
  if ((state.missionKills || 0) < target) return;
  state.missionKills -= target;
  state.missionTarget = target + MISSION_STEP;
  state.gems += MISSION_REWARD_GEMS;
  playSound("click");
  updateUI();
  renderSidePanels();
}

// Cofre con animación: sacude, destello y después entrega el premio (la lógica de premios es openLootChest)
function setChestReward(html, pop) {
  const box = document.getElementById('chest-reward');
  if (!box) return;
  box.innerHTML = html;
  if (pop) { box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); }
}

function openChestAnimated() {
  const btn = document.getElementById('chest-btn');
  if (!btn || btn.classList.contains('opening')) return;
  if (state.chests <= 0) { setChestReward("❌ No tienes cofres. ¡Derrota enemigos para conseguir!", false); return; }
  const maxBag = getMaxBagSize();
  if (state.bag.length >= maxBag) { setChestReward("🎒 Mochila llena (" + state.bag.length + "/" + maxBag + "). Libera espacio primero.", false); return; }
  btn.classList.add('opening');
  setTimeout(() => {
    openLootChest();
    const msg = document.getElementById('craft-log').innerHTML;
    setChestReward('<div class="cr-title">🎉 ¡Recibiste!</div><div class="cr-text">' + msg + '</div>', true);
    btn.classList.remove('opening');
    btn.classList.add('flash');
    setTimeout(() => btn.classList.remove('flash'), 600);
    renderSidePanels();
  }, 600);
}

// ===== VENTANA DE DETALLE DEL HÉROE (al tocar una tarjeta) =====
let heroDetailId = null;
let heroDetailTimer = null;
const HERO_TYPE_LABEL = { warrior: "Tanque", archer: "Arquero", knight: "Caballero", healer: "Curador", mage: "Mago" };

function heroStats(h) {
  return {
    hp: Math.round(h.maxHp + getGearPower(h.gear.helmet) * 10),
    atk: h.baseAtk + getGearPower(h.gear.weapon),
    def: h.baseDef + getGearPower(h.gear.shield),
    spd: (h.baseSpd + getGearPower(h.gear.boots) * 0.15).toFixed(2)
  };
}

function openHeroDetail(id) {
  heroDetailId = id;
  renderHeroDetail();
  document.getElementById('hero-modal').style.display = 'flex';
}

function closeHeroDetail() {
  document.getElementById('hero-modal').style.display = 'none';
  clearInterval(heroDetailTimer);
  heroDetailTimer = null;
  heroDetailId = null;
}

function renderHeroDetail() {
  const h = state.heroes[heroDetailId];
  if (!h) return;
  const s = heroStats(h);
  const names = GAME_DATA.classGearNames[h.type];
  const slot = (item, icon, label, key) =>
    `<div class="hd-slot ${item ? 'tier-' + item.tier : ''}">${icon} ${label}<br><b>${item ? item.tier + ' Lvl ' + item.lvl + ' (+' + getGearPower(item) + ')' : 'Vacío'}</b>${item && h.unlocked ? `<br><button class="hd-unequip" title="Desequipar a la mochila" onclick="unequipToBag(${h.id}, '${key}')">Desequipar</button>` : ''}</div>`;
  const action = !h.unlocked
    ? `<button class="btn btn-blue" onclick="unlockHero(${h.id}); renderHeroDetail(); renderHeroes();">Reclutar (${h.cost} 💎)</button>`
    : `<button class="btn" onclick="toggleTeam(${h.id}); renderHeroDetail(); renderHeroes();">${h.activeInTeam ? '✅ En Equipo (quitar)' : '➕ Usar en Arena'}</button>`;

  document.getElementById('hero-detail-body').innerHTML = `
    <div class="hd-top">
      <canvas id="hero-portrait" class="hd-portrait" width="150" height="150"></canvas>
      <div class="hd-info">
        <div class="hd-name" style="color:${h.color}">${h.name}</div>
        <span class="hd-chip">${HERO_TYPE_LABEL[h.type] || h.type}</span>
        <p class="hd-desc">${h.desc}</p>
        ${h.unlocked ? '' : '<p class="hd-desc hd-locked">🔒 Bloqueado</p>'}
      </div>
    </div>
    <div class="hd-stats">
      <div class="hd-stat">❤️ HP<b>${s.hp}</b></div>
      <div class="hd-stat">⚔️ ATK<b>${s.atk}</b></div>
      <div class="hd-stat">🛡️ DEF<b>${s.def}</b></div>
      <div class="hd-stat">👟 VEL<b>${s.spd}</b></div>
    </div>
    <div class="hd-slots">
      ${slot(h.gear.weapon, '⚔️', names.weapon, 'weapon')}
      ${slot(h.gear.helmet, '🪖', names.helmet, 'helmet')}
      ${slot(h.gear.shield, '🛡️', names.shield, 'shield')}
      ${slot(h.gear.boots, '👢', names.boots, 'boots')}
    </div>
    <div class="hd-actions">
      ${action}
      <button class="btn btn-purple" onclick="closeHeroDetail()">Volver</button>
    </div>`;
  drawHeroPortrait();
}

// Dibuja el personaje (fijo) dentro de la ventana (usa las mismas hojas de sprites del juego)
function drawHeroPortrait() {
  const h = state.heroes[heroDetailId];
  const c = document.getElementById('hero-portrait');
  if (!h || !c) return;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#5d7d3a';
  g.fillRect(0, 0, c.width, c.height);
  const img = (typeof heroSpriteImgs !== 'undefined') ? heroSpriteImgs[h.type] : null;
  if (!img) return;
  const fw = img.width / 4, fh = img.height / 2;
  const frame = 0; // retrato fijo: primer cuadro, sin animar
  const scale = Math.min((c.width - 16) / fw, (c.height - 16) / fh);
  const dw = fw * scale, dh = fh * scale;
  g.imageSmoothingEnabled = false;
  g.filter = h.unlocked ? 'none' : 'grayscale(1) brightness(0.6)';
  g.drawImage(img, frame * fw, 0, fw, fh, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
  g.filter = 'none';
}
