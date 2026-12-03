 // Catálogo de las 30 Habilidades Globales con costos base personalizados (1,000 a 8,500+)
const SKILLS_DATA = [
  // RAMA 1: ECONOMÍA
  { id: "wood", branch: "econ", name: "🪓 Tala Experta", req: null, baseCost: 1000, desc: "+10% Madera recolectada/lvl" },
  { id: "wheat", branch: "econ", name: "🌾 Cosecha Abundante", req: "wood", baseCost: 1300, desc: "+10% Trigo recolectado/lvl" },
  { id: "iron", branch: "econ", name: "⛏️ Minería Profunda", req: "wheat", baseCost: 1600, desc: "+10% Piedra recolectada/lvl" },
  { id: "gold", branch: "econ", name: "🪙 Fiebre del Oro", req: "iron", baseCost: 2200, desc: "+12% Oro de monstruos/lvl" },
  { id: "bagSpace", branch: "econ", name: "🎒 Mochila Reforzada", req: "gold", baseCost: 3200, desc: "+2 espacios de Mochila/lvl" },
  { id: "sellBonus", branch: "econ", name: "💰 Mercado Astuto", req: "bagSpace", baseCost: 3800, desc: "+15% Oro al vender/lvl" },

  // RAMA 2: SUPERVIVENCIA
  { id: "hp", branch: "surv", name: "❤️ Vitalidad Escuadrón", req: null, baseCost: 1500, desc: "+8% Vida Máxima global/lvl" },
  { id: "def", branch: "surv", name: "🛡️ Muralla de Hierro", req: "hp", baseCost: 1900, desc: "+8% Defensa global/lvl" },
  { id: "waveHeal", branch: "surv", name: "💚 Aura Regeneradora", req: "def", baseCost: 2500, desc: "+3% Cura al limpiar oleada/lvl" },
  { id: "healerPow", branch: "surv", name: "✨ Bendición Clérigo", req: "waveHeal", baseCost: 3100, desc: "+12% Curación Mago Curador/lvl" },
  { id: "dodge", branch: "surv", name: "🌀 Evasión Ágil", req: "healerPow", baseCost: 4000, desc: "+3% Esquivar golpes/lvl" },
  { id: "bossDef", branch: "surv", name: "🛡️ Piel de Titán", req: "dodge", baseCost: 4800, desc: "-4% Daño recibido de Jefes/lvl" },

  // RAMA 3: ATAQUE Y VELOCIDAD
  { id: "atk", branch: "atk", name: "⚔️ Fuerza de Batalla", req: "hp", baseCost: 2000, desc: "+8% Ataque global/lvl" },
  { id: "spd", branch: "atk", name: "⚡ Viento Favorable", req: "atk", baseCost: 3000, desc: "+5% Velocidad de rebote/lvl" },
  { id: "critChance", branch: "atk", name: "💥 Golpe Letal", req: "spd", baseCost: 3600, desc: "+4% Prob. Crítico x2/lvl" },
  { id: "critDmg", branch: "atk", name: "🔥 Furia Crítica", req: "critChance", baseCost: 4200, desc: "+10% Daño de Críticos/lvl" },
  { id: "castSpd", branch: "atk", name: "🏹 Cadencia Arcana", req: "critDmg", baseCost: 5000, desc: "+7% Vel. flechas y hechizos/lvl" },
  { id: "classAdv", branch: "atk", name: "⚔️ Maestría de Clase", req: "castSpd", baseCost: 5800, desc: "+5% Ventaja contra clase débil/lvl" },

  // RAMA 4: CAZADOR DE JEFES (BOSS SLAYER)
  { id: "bossDmg", branch: "boss", name: "👹 Matagigantes", req: "atk", baseCost: 3500, desc: "+10% Daño contra Jefes/lvl" },
  { id: "bossGold", branch: "boss", name: "👑 Botín del Rey", req: "bossDmg", baseCost: 4200, desc: "+20% Oro de Jefes/lvl" },
  { id: "bossChest", branch: "boss", name: "📦 Reliquia del Jefe", req: "bossGold", baseCost: 5200, desc: "+5% Drop Cofre en Jefes/lvl" },
  { id: "bossGem", branch: "boss", name: "💎 Corazón de Dragón", req: "bossChest", baseCost: 6000, desc: "+2% Prob. Gema directa Jefe/lvl" },
  { id: "frenzyTime", branch: "boss", name: "⏱️ Frenesí Extendido", req: "bossGem", baseCost: 6800, desc: "+2 seg duración Frenesí/lvl" },
  { id: "highWorld", branch: "boss", name: "🏆 Gloria Conquistador", req: "frenzyTime", baseCost: 7500, desc: "+10% Daño en Mundos 5-10/lvl" },

  // RAMA 5: FORJA, FORTUNA Y ARENA PvP
  { id: "forgeCost", branch: "end", name: "🔨 Eficiencia Forja", req: "iron", baseCost: 3400, desc: "-5% Madera/Piedra en Forja/lvl" },
  { id: "gemSave", branch: "end", name: "💎 Alquimia de Gemas", req: "forgeCost", baseCost: 4600, desc: "-1 Gema costo Forja (mín 1)/lvl" },
  { id: "chestDrop", branch: "end", name: "🍀 Cazador Tesoros", req: "gold", baseCost: 5500, desc: "+1% Drop Cofres monstruos/lvl" },
  { id: "mythicLuck", branch: "end", name: "✨ Bendición Mítica", req: "chestDrop", baseCost: 6500, desc: "+Suerte Épico/Legendario/Mítico" },
  { id: "pvpPower", branch: "end", name: "⚔️ Estratega Arena", req: "classAdv", baseCost: 7200, desc: "+6% Poder en Arena PvP/lvl" },
  { id: "pvpTrophy", branch: "end", name: "👑 Leyenda Viviente", req: "pvpPower", baseCost: 8500, desc: "+4 Trofeos extra por victoria PvP/lvl" }
];

