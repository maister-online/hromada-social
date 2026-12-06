import type { AiPersonalityId } from '../shared/types';

export interface CharacterProfile {
  id: string;
  name: string;
  styleTitle: string;
  personality: AiPersonalityId;
  description: string;
  portraitUrl: string;
  accentColor: string;
}

export const CHARACTER_PROFILES: CharacterProfile[] = [
  {
    id: 'maksym',
    name: 'Максим',
    styleTitle: 'Холоднокровний стратег',
    personality: 'strategist',
    description: 'Ретельно рахує вийшли карти й береже старші козирі до фінальної розіграшки.',
    portraitUrl: '/src/assets/images/portrait_maksym_1796559647435.jpg',
    accentColor: '#D4AF37',
  },
  {
    id: 'olena',
    name: 'Олена',
    styleTitle: 'Пікова Дама',
    personality: 'queen',
    description: 'Впевнено тримає захист, рідко здається і вміло перехоплює ініціативу.',
    portraitUrl: '/src/assets/images/portrait_olena_1796559648669.jpg',
    accentColor: '#10B981',
  },
  {
    id: 'taras',
    name: 'Тарас',
    styleTitle: 'Поліський лис',
    personality: 'fox',
    description: 'Любить заходити з пар та активно підкидати карти, виснажуючи руку захисника.',
    portraitUrl: '/src/assets/images/portrait_taras_1796559649143.jpg',
    accentColor: '#F59E0B',
  },
  {
    id: 'solomiya',
    name: 'Соломія',
    styleTitle: 'Крижана леді',
    personality: 'ice',
    description: 'Терпляча та обережна: не ризикує марно, але нещадно добиває у кінцівці.',
    portraitUrl: '/src/assets/images/portrait_solomiya_1796559649587.jpg',
    accentColor: '#E11D48',
  },
  {
    id: 'bogdan',
    name: 'Богдан',
    styleTitle: 'Старий капітан',
    personality: 'captain',
    description: 'Досвідчений гравець із бездоганним відчуттям темпу та контролю колоди.',
    portraitUrl: '/src/assets/images/portrait_bogdan_1796559649745.jpg',
    accentColor: '#38BDF8',
  },
  {
    id: 'kateryna',
    name: 'Катерина',
    styleTitle: 'Авантюристка',
    personality: 'wildcard',
    description: 'Агресивний темп гри, несподівані підкидання та сміливі ходи під тиском.',
    portraitUrl: '/src/assets/images/portrait_kateryna_1796559650166.jpg',
    accentColor: '#A78BFA',
  },
];

export function getCharacterById(id: string): CharacterProfile {
  return CHARACTER_PROFILES.find((c) => c.id === id) ?? CHARACTER_PROFILES[0];
}
