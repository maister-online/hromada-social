export type FrameStyleVariant = 'oak' | 'bronze';

export type FontPairingId = 'kurale-nunito' | 'yeseva-mulish' | 'philosopher-rubik';

export type BackdropMode = 'scene' | 'checkerboard';

export interface FontPairingSpec {
  id: FontPairingId;
  name: string;
  subtitle: string;
  displayFamily: string;
  bodyFamily: string;
  displayLabel: string;
  bodyLabel: string;
  note: string;
}

export const FONT_PAIRINGS: FontPairingSpec[] = [
  {
    id: 'kurale-nunito',
    name: 'Столітній Літопис',
    subtitle: 'Рукописні засічки старої карти та чіткі цифри',
    displayFamily: "'Kurale', Georgia, serif",
    bodyFamily: "'Nunito', system-ui, sans-serif",
    displayLabel: 'Kurale',
    bodyLabel: 'Nunito',
    note: 'Живі каліграфічні засічки на зістареному пергаменті + бездоганно чіткий гротеск для мобільних цифр.',
  },
  {
    id: 'yeseva-mulish',
    name: 'Королівський Манускрипт',
    subtitle: 'Монументальний книжковий контраст',
    displayFamily: "'Yeseva One', Georgia, serif",
    bodyFamily: "'Mulish', system-ui, sans-serif",
    displayLabel: 'Yeseva One',
    bodyLabel: 'Mulish',
    note: 'Щільні різьблені заголовки для старовинних грамот і чіткі розбірливі описи предметів.',
  },
  {
    id: 'philosopher-rubik',
    name: 'Орден Картографів',
    subtitle: 'Гострий середньовічний характер',
    displayFamily: "'Philosopher', Georgia, serif",
    bodyFamily: "'Rubik', system-ui, sans-serif",
    displayLabel: 'Philosopher',
    bodyLabel: 'Rubik',
    note: 'Витончені клинкові штрихи заголовків і стійкі літери на кнопках дій.',
  },
];

export type VectorSceneId = 'forest' | 'river' | 'meadow' | 'tavern';

export interface SpecimenMeta {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  scene: VectorSceneId;
  wideLayout?: boolean;
}

export const SPECIMENS: SpecimenMeta[] = [
  {
    id: 'design-system',
    number: '01',
    title: 'Загальна дизайн-система',
    shortTitle: 'Дизайн-система',
    subtitle: 'SVG Ultra HD без картинок: папірус, обпалені краї, тріщини, плями часу, вицвілі написи й астролябії',
    scene: 'forest',
    wideLayout: true,
  },
  {
    id: 'main-menu',
    number: '02',
    title: 'Головне меню',
    shortTitle: 'Головне меню',
    subtitle: 'Прозора накладка старовинної рваної карти зі слідами вогню, гербом і чіткими кнопками',
    scene: 'forest',
  },
  {
    id: 'inventory',
    number: '03',
    title: 'Інвентар із 15 категоріями',
    shortTitle: 'Інвентар (15 кат.)',
    subtitle: 'Усі 15 категорій, рвані папірусні комірки, зношення, екіпірування та збережені комплекти',
    scene: 'forest',
  },
  {
    id: 'item-details',
    number: '04',
    title: 'Вікно вибраного предмета',
    shortTitle: 'Картка предмета',
    subtitle: 'Столітній рваний аркуш із тріщинами, королівською печаткою та точними характеристиками',
    scene: 'forest',
  },
  {
    id: 'profile',
    number: '05',
    title: 'Профіль гравця та галерея',
    shortTitle: 'Профіль і галерея',
    subtitle: 'Векторний геральдичний медальйон, зала трофеїв на зістарених сувоях та вікно сусіда',
    scene: 'forest',
  },
  {
    id: 'journal',
    number: '06',
    title: 'Журнал, завдання та бестіарій',
    shortTitle: 'Журнал і квести',
    subtitle: 'Старовинна книга з обпаленими сторінками: квести, хроніка подій та векторний бестіарій',
    scene: 'forest',
  },
  {
    id: 'fishing',
    number: '07',
    title: 'Риболовля — панелі керування',
    shortTitle: 'Риболовля HUD',
    subtitle: 'Прозорі контурні панелі поверх водойми: снасті, натяг, ехолот, клювання та улов',
    scene: 'river',
  },
  {
    id: 'metal-detector',
    number: '08',
    title: 'Металошукач — панелі керування',
    shortTitle: 'Металошукач HUD',
    subtitle: 'Векторна шкала сигналу VDI, глибина, кнопки пошуку, вікно знахідки та редактор зони',
    scene: 'meadow',
  },
  {
    id: 'chat',
    number: '09',
    title: 'Міський чат та адмін-панель',
    shortTitle: 'Чат і модерація',
    subtitle: 'Прозорий потік повідомлень на клаптиках старого пергаменту та варта порядку',
    scene: 'forest',
  },
  {
    id: 'shop',
    number: '10',
    title: 'Магазин і торгові панелі',
    shortTitle: 'Магазин',
    subtitle: 'Гільдійська крамниця: купівля й продаж на рваних прайсах, лічильник кількості та золото',
    scene: 'tavern',
  },
  {
    id: 'modals',
    number: '11',
    title: 'Повідомлення, підказки та підтвердження',
    shortTitle: 'Модалки й тости',
    subtitle: 'Сповіщення зі слідами вогню та печатки, підказки та вікна підтвердження дій',
    scene: 'river',
  },
  {
    id: 'club',
    number: '12',
    title: 'Ігровий клуб та автомати',
    shortTitle: 'Ігровий клуб',
    subtitle: 'Механізм таверни з золотими барабанами на зістареному папірусі та таблицею виграшів',
    scene: 'tavern',
  },
];
