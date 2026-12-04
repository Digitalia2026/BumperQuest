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

// ===== VISTA DEL ÁRBOL DE HABILIDADES (solo presentación) =====
const SKILL_BRANCH_LABEL = { econ: "🪓 Eco", surv: "❤️ Vida", atk: "⚔️ Ataque", boss: "👹 Jefes", end: "👑 Pro" };

// Bono por nivel para el resumen (refleja la descripción de cada habilidad)
const SKILL_BONUS = {
  wood: [10, "% Madera"], wheat: [10, "% Trigo"], iron: [10, "% Piedra"], gold: [12, "% Oro monstruos"],
  bagSpace: [2, " Espacios Mochila"], sellBonus: [15, "% Oro al vender"],
  hp: [8, "% Vida"], def: [8, "% Defensa"], waveHeal: [3, "% Cura oleada"], healerPow: [12, "% Curación Curador"],
  dodge: [3, "% Esquivar"], bossDef: [-4, "% Daño de Jefes"],
  atk: [8, "% Ataque"], spd: [5, "% Velocidad"], critChance: [4, "% Crítico"], critDmg: [10, "% Daño crítico"],
  castSpd: [7, "% Cadencia"], classAdv: [5, "% Ventaja clase"],
  bossDmg: [10, "% Daño a Jefes"], bossGold: [20, "% Oro de Jefes"], bossChest: [5, "% Cofre de Jefes"],
  bossGem: [2, "% Gema de Jefes"], frenzyTime: [2, " seg Frenesí"], highWorld: [10, "% Mundos 5-10"],
  forgeCost: [5, "% menos en Forja"], gemSave: [1, " gema menos en Forja"], chestDrop: [1, "% Cofres"],
  pvpPower: [6, "% Poder Arena"], pvpTrophy: [4, " trofeos PvP"]
};

// Iconos provisionales (SVG simples)
const SKILL_ICON_SHAPES = {
  axe: '<rect x="11" y="2" width="2.5" height="20"/><path d="M13.5 4C20 4 21 9 21 11H13.5Z"/>',
  wheat: '<rect x="11" y="8" width="2" height="14"/><ellipse cx="12" cy="6" rx="2.2" ry="4"/><ellipse cx="7.5" cy="10" rx="2" ry="3.5" transform="rotate(-30 7.5 10)"/><ellipse cx="16.5" cy="10" rx="2" ry="3.5" transform="rotate(30 16.5 10)"/>',
  pick: '<rect x="11" y="6" width="2.4" height="16"/><path d="M3 9Q12 0 21 9L19 10Q12 4 5 10Z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" fill="#1a0f06" opacity=".35"/>',
  bag: '<path d="M6 8h12l1 13H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/>',
  heart: '<path d="M12 21L4 13A4.5 4.5 0 0 1 12 7A4.5 4.5 0 0 1 20 13Z"/>',
  shield: '<path d="M12 2L20 5V11C20 16 16.5 20 12 22C7.5 20 4 16 4 11V5Z"/>',
  sword: '<rect x="11" y="2" width="2.4" height="14" transform="rotate(45 12 12)"/><rect x="6" y="15" width="12" height="2.4" transform="rotate(45 12 12)"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  bow: '<path d="M6 2Q22 12 6 22" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="6" y1="2" x2="6" y2="22" stroke="currentColor" stroke-width="1"/><line x1="2" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2"/>',
  crown: '<path d="M3 18L5 7l5 5 2-7 2 7 5-5 2 11z"/>',
  gem: '<path d="M7 4h10l4 6-9 11L3 10z"/>',
  clock: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 9v4l3 2" fill="none" stroke="currentColor" stroke-width="2"/>',
  trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0z"/><rect x="10.5" y="13" width="3" height="5"/><rect x="7" y="18" width="10" height="3"/>',
  anvil: '<path d="M3 7h18v4h-4v3l3 3H4l3-3v-3H3z"/>',
  clover: '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="8" r="4"/><circle cx="8" cy="16" r="4"/><circle cx="16" cy="16" r="4"/>',
  star: '<path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/>',
  flame: '<path d="M12 2C14 7 19 8 18 14a6 6 0 0 1-12 0c0-3 2-4 2-7 2 2 3 3 4-5z"/>',
  chest: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 9Q3 4 12 4Q21 4 21 9z"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M3 14h15a3 3 0 1 1-3 3" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  plus: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  skull: '<circle cx="12" cy="10" r="7"/><rect x="8" y="15" width="8" height="5"/>'
};
const SKILL_ICON_OF = {
  wood: "axe", wheat: "wheat", iron: "pick", gold: "coin", bagSpace: "bag", sellBonus: "coin",
  hp: "heart", def: "shield", waveHeal: "plus", healerPow: "star", dodge: "wind", bossDef: "shield",
  atk: "sword", spd: "bolt", critChance: "flame", critDmg: "flame", castSpd: "bow", classAdv: "sword",
  bossDmg: "skull", bossGold: "crown", bossChest: "chest", bossGem: "gem", frenzyTime: "clock", highWorld: "trophy",
  forgeCost: "anvil", gemSave: "gem", chestDrop: "clover", mythicLuck: "star", pvpPower: "sword", pvpTrophy: "trophy"
};

