import type { AiPersonalityId } from '../shared/types';
import portraitMaksym from '../assets/images/portrait_maksym_1796559647435.jpg';
import portraitOlena from '../assets/images/portrait_olena_1796559648669.jpg';
import portraitTaras from '../assets/images/portrait_taras_1796559649143.jpg';
import portraitSolomiya from '../assets/images/portrait_solomiya_1796559649587.jpg';
import portraitBogdan from '../assets/images/portrait_bogdan_1796559649745.jpg';
import portraitKateryna from '../assets/images/portrait_kateryna_1796559650166.jpg';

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
    portraitUrl: 'portraitMaksym',
    accentColor: '#D4AF37',
  },
  {
    id: 'olena',
    name: 'Олена',
    styleTitle: 'Пікова Дама',
    personality: 'queen',
    description: 'Впевнено тримає захист, рідко здається і вміло перехоплює ініціативу.',
    portraitUrl: 'portraitOlena',
    accentColor: '#10B981',
  },
  {
    id: 'taras',
    name: 'Тарас',
    styleTitle: 'Поліський лис',
    personality: 'fox',
    description: 'Любить заходити з пар та активно підкидати карти, виснажуючи руку захисника.',
    portraitUrl: 'portraitTaras',
    accentColor: '#F59E0B',
  },
  {
    id: 'solomiya',
    name: 'Соломія',
    styleTitle: 'Крижана леді',
    personality: 'ice',
    description: 'Терпляча та обережна: не ризикує марно, але нещадно добиває у кінцівці.',
    portraitUrl: 'portraitSolomiya',
    accentColor: '#E11D48',
  },
  {
    id: 'bogdan',
    name: 'Богдан',
    styleTitle: 'Старий капітан',
    personality: 'captain',
    description: 'Досвідчений гравець із бездоганним відчуттям темпу та контролю колоди.',
    portraitUrl: 'portraitBogdan',
    accentColor: '#38BDF8',
  },
  {
    id: 'kateryna',
    name: 'Катерина',
    styleTitle: 'Авантюристка',
    personality: 'wildcard',
    description: 'Агресивний темп гри, несподівані підкидання та сміливі ходи під тиском.',
    portraitUrl: 'portraitKateryna',
    accentColor: '#A78BFA',
  },
];

export function getCharacterById(id: string): CharacterProfile {
  return CHARACTER_PROFILES.find((c) => c.id === id) ?? CHARACTER_PROFILES[0];
}
