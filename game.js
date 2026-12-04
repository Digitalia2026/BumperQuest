 let frenzyMultiplier = 1;
let isPvpMode = false;
let isWaveFailed = false;
let pvpRivalName = "";
let entities = [];
let heroBalls = [];

// Dibujos (hojas de sprites) por clase de héroe. Si una imagen no carga, se usa el círculo de antes.
const HERO_SPRITE_FILES = {
  warrior: "assets/guerrero_caminar.png",
  archer: "assets/arquero_caminar_sheet.png",
  knight: "assets/caballero_galope_sheet.png",
  healer: "assets/mago_curador_caminar_sheet.png",
  mage: "assets/mago_elemental_caminar_sheet.png"
};
// Escala por clase para que se vean del mismo tamaño que el Guerrero (1). El Caballero va un poco más grande por el caballo.
const HERO_SPRITE_SCALE = { warrior: 1, archer: 1, knight: 1.15, healer: 1.2, mage: 1.2 };
// Milisegundos por cuadro de animación. Los magos cambian más lento para que no se vea agitado.
const HERO_FRAME_MS = { warrior: 120, archer: 120, knight: 120, healer: 280, mage: 280 };
const heroSpriteImgs = {};
const WORLD_BACKGROUND_FILES = [
  "assets/worlds/world-1.jpeg",
  "assets/worlds/world-2.jpeg",
  "assets/worlds/world-3.jpeg",
  "assets/worlds/world-4.jpeg",
  "assets/worlds/world-5.jpeg"
];
const worldBackgrounds = [];

async function preloadGameAssets(onProgress) {
  const assets = Object.keys(HERO_SPRITE_FILES).map(type => ({
    key: type,
    src: HERO_SPRITE_FILES[type],
    isHero: true
  }));
  assets.push(...WORLD_BACKGROUND_FILES.map((src, index) => ({
    key: index,
    src,
    isHero: false
  })));

  let loaded = 0;
  onProgress(0);
  const results = await Promise.allSettled(assets.map(asset => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (asset.isHero) {
        heroSpriteImgs[asset.key] = img;
        if (typeof drawRosterPortraits === 'function') drawRosterPortraits();
      } else {
        worldBackgrounds[asset.key] = img;
      }
      loaded++;
      onProgress(Math.floor(loaded / assets.length * 100));
      resolve();
    };
    img.onerror = () => reject(new Error(asset.src));
    img.src = asset.src;
  })));

  const failedAssets = results
    .map((result, index) => result.status === "rejected" ? assets[index].src : null)
    .filter(Boolean);
  if (failedAssets.length) throw new Error("No se pudieron cargar: " + failedAssets.join(", "));
}

// Dibuja el cuadro actual de la animación. Fila de arriba = mirando a la derecha, fila de abajo = a la izquierda.
// Guarda la última dirección de movimiento para que no parpadee cuando el héroe casi no se mueve en horizontal.
function drawHeroSprite(b, now) {
  const img = heroSpriteImgs[b.hero.type];
  if (!img) return false;
  if (b.vx > 0.05) b.facing = 1;
  else if (b.vx < -0.05) b.facing = -1;
  if (b.facing === undefined) b.facing = 1;
  const cols = 4, rows = 2;
  const fw = img.width / cols, fh = img.height / rows;
  const frame = Math.floor(now / (HERO_FRAME_MS[b.hero.type] || 120)) % cols;
  const row = b.facing < 0 ? 1 : 0;
  const drawH = scaleEntitySize(40 * (HERO_SPRITE_SCALE[b.hero.type] || 1)), drawW = drawH * fw / fh;
  ctx.drawImage(img, frame * fw, row * fh, fw, fh, b.x - drawW / 2, b.y - drawH / 2, drawW, drawH);
  return true;
}

let projectiles = [];
let droppedChests = [];
let particles = [];

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const worldBackgroundElement = document.getElementById('world-background');
let displayedWorldBackground = -1;
let entityScale = 1;

function scaleEntitySize(size) {
  return size * entityScale;
}

function syncWorldBackground() {
  const index = Math.floor((state.currentWorld - 1) / 2);
  if (index === displayedWorldBackground) return;
  const background = worldBackgrounds[index];
  if (!background || !background.complete || !background.naturalWidth) return;
  worldBackgroundElement.src = background.src;
  displayedWorldBackground = index;
}

