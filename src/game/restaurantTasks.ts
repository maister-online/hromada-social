import type { CaughtFish, FaunaKind } from './types';
import { FISH_MAP } from './data';

export type RestaurantTask = {
  id: string;
  section: 'orders' | 'catch';
  title: string;
  description: string;
  targetSpeciesId?: string;
  targetFaunaKind?: FaunaKind;
  requireMutant?: boolean;
  requireTrophy?: boolean;
  minWeightKg?: number;
  targetCount: number;
  rewardCredits: number;
  rewardXp: number;
};

const FISH_ORDERS = ['roach', 'crucian', 'bream', 'pike_river'];
const WILDLIFE_ORDERS = ['wild_frog', 'wild_turtle', 'wild_snail', 'wild_mussel'];
const MUTANT_ORDERS = ['mutant_ghost_fish', 'mutant_swamp_frog', 'mutant_armored_crayfish', 'crucian_glow'];

export function getRestaurantDayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const pickForDay = (items: string[], dayKey: string, offset = 0) => {
  const dayNumber = Number(dayKey.replace(/\\D/g, '')) || 1;
  return items[((dayNumber + offset) % items.length)];
};

export function getRestaurantTasks(dayKey = getRestaurantDayKey()): RestaurantTask[] {
  const fishId = pickForDay(FISH_ORDERS, dayKey);
  const wildlifeId = pickForDay(WILDLIFE_ORDERS, dayKey, 1);
  const mutantId = pickForDay(MUTANT_ORDERS, dayKey, 2);
  const fishName = FISH_MAP[fishId]?.name ?? fishId;
  const wildlifeName = FISH_MAP[wildlifeId]?.name ?? wildlifeId;
  const mutantName = FISH_MAP[mutantId]?.name ?? mutantId;

  return [
    {
      id: `restaurant:${dayKey}:order-fish`,
      section: 'orders',
      title: `Свіжа риба: ${fishName}`,
      description: `Ресторану потрібні 2 особини виду «${fishName}».`,
      targetSpeciesId: fishId,
      targetCount: 2,
      rewardCredits: 420,
      rewardXp: 80,
    },
    {
      id: `restaurant:${dayKey}:order-wildlife`,
      section: 'orders',
      title: `Поліська живність: ${wildlifeName}`,
      description: `Принесіть 1 особину: «${wildlifeName}».`,
      targetSpeciesId: wildlifeId,
      targetCount: 1,
      rewardCredits: 360,
      rewardXp: 70,
    },
    {
      id: `restaurant:${dayKey}:order-mutant`,
      section: 'orders',
      title: `Особливе замовлення: ${mutantName}`,
      description: `Колекціонер заплатить за 1 мутовану особину «${mutantName}».`,
      targetSpeciesId: mutantId,
      requireMutant: true,
      targetCount: 1,
      rewardCredits: 950,
      rewardXp: 180,
    },
    {
      id: `restaurant:${dayKey}:catch-weight`,
      section: 'catch',
      title: 'Рибальський улов',
      description: 'Здайте 3 звичайні риби вагою не менше 250 г кожна.',
      targetFaunaKind: 'fish',
      requireMutant: false,
      minWeightKg: 0.25,
      targetCount: 3,
      rewardCredits: 620,
      rewardXp: 120,
    },
    {
      id: `restaurant:${dayKey}:catch-trophy`,
      section: 'catch',
      title: 'Трофей для залу',
      description: 'Принесіть 1 трофейну рибу будь-якого виду.',
      targetFaunaKind: 'fish',
      requireTrophy: true,
      targetCount: 1,
      rewardCredits: 780,
      rewardXp: 150,
    },
  ];
}

export function isRestaurantTaskCatchMatch(fish: CaughtFish, task: RestaurantTask): boolean {
  const species = FISH_MAP[fish.speciesId];
  const kind = fish.faunaKind ?? species?.faunaKind ?? (fish.isMutant ? 'mutant' : 'fish');
  if (task.targetSpeciesId && fish.speciesId !== task.targetSpeciesId) return false;
  if (task.targetFaunaKind && kind !== task.targetFaunaKind) return false;
  if (task.requireMutant !== undefined && fish.isMutant !== task.requireMutant && (kind === 'mutant') !== task.requireMutant) return false;
  if (task.requireTrophy && !fish.isTrophy) return false;
  if (task.minWeightKg !== undefined && fish.weightKg < task.minWeightKg) return false;
  return true;
}

export function getRestaurantTaskMatches(fish: CaughtFish[], task: RestaurantTask): CaughtFish[] {
  return fish.filter((entry) => isRestaurantTaskCatchMatch(entry, task));
}
