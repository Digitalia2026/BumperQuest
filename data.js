 const GAME_DATA = {
  tiers: {
    "Común": { mult: 1.0, color: "#cbd5e1" },
    "Raro": { mult: 1.5, color: "#4ade80" },
    "Épico": { mult: 2.2, color: "#c084fc" },
    "Legendario": { mult: 3.2, color: "#fbbf24" },
    "Mítico": { mult: 5.0, color: "#f43f5e" }
  },

  // Equipo exclusivo por clase de héroe
  classGearNames: {
    warrior: { weapon: "Espada Guerrero", helmet: "Yelmo Guerrero", shield: "Escudo Guerrero", boots: "Botas Guerrero" },
    archer:  { weapon: "Arco Arquero", helmet: "Capucha Arquero", shield: "Escudo Arquero", boots: "Botas Arquero" },
    knight:  { weapon: "Lanza Caballero", helmet: "Casco Caballero", shield: "Escudo Caballero", boots: "Botas Caballero" },
    healer:  { weapon: "Báculo Curador", helmet: "Sombrero de Magia", shield: "Tomo Sagrado", boots: "Zapatos de Luz" },
    mage:    { weapon: "Grimorio Elemental", helmet: "Sombrero Arcano", shield: "Orbe Protector", boots: "Zapatos Rúnicos" }
  },

  heroes: [
    { id: 0, name: "Guerrero", type: "warrior", color: "#ef4444", strongAgainst: "archer", weakAgainst: "mage", maxHp: 140, baseAtk: 10, baseDef: 6, baseSpd: 3.0, cost: 0, unlocked: true, desc: "Tanque. +50% daño vs Arqueros." },
    { id: 1, name: "Arquero", type: "archer", color: "#22c55e", strongAgainst: "mage", weakAgainst: "warrior", maxHp: 85, baseAtk: 12, baseDef: 2, baseSpd: 4.5, cost: 300, unlocked: false, desc: "Dispara flechas. +50% daño vs Magos." },
    { id: 2, name: "Caballero", type: "knight", color: "#f59e0b", strongAgainst: "archer", weakAgainst: "warrior", maxHp: 110, baseAtk: 11, baseDef: 4, baseSpd: 5.5, cost: 500, unlocked: false, desc: "Veloz. +50% daño vs Arqueros." },
    { id: 3, name: "Mago Curador", type: "healer", color: "#10b981", strongAgainst: "none", weakAgainst: "archer", maxHp: 95, baseAtk: 6, baseDef: 3, baseSpd: 3.6, cost: 750, unlocked: false, desc: "Lanza hechizos curativos a aliados." },
    { id: 4, name: "Mago Elemental", type: "mage", color: "#3b82f6", strongAgainst: "warrior", weakAgainst: "archer", maxHp: 80, baseAtk: 14, baseDef: 2, baseSpd: 3.8, cost: 1200, unlocked: false, desc: "Bolas arcanas. +50% daño vs Guerreros." }
  ],

  worlds: [
    { id: 1, name: "🌲 Mundo 1: Bosque Brotes", bg: "#14261c", border: "#22c55e", mult: 1, enemies: ["🟢", "🐗", "👺"], boss: { name: "Rey Troll", emoji: "👹" }, resLayout: ["wood", "wood", "wood", "wheat", "iron"] },
    { id: 2, name: "🌾 Mundo 2: Pradera Viento", bg: "#1e2915", border: "#84cc16", mult: 1.8, enemies: ["🐝", "🐺", "🎃"], boss: { name: "Espantapájaros", emoji: "👻" }, resLayout: ["wheat", "wheat", "wheat", "wheat"] },
    { id: 3, name: "🍄 Mundo 3: Pantano Esmeralda", bg: "#112421", border: "#10b981", mult: 3.0, enemies: ["🐸", "🐍", "🐊"], boss: { name: "Hydra de Lodo", emoji: "🐲" }, resLayout: ["wood", "wood", "wood", "wheat", "wheat"] },
    { id: 4, name: "⛰️ Mundo 4: Minas Oscuras", bg: "#1e2229", border: "#64748b", mult: 5.0, enemies: ["🦇", "🕷️", "🗿"], boss: { name: "Gólem Colosal", emoji: "🤖" }, resLayout: ["iron", "iron", "iron", "iron"] },
    { id: 5, name: "🏜️ Mundo 5: Desierto Dunas", bg: "#2b2113", border: "#eab308", mult: 8.0, enemies: ["🦂", "🐍", "🌵"], boss: { name: "Escorpión Rey", emoji: "🦀" }, resLayout: ["iron", "iron", "iron", "wheat"] },
    { id: 6, name: "❄️ Mundo 6: Cumbres Heladas", bg: "#132333", border: "#38bdf8", mult: 13.0, enemies: ["🐧", "🐺", "⛄"], boss: { name: "Yeti Ancestral", emoji: "🦍" }, resLayout: ["wood", "wood", "iron", "iron"] },
    { id: 7, name: "🌋 Mundo 7: Cráter Magma", bg: "#2e1313", border: "#ef4444", mult: 20.0, enemies: ["🔥", "🦎", "👿"], boss: { name: "Dragón Obsidiana", emoji: "🐉" }, resLayout: ["iron", "iron", "iron", "iron", "iron"] },
    { id: 8, name: "🌊 Mundo 8: Arrecife Abisal", bg: "#0f1e36", border: "#3b82f6", mult: 32.0, enemies: ["🦀", "🦈", "🪼"], boss: { name: "Kraken Marino", emoji: "🐙" }, resLayout: ["wheat", "wheat", "iron", "iron"] },
    { id: 9, name: "⚡ Mundo 9: Isla Tormentas", bg: "#1e1633", border: "#a855f7", mult: 50.0, enemies: ["⚡", "🦅", "🧞"], boss: { name: "Fénix de Rayo", emoji: "🦚" }, resLayout: ["wood", "wood", "wood", "iron", "iron"] },
    { id: 10, name: "👑 Mundo 10: Ciudadela Real", bg: "#292211", border: "#fbbf24", mult: 80.0, enemies: ["🛡️", "⚔️", "🧙"], boss: { name: "Guardián Supremo", emoji: "🦁" }, resLayout: ["wheat", "wheat", "wood", "wood", "iron", "iron"] }
  ]
};