function getArenaBounds(radius = 0) {
  const scaledRadius = scaleEntitySize(radius);
  return {
    left: canvas.width * 0.12 + scaledRadius,
    right: canvas.width * 0.88 - scaledRadius,
    top: canvas.height * 0.16 + scaledRadius,
    bottom: canvas.height * 0.84 - scaledRadius
  };
}

function bounceWithinArena(object, radius = object.r || 0) {
  const bounds = getArenaBounds(radius);
  if (object.x < bounds.left) {
    object.x = bounds.left;
    if (object.vx < 0) object.vx *= -1;
  } else if (object.x > bounds.right) {
    object.x = bounds.right;
    if (object.vx > 0) object.vx *= -1;
  }
  if (object.y < bounds.top) {
    object.y = bounds.top;
    if (object.vy < 0) object.vy *= -1;
  } else if (object.y > bounds.bottom) {
    object.y = bounds.bottom;
    if (object.vy > 0) object.vy *= -1;
  }
}

function resizeCanvas() {
  const wrap = document.getElementById('arena-wrap');
  if (!wrap) return;
  const configuredScale = Number.parseFloat(getComputedStyle(wrap).getPropertyValue('--entity-scale'));
  entityScale = Number.isFinite(configuredScale) && configuredScale > 0 ? configuredScale : 1;
  canvas.width = wrap.clientWidth || window.innerWidth - 20;
  canvas.height = wrap.clientHeight || window.innerHeight * 0.55;
}
window.addEventListener('resize', resizeCanvas);

function spawnResources() {
  const w = canvas.width || 320;
  const h = canvas.height || 400;
  const bounds = getArenaBounds(17);
  const world = GAME_DATA.worlds[state.currentWorld - 1];
  const layout = world.resLayout || ["wheat", "wood", "iron"];

  const meta = {
    wheat: { emoji: '🌾', hp: 15 },
    wood: { emoji: '🌲', hp: 20 },
    iron: { emoji: '🪨', hp: 25 }
  };

  const seed = state.currentWorld * 1.7;
  layout.forEach((resType, idx) => {
    const info = meta[resType];
    const cols = Math.min(layout.length, 3);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const offsetX = Math.sin(seed + idx) * 18;
    const offsetY = Math.cos(seed + idx) * 15;

    entities.push({
      isEnemy: false, emoji: info.emoji, res: resType,
      hp: info.hp, maxHp: info.hp, vx: 0, vy: 0,
      x: Math.max(bounds.left, Math.min(bounds.right, (w / (cols + 1)) * (col + 1) + offsetX)),
      y: Math.max(bounds.top, Math.min(bounds.bottom, (h * 0.42) + (row * 85) + offsetY)),
      r: 17
    });
  });
}

function spawnWave(resetResources = false) {
  if (isPvpMode) return;
  isWaveFailed = false;
  updateReviveButton();

  if (resetResources) {
    entities = [];
    droppedChests = [];
    spawnResources();
  } else {
    entities = entities.filter(e => !e.isEnemy);
    if (entities.length === 0) spawnResources();
  }

  const w = canvas.width || 320;
  const h = canvas.height || 400;
  const bounds = getArenaBounds(20);
  const world = GAME_DATA.worlds[state.currentWorld - 1];
  const isBossWave = state.wave === 10;
  const classes = ["warrior", "knight", "archer"];
  const resDrops = ["wheat", "wood", "iron"];

  const hordeScale = world.mult * Math.pow(1.25, state.wave - 1);

  if (isBossWave) {
    const bossBounds = getArenaBounds(30);
    const ang = Math.random() * Math.PI * 2;
    const bossHp = Math.round(250 * hordeScale);
    entities.push({
      isEnemy: true, isBoss: true, name: world.boss.name, emoji: world.boss.emoji, type: "warrior",
      hp: bossHp, maxHp: bossHp,
      atk: Math.round(16 * hordeScale),
      rewardGold: Math.round(50 * world.mult), res: "iron",
      x: Math.max(bossBounds.left, Math.min(bossBounds.right, w / 2)),
      y: Math.max(bossBounds.top, Math.min(bossBounds.bottom, h * 0.22)),
      vx: Math.cos(ang) * 1.8, vy: Math.sin(ang) * 1.8, r: 30
    });
  } else {
    for (let i = 0; i < 4; i++) {
      const emoji = world.enemies[i % world.enemies.length];
      const eType = classes[i % 3];
      const ang = Math.random() * Math.PI * 2;
      const spd = eType === 'knight' ? 2.9 : (eType === 'archer' ? 2.3 : 1.7);
      const hp = Math.round(40 * hordeScale);
      entities.push({
        isEnemy: true, isBoss: false, name: "Enemigo", emoji: emoji, type: eType,
        hp: hp, maxHp: hp,
        atk: Math.max(4, Math.round(6 * hordeScale)),
        rewardGold: Math.max(5, Math.round(7 * world.mult)), res: resDrops[i % 3],
        x: bounds.left + Math.random() * (bounds.right - bounds.left),
        y: bounds.top + Math.random() * (Math.max(bounds.top, Math.min(bounds.bottom, h * 0.5)) - bounds.top),
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 20
      });
    }
  }
}

