export type RopeOutcomeKind = 'bananas' | 'coconut' | 'anvil' | 'brick';

export interface RopeSlotState {
  index: number;
  cabinetLineLabel: string;
  pulled: boolean;
  outcome: RopeOutcomeKind;
  multiplier: number;
}

export interface SuperBoxOption {
  side: 'left' | 'right';
  labelUk: string;
  cabinetLineLabel: string;
  hasSuperPrize: boolean;
  multiplier: number;
  opened: boolean;
}

export const HELMET_BET_THRESHOLD = 45;

const BANANA_MULTIPLIERS = [5, 8, 10, 12, 15, 20, 25];
// Coconut is the primary classic hazard that breaks the helmet (alongside anvil & brick)
const HAZARDS: RopeOutcomeKind[] = ['coconut', 'coconut', 'anvil', 'brick'];
const CABINET_LINE_LABELS = ['1 ЛІНІЯ', '3 ЛІНІЇ', '5 ЛІНІЙ', '7 ЛІНІЙ', '9 ЛІНІЙ'];

function pickRandom<T>(arr: T[]): T[] extends never ? never : T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function isHazardOutcome(kind: RopeOutcomeKind): boolean {
  return kind === 'coconut' || kind === 'anvil' || kind === 'brick';
}

/**
 * Authentic Crazy Monkey rope distribution:
 * - Bananas = safe prize (monkey catches & eats bananas)
 * - Coconut / Anvil / Brick = hazard (breaks helmet if worn, or ends bonus round if no helmet)
 */
export function createInitialRopes(): RopeSlotState[] {
  const roll = Math.random();
  // 28% chance of 0 hazards (clear all 5 -> Stage 2), 48% 1 hazard (survivable with helmet!), 24% 2 hazards
  const hazardCount = roll < 0.28 ? 0 : roll < 0.76 ? 1 : 2;

  const indices = [0, 1, 2, 3, 4];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const hazardSet = new Set(indices.slice(0, hazardCount));

  return [0, 1, 2, 3, 4].map((index) => {
    if (hazardSet.has(index)) {
      return {
        index,
        cabinetLineLabel: CABINET_LINE_LABELS[index],
        pulled: false,
        outcome: pickRandom(HAZARDS),
        multiplier: 0,
      };
    }
    return {
      index,
      cabinetLineLabel: CABINET_LINE_LABELS[index],
      pulled: false,
      outcome: 'bananas',
      multiplier: pickRandom(BANANA_MULTIPLIERS),
    };
  });
}

export function createSuperBoxes(): [SuperBoxOption, SuperBoxOption] {
  const prizeOnLeft = Math.random() < 0.5;
  const superMult = pickRandom([50, 75, 100, 150]);
  return [
    {
      side: 'left',
      labelUk: 'ЛІВИЙ ТОТЕМ',
      cabinetLineLabel: '3 ЛІНІЇ',
      hasSuperPrize: prizeOnLeft,
      multiplier: prizeOnLeft ? superMult : 0,
      opened: false,
    },
    {
      side: 'right',
      labelUk: 'ПРАВИЙ ТОТЕМ',
      cabinetLineLabel: '7 ЛІНІЙ',
      hasSuperPrize: !prizeOnLeft,
      multiplier: !prizeOnLeft ? superMult : 0,
      opened: false,
    },
  ];
}

export function getRopeItemLabelUk(kind: RopeOutcomeKind): string {
  switch (kind) {
    case 'bananas':
      return 'БАНАНИ';
    case 'coconut':
      return 'КОКОС!';
    case 'anvil':
      return 'КОВАДЛО!';
    case 'brick':
      return 'ЦЕГЛИНА!';
  }
}
