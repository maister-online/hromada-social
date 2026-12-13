import { LootItemDef, MarketGroup } from './types';

// Додаткові знахідки: сміття, побут, монети, військові речі, нагороди,
// історичні предмети озброєння, 200 нових прикрас і цінностей та схованки.
const EXTRA_ROWS = [
  {
    "id": "mdx_junk_01",
    "name": "Зім’ятий алюмінієвий ковпачок",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_02",
    "name": "Іржавий дротяний гачок",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_03",
    "name": "Обломок цвяха",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_04",
    "name": "Стара шайба",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_05",
    "name": "Погнута гайка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_06",
    "name": "Уламок бляхи",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_07",
    "name": "Залізна скоба",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_08",
    "name": "Ржавий ланцюжковий карабін",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_09",
    "name": "Фрагмент жерстяної банки",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_10",
    "name": "Металева кришка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_11",
    "name": "Пружина від механізму",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_12",
    "name": "Уламок латунної трубки",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_13",
    "name": "Залізний обруч",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_14",
    "name": "Стара заклепка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_junk_15",
    "name": "Фрагмент металевої ручки",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 2,
    "weight": 0.08,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_01",
    "name": "Старий розвідний ключ",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_02",
    "name": "Ручні плоскогубці",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_03",
    "name": "Кусачки з дерев’яними ручками",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_04",
    "name": "Залізний молоток",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_05",
    "name": "Слюсарне зубило",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_06",
    "name": "Старий напилок",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_07",
    "name": "Ручна струбцина",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_08",
    "name": "Ключ від комори",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_09",
    "name": "Маслянка металева",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_10",
    "name": "Ручний свердлик",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_11",
    "name": "Ножиці кравецькі",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_12",
    "name": "Садовий секатор",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_13",
    "name": "Коса — фрагмент полотна",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_14",
    "name": "Ручна пилка",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_tools_15",
    "name": "Старий рубанок",
    "group": "Інструменти та господарство",
    "rarity": "uncommon",
    "base": 35,
    "weight": 0.35,
    "color": "#b45309",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_01",
    "name": "Емальована миска з відбитим краєм",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_02",
    "name": "Алюмінієва кружка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_03",
    "name": "Латунна ручка від чайника",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_04",
    "name": "Срібляста виделка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_05",
    "name": "Стара столова ложка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_06",
    "name": "Фрагмент мідного казанка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_07",
    "name": "Кришка від глечика",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_08",
    "name": "Металевий ополоник",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_09",
    "name": "Бляшана тарілка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_10",
    "name": "Чавунна сковорідка",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_11",
    "name": "Кавник з латунною ручкою",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_12",
    "name": "Металева цукорниця",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_13",
    "name": "Підставка під праску",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_14",
    "name": "Фрагмент самоварного крана",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_crockery_15",
    "name": "Стара форма для випічки",
    "group": "Посуд і кухонні речі",
    "rarity": "common",
    "base": 24,
    "weight": 0.55,
    "color": "#94a3b8",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_01",
    "name": "Бронзова пряжка ременя",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_02",
    "name": "Мідний ґудзик із гербом",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_03",
    "name": "Срібляста шпилька для краватки",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_04",
    "name": "Стара запонка",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_05",
    "name": "Металевий гребінець",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_06",
    "name": "Портсигар із гравіюванням",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_07",
    "name": "Футляр для окулярів",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_08",
    "name": "Кишенькове дзеркальце",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_09",
    "name": "Медальйон без вставки",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_10",
    "name": "Підвіска у формі листка",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_11",
    "name": "Годинниковий ланцюжок",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_12",
    "name": "Застібка від сумочки",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_13",
    "name": "Металева пряжка взуття",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_14",
    "name": "Фрагмент окулярної оправи",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_personal_15",
    "name": "Старий компас-брелок",
    "group": "Особисті речі та одяг",
    "rarity": "uncommon",
    "base": 45,
    "weight": 0.12,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_coins_01",
    "name": "Мідна монета Австро-Угорщини",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_02",
    "name": "Срібний польський злотий 1920-х",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_03",
    "name": "Німецький пфеніг початку XX ст.",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_04",
    "name": "Монета міжвоєнної Польщі",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_05",
    "name": "Мідний солід Речі Посполитої",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_06",
    "name": "Срібний півгрош",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_07",
    "name": "Російська імперська деньга",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_08",
    "name": "Мідна монета часів Миколи II",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_09",
    "name": "Срібна монета з короною",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_10",
    "name": "Ювілейний жетон радянського часу",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_11",
    "name": "Трамвайний жетон",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_12",
    "name": "Торговий жетон старої крамниці",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_13",
    "name": "Монета з невідомим гербом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_14",
    "name": "Пошкоджена срібна монета",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_coins_15",
    "name": "Невеликий монетний скарб",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 90,
    "weight": 0.025,
    "color": "#cbd5e1",
    "icon": "coin"
  },
  {
    "id": "mdx_military_01",
    "name": "Кокарда старої військової кашкети",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_02",
    "name": "Польовий ґудзик із цифрою",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_03",
    "name": "Фрагмент ременя амуніції",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_04",
    "name": "Металева пряжка спорядження",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_05",
    "name": "Піхотна фляга без кришки",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_06",
    "name": "Кришка армійського казанка",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_07",
    "name": "Сигнальний свисток",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_08",
    "name": "Фрагмент польового ліхтаря",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_09",
    "name": "Пластина від військового ранця",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_10",
    "name": "Металевий футляр компаса",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_11",
    "name": "Знак військової спеціальності",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_12",
    "name": "Фрагмент польового телефону",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_13",
    "name": "Ручка від саперної лопатки",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_14",
    "name": "Польова ложка з клеймом",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_military_15",
    "name": "Порожній металевий тубус",
    "group": "Військове спорядження та знаки",
    "rarity": "rare",
    "base": 110,
    "weight": 0.18,
    "color": "#a3a3a3",
    "icon": "scrap"
  },
  {
    "id": "mdx_awards_01",
    "name": "Медаль за вислугу років",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_02",
    "name": "Пам’ятна медаль міського товариства",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_03",
    "name": "Нагрудний знак залізничника",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_04",
    "name": "Спортивний значок довоєнного часу",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_05",
    "name": "Ювілейний знак на стрічці",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_06",
    "name": "Фрагмент орденної колодки",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_07",
    "name": "Стара відзнака пожежника",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_08",
    "name": "Нагрудний знак навчального закладу",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_09",
    "name": "Медальйон товариства мисливців",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_10",
    "name": "Знак поштового службовця",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_11",
    "name": "Відзнака за працю",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_12",
    "name": "Пам’ятний жетон полку",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_13",
    "name": "Медаль із пошкодженою стрічкою",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_14",
    "name": "Сріблястий нагрудний знак",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_awards_15",
    "name": "Рідкісний емальований знак",
    "group": "Нагороди та фалеристика",
    "rarity": "epic",
    "base": 260,
    "weight": 0.035,
    "color": "#fbbf24",
    "icon": "coin"
  },
  {
    "id": "mdx_arms_01",
    "name": "Стара гвинтівка — деактивований музейний предмет",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_02",
    "name": "Іржавий штик-ніж у піхвах",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_03",
    "name": "Піхви від багнета",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_04",
    "name": "Дерев’яний приклад старої гвинтівки",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_05",
    "name": "Металевий затильник приклада",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_06",
    "name": "Фрагмент шабельних піхов",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_07",
    "name": "Стара шабля без бойової придатності",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_08",
    "name": "Руків’я церемоніального кинджала",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_09",
    "name": "Кобура старого зразка",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_10",
    "name": "Металевий ремінний підвіс",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_11",
    "name": "Фрагмент мисливської рушниці",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_12",
    "name": "Старий кремінний замок — музейна деталь",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_13",
    "name": "Декоративний кортик без леза",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_14",
    "name": "Пошкоджений шкіряний патронташ",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_arms_15",
    "name": "Металева накладка від піхов",
    "group": "Історичні предмети озброєння",
    "rarity": "epic",
    "base": 320,
    "weight": 1.1,
    "color": "#94a3b8",
    "icon": "weapon"
  },
  {
    "id": "mdx_containers_01",
    "name": "Шкіряний гаманець із монетами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_02",
    "name": "Глиняний глечик із монетами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_03",
    "name": "Невелика дерев’яна скринька зі змішаними речами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_04",
    "name": "Стара дорожня скриня з посудом",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_05",
    "name": "Польова сумка з особистими речами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_06",
    "name": "Металева коробка з ґудзиками та жетонами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_07",
    "name": "Дерев’яна скринька з прикрасами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_08",
    "name": "Керамічний горщик із дрібними монетами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_09",
    "name": "Скринька листоноші з листами й жетонами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_10",
    "name": "Стара аптечна коробка з інструментами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_11",
    "name": "Шкатулка з брошками та шпильками",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_12",
    "name": "Скринька майстра з дрібним інструментом",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_13",
    "name": "Портфель із документами та дрібними речами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_14",
    "name": "Мішечок із різними монетами",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_containers_15",
    "name": "Затонула скриня з домашнім начинням",
    "group": "Схованки та ємності зі вмістом",
    "rarity": "rare",
    "base": 180,
    "weight": 0.7,
    "color": "#d97706",
    "icon": "chest"
  },
  {
    "id": "mdx_misc_01",
    "name": "Латунна печатка з ініціалами",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_02",
    "name": "Металева номерна табличка",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_03",
    "name": "Старий ключ із біркою",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_04",
    "name": "Пломба залізничного вантажу",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_05",
    "name": "Латунна табличка майстерні",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_06",
    "name": "Фрагмент друкарського набору",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_07",
    "name": "Металева лінійка землеміра",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_08",
    "name": "Складний метр із латунними вставками",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_09",
    "name": "Стара фоторамка з металу",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_10",
    "name": "Фрагмент друкарської машинки",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_11",
    "name": "Печатка поштового відділення",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_12",
    "name": "Невеликий дорожній підсвічник",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_13",
    "name": "Мідний дзвінок велосипеда",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_14",
    "name": "Стара кишенькова запальничка",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  },
  {
    "id": "mdx_misc_15",
    "name": "Металева табличка з назвою вулиці",
    "group": "Документи, ремесла та дивні знахідки",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.25,
    "color": "#a78bfa",
    "icon": "scrap"
  }
,
  {
    "id": "mdx_new_001",
    "name": "Зігнутий мідний цвяшок",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_002",
    "name": "Алюмінієва заклепка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_003",
    "name": "Залізний шплінт",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_004",
    "name": "Уламок тонкого дроту",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_005",
    "name": "Стара металева скріпка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_006",
    "name": "Плоска шайба великого розміру",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_007",
    "name": "Латунний гвинт",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_008",
    "name": "Фрагмент жерстяного обідка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_009",
    "name": "Залізний затискач",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_010",
    "name": "Обірвана ланка тонкого ланцюга",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_011",
    "name": "Мідний наконечник дроту",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_012",
    "name": "Стара пружинна скоба",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_013",
    "name": "Погнутий металевий затискач",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_014",
    "name": "Фрагмент оцинкованої пластини",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_015",
    "name": "Залізний цвях із широкою шляпкою",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_016",
    "name": "Маленька латунна гайка",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_017",
    "name": "Уламок металевого хомута",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_018",
    "name": "Стара скоба від ящика",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_019",
    "name": "Фрагмент сталевого троса",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_020",
    "name": "Залізна пластинка з отвором",
    "group": "Брухт і дрібне сміття",
    "rarity": "common",
    "base": 3,
    "weight": 0.09,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_021",
    "name": "Алюмінієвий кухоль із вм’ятиною",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_022",
    "name": "Емальована кришка каструлі",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_023",
    "name": "Мідна ручка від сковороди",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_024",
    "name": "Латунний носик чайника",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_025",
    "name": "Залізна решітка від плити",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_026",
    "name": "Металевий піднос",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_027",
    "name": "Алюмінієва ложка для взуття",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_028",
    "name": "Стара консервна відкривачка",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_029",
    "name": "Фрагмент м’ясорубки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_030",
    "name": "Металева форма для печива",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_031",
    "name": "Кришка від цукорниці",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_032",
    "name": "Ручка від емальованого відра",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_033",
    "name": "Фрагмент металевого термоса",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_034",
    "name": "Стара ложка для морозива",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_035",
    "name": "Латунна ручка шухляди",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_036",
    "name": "Металевий гачок для рушника",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_037",
    "name": "Залізна підставка для чайника",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_038",
    "name": "Фрагмент кухонних ваг",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_039",
    "name": "Алюмінієва миска",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_040",
    "name": "Металева ручка від праски",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_041",
    "name": "Стара бляшана коробка",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_042",
    "name": "Кришка від кишенькової фляги",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_043",
    "name": "Металевий затискач для білизни",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_044",
    "name": "Мідна підставка під свічку",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_045",
    "name": "Фрагмент ручної кавомолки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_046",
    "name": "Стара решітка для м’ясорубки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_047",
    "name": "Металева ніжка від табурета",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_048",
    "name": "Латунна петля від скрині",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_049",
    "name": "Залізний гачок для казана",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_050",
    "name": "Фрагмент металевого друшляка",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_051",
    "name": "Стара ручка від самовара",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_052",
    "name": "Кришка від металевої банки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_053",
    "name": "Підставка для прасувальної праски",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_054",
    "name": "Металева коробочка для сірників",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_055",
    "name": "Фрагмент мідного кухонного посуду",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_056",
    "name": "Алюмінієвий ополоник із тріщиною",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_057",
    "name": "Металевий кухонний вінчик",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_058",
    "name": "Стара тертка з жерсті",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_059",
    "name": "Залізний совок для печі",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_060",
    "name": "Фрагмент латунного свічника",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_061",
    "name": "Металева ручка від валізи",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_062",
    "name": "Стара пряжка фартуха",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_063",
    "name": "Залізний гачок для м’ясної лавки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_064",
    "name": "Мідна накладка від скриньки",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_065",
    "name": "Старий металевий наперсток",
    "group": "Побутові речі та посуд",
    "rarity": "common",
    "base": 24,
    "weight": 0.42,
    "color": "#78716c",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_066",
    "name": "Золотиста жіноча каблучка без каменя",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_067",
    "name": "Бронзова каблучка з синім скельцем",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_068",
    "name": "Мідний перстень із простим орнаментом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_069",
    "name": "Срібляста каблучка з чорним камінцем",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_070",
    "name": "Стара обручка з гравіюванням",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_071",
    "name": "Фрагмент тонкого золотистого ланцюжка",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_072",
    "name": "Латунний кулон у формі серця",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_073",
    "name": "Підвіска з бурштиновою крихтою",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_074",
    "name": "Сріблястий медальйон із портретом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_075",
    "name": "Бронзова сережка-кільце",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_076",
    "name": "Пара маленьких латунних сережок",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_077",
    "name": "Срібляста шпилька для волосся",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_078",
    "name": "Декоративна гребінка для волосся",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_079",
    "name": "Кістяний гребінець із металевою оправою",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_080",
    "name": "Стара кишенькова пудрениця",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_081",
    "name": "Металева коробочка для пігулок",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_082",
    "name": "Футляр для кишенькового годинника",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_083",
    "name": "Латунна застібка намиста",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_084",
    "name": "Бронзова брошка у формі квітки",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_085",
    "name": "Мідний браслет із насічками",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_086",
    "name": "Сріблястий браслет із ланками",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_087",
    "name": "Застібка від жіночого гаманця",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_088",
    "name": "Металевий затискач для краватки",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_089",
    "name": "Стара шпилька з круглою голівкою",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_090",
    "name": "Підвіска з кольоровим склом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_091",
    "name": "Медальйон із порожньою рамкою",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_092",
    "name": "Бронзова пряжка жіночого ремінця",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_093",
    "name": "Срібляста сережка з перламутром",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_094",
    "name": "Маленький кулон із зеленим склом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_095",
    "name": "Фрагмент декоративного пояса",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_096",
    "name": "Латунна монограма від сумочки",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_097",
    "name": "Металевий гребінець для вусів",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_098",
    "name": "Стара запонка з емаллю",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_099",
    "name": "Кругла брошка з рослинним орнаментом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_100",
    "name": "Застібка від намиста з бісеру",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_101",
    "name": "Бронзовий кулон із геометричним візерунком",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_102",
    "name": "Фрагмент браслета з орнаментом",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_103",
    "name": "Сріблястий ланцюжок для годинника",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_104",
    "name": "Маленький медальйон на стрічці",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_105",
    "name": "Стара пряжка від дамського черевика",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_106",
    "name": "Декоративна шпилька з бурштиновим скельцем",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_107",
    "name": "Металевий футляр для гребінця",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_108",
    "name": "Кишенькове дзеркальце в латунній оправі",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_109",
    "name": "Фрагмент оправи монокля",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_110",
    "name": "Бронзова підвіска у формі птаха",
    "group": "Особисті речі та прикраси",
    "rarity": "uncommon",
    "base": 55,
    "weight": 0.13,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_111",
    "name": "Срібляста чайна ложечка з візерунком",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_112",
    "name": "Стара десертна виделка",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_113",
    "name": "Латунна ложка для спецій",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_114",
    "name": "Мідна ложка з довгою ручкою",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_115",
    "name": "Срібна виделка з монограмою",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_116",
    "name": "Сріблястий ніж для масла",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_117",
    "name": "Десертна ложка з клеймом",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_118",
    "name": "Латунний ополоник малого розміру",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_119",
    "name": "Фрагмент срібного столового набору",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_120",
    "name": "Стара ложка для варення",
    "group": "Столові прибори",
    "rarity": "uncommon",
    "base": 62,
    "weight": 0.24,
    "color": "#cbd5e1",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_121",
    "name": "Срібна монета Австро-Угорщини з орлом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_122",
    "name": "Мідний крейцер XIX століття",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_123",
    "name": "Польська монета 1 злотий 1924 року",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_124",
    "name": "Польські 2 злотих із жіночим профілем",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_125",
    "name": "Німецька монета 10 пфенігів 1910 року",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_126",
    "name": "Срібна марка Німецької імперії",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_127",
    "name": "Монета Австрійської імперії з короною",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_128",
    "name": "Мідний гелер початку XX століття",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_129",
    "name": "Срібний півзлотий міжвоєнної Польщі",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_130",
    "name": "Польський 10 злотих із пам’ятним гербом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_131",
    "name": "Литовський лит 1920-х років",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_132",
    "name": "Латвійський сантим міжвоєнного часу",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_133",
    "name": "Естонська монета з гербом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_134",
    "name": "Чеська крона довоєнного періоду",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_135",
    "name": "Угорський філлер початку XX століття",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_136",
    "name": "Румунська монета з королівським портретом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_137",
    "name": "Срібна монета з профілем монарха",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_138",
    "name": "Мідна монета з двоголовим орлом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_139",
    "name": "Старий торговий жетон із номером",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_140",
    "name": "Жетон залізничної станції",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_141",
    "name": "Жетон міської лазні",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_142",
    "name": "Жетон телефонної станції",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_143",
    "name": "Жетон старого кінотеатру",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_144",
    "name": "Мідна монета з отвором для підвішування",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_145",
    "name": "Пошкоджений польський грош",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_146",
    "name": "Срібний грош із нечітким роком",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_147",
    "name": "Монета з гербом невідомого князівства",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_148",
    "name": "Стара пам’ятна монета з будівлею",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_149",
    "name": "Монета з профілем короля",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_150",
    "name": "Монета з гербом губернії",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_151",
    "name": "Срібна монета з рослинним орнаментом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_152",
    "name": "Мідний п’ятак із потертою датою",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_153",
    "name": "Монета з подвійним ударом карбування",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_154",
    "name": "Фрагмент срібного монетного скарбу",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_155",
    "name": "Срібна монета з отвором",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_156",
    "name": "Мідна монета з короною та щитом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_157",
    "name": "Монета з латинським написом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_158",
    "name": "Монета з польським орлом",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_159",
    "name": "Старий жетон торгового складу",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_160",
    "name": "Номерний жетон робітника",
    "group": "Монети та жетони",
    "rarity": "rare",
    "base": 95,
    "weight": 0.018,
    "color": "#60a5fa",
    "icon": "coin"
  },
  {
    "id": "mdx_new_161",
    "name": "Золота каблучка з маленьким гранатом",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_162",
    "name": "Золотий ланцюжок із тонкими ланками",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_163",
    "name": "Золота сережка з перламутром",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_164",
    "name": "Золотий кулон із синім склом",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_165",
    "name": "Золотий хрестик із потертою поверхнею",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_166",
    "name": "Золота обручка з внутрішнім написом",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_167",
    "name": "Золотий перстень із зеленим каменем",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_168",
    "name": "Золота підвіска у формі конюшини",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_169",
    "name": "Золотий браслет із пласкими ланками",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_170",
    "name": "Золотий медальйон із фотокришкою",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_171",
    "name": "Срібний ланцюжок із круглим замком",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_172",
    "name": "Срібна каблучка з фіанітом старого огранювання",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_173",
    "name": "Срібний перстень із гербом",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_174",
    "name": "Срібна сережка з бурштином",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_175",
    "name": "Срібний браслет із гравіюванням",
    "group": "Золоті та срібні прикраси",
    "rarity": "rare",
    "base": 180,
    "weight": 0.012,
    "color": "#60a5fa",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_176",
    "name": "Срібна табакерка з родинним гербом",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_177",
    "name": "Бронзова печатка земського урядника",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_178",
    "name": "Медальйон із портретом історичної постаті",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_179",
    "name": "Срібна ложка з дворянською монограмою",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_180",
    "name": "Бронзова фігурка поліського коня",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_181",
    "name": "Старовинний церковний медальйон",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_182",
    "name": "Рідкісний емальований жетон товариства",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_183",
    "name": "Срібний хрест із майстерним карбуванням",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_184",
    "name": "Латунний кишеньковий компас із футляром",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_185",
    "name": "Печатка купецької родини з гербом",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_186",
    "name": "Бронзова статуетка лісового птаха",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_187",
    "name": "Срібна табличка від родинної реліквії",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_188",
    "name": "Старовинний перстень із родовим знаком",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_189",
    "name": "Медаль за участь у виставці XIX століття",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_190",
    "name": "Пам’ятний жетон залізничного будівництва",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_191",
    "name": "Срібний портсигар із гравіюванням",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_192",
    "name": "Бронзовий медальйон із подвійним портретом",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_193",
    "name": "Кишеньковий годинник із срібною кришкою",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_194",
    "name": "Старовинна золочена брошка з емаллю",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_195",
    "name": "Рідкісний жетон доброчинного товариства",
    "group": "Історичні та колекційні реліквії",
    "rarity": "epic",
    "base": 420,
    "weight": 0.006,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_196",
    "name": "Золота гривна з давнім орнаментом",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1100,
    "weight": 0.004,
    "color": "#fbbf24",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_197",
    "name": "Золотий дукат із рідкісним штемпелем",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1100,
    "weight": 0.004,
    "color": "#fbbf24",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_198",
    "name": "Золотий перстень із великим бурштином",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1100,
    "weight": 0.004,
    "color": "#fbbf24",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_199",
    "name": "Срібний скарб із трьох старовинних монет",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1100,
    "weight": 0.004,
    "color": "#fbbf24",
    "icon": "scrap"
  },
  {
    "id": "mdx_new_200",
    "name": "Золотий медальйон із прихованим портретом",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1100,
    "weight": 0.004,
    "color": "#fbbf24",
    "icon": "scrap"
  },
  {
    "id": "chapel_relic_common",
    "name": "Реліквія Забутої каплиці",
    "group": "Історичні та колекційні реліквії",
    "rarity": "common",
    "base": 65,
    "weight": 0.025,
    "color": "#a8a29e",
    "icon": "scrap"
  },
  {
    "id": "chapel_relic_rare",
    "name": "Старовинна реліквія Забутої каплиці",
    "group": "Історичні та колекційні реліквії",
    "rarity": "rare",
    "base": 280,
    "weight": 0.018,
    "color": "#c084fc",
    "icon": "scrap"
  },
  {
    "id": "chapel_relic_legendary",
    "name": "Священна реліквія Забутої каплиці",
    "group": "Легендарні коштовності",
    "rarity": "legendary",
    "base": 1250,
    "weight": 0.012,
    "color": "#fbbf24",
    "icon": "scrap"
  }
] as const;

