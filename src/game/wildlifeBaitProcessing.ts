import { CaughtFish, FishSpeciesDef } from './types';

export interface WildlifeBaitRecipe {
  baitId: string;
  yieldPerCatch: (catchItem: CaughtFish) => number;
}

const one = () => 1;
const weightYield = (item: CaughtFish, stepKg: number, max = 4) =>
  Math.max(1, Math.min(max, Math.floor(item.weightKg / stepKg) + 1));

/** Every recipe consumes exactly one caught wildlife specimen. */
export const WILDLIFE_BAIT_RECIPES: Record<string, WildlifeBaitRecipe> = {
  // Crayfish have exactly two outputs: ordinary tail meat and mutant radioactive meat.
  crayfish_small: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_common: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_large: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_blue: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_white: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_red: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_black: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_swamp: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.35, 3) },
  crayfish_giant: { baitId: 'crayfish_tail', yieldPerCatch: (f) => weightYield(f, 0.75, 4) },
  crayfish_radiation: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },
  crayfish_mutant: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },
  crayfish_spider: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },
  crayfish_twoheaded: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },
  crayfish_berserk: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },
  crayfish_yobnutyi: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 5) },
  mutant_armored_crayfish: { baitId: 'radioactive_crayfish_meat', yieldPerCatch: (f) => weightYield(f, 0.6, 4) },

  // Beetles and insects: surface and mid-water insectivores.
  beetle_diving: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_water_scavenger: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_cockchafer: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_stag: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_bark: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_ladybug: { baitId: 'beetle_bait', yieldPerCatch: one },
  beetle_mutant_rad: { baitId: 'beetle_bait', yieldPerCatch: one },
  insect_dragonfly: { baitId: 'fly', yieldPerCatch: one },
  insect_mosquito: { baitId: 'fly', yieldPerCatch: one },
  insect_fly: { baitId: 'fly', yieldPerCatch: one },
  insect_water_strider: { baitId: 'fly', yieldPerCatch: one },
  insect_grasshopper: { baitId: 'grasshopper', yieldPerCatch: one },
  insect_cricket: { baitId: 'grasshopper', yieldPerCatch: one },
  insect_ant: { baitId: 'ant_eggs', yieldPerCatch: one },
  insect_butterfly: { baitId: 'fly', yieldPerCatch: one },
  insect_hornet: { baitId: 'grasshopper', yieldPerCatch: one },

  // Other freshwater wildlife.
  wild_leech: { baitId: 'leech_bait', yieldPerCatch: one },
  mutant_giant_leech: { baitId: 'leech_bait', yieldPerCatch: (f) => weightYield(f, 0.5, 3) },
  wild_snail: { baitId: 'snail_meat', yieldPerCatch: one },
  wild_frog: { baitId: 'frog_bait', yieldPerCatch: one },
  wild_toad: { baitId: 'frog_bait', yieldPerCatch: one },
  mutant_swamp_frog: { baitId: 'frog_bait', yieldPerCatch: (f) => weightYield(f, 0.5, 3) },
  wild_newt: { baitId: 'newt_bait', yieldPerCatch: one },
  wild_salamander: { baitId: 'newt_bait', yieldPerCatch: one },
  wild_water_snake: { baitId: 'snake_meat', yieldPerCatch: (f) => weightYield(f, 0.35, 2) },
  wild_water_spider: { baitId: 'water_spider_bait', yieldPerCatch: one },
  wild_turtle: { baitId: 'turtle_meat', yieldPerCatch: (f) => weightYield(f, 0.7, 3) },
  wild_mussel: { baitId: 'mussel_meat', yieldPerCatch: (f) => weightYield(f, 0.25, 3) },
  wild_tadpole: { baitId: 'tadpole_bait', yieldPerCatch: one },
  mutant_giant_beetle: { baitId: 'beetle_bait', yieldPerCatch: (f) => weightYield(f, 0.5, 3) },
};

export function getWildlifeBaitRecipe(speciesId: string): WildlifeBaitRecipe | undefined {
  return WILDLIFE_BAIT_RECIPES[speciesId];
}

export function getWildlifeBaitYield(speciesId: string, catchItem: CaughtFish): number {
  return WILDLIFE_BAIT_RECIPES[speciesId]?.yieldPerCatch(catchItem) ?? 0;
}

export function canProcessWildlifeCatch(catchItem: CaughtFish, species?: FishSpeciesDef): boolean {
  const kind = catchItem.faunaKind ?? species?.faunaKind ?? (catchItem.isMutant ? 'mutant' : 'fish');
  return Boolean(WILDLIFE_BAIT_RECIPES[catchItem.speciesId]) &&
    ['crayfish', 'beetle', 'insect', 'wildlife', 'mutant'].includes(kind);
}
