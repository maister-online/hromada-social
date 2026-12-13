import * as THREE from 'three';
import { groundHeightAt, streamFactorAt } from './terrain';

export type RelicMetalType = 'Залізо' | 'Мідь / Бронза' | 'Срібло' | 'Золото';
export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface RelicSpotDefinition {
  id: string;
  name: string;
  era: string;
  metal: RelicMetalType;
  vdi: number;
  depthCm: number;
  valuePts: number;
  rarity: RelicRarity;
  description: string;
  x: number;
  z: number;
  shape: 'coin' | 'cross' | 'pipe' | 'horseshoe' | 'key' | 'ring' | 'fibula' | 'pot' | 'button' | 'bell' | 'spear';
}

export interface ChapelLootItem {
  id: string;
  name: string;
  category: 'relic' | 'artifact';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  sellValue: number;
  description: string;
  accentColor: string;
  iconKey: string;
  marketGroup?: string;
}

export interface RelicDefinition extends RelicSpotDefinition {
  itemId: string;
}

export interface RelicRuntime extends RelicDefinition {
  found: boolean;
  revealProgress: number;
  mesh: THREE.Group;
  worldPos: THREE.Vector3;
}

export const POLISSYA_RELICS: RelicSpotDefinition[] = [
  {
    id: 'silver_thaler',
    name: 'Срібний талер XVII ст.',
    era: '1642 рік · Річ Посполита',
    metal: 'Срібло',
    vdi: 84,
    depthCm: 18,
    valuePts: 320,
    rarity: 'rare',
    description: 'Важка срібна монета, загублена на стежці перед входом до дерев’яної церкви.',
    x: 2.8,
    z: 6.4,
    shape: 'coin',
  },
  {
    id: 'antique_cross',
    name: 'Натільний мідний хрест',
    era: 'XVIII ст. · Полісся',
    metal: 'Мідь / Бронза',
    vdi: 76,
    depthCm: 14,
    valuePts: 240,
    rarity: 'rare',
    description: 'Литий мідний хрестик із рельєфним орнаментом, вкритий благородною зеленою патиною.',
    x: -2.4,
    z: 7.4,
    shape: 'cross',
  },
  {
    id: 'church_key',
    name: 'Кований ключ від храму',
    era: 'XIX ст. · Ковальська робота',
    metal: 'Залізо',
    vdi: 41,
    depthCm: 21,
    valuePts: 150,
    rarity: 'common',
    description: 'Масивний залізний ключ із фігурною борідкою, знайдений неподалік церковного ґанку.',
    x: 4.9,
    z: 2.8,
    shape: 'key',
  },
  {
    id: 'cossack_pipe',
    name: 'Козацька люлька з мідним окуттям',
    era: 'XVII–XVIII ст.',
    metal: 'Мідь / Бронза',
    vdi: 68,
    depthCm: 19,
    valuePts: 280,
    rarity: 'rare',
    description: 'Старовинна глиняна люлька з мідним вінчиком біля старого таборового вогнища.',
    x: 9.2,
    z: 6.7,
    shape: 'pipe',
  },
  {
    id: 'gold_ducat',
    name: 'Золотий дукат',
    era: '1698 рік · Скарб',
    metal: 'Золото',
    vdi: 92,
    depthCm: 24,
    valuePts: 550,
    rarity: 'legendary',
    description: 'Рідкісна золота монета високої проби, що зберегла дзеркальний блиск у піщаному ґрунті.',
    x: -6.8,
    z: 4.5,
    shape: 'coin',
  },
  {
    id: 'iron_horseshoe',
    name: 'Возова підкова',
    era: 'Поч. XX ст.',
    metal: 'Залізо',
    vdi: 32,
    depthCm: 11,
    valuePts: 90,
    rarity: 'common',
    description: 'Стара кінна підкова з ухналями, загублена біля дерев’яного воза.',
    x: 7.4,
    z: 0.6,
    shape: 'horseshoe',
  },
  {
    id: 'bronze_fibula',
    name: 'Бронзова фібула-застібка',
    era: 'Раннє середньовіччя',
    metal: 'Мідь / Бронза',
    vdi: 71,
    depthCm: 26,
    valuePts: 360,
    rarity: 'rare',
    description: 'Давня бронзова застібка для плаща, знайдена на лісовому схилі за хатинкою.',
    x: -4.2,
    z: 14.5,
    shape: 'fibula',
  },
  {
    id: 'copper_boratynka',
    name: 'Мідний солід (боратинка)',
    era: '1664 рік',
    metal: 'Мідь / Бронза',
    vdi: 62,
    depthCm: 12,
    valuePts: 140,
    rarity: 'common',
    description: 'Дрібна мідна монета XVII століття на роздоріжжі лісової дороги.',
    x: 1.9,
    z: 12.8,
    shape: 'coin',
  },
  {
    id: 'silver_ring',
    name: 'Срібний перстень із візерунком',
    era: 'XVIII ст.',
    metal: 'Срібло',
    vdi: 88,
    depthCm: 17,
    valuePts: 390,
    rarity: 'rare',
    description: 'Витончений срібний перстень із гравірованим щитком біля нижнього багаття.',
    x: 3.8,
    z: 17.6,
    shape: 'ring',
  },
  {
    id: 'cossack_button',
    name: 'Мундирний ґудзик з орнаментом',
    era: 'XIX ст.',
    metal: 'Мідь / Бронза',
    vdi: 65,
    depthCm: 13,
    valuePts: 160,
    rarity: 'common',
    description: 'Латунний ґудзик із вушком біля старої зруйнованої хатинки.',
    x: -4.6,
    z: 18.2,
    shape: 'button',
  },
  {
    id: 'trail_silver_coin',
    name: 'Півполтиник срібний',
    era: 'XVIII ст.',
    metal: 'Срібло',
    vdi: 82,
    depthCm: 20,
    valuePts: 300,
    rarity: 'rare',
    description: 'Срібна монета на стежці вглиб лісу за лівим крилом церкви.',
    x: -6.9,
    z: -3.2,
    shape: 'coin',
  },
  {
    id: 'hoard_pot',
    name: 'Глечик зі скарбом монет',
    era: 'XVII ст. · Головна знахідка',
    metal: 'Золото',
    vdi: 96,
    depthCm: 28,
    valuePts: 800,
    rarity: 'legendary',
    description: 'Глиняний горщик, по вінця наповнений старими монетами, схований біля поваленої сосни.',
    x: 3.1,
    z: 20.6,
    shape: 'pot',
  },
  // 8 New Finds across Graveyard, Stream, and Expanded Pine Forest!
  {
    id: 'graveyard_panagia',
    name: 'Старовинна срібна панагія',
    era: 'XVIII ст. · Кладовище за храмом',
    metal: 'Срібло',
    vdi: 87,
    depthCm: 22,
    valuePts: 420,
    rarity: 'rare',
    description: 'Рельєфна нагрудна іконка в срібній оправі, знайдена біля давніх могилок за церквою.',
    x: -1.6,
    z: -12.6,
    shape: 'cross',
  },
  {
    id: 'graveyard_lampadka',
    name: 'Бронзова церковна лампадка',
    era: 'XIX ст. · Кладовище за храмом',
    metal: 'Мідь / Бронза',
    vdi: 73,
    depthCm: 16,
    valuePts: 260,
    rarity: 'common',
    description: 'Ажурна бронзова лампадка, вкрита лісовим мохом біля старих хрестів.',
    x: 4.5,
    z: -9.8,
    shape: 'bell',
  },
  {
    id: 'stream_spearhead',
    name: 'Поліський наконечник списа',
    era: 'Київська Русь · XI–XII ст.',
    metal: 'Залізо',
    vdi: 44,
    depthCm: 27,
    valuePts: 340,
    rarity: 'rare',
    description: 'Давній листоподібний наконечник мисливського списа на березі лісового струмка.',
    x: -7.5,
    z: -21.5,
    shape: 'spear',
  },
  {
    id: 'stream_hryvnia',
    name: 'Срібний зливок-гривня',
    era: 'XII ст. · Скарб біля струмка',
    metal: 'Срібло',
    vdi: 90,
    depthCm: 25,
    valuePts: 620,
    rarity: 'legendary',
    description: 'Рідкісний давньоруський платіжний зливок срібла, замулений на вигині струмка.',
    x: -1.4,
    z: -27.5,
    shape: 'coin',
  },
  {
    id: 'pine_east_bell',
    name: 'Мідний піддужний дзвоник',
    era: '1884 рік · Поштовий шлях',
    metal: 'Мідь / Бронза',
    vdi: 74,
    depthCm: 15,
    valuePts: 250,
    rarity: 'common',
    description: 'Дзвінкий мідний дзвоник від кінської упряжі на східній сосновій просіці.',
    x: 20.5,
    z: 2.2,
    shape: 'bell',
  },
  {
    id: 'pine_gold_ring',
    name: 'Золота обручка з печаткою',
    era: 'XVIII ст.',
    metal: 'Золото',
    vdi: 94,
    depthCm: 21,
    valuePts: 590,
    rarity: 'legendary',
    description: 'Старовинна золота обручка, знайдена під корінням високої сосни на узліссі.',
    x: 16.5,
    z: -13.5,
    shape: 'ring',
  },
  {
    id: 'west_woods_denarii',
    name: 'Скарб римських динаріїв',
    era: 'II–III ст. н.е. · Полісся',
    metal: 'Срібло',
    vdi: 85,
    depthCm: 26,
    valuePts: 680,
    rarity: 'legendary',
    description: 'Кілька стародавніх срібних динаріїв у західному сосновому бору.',
    x: -19.0,
    z: 10.5,
    shape: 'pot',
  },
  {
    id: 'south_trail_button',
    name: 'Бронзова кокарда лісника',
    era: 'Поч. XX ст.',
    metal: 'Мідь / Бронза',
    vdi: 66,
    depthCm: 14,
    valuePts: 180,
    rarity: 'common',
    description: 'Латунна нагрудна емблема на дальній південній лісовій дорозі.',
    x: -2.2,
    z: 32.5,
    shape: 'button',
  },
];