function startPvpBattle() {
  if (state.arenaTickets <= 0) return alert("🎟️ Sin tickets de Arena. Usa el botón de recarga gratis.");
  state.arenaTickets--;
  isPvpMode = true;
  isWaveFailed = false;
  projectiles = [];
  droppedChests = [];

  const rival = RANKING_BOTS[Math.floor(Math.random() * RANKING_BOTS.length)];
  pvpRivalName = rival.name;

  switchTab('farm', document.querySelector('.nav-btn'));
  document.getElementById('world-name').innerText = "⚔️ DUELO PvP vs " + pvpRivalName;
  document.getElementById('wave-info').innerText = "3 vs 3";

  const w = canvas.width || 320;
  const h = canvas.height || 400;
  const bounds = getArenaBounds(17);
  entities = [];

  const rivalIcons = ["⚔️", "🏹", "🔮"];
  const rivalTypes = ["warrior", "archer", "mage"];
  const scale = Math.max(1, rival.power / 12);

  for (let i = 0; i < 3; i++) {
    const ang = Math.random() * Math.PI * 2;
    const hp = Math.round(90 * scale);
    entities.push({
      isEnemy: true, isPvpRival: true, name: rival.name, emoji: rivalIcons[i], type: rivalTypes[i],
      hp: hp, maxHp: hp, atk: Math.round(9 * scale), rewardGold: 20, res: "gold",
      x: bounds.left + ((i + 1) / 4) * (bounds.right - bounds.left),
      y: Math.max(bounds.top, Math.min(bounds.bottom, h * 0.22)),
      vx: Math.cos(ang) * 3.2, vy: Math.sin(ang) * 3.2, r: 17
    });
  }
  syncEntities();
  updateUI();
}

function syncEntities() {
  const w = canvas.width || 320;
  const h = canvas.height || 400;
  const bounds = getArenaBounds(20);
  heroBalls = [];

  const hpMult = 1 + (getSkillLvl("hp") * 0.08) + (isPvpMode ? getSkillLvl("pvpPower") * 0.06 : 0);
  const spdMult = 1 + (getSkillLvl("spd") * 0.05);

  state.heroes.forEach(hData => {
    if (!hData.unlocked || !hData.activeInTeam) return;
    const hpBonus = getGearPower(hData.gear.helmet) * 10;
    const spdBonus = getGearPower(hData.gear.boots) * 0.15;
    const maxHp = Math.round((hData.maxHp + hpBonus) * hpMult);
    const spd = Math.min(8.5, (hData.baseSpd + spdBonus) * spdMult);
    const angle = Math.random() * Math.PI * 2;

    heroBalls.push({
      hero: hData, hp: maxHp, maxHp: maxHp, isDead: false, shootTimer: 40,
      x: w / 2, y: Math.max(bounds.top, Math.min(bounds.bottom, h * 0.82)),
      vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, r: 15
    });
  });
  updateReviveButton();
}

function updateReviveButton() {
  const btn = document.getElementById('btn-revive');
  if (!btn) return;
  const anyDead = heroBalls.some(b => b.isDead);
  btn.style.display = (!isPvpMode && anyDead) ? 'block' : 'none';
}

