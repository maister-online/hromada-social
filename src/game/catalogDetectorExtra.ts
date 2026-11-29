import { LootItemDef } from './types';

// Додаткові 150 знахідок: сміття, побут, монети, військові речі, нагороди,
// історичні предмети озброєння та схованки з окремим списком вмісту.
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
] as const;

export const EXTRA_DETECTOR_LOOT_CATALOG: LootItemDef[] = EXTRA_ROWS.map((item, index) => ({
  id: item.id,
  name: item.name,
  category: 'relic',
  marketGroup: item.group.includes('Брухт') ? 'scrap' : item.group.includes('монет') || item.group.includes('Нагород') ? 'jewelry' : 'relics',
  rarity: item.rarity,
  sellValue: Math.max(1, Math.round(item.base * (0.82 + (index % 7) * 0.09))),
  minAnomalyReq: item.rarity === 'epic' ? 8 : 0,
  weightKg: Math.max(0.004, item.weight * (0.72 + (index % 5) * 0.14)),
  accentColor: item.color,
  iconKey: item.icon,
  description: item.group + '. ' + item.name + '. Стан і збереженість впливають на оцінку знахідки.',
  ...({"mdx_containers_01":["md_poland_1_grosz","md_ussr_5_kopecks","md_imperial_1_kopeck","md_ukraine_1_hryvnia","md_polish_2grosze"],"mdx_containers_02":["md_copper_coin","md_catherine_2kop","md_poland_2_grosze","md_ussr_10_kopecks","md_ukraine_2_hryvnia"],"mdx_containers_03":["md_jewelry_brooch","md_silver_cross","md_polissia_cross","md_mil_polish_badge","md_house_padlock"],"mdx_containers_04":["md_house_pocket_watch","md_jewelry_silver_spoon","md_polissia_amber_pendant","md_mil_dog_tag","md_old_compass"],"mdx_containers_05":["md_mil_medal","md_poland_5_groszy","md_ussr_jubilee_ruble","md_copper_medal","md_house_bell"],"mdx_containers_06":["md_buckle","md_badge","md_polish_silver","md_mil_soviet_badge","md_house_candlestick"],"mdx_containers_07":["md_signet","md_poland_solidus","md_ussr_20_kopecks","md_jewelry_brooch","md_polissia_cross"],"mdx_containers_08":["md_copper_coin","md_iron_weight","md_house_bell","md_badge","md_poland_1_grosz"],"mdx_containers_09":["md_old_photo","md_military_map","md_mil_map_case","md_mil_dog_tag","md_mil_compass"],"mdx_containers_10":["md_pipe_wrench","md_horseshoe","md_house_padlock","md_jewelry_silver_spoon","md_buckle"],"mdx_containers_11":["md_jewelry_brooch","md_jewelry_signet","md_silver_cross","md_polissia_amber_pendant","md_polissia_cross"],"mdx_containers_12":["md_pipe_wrench","md_spade_piece","md_horseshoe","md_bearing","md_rail_spike"],"mdx_containers_13":["md_military_map","md_old_photo","md_mil_radio_dial","md_mil_map_case","md_mil_radio_part"],"mdx_containers_14":["md_ussr_1_kopeck","md_imperial_1_kopeck","md_poland_1_grosz","md_ukraine_1_kopeck","md_copper_coin"],"mdx_containers_15":["md_house_candlestick","md_house_bell","md_jewelry_silver_spoon","md_house_samovar_part","md_horseshoe"]}[item.id] ? { containerContents: {"mdx_containers_01":["md_poland_1_grosz","md_ussr_5_kopecks","md_imperial_1_kopeck","md_ukraine_1_hryvnia","md_polish_2grosze"],"mdx_containers_02":["md_copper_coin","md_catherine_2kop","md_poland_2_grosze","md_ussr_10_kopecks","md_ukraine_2_hryvnia"],"mdx_containers_03":["md_jewelry_brooch","md_silver_cross","md_polissia_cross","md_mil_polish_badge","md_house_padlock"],"mdx_containers_04":["md_house_pocket_watch","md_jewelry_silver_spoon","md_polissia_amber_pendant","md_mil_dog_tag","md_old_compass"],"mdx_containers_05":["md_mil_medal","md_poland_5_groszy","md_ussr_jubilee_ruble","md_copper_medal","md_house_bell"],"mdx_containers_06":["md_buckle","md_badge","md_polish_silver","md_mil_soviet_badge","md_house_candlestick"],"mdx_containers_07":["md_signet","md_poland_solidus","md_ussr_20_kopecks","md_jewelry_brooch","md_polissia_cross"],"mdx_containers_08":["md_copper_coin","md_iron_weight","md_house_bell","md_badge","md_poland_1_grosz"],"mdx_containers_09":["md_old_photo","md_military_map","md_mil_map_case","md_mil_dog_tag","md_mil_compass"],"mdx_containers_10":["md_pipe_wrench","md_horseshoe","md_house_padlock","md_jewelry_silver_spoon","md_buckle"],"mdx_containers_11":["md_jewelry_brooch","md_jewelry_signet","md_silver_cross","md_polissia_amber_pendant","md_polissia_cross"],"mdx_containers_12":["md_pipe_wrench","md_spade_piece","md_horseshoe","md_bearing","md_rail_spike"],"mdx_containers_13":["md_military_map","md_old_photo","md_mil_radio_dial","md_mil_map_case","md_mil_radio_part"],"mdx_containers_14":["md_ussr_1_kopeck","md_imperial_1_kopeck","md_poland_1_grosz","md_ukraine_1_kopeck","md_copper_coin"],"mdx_containers_15":["md_house_candlestick","md_house_bell","md_jewelry_silver_spoon","md_house_samovar_part","md_horseshoe"]}[item.id] } : {}),
}));