function createRelicMesh(def: RelicDefinition): THREE.Group {
  const grp = new THREE.Group();
  grp.name = `Relic_${def.id}`;

  const metalMat =
    def.metal === 'Золото'
      ? new THREE.MeshStandardMaterial({ color: '#ebc052', metalness: 0.92, roughness: 0.2, emissive: '#473006', emissiveIntensity: 0.28 })
      : def.metal === 'Срібло'
        ? new THREE.MeshStandardMaterial({ color: '#dae2e8', metalness: 0.9, roughness: 0.25, emissive: '#192026', emissiveIntensity: 0.22 })
        : def.metal === 'Мідь / Бронза'
          ? new THREE.MeshStandardMaterial({ color: '#946d49', metalness: 0.7, roughness: 0.44 })
          : new THREE.MeshStandardMaterial({ color: '#4d4b48', metalness: 0.74, roughness: 0.68 });

  if (def.shape === 'coin' || def.shape === 'button') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.024, 32), metalMat);
    coin.rotation.x = Math.PI / 2;
    grp.add(coin);

    // Correctly align the raised rim with the coin face and add a small stamped relief.
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.008, 8, 32), metalMat);
    rim.rotation.x = Math.PI / 2;
    grp.add(rim);
    const relief = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 20), metalMat);
    relief.rotation.x = Math.PI / 2;
    relief.position.z = 0.015;
    grp.add(relief);

    if (def.shape === 'coin') {
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0035, 6, 28), metalMat);
      innerRing.rotation.x = Math.PI / 2;
      innerRing.position.z = 0.018;
      grp.add(innerRing);
      const stamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.052, 0.004), metalMat);
      stamp.position.set(0, 0, 0.019);
      grp.add(stamp);
    }
  } else if (def.shape === 'cross') {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.025), metalMat);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.025), metalMat);
    h.position.y = 0.04;
    grp.add(v, h);
  } else if (def.shape === 'ring') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 18), metalMat);
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), metalMat);
    bezel.position.y = 0.09;
    grp.add(band, bezel);
  } else if (def.shape === 'key') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), metalMat);
    shaft.rotation.z = Math.PI / 2;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 7, 14), metalMat);
    bow.position.x = -0.15;
    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.02), metalMat);
    bit.position.set(0.11, -0.04, 0);
    grp.add(shaft, bow, bit);
  } else if (def.shape === 'horseshoe') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 7, 16, Math.PI * 1.4), metalMat);
    arc.rotation.z = -Math.PI * 0.2;
    grp.add(arc);
  } else if (def.shape === 'fibula') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 7, 16, Math.PI), metalMat);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), metalMat);
    pin.rotation.z = Math.PI / 2;
    grp.add(arc, pin);
  } else if (def.shape === 'bell') {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 14, 1, true), metalMat);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), metalMat);
    crown.position.y = 0.09;
    grp.add(bell, crown);
  } else if (def.shape === 'spear') {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), metalMat);
    tip.position.y = 0.08;
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.14, 8), metalMat);
    socket.position.y = -0.09;
    grp.add(tip, socket);
  } else if (def.shape === 'pipe') {
    const clayMat = new THREE.MeshStandardMaterial({ color: '#8f563d', roughness: 0.85, metalness: 0.05 });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.14, 12), clayMat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.22, 8), clayMat);
    stem.rotation.z = Math.PI / 2.3;
    stem.position.set(0.1, -0.02, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 12), metalMat);
    collar.position.y = 0.06;
    grp.add(bowl, stem, collar);
  } else {
    const clayMat = new THREE.MeshStandardMaterial({ color: '#784830', roughness: 0.88, metalness: 0.04 });
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.18, 0.12),
      new THREE.Vector2(0.13, 0.24),
      new THREE.Vector2(0.15, 0.28),
      new THREE.Vector2(0.11, 0.28),
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), clayMat);
    pot.position.y = -0.14;
    grp.add(pot);
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 10), metalMat);
      c.position.set((Math.random() - 0.5) * 0.12, 0.14 + Math.random() * 0.03, (Math.random() - 0.5) * 0.12);
      c.rotation.set(Math.random(), Math.random(), Math.random());
      grp.add(c);
    }
  }

  grp.scale.setScalar(1.45);
  grp.visible = false;
  return grp;
}

function seededSpotRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DETECTOR_JUNK_IDS = new Set([
  'md_nail','md_screw','md_beercap','md_milkfoil','md_wire','md_can_tab','md_button',
  'md_bullet_case','md_can','md_pipe','md_plate','md_chain','md_hinge','md_poker',
  'md_stove_frame','md_rail','md_stove_door','md_bearing','md_spade_piece','md_iron_weight',
  'md_brass_shell','md_rail_spike','md_bullet_belt','md_pipe_wrench','md_mil_radio_part',
  'md_mil_shovel_head','md_mil_shell_casing_large','md_house_padlock',
]);

function weightedDetectorPick(pool: ChapelLootItem[], random: () => number, historicSite = true): ChapelLootItem | null {
  if (!pool.length) return null;
  const weight = (item: ChapelLootItem) => {
    const id = item.id;
    if (id === 'mdx_treasure_map') return historicSite ? 4.2 : 1.4;
    if (['md_nail','md_screw','md_beercap','md_milkfoil','md_can_tab','md_button'].includes(id)) return 6.5;
    if (['md_wire','md_bullet_case','md_spoon','md_key'].includes(id)) return 2.2;
    if (id === 'md_ussr_silver_ruble') return 1.2;
    if (id.includes('ussr') || id.includes('mil_')) return 2.4;
    if (id.includes('poland') || id.includes('polish')) return 1.6;
    if (id.includes('imperial') || id.includes('catherine')) return 1.2;
    if (id.includes('roman')) return 0.18;
    if (id.includes('ukraine')) return 0.35;
    if (['md_stove_frame','md_rail','md_stove_door','md_poker','md_spade_piece','md_iron_weight'].includes(id)) return 0.22;
    return 0.7;
  };
  const total = pool.reduce((sum, item) => sum + weight(item), 0);
  let roll = random() * total;
  for (const item of pool) {
    roll -= weight(item);
    if (roll <= 0) return item;
  }
  return pool[pool.length - 1] ?? null;
}

