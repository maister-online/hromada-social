/**
 * Централізована математична специфікація ймовірностей для «Дике Полісся — VIP Slots».
 * Всі бонусні та базові механіки працюють на незалежному CSPRNG (node:crypto / Web Crypto)
 * без прихованої підкрутки від балансу, попередніх програшів або розміру ставки
 * (окрім явно задокументованих правил: каска Crazy Monkey від 45 крд та пропорційний
 * внесок/шанс у накопичувальному VIP Jackpot).
 */

export interface ProbabilitySpecEntry {
  key: string;
  labelUk: string;
  theoreticalPercent: string;
  theoreticalOdds: string;
  notesUk: string;
}

export const CRAZY_MONKEY_PROBABILITY_SPEC: readonly ProbabilitySpecEntry[] = [
  {
    key: 'cm_bonus_trigger',
    labelUk: 'Випадіння 3+ символів Мавпи (запуск бонусу 5 мотузок)',
    theoreticalPercent: '0.706%',
    theoreticalOdds: '1 / 142 спіни',
    notesUk: 'Незалежні стрічки по 50 позицій (2/50 на б.1–3, 1/50 на б.4–5). Не залежить від ставки.',
  },
  {
    key: 'cm_rope_banana',
    labelUk: 'Окрема мотузка: Банани (приз ×1..×6)',
    theoreticalPercent: '60.00%',
    theoreticalOdds: '3 / 5 на мотузку',
    notesUk: 'Множники [1, 1, 2, 2, 3, 4, 6] з рівною ймовірністю (середній ×2.714).',
  },
  {
    key: 'cm_rope_obstacle',
    labelUk: 'Окрема мотузка: Перешкода (Кокос / Цеглина / Ковадло)',
    theoreticalPercent: '40.00%',
    theoreticalOdds: '13.33% кожен тип',
    notesUk: 'При ставці ≥ 45 крд захисна каска поглинає перший удар.',
  },
  {
    key: 'cm_super_no_helmet',
    labelUk: 'Проходження всіх 5 мотузок → Super Bonus (без каски, ставка < 45)',
    theoreticalPercent: '7.78%',
    theoreticalOdds: '1 / 12.9 бонусів (0.6⁵)',
    notesUk: 'Усі 5 мотузок мають бути з бананами.',
  },
  {
    key: 'cm_super_with_helmet',
    labelUk: 'Проходження всіх 5 мотузок → Super Bonus (з каскою, ставка ≥ 45)',
    theoreticalPercent: '33.70%',
    theoreticalOdds: '1 / 3.0 бонусів',
    notesUk: 'Допускається до 1 перешкоди завдяки захисній касці.',
  },
  {
    key: 'cm_super_treasure',
    labelUk: 'Super Bonus «?» табличка: Скарб (×35 / ×50 / ×75 / ×100)',
    theoreticalPercent: '50.00%',
    theoreticalOdds: '1 / 2 таблички (12.5% на кожен приз)',
    notesUk: 'Череп (50.00%) завершує Супербонус (×0), зберігаючи весь виграш із мотузок.',
  },
];

export const AZTEC_GOLD_PROBABILITY_SPEC: readonly ProbabilitySpecEntry[] = [
  {
    key: 'az_pyramid_trigger',
    labelUk: 'Випадіння 3+ Золотих Пірамід (запуск Pyramid Bonus)',
    theoreticalPercent: '0.506%',
    theoreticalOdds: '1 / 198 спінів',
    notesUk: 'Незалежні стрічки по 52 позиції (2/52 на б.1,3,5 та 1/52 на б.2,4).',
  },
  {
    key: 'az_scatter_trigger',
    labelUk: 'Випадіння 3+ Вогняних Птахів (Фріспіни + Барабан ×2–×5)',
    theoreticalPercent: '0.312%',
    theoreticalOdds: '1 / 321 спін',
    notesUk: '6, 10 або 15 фріспінів; барабан обирає [2, 2, 3, 3, 4, 5] рівноймовірно.',
  },
  {
    key: 'az_pyramid_tier_single',
    labelUk: 'Перший вибір піраміди (кожен із 6 рівнів)',
    theoreticalPercent: '16.67%',
    theoreticalOdds: '1 / 6 рівноймовірно',
    notesUk: 'Дерев’яна, Кам’яна, Бронзова, Срібна, Золота, Алмазна перемішуються Fisher–Yates.',
  },
  {
    key: 'az_diamond_unlock',
    labelUk: 'Перехід у Super Bonus «Алмазна Кімната» (за 3 спроби)',
    theoreticalPercent: '50.00%',
    theoreticalOdds: '3 / 6 спроб у Pyramid Bonus',
    notesUk: 'Відкриття Алмазної піраміди на будь-якій із 3 спроб відкриває 5×5 Алмазну Кімнату.',
  },
  {
    key: 'az_diamond_cobra',
    labelUk: 'Алмазна Кімната: Кобра (Стоп) на рівнях 1–2 / 3–5',
    theoreticalPercent: '20.0% / 40.0%',
    theoreticalOdds: '1 з 5 / 2 з 5 блоків',
    notesUk: 'Розміщується без зміщення позицій. При зустрічі з Коброю всі зібрані призи зберігаються.',
  },
  {
    key: 'az_diamond_shaman',
    labelUk: 'Алмазна Кімната: Шаман Ацтеків (відкриває весь рядок)',
    theoreticalPercent: '15.00% на безпечному блоці',
    theoreticalOdds: 'Максимум 1 Шаман на рівень',
    notesUk: 'Автоматично присуджує суму всіх скарбів рівня без ризику кобри.',
  },
  {
    key: 'az_diamond_dragon',
    labelUk: 'Алмазна Кімната (5-й рівень): Золотий Дракон (×85)',
    theoreticalPercent: '28.00% на безпечному блоці 5-го рівня',
    theoreticalOdds: 'Максимальний приз храму',
    notesUk: 'Головна нагорода вершини Алмазної Кімнати.',
  },
];

export const VIP_JACKPOT_PROBABILITY_SPEC: readonly ProbabilitySpecEntry[] = [
  {
    key: 'jp_mini',
    labelUk: 'MINI VIP (старт 250 крд · внесок 0.35%)',
    theoreticalPercent: '0.0500%',
    theoreticalOdds: '1 / 2 000 при ставці 50 крд',
    notesUk: 'Математичний внесок у загальний RTP: ~0.60%.',
  },
  {
    key: 'jp_minor',
    labelUk: 'MINOR VIP (старт 1 250 крд · внесок 0.30%)',
    theoreticalPercent: '0.0100%',
    theoreticalOdds: '1 / 10 000 при ставці 50 крд',
    notesUk: 'Математичний внесок у загальний RTP: ~0.55%.',
  },
  {
    key: 'jp_major',
    labelUk: 'MAJOR VIP (старт 6 500 крд · внесок 0.25%)',
    theoreticalPercent: '0.00192%',
    theoreticalOdds: '1 / 52 000 при ставці 50 крд',
    notesUk: 'Математичний внесок у загальний RTP: ~0.50%.',
  },
  {
    key: 'jp_grand',
    labelUk: 'GRAND VIP (старт 25 000 крд · внесок 0.15%)',
    theoreticalPercent: '0.00040%',
    theoreticalOdds: '1 / 250 000 при ставці 50 крд',
    notesUk: 'Математичний внесок у загальний RTP: ~0.35%. Сумарний Jackpot RTP ≈ 2.00%.',
  },
];