const CONTAINER_CONTENTS: Record<string, string[]> = {"mdx_containers_01":["md_poland_1_grosz","md_ussr_5_kopecks","md_imperial_1_kopeck","md_ukraine_1_hryvnia","md_polish_2grosze"],"mdx_containers_02":["md_copper_coin","md_catherine_2kop","md_poland_2_grosze","md_ussr_10_kopecks","md_ukraine_2_hryvnia"],"mdx_containers_03":["md_jewelry_brooch","md_silver_cross","md_polissia_cross","md_mil_polish_badge","md_house_padlock"],"mdx_containers_04":["md_house_pocket_watch","md_jewelry_silver_spoon","md_polissia_amber_pendant","md_mil_dog_tag","md_old_compass"],"mdx_containers_05":["md_mil_medal","md_poland_5_groszy","md_ussr_jubilee_ruble","md_copper_medal","md_house_bell"],"mdx_containers_06":["md_buckle","md_badge","md_polish_silver","md_mil_soviet_badge","md_house_candlestick"],"mdx_containers_07":["md_signet","md_poland_solidus","md_ussr_20_kopecks","md_jewelry_brooch","md_polissia_cross"],"mdx_containers_08":["md_copper_coin","md_iron_weight","md_house_bell","md_badge","md_poland_1_grosz"],"mdx_containers_09":["md_old_photo","md_military_map","md_mil_map_case","md_mil_dog_tag","md_mil_compass"],"mdx_containers_10":["md_pipe_wrench","md_horseshoe","md_house_padlock","md_jewelry_silver_spoon","md_buckle"],"mdx_containers_11":["md_jewelry_brooch","md_jewelry_signet","md_silver_cross","md_polissia_amber_pendant","md_polissia_cross"],"mdx_containers_12":["md_pipe_wrench","md_spade_piece","md_horseshoe","md_bearing","md_rail_spike"],"mdx_containers_13":["md_military_map","md_old_photo","md_mil_radio_dial","md_mil_map_case","md_mil_radio_part"],"mdx_containers_14":["md_ussr_1_kopeck","md_imperial_1_kopeck","md_poland_1_grosz","md_ukraine_1_kopeck","md_copper_coin"],"mdx_containers_15":["md_house_candlestick","md_house_bell","md_jewelry_silver_spoon","md_house_samovar_part","md_horseshoe"]};