function pickLootForSpot(items: ChapelLootItem[], spotIndex: number, detectorLevel = 1): ChapelLootItem | null {
  if (!items.length) return null;
  const isJunk = (item: ChapelLootItem) => item.id.startsWith('mdx_junk_') || DETECTOR_JUNK_IDS.has(item.id);
  const junkPool = items.filter(isJunk);
  const commonPool = items.filter((item) => !isJunk(item) && (item.rarity === 'common' || item.rarity === 'uncommon'));
  const rarePool = items.filter((item) => item.rarity === 'rare');
  const epicPool = items.filter((item) => item.rarity === 'epic');
  const legendaryPool = items.filter((item) => item.rarity === 'legendary');
  const rng = seededSpotRandom(73021 + spotIndex * 7919);
  // Match the 2D detector's item distribution exactly.
  // 2D keeps a separate 28% empty-pit roll; 3D spots represent real signals,
  // so normalize over the 72% that remains for actual finds.
  const chancesByLevel = [
    { junk: 52, common: 11, rare: 6, epic: 2, legendary: 1 },
    { junk: 51, common: 11.5, rare: 6.2, epic: 2.1, legendary: 1.2 },
    { junk: 50, common: 12, rare: 6.5, epic: 2.2, legendary: 1.3 },
    { junk: 48.5, common: 12.5, rare: 7, epic: 2.5, legendary: 1.5 },
    { junk: 47, common: 13, rare: 7.5, epic: 2.8, legendary: 1.7 },
  ];
  const chances = chancesByLevel[Math.max(1, Math.min(5, Math.floor(detectorLevel))) - 1];
  const totalChance = chances.junk + chances.common + chances.rare + chances.epic + chances.legendary;
  const roll = rng() * totalChance;
  const pool = roll < chances.junk ? junkPool
    : roll < chances.junk + chances.common ? commonPool
    : roll < chances.junk + chances.common + chances.rare ? rarePool
    : roll < chances.junk + chances.common + chances.rare + chances.epic ? epicPool
    : legendaryPool;
  // 2D's detectorLootForSpot uses the default historicSite=false; keep the same item weights here.
  return weightedDetectorPick(pool.length ? pool : (junkPool.length ? junkPool : commonPool), rng, false);
}