function reviveHeroesAd() {
  heroBalls.forEach(b => {
    if (b.isDead) {
      b.isDead = false;
      b.hp = b.maxHp;
      particles.push({ x: b.x, y: b.y - 15, text: "💖 ¡Revivido!", color: "#4ade80", life: 40 });
    }
  });
  isWaveFailed = false;
  updateReviveButton();
}

function retryWorldFromStart() {
  state.wave = 1;
  isWaveFailed = false;
  syncEntities();
  spawnWave(true);
  updateUI();
}

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const tx = e.clientX - rect.left, ty = e.clientY - rect.top;

  if (isWaveFailed) {
    retryWorldFromStart();
    return;
  }

  heroBalls.forEach(b => {
    if (b.isDead) return;
    const ang = Math.atan2(ty - b.y, tx - b.x);
    const spd = Math.hypot(b.vx, b.vy);
    b.vx = Math.cos(ang) * spd; b.vy = Math.sin(ang) * spd;
  });
  particles.push({ x: tx, y: ty, text: "¡Impulso!", color: "#fff", life: 30 });
});

function killEntity(e, index) {
  if (e.isEnemy) {
    if (!isPvpMode) state.missionKills = (state.missionKills || 0) + 1;
    if (!isPvpMode) {
      const goldMult = 1 + (getSkillLvl("gold") * 0.12) + (e.isBoss ? getSkillLvl("bossGold") * 0.20 : 0);
      const finalGold = Math.round(e.rewardGold * goldMult);
      state.gold += finalGold;
      state[e.res] += 2 * state.currentWorld;
      particles.push({ x: e.x, y: e.y, text: `+${finalGold}🪙`, color: "#fbbf24", life: 40 });

      // Caída de Cofre: 6% base (+1% por Cazador Tesoros) o 35% Jefe (+5% por Reliquia Jefe), +50% VIP
      let baseChance = e.isBoss ? (0.35 + getSkillLvl("bossChest") * 0.05) : (0.06 + getSkillLvl("chestDrop") * 0.01);
      const finalChance = state.isVip ? baseChance * 1.5 : baseChance;

      if (Math.random() < finalChance) {
        droppedChests.push({ x: e.x, y: e.y, r: 16, pulse: 0 });
        particles.push({ x: e.x, y: e.y - 18, text: "¡Soltó Cofre!", color: "#c084fc", life: 45 });
      }

      // Corazón de Dragón: Gema directa al matar Jefe (+2% por nivel)
      if (e.isBoss && Math.random() < getSkillLvl("bossGem") * 0.02) {
        state.gems++;
        particles.push({ x: e.x, y: e.y - 30, text: "+1 💎", color: "#38bdf8", life: 45 });
      }
    } else {
      particles.push({ x: e.x, y: e.y, text: "💀 ¡Rival fuera!", color: "#f87171", life: 40 });
    }
    entities.splice(index, 1);
  } else {
    // Bonificación de recolección según habilidad (wood, wheat, iron)
    const resMult = 1 + (getSkillLvl(e.res) * 0.10);
    const gain = Math.max(1, Math.round((2 + state.currentWorld) * resMult));
    state[e.res] += gain;
    particles.push({ x: e.x, y: e.y, text: `+${gain} ${e.emoji}`, color: "#4ade80", life: 35 });
    e.hp = e.maxHp;
  }
  updateUI();
}