let currentSkillBranch = "econ";

function getSkillLvl(id) {
  return (state.skills && state.skills[id]) ? state.skills[id] : 0;
}

function getMaxBagSize() {
  return 20 + getSkillLvl("bagSpace") * 2;
}

// Calcular costo escalonado (x2.8 por nivel) con Gemas en Niveles 4 y 5
function getSkillCost(skill, currentLvl) {
  const nextLvl = currentLvl + 1;
  const amount = Math.round(skill.baseCost * Math.pow(2.8, currentLvl));
  const gemFactor = Math.ceil(skill.baseCost / 1000);
  return {
    wheat: amount,
    wood: Math.round(amount * 0.9),
    iron: nextLvl >= 2 ? Math.round(amount * 0.75) : 0,
    gold: Math.round(amount * 1.1),
    gems: nextLvl === 4 ? (4 + gemFactor) : (nextLvl === 5 ? (10 + gemFactor * 2) : 0)
  };
}

function selectSkillBranch(branch, el) {
  currentSkillBranch = branch;
  document.querySelectorAll('.skill-branch-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  renderSkills();
}

function renderSkills() {
  const list = document.getElementById('skills-list');
  if (!list) return;
  list.innerHTML = '';

  const filtered = SKILLS_DATA.filter(s => s.branch === currentSkillBranch);
  filtered.forEach(s => {
    const lvl = getSkillLvl(s.id);
    const isMax = lvl >= 5;
    const targetLvl = lvl + 1;

    let reqMet = true;
    let reqText = "";
    if (s.req) {
      const reqSkill = SKILLS_DATA.find(x => x.id === s.req);
      const reqCurrentLvl = getSkillLvl(s.req);
      if (reqCurrentLvl < targetLvl) {
        reqMet = false;
        reqText = `🔒 Requiere ${reqSkill.name} Lvl ${targetLvl}`;
      }
    }

    const div = document.createElement('div');
    div.className = 'card';
    div.style = "padding:8px; margin-bottom:2px;";

    if (isMax) {
      div.innerHTML = `
        <div class="hero-header" style="margin-bottom:2px;">
          <b style="font-size:12px; color:#fbbf24;">${s.name} [MAX Lvl 5]</b>
          <span class="badge" style="background:#22c55e; color:#000;">Completado</span>
        </div>
        <p style="font-size:10px; color:var(--muted);">${s.desc}</p>`;
    } else {
      const c = getSkillCost(s, lvl);
      const costStr = `${c.wheat.toLocaleString()}🌾 ${c.wood.toLocaleString()}🪵 ${c.iron > 0 ? c.iron.toLocaleString()+'⛏️ ' : ''}${c.gold.toLocaleString()}🪙${c.gems > 0 ? ' + '+c.gems+'💎' : ''}`;
      div.innerHTML = `
        <div class="hero-header" style="margin-bottom:3px;">
          <b style="font-size:12px;">${s.name} <span style="color:#38bdf8;">(Lvl ${lvl}/5)</span></b>
          <button class="btn" style="padding:4px 8px; font-size:10px;" ${!reqMet ? 'disabled' : ''} onclick="upgradeSkill('${s.id}')">Subir Lvl ${targetLvl}</button>
        </div>
        <p style="font-size:10px; color:var(--muted);">${s.desc}</p>
        <p style="font-size:10px; color:${reqMet ? '#fbbf24' : '#f87171'}; margin-top:3px;">
          ${reqMet ? 'Costo: ' + costStr : reqText}
        </p>`;
    }
    list.appendChild(div);
  });
}

function upgradeSkill(id) {
  const s = SKILLS_DATA.find(x => x.id === id);
  const lvl = getSkillLvl(id);
  if (lvl >= 5) return;
  const targetLvl = lvl + 1;

  if (s.req && getSkillLvl(s.req) < targetLvl) return;

  const c = getSkillCost(s, lvl);
  if (state.wheat >= c.wheat && state.wood >= c.wood && state.iron >= c.iron && state.gold >= c.gold && state.gems >= c.gems) {
    state.wheat -= c.wheat; state.wood -= c.wood; state.iron -= c.iron;
    state.gold -= c.gold; state.gems -= c.gems;
    state.skills[id] = targetLvl;
    if (typeof syncEntities === "function") syncEntities();
    updateUI();
  } else {
    alert("❌ Te faltan recursos o Gemas para subir esta habilidad.");
  }
}