const FIELD_RELIC_COUNT = 100;
const FIELD_RELIC_SHAPES: RelicSpotDefinition['shape'][] = [
  'coin', 'cross', 'key', 'ring', 'button', 'horseshoe', 'fibula', 'bell', 'spear', 'pipe',
];

function generateFieldRelicSpots(): RelicSpotDefinition[] {
  const rng = seededSpotRandom(0x504f4c49);
  const spots: RelicSpotDefinition[] = [];
  const occupied = POLISSYA_RELICS.map((spot) => new THREE.Vector2(spot.x, spot.z));
  let attempts = 0;

  while (spots.length < FIELD_RELIC_COUNT && attempts < FIELD_RELIC_COUNT * 80) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * 52;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    // Do not bury finds in the stream, church footprint, or directly on top of another spot.
    if (streamFactorAt(x, z) > 0.3) continue;
    if (Math.hypot(x - 0.2, z + 1.0) < 7.2) continue;
    if (occupied.some((point) => point.distanceTo(new THREE.Vector2(x, z)) < 5.0)) continue;

    occupied.push(new THREE.Vector2(x, z));
    const index = spots.length + 1;
    spots.push({
      id: `chapel_field_${String(index).padStart(3, '0')}`,
      name: 'Знахідка металошукача',
      era: 'Знахідка металошукача · Полісся',
      metal: 'Залізо',
      vdi: 42,
      depthCm: 8 + Math.floor(rng() * 25),
      valuePts: 1,
      rarity: 'common',
      description: 'Предмет, знайдений у ґрунті локації «Забута каплиця».',
      x,
      z,
      shape: FIELD_RELIC_SHAPES[Math.floor(rng() * FIELD_RELIC_SHAPES.length)],
    });
  }

  return spots;
}