function endPvpBattle(playerWon) {
  isPvpMode = false;
  projectiles = [];
  if (playerWon) {
    const wonTrophies = 25 + (getSkillLvl("pvpTrophy") * 4);
    state.trophies += wonTrophies;
    state.gold += 20;
    alert(`🏆 ¡VICTORIA EN ARENA! Ganaste +${wonTrophies} Trofeos y +20 Oro.`);
  } else {
    state.trophies = Math.max(0, state.trophies - 10);
    alert("💔 Derrota en Arena (-10 Trofeos). ¡Mejora tu equipo en la Forja!");
  }
  spawnWave(true);
  syncEntities();
  updateUI();
}
function update() {
  syncWorldBackground();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  droppedChests.forEach(c => {
    c.pulse += 0.1;
    const glow = 16 + Math.sin(c.pulse) * 3;
    ctx.beginPath(); ctx.arc(c.x, c.y, glow, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.35)"; ctx.fill();
    ctx.font = "22px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("📦", c.x, c.y);
  });

  entities.forEach(e => {
    if (e.isEnemy) {
      e.x += e.vx * frenzyMultiplier;
      e.y += e.vy * frenzyMultiplier;
      bounceWithinArena(e);
    }

    const entityRadius = scaleEntitySize(e.r);
    ctx.beginPath(); ctx.arc(e.x, e.y, entityRadius, 0, Math.PI * 2);
    ctx.fillStyle = e.isEnemy ? "rgba(220, 38, 38, 0.35)" : "rgba(0,0,0,0.45)";
    ctx.fill();
    if (e.isEnemy) { ctx.lineWidth = scaleEntitySize(2); ctx.strokeStyle = "#ef4444"; ctx.stroke(); }

    ctx.font = scaleEntitySize(e.r > 22 ? 28 : 20) + "px serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(e.emoji, e.x, e.y);

    const barW = entityRadius * 1.8;
    ctx.fillStyle = "#0f172a"; ctx.fillRect(e.x - barW/2, e.y - entityRadius - scaleEntitySize(8), barW, scaleEntitySize(4));
    ctx.fillStyle = e.isEnemy ? "#ef4444" : "#22c55e";
    ctx.fillRect(e.x - barW/2, e.y - entityRadius - scaleEntitySize(8), barW * Math.max(0, e.hp / e.maxHp), scaleEntitySize(4));
  });

  const castMult = Math.max(0.55, 1 - (getSkillLvl("castSpd") * 0.07));
  const globalAtkMult = 1 + (getSkillLvl("atk") * 0.08) + (isPvpMode ? getSkillLvl("pvpPower") * 0.06 : 0) + (state.currentWorld >= 5 ? getSkillLvl("highWorld") * 0.10 : 0);

  heroBalls.forEach(b => {
    if (!b.isDead) {
      b.x += b.vx * frenzyMultiplier;
      b.y += b.vy * frenzyMultiplier;
      b.shootTimer -= frenzyMultiplier;

      for (let cIdx = droppedChests.length - 1; cIdx >= 0; cIdx--) {
        const chest = droppedChests[cIdx];
        if (Math.hypot(b.x - chest.x, b.y - chest.y) < scaleEntitySize(b.r) + chest.r) {
          state.chests++;
          droppedChests.splice(cIdx, 1);
          particles.push({ x: chest.x, y: chest.y - 12, text: "+1 📦 ¡Cofre!", color: "#fbbf24", life: 45 });
          updateUI();
        }
      }

      if (b.shootTimer <= 0) {
        const wpnPow = getGearPower(b.hero.gear.weapon);
        if (b.hero.type === 'healer') {
          const wounded = heroBalls.filter(a => !a.isDead && a.hp < a.maxHp).sort((a,c) => (a.hp/a.maxHp)-(c.hp/c.maxHp))[0];
          if (wounded) {
            const healMult = 1 + (getSkillLvl("healerPow") * 0.12);
            projectiles.push({ kind: 'heal', x: b.x, y: b.y, target: wounded, power: Math.round((10 + wpnPow * 2) * healMult), spd: 5.5 });
            b.shootTimer = Math.round(95 * castMult);
          }
        } else if (b.hero.type === 'archer' || b.hero.type === 'mage') {
          const enemies = entities.filter(e => e.isEnemy);
          if (enemies.length > 0) {
            const target = enemies[Math.floor(Math.random() * enemies.length)];
            let projDmg = Math.round((b.hero.baseAtk + wpnPow) * 0.85 * globalAtkMult);
            if (target.isBoss) projDmg = Math.round(projDmg * (1 + getSkillLvl("bossDmg") * 0.10));
            projectiles.push({
              kind: b.hero.type, x: b.x, y: b.y, target: target,
              power: projDmg,
              spd: b.hero.type === 'archer' ? 7 : 5
            });
            b.shootTimer = Math.round((b.hero.type === 'archer' ? 65 : 85) * castMult);
          }
        }
      }
      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const dist = Math.hypot(b.x - e.x, b.y - e.y);
        const collisionRadius = scaleEntitySize(b.r + e.r);
        if (dist < collisionRadius) {
          const nx = (b.x - e.x) / dist, ny = (b.y - e.y) / dist;
          const spdH = Math.hypot(b.vx, b.vy);
          b.vx = nx * spdH; b.vy = ny * spdH;
          b.x = e.x + nx * scaleEntitySize(b.r + e.r + 1); b.y = e.y + ny * scaleEntitySize(b.r + e.r + 1);

          if (e.isEnemy) {
            const spdE = Math.hypot(e.vx, e.vy);
            e.vx = -nx * spdE; e.vy = -ny * spdE;
          }

          const wpnPow = getGearPower(b.hero.gear.weapon);
          let dmg = (b.hero.baseAtk + wpnPow) * globalAtkMult;
          let isCrit = false;

          if (e.isEnemy) {
            if (e.isBoss) dmg *= (1 + getSkillLvl("bossDmg") * 0.10);
            if (b.hero.strongAgainst === e.type) {
              dmg *= (1.5 + getSkillLvl("classAdv") * 0.05);
              isCrit = true;
            }
            if (Math.random() < getSkillLvl("critChance") * 0.04) {
              dmg *= (2.0 + getSkillLvl("critDmg") * 0.10);
              isCrit = true;
            }
          }

          dmg = Math.round(dmg);
          e.hp -= dmg;
          playSound("hit");
          particles.push({ x: e.x, y: e.y - 14, text: isCrit ? `💥-${dmg}` : `-${dmg}`, color: isCrit ? "#fde047" : b.hero.color, life: 28 });

          if (e.isEnemy && e.hp > 0) {
            if (Math.random() < getSkillLvl("dodge") * 0.03) {
              particles.push({ x: b.x, y: b.y - 14, text: "🌀 Esquivó", color: "#38bdf8", life: 25 });
            } else {
              const defMult = 1 + (getSkillLvl("def") * 0.08);
              const def = (b.hero.baseDef + getGearPower(b.hero.gear.shield)) * defMult;
              let rawEnemyAtk = e.atk;
              if (e.isBoss) rawEnemyAtk *= Math.max(0.5, 1 - getSkillLvl("bossDef") * 0.04);
              const taken = Math.max(1, Math.round(rawEnemyAtk) - Math.floor(def * 0.5));
              b.hp -= taken;
              if (b.hp <= 0) {
                b.hp = 0; b.isDead = true; updateReviveButton();
                particles.push({ x: b.x, y: b.y - 10, text: "💀 ¡Héroe caído!", color: "#f87171", life: 45 });
              }
            }
          }

          if (e.hp <= 0) killEntity(e, i);
        }
      }
    }
    bounceWithinArena(b, Math.max(b.r, 20));

    ctx.save();
    if (b.isDead) ctx.globalAlpha = 0.35;
    if (b.isDead || !drawHeroSprite(b, performance.now())) {
      const heroRadius = scaleEntitySize(b.r);
      ctx.beginPath(); ctx.arc(b.x, b.y, heroRadius, 0, Math.PI * 2);
      ctx.fillStyle = b.isDead ? "#475569" : b.hero.color; ctx.fill();
      ctx.lineWidth = scaleEntitySize(2.5); ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold " + scaleEntitySize(11) + "px sans-serif";
      ctx.fillText(b.isDead ? "💀" : b.hero.name[0], b.x, b.y);
    }
    ctx.restore();

    ctx.fillStyle = "#0f172a"; ctx.fillRect(b.x - scaleEntitySize(14), b.y - scaleEntitySize(22), scaleEntitySize(28), scaleEntitySize(4));
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(b.x - scaleEntitySize(14), b.y - scaleEntitySize(22), scaleEntitySize(28) * (b.hp / b.maxHp), scaleEntitySize(4));
  });

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!p.target || p.target.hp <= 0) { projectiles.splice(i, 1); continue; }
    let ang = Math.atan2(p.target.y - p.y, p.target.x - p.x);
    p.vx = Math.cos(ang) * p.spd;
    p.vy = Math.sin(ang) * p.spd;
    p.x += p.vx;
    p.y += p.vy;
    bounceWithinArena(p, 6);
    ang = Math.atan2(p.vy, p.vx);

    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
    if (p.kind === 'archer') { ctx.fillStyle = "#fde047"; ctx.fillRect(-8, -1.5, 16, 3); }
    else if (p.kind === 'heal') { ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fillStyle = "#4ade80"; ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fillStyle = "#60a5fa"; ctx.fill(); }
    ctx.restore();

    if (Math.hypot(p.target.x - p.x, p.target.y - p.y) < 16) {
      if (p.kind === 'heal') {
        p.target.hp = Math.min(p.target.maxHp, p.target.hp + p.power);
        particles.push({ x: p.target.x, y: p.target.y - 16, text: `+${p.power} 💚`, color: "#4ade80", life: 30 });
      } else {
        p.target.hp -= p.power;
        particles.push({ x: p.target.x, y: p.target.y - 14, text: `🏹-${p.power}`, color: "#fde047", life: 28 });
        const idx = entities.indexOf(p.target);
        if (p.target.hp <= 0 && idx !== -1) killEntity(p.target, idx);
      }
      projectiles.splice(i, 1);
    }
  }

  if (isPvpMode) {
    if (!entities.some(e => e.isEnemy)) { endPvpBattle(true); }
    else if (heroBalls.length > 0 && heroBalls.every(b => b.isDead)) { endPvpBattle(false); }
  } else {
    if (heroBalls.length > 0 && heroBalls.every(b => b.isDead)) {
      isWaveFailed = true;
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(15, canvas.height / 2 - 55, canvas.width - 30, 110);
      ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
      ctx.strokeRect(15, canvas.height / 2 - 55, canvas.width - 30, 110);
      ctx.fillStyle = "#f87171"; ctx.font = "bold 15px sans-serif";
      ctx.fillText("💀 ¡ESCUADRÓN DERROTADO!", canvas.width / 2, canvas.height / 2 - 22);
      ctx.fillStyle = "#cbd5e1"; ctx.font = "11px sans-serif";
      ctx.fillText("Usa 'Revivir (Anuncio)' o toca aquí para", canvas.width / 2, canvas.height / 2 + 5);
      ctx.fillText("reintentar desde la Oleada 1", canvas.width / 2, canvas.height / 2 + 22);
    } else if (!entities.some(e => e.isEnemy)) {
      const regenPct = getSkillLvl("waveHeal") * 0.03;
      if (regenPct > 0) {
        heroBalls.forEach(b => { if (!b.isDead) b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * regenPct)); });
      }

      let changedWorld = false;
      if (state.wave === 10) {
        particles.push({ x: canvas.width / 2, y: canvas.height / 2, text: "👑 ¡JEFE DERROTADO!", color: "#fbbf24", life: 60 });
        if (state.currentWorld === state.maxWorldUnlocked && state.maxWorldUnlocked < 10) {
          state.maxWorldUnlocked++;
          state.currentWorld = state.maxWorldUnlocked;
          changedWorld = true;
        }
        state.wave = 1;
      } else {
        state.wave++;
      }
      spawnWave(changedWorld);
      updateUI();
    }
  }

  particles.forEach((p, idx) => {
    ctx.fillStyle = p.color; ctx.font = "bold 12px sans-serif";
    ctx.fillText(p.text, p.x, p.y); p.y -= 0.8; p.life--;
    if (p.life <= 0) particles.splice(idx, 1);
  });

  requestAnimationFrame(update);
}

function activateFrenzy() {
  const btn = document.getElementById('btn-frenzy');
  const duration = 10000 + (getSkillLvl("frenzyTime") * 2000);
  btn.disabled = true; btn.innerText = `🔥 ¡FRENESÍ x2 (${duration/1000}s)!`; frenzyMultiplier = 2;
  setTimeout(() => { frenzyMultiplier = 1; btn.disabled = false; btn.innerText = "⚡ Frenesí x2 (Simular Anuncio)"; }, duration);
}

function switchTab(tabId, el) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  if (el) el.classList.add('active');
  if (tabId === 'farm') resizeCanvas();
  if (tabId === 'shop') { renderShop(); renderMarket(); }
  if (tabId === 'heroes') renderHeroes();
  if (tabId === 'skills') renderSkills();
  if (tabId === 'craft') renderForgeHub();
}

resizeCanvas(); spawnWave(true); syncEntities(); updateUI();
let gameStarted = false;
function startGame() {
  if (gameStarted) return;
  gameStarted = true;
  resizeCanvas();
  syncEntities();
  update();
}
initProgress();

// Actualiza los paneles laterales cada 400 ms
setInterval(renderSidePanels, 400);