export const EXTRA_DETECTOR_LOOT_CATALOG: LootItemDef[] = [...EXTRA_ROWS.map((item, index) => ({
  id: item.id,
  name: item.name,
  category: 'relic' as const,
  marketGroup: (item.group.toLocaleLowerCase('uk-UA').includes('брухт') ? 'scrap' : item.group.toLocaleLowerCase('uk-UA').includes('монет') ? 'coins' : item.group.toLocaleLowerCase('uk-UA').includes('прикра') || item.group.toLocaleLowerCase('uk-UA').includes('коштов') ? 'jewelry' : 'relics') as MarketGroup,
  rarity: item.rarity,
  sellValue: Math.max(1, Math.round(item.base * (0.82 + (index % 7) * 0.09))),
  minAnomalyReq: item.rarity === 'epic' ? 8 : 0,
  weightKg: Math.max(0.004, item.weight * (0.72 + (index % 5) * 0.14)),
  accentColor: item.color,
  iconKey: item.icon,
  description: item.group + '. ' + item.name + '. Стан і збереженість впливають на оцінку знахідки.',
  ...(CONTAINER_CONTENTS[item.id] ? { containerContents: CONTAINER_CONTENTS[item.id] } : {}),
})),
  {
    id: 'mdx_treasure_map',
    name: 'Карта скарбів Полісся',
    category: 'consumable' as const,
    rarity: 'rare',
    sellValue: 0,
    minAnomalyReq: 0,
    weightKg: 0.03,
    accentColor: '#d6a84f',
    iconKey: 'map',
    effectLabel: '+50% до шансу корисної знахідки на 1 розкопування',
    description: 'Стара карта з позначеним районом пошуку. Використай у рюкзаку: наступне розкопування матиме на 50% вищий шанс знайти корисну річ. Карта зникає після однієї спроби.',
  },
];