function relicShapeForItem(item: ChapelLootItem, fallback: RelicSpotDefinition['shape']): RelicSpotDefinition['shape'] {
  const icon = item.iconKey.toLowerCase();
  if (icon.includes('coin')) return 'coin';
  if (icon.includes('chain') || icon.includes('ring') || icon.includes('watch') || icon.includes('jewel')) return 'ring';
  if (icon.includes('weapon')) return 'spear';
  if (icon.includes('scrap')) return 'button';
  if (icon.includes('artifact') || icon.includes('pot')) return 'pot';
  if (icon.includes('cross')) return 'cross';
  return fallback;
}

function metalForItem(item: ChapelLootItem): RelicMetalType {
  if (item.marketGroup === 'scrap') return 'Залізо';
  if (item.marketGroup === 'coins') return item.rarity === 'legendary' ? 'Золото' : 'Срібло';
  if (item.marketGroup === 'jewelry') return item.rarity === 'epic' || item.rarity === 'legendary' ? 'Золото' : 'Срібло';
  if (item.marketGroup === 'relics' || item.marketGroup === 'artifacts') return 'Мідь / Бронза';
  return 'Залізо';
}

function detectorVdiForItem(item: ChapelLootItem): number {
  const groupBase: Record<string, number> = {
    scrap: 22,
    relics: 48,
    jewelry: 66,
    coins: 78,
    artifacts: 84,
  };
  const rarityOffset: Record<string, number> = {
    common: -5,
    uncommon: 0,
    rare: 4,
    epic: 7,
    legendary: 9,
  };
  const seed = [...item.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const stableVariation = (seed % 13) - 6;
  const base = groupBase[item.marketGroup ?? 'relics'] ?? 48;
  return THREE.MathUtils.clamp(base + (rarityOffset[item.rarity] ?? 0) + stableVariation, 1, 99);
}

function rarityForItem(item: ChapelLootItem): RelicRarity {
  if (item.rarity === 'legendary') return 'legendary';
  if (item.rarity === 'epic') return 'epic';
  if (item.rarity === 'rare') return 'rare';
  return 'common';
}

export class RelicsManager {
  public readonly group = new THREE.Group();
  public readonly relics: RelicRuntime[] = [];
  private lootCatalog: ChapelLootItem[] = [];
  private detectorLevel = 1;
  private dirtParticles: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
  private dirtGeo = new THREE.DodecahedronGeometry(0.05, 0);
  private dirtMat = new THREE.MeshStandardMaterial({ color: '#3b2b1a', roughness: 0.95 });

  constructor() {
    this.group.name = 'Gameplay_Relics';
  }

  public configureLootCatalog(items: ChapelLootItem[], detectorLevel = 1): void {
    this.detectorLevel = Math.max(1, Math.min(5, Math.floor(detectorLevel)));
    this.lootCatalog = items.filter((item) =>
      (item.id.startsWith('md_') || item.id.startsWith('mdx_')) &&
      Number.isFinite(item.sellValue)
    );
    this.resetAll();
  }

  public resetAll(): void {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.relics.length = 0;
    this.dirtParticles.length = 0;
    if (!this.lootCatalog.length) return;

    const allSpots = [...POLISSYA_RELICS, ...generateFieldRelicSpots()];
    allSpots.forEach((spot, index) => {
      const item = pickLootForSpot(this.lootCatalog, index, this.detectorLevel);
      if (!item) return;
      const rarity = rarityForItem(item);
      const def: RelicDefinition = {
        ...spot,
        id: spot.id,
        itemId: item.id,
        name: item.name,
        era: 'Знахідка металошукача · Полісся',
        metal: metalForItem(item),
        vdi: detectorVdiForItem(item),
        depthCm: spot.depthCm,
        valuePts: item.sellValue,
        rarity,
        description: item.description,
        shape: relicShapeForItem(item, spot.shape),
      };
      const y = groundHeightAt(def.x, def.z);
      const mesh = createRelicMesh(def);
      mesh.position.set(def.x, y - 0.15, def.z);
      this.group.add(mesh);
      this.relics.push({
        ...def,
        found: false,
        revealProgress: 0,
        mesh,
        worldPos: new THREE.Vector3(def.x, y, def.z),
      });
    });
  }

  public restoreFoundIds(ids: string[]): void {
    const foundIds = new Set(ids);
    for (const relic of this.relics) {
      // Keep the original saved spot IDs so older saves never rediscover the same find.
      if (!foundIds.has(relic.id) || relic.found) continue;
      relic.found = true;
      relic.revealProgress = 1;
      relic.mesh.visible = false;
      relic.mesh.position.y = relic.worldPos.y - 0.15;
    }
  }

  public getNearestSignal(coilX: number, coilZ: number): {
    relic: RelicRuntime | null;
    signal: number;
    distance: number;
  } {
    let bestRelic: RelicRuntime | null = null;
    let bestDist = Infinity;
    for (const r of this.relics) {
      if (r.found) continue;
      const d = Math.hypot(coilX - r.x, coilZ - r.z);
      if (d < bestDist) {
        bestDist = d;
        bestRelic = r;
      }
    }
    if (!bestRelic || bestDist > 5.4) {
      return { relic: null, signal: 0, distance: bestDist };
    }
    const norm = Math.max(0, 1 - bestDist / 5.4);
    return { relic: bestRelic, signal: Math.pow(norm, 1.45), distance: bestDist };
  }

  public digAt(x: number, z: number): RelicRuntime | null {
    const { relic, distance } = this.getNearestSignal(x, z);
    this.spawnDirtBurst(x, groundHeightAt(x, z), z);
    if (relic && distance <= 1.45) {
      relic.found = true;
      relic.revealProgress = 0.001;
      relic.mesh.visible = true;
      return relic;
    }
    return null;
  }

  private spawnDirtBurst(x: number, y: number, z: number): void {
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(this.dirtGeo, this.dirtMat);
      m.position.set(x + (Math.random() - 0.5) * 0.25, y + 0.08, z + (Math.random() - 0.5) * 0.25);
      const s = 0.6 + Math.random() * 1.1;
      m.scale.setScalar(s);
      this.group.add(m);
      this.dirtParticles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.8,
          2.4 + Math.random() * 2.4,
          (Math.random() - 0.5) * 2.8
        ),
        life: 0.78 + Math.random() * 0.35,
      });
    }
  }

  public update(delta: number): void {
    for (const r of this.relics) {
      if (r.found && r.revealProgress < 1) {
        r.revealProgress = Math.min(1, r.revealProgress + delta * 1.4);
        const baseY = r.worldPos.y;
        const ease = 1 - Math.pow(1 - r.revealProgress, 3);
        r.mesh.position.y = baseY - 0.1 + ease * 0.56;
        r.mesh.rotation.y += delta * 2.2;
      } else if (r.found) {
        // A found item gets one short reveal animation, then is collected and removed.
        // Never leave floating display models at already-looted locations.
        r.mesh.visible = false;
        r.mesh.position.y = r.worldPos.y - 0.15;
      }
    }

    for (let i = this.dirtParticles.length - 1; i >= 0; i--) {
      const p = this.dirtParticles[i];
      p.life -= delta;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.dirtParticles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.8 * delta;
      p.mesh.position.addScaledVector(p.vel, delta);
      p.mesh.rotation.x += delta * 6;
      p.mesh.rotation.z += delta * 4;
    }
  }

  public dispose(): void {
    this.dirtGeo.dispose();
    this.dirtMat.dispose();
  }
}