function skillBranchTotal(branch) {
  return SKILLS_DATA.filter(x => x.branch === branch).reduce((a, x) => a + getSkillLvl(x.id), 0);
}

function skillCostChips(c) {
  const items = [["wheat", "🌾", c.wheat], ["wood", "🪵", c.wood], ["iron", "⛏️", c.iron], ["gold", "🪙", c.gold], ["gems", "💎", c.gems]];
  return items.filter(x => x[2] > 0).map(x => {
    const have = state[x[0]] || 0;
    return '<span class="sk-cost ' + (have >= x[2] ? 'ok' : 'no') + '">' + x[1] + ' ' + x[2].toLocaleString() + '</span>';
  }).join('');
}

function skillNodeEl(s) {
  const lvl = getSkillLvl(s.id);
  const isMax = lvl >= 5;
  const targetLvl = lvl + 1;
  let reqMet = true, reqText = "";
  if (s.req) {
    const reqSkill = SKILLS_DATA.find(x => x.id === s.req);
    if (getSkillLvl(s.req) < targetLvl) {
      reqMet = false;
      reqText = "🔒 Requiere " + reqSkill.name + " Lvl " + targetLvl;
    }
  }
  const stateCls = isMax ? "max" : (reqMet ? "open" : "locked");
  const segs = [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= lvl ? 'on' : '') + '"></i>').join('');
  let footer;
  if (isMax) footer = '<div class="sk-done">✅ Completado</div>';
  else if (!reqMet) footer = '<div class="sk-lock">' + reqText + '</div>';
  else footer = '<div class="sk-cost-row">' + skillCostChips(getSkillCost(s, lvl)) + '</div>';

  const div = document.createElement('div');
  div.className = 'sk-node ' + stateCls;
  div.innerHTML = '<div class="sk-icon"><svg viewBox="0 0 24 24">' + SKILL_ICON_SHAPES[SKILL_ICON_OF[s.id]] + '</svg></div>'
    + '<div class="sk-body">'
    +   '<div class="sk-title">' + s.name + ' <span class="sk-lvl">' + lvl + '/5</span></div>'
    +   '<div class="sk-desc">' + s.desc + '</div>'
    +   '<div class="sk-seg">' + segs + '</div>'
    +   footer
    + '</div>'
    + (isMax ? '' : '<button class="btn sk-up" ' + (reqMet ? '' : 'disabled') + ' onclick="upgradeSkill(\'' + s.id + '\')">Subir Lvl ' + targetLvl + '</button>');
  return div;
}

function skillLinkEl(on) {
  const d = document.createElement('div');
  d.className = 'sk-link ' + (on ? 'on' : 'off');
  return d;
}

function renderSkillBonus() {
  const box = document.getElementById('skills-bonus');
  if (!box) return;
  const chips = SKILLS_DATA.filter(s => s.branch === currentSkillBranch && SKILL_BONUS[s.id]).map(s => {
    const [v, u] = SKILL_BONUS[s.id];
    const tot = getSkillLvl(s.id) * v;
    return '<span class="sk-bonus-chip">' + (tot >= 0 ? '+' : '') + tot + u + '</span>';
  });
  box.innerHTML = '<div class="sk-bonus-title">📊 Bonos Activos de esta Rama</div><div class="sk-bonus-row">' + chips.join('') + '</div>';
}

function renderSkills() {
  document.querySelectorAll('.skill-branch-btn').forEach(b => {
    const key = b.dataset.branch;
    if (key) b.innerText = SKILL_BRANCH_LABEL[key] + " (" + skillBranchTotal(key) + "/30)";
  });
  const list = document.getElementById('skills-list');
  if (!list) return;
  list.innerHTML = '';
  const branchSkills = SKILLS_DATA.filter(s => s.branch === currentSkillBranch);
  branchSkills.forEach((s, i) => {
    const prev = branchSkills[i - 1];
    if (prev && s.req === prev.id) list.appendChild(skillLinkEl(getSkillLvl(prev.id) >= 1));
    list.appendChild(skillNodeEl(s));
  });
  renderSkillBonus();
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
    renderSkills();
  } else {
    alert("❌ Te faltan recursos o Gemas para subir esta habilidad.");
  }
}
