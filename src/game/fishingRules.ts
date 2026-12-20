import { BaitDef, FishSpeciesDef } from './types';
import { WILDLIFE_BAIT_RECIPES } from './wildlifeBaitProcessing';

export type FishingMethod = 'float' | 'bottom' | 'spinning';

// Єдине джерело правил сумісності для реального лову та довідника галереї.
export const SPINNING_TARGET_SPECIES = new Set([
  'perch_river', 'pike_river', 'asp', 'zander', 'pike_ghost', 'zander_crystal',
  'catfish_glow', 'leviathan_polissia', 'chub', 'ide', 'sabrefish', 'monkey_goby',
  'volga_zander', 'brown_trout', 'dace_river', 'chub_dwarf', 'round_goby',
  'rainbow_trout', 'grayling', 'huchen', 'sun_bass', 'mutant_three_eyed_pike',
  'mutant_black_catfish', 'mutant_electric_zander', 'mutant_ghost_fish',
  'mutant_water_predator',
]);

export function isBaitCompatibleWithSpecies(
  species: FishSpeciesDef,
  bait: BaitDef,
  method: FishingMethod,
): boolean {
  const faunaKind = species.faunaKind ?? (species.isMutant ? 'mutant' : 'fish');
  const isNonFishFauna =
    Boolean(WILDLIFE_BAIT_RECIPES[species.id]) ||
    ['crayfish', 'beetle', 'insect', 'wildlife'].includes(faunaKind);
  const baitMatchesSpecies =
    species.preferredBaits.includes(bait.id) || Boolean(bait.speciesBonus?.[species.id]);

  if (!baitMatchesSpecies || (bait.mutantsOnly && !species.isMutant)) return false;

  if (method === 'spinning') {
    return bait.category === 'lure' && !isNonFishFauna && SPINNING_TARGET_SPECIES.has(species.id);
  }

  if (bait.category === 'lure') return false;
  return method !== 'bottom' || (species.preferredDepth ?? 'bottom') !== 'surface';
}
