import React, { useEffect, useMemo, useState } from 'react';
import { Coins, MessageCircle, X, Move, Maximize2, ShoppingBag } from 'lucide-react';
import { ACCESSORIES, BAITS, BOTTOM_RIGS, FEEDERS, FISH_MAP, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, HOOKS, LINES, LOOT_ITEMS, LOOT_MAP, REELS, RODS, SINKERS } from '../game/data';
import type { SaveState } from '../game/types';

type Bubble = { id: 'buyer' | 'seller'; x: number; y: number; width: number; height: number; tail: 'left' | 'right' };
type Props = {
  gameState: SaveState;
  onSellFish: (uid: string, finalPrice?: number) => void;
  onSellLoot: (uid: string, finalPrice?: number) => void;
  onSellInventory: (kind: string, itemId: string, finalPrice: number) => void;
  onBuyMarketLoot: (itemId: string, price: number) => void;
  onUpdateThiefDailyStock: (date: string, stock: { itemId: string; price: number }[]) => void;
  onClose: () => void;
};

const DEFAULT_BUBBLES: Bubble[] = [
  { id: 'buyer', x: 4, y: 17, width: 40, height: 17, tail: 'left' },
  { id: 'seller', x: 56, y: 39, width: 40, height: 17, tail: 'right' },
];
const STORAGE_KEY = 'wild-polissya-market-bubbles-v1';
const BLOCKED_LOOT_IDS = new Set(['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map']);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
type StoryChoice = { label: string; next: string };
type StoryNode = { speaker: string; text: string; choices: StoryChoice[] };
type RareOffer = { id: string; name: string; description: string; price: number; itemId: string };
// Пропозиції злодія формуються лише з реального каталогу знахідок гри.
const RARE_OFFERS: RareOffer[] = LOOT_ITEMS
  .filter(item => ['rare', 'epic', 'legendary'].includes(item.rarity) &&
    item.category !== 'consumable' &&
    !['loot_amber', 'loot_coin', 'mdx_treasure_map'].includes(item.id))
  .map(item => ({
    id: item.id,
    name: item.name,
    description: item.description,
    price: Math.max(1, item.sellValue),
    itemId: item.id,
  }))
  .sort((a, b) => b.price - a.price);
type Rumor = { speaker: string; text: string };
const DAILY_RUMORS: Rumor[] = [
  { speaker: "Семен", text: "На Чорному болоті вночі блимає ліхтар. Підійдеш — гасне, відійдеш — знову світить. Місцеві кажуть, болото навчилося тролити шукачів." },
  { speaker: "Тітка Галя", text: "На Зниклому Хуторі вікно світиться щоночі о третій, хоча хата порожня. Хтось регулярно витрушує килим." },
  { speaker: "Дід Панас", text: "Біля Старого Дуба знайшли бляшанку з ключами й запискою «це не скарб». Найпідозріліше — почерк знайомий." },
  { speaker: "Кривий", text: "На Чорному Озері лежить човен без дна. Один купив, другий ремонтував, третій досі шукає, куди витекла вода." },
  { speaker: "Сторож Петро", text: "На Забутій Каплиці свічка горіла під дощем. Священник каже диво, електрик — дріт, Кривий питає, чи можна купити генератор." },
  { speaker: "Рибалка Микита", text: "У старому бункері двері, яких немає на плані. Напис «комора», за ними ще двері з написом «не комора»." },
  { speaker: "Баба Одарка", text: "На покинутій станції щоп’ятниці лишають квиток до міста, якого немає на жодній карті." },
  { speaker: "Колишній водій", text: "У лісі є дерево, під яким компас показує на південь, хоч куди станеш. Географ після цього звільнився." },
  { speaker: "Семен", text: "На старій дорозі телефонна будка без дротів. У слухавці прогноз погоди на завтра, і жодного разу не вгадала." },
  { speaker: "Тітка Галя", text: "На Чорному болоті є стежка до сухого острівця з трьома каменями. Один щоранку повернутий іншим боком." },
  { speaker: "Кривий", text: "На звороті щоденника знайшли карту: три дуби, криниця й напис «копай не там, де хрестик»." },
  { speaker: "Сторож Петро", text: "У старому сараї щоденник «скарб під третім каменем». Каменів два. Третій, мабуть, треба заслужити." },
  { speaker: "Рибалка Микита", text: "На березі знайшли футляр від карти. Усередині координати, стерті водою. Може, хтось пам’ятає місце." },
  { speaker: "Баба Одарка", text: "У лісі закопали сейф, ключ лишили під килимком. Усередині інструкція, як правильно закопувати сейфи." },
  { speaker: "Колишній водій", text: "Біля каплиці схованка з довоєнними монетами. Шукати треба за старою назвою урочища, яку знає лише мовчазний дід." },
  { speaker: "Семен", text: "Бабця продала скриню, а в ній лист із координатами. Покупець повернув скриню, бабця продала її вдруге дорожче." },
  { speaker: "Тітка Галя", text: "На Зниклому Хуторі карта з позначкою «тут нічого немає». Усі шукачі вже там. Найкраща схованка — та, про яку попередили." },
  { speaker: "Дід Панас", text: "Шукач знайшов монету, закопав назад і виклав фото як таємницю століття. Тепер водить екскурсії до власної ямки." },
  { speaker: "Кривий", text: "У районі легенда про скарб лісника: ящик старих карт із місцями давно зниклих хуторів." },
  { speaker: "Сторож Петро", text: "На старій карті біля Осницька позначено «камінь, що співає». Рибалки кажуть, то вітер, але ночувати поруч ніхто не хоче." },
  { speaker: "Баба Одарка", text: "У сільраді купили принтер. Тепер чиновники друкують відмови втричі швидше. Оце цифровізація." },
  { speaker: "Колишній водій", text: "Депутат обіцяв міст через калюжу. Калюжа висохла, табличка «будівництво триває» стоїть третій рік." },
  { speaker: "Семен", text: "На тендері перемогла фірма з офісом у гаражі, директором-папугою й печаткою-картоплиною. Документи були в порядку." },
  { speaker: "Тітка Галя", text: "Голова громади відкрив відремонтовану лавку. Наступного дня забрав додому — лавка була його власна." },
  { speaker: "Дід Панас", text: "Зникли дві тонни піску. У документах знайшли: пісок пішов на пляж посеред лісу." },
  { speaker: "Кривий", text: "Депутат обіцяв освітлення вулиці. Ліхтар поставили, але світить у його вікно. Пілотний проєкт, каже." },
  { speaker: "Сторож Петро", text: "У кабінеті начальника сейф, у ньому другий сейф, а в другому — ключ від першого. Символічно, каже бухгалтер." },
  { speaker: "Рибалка Микита", text: "Чиновник заявив «ми працюємо прозоро» й одразу зачинив штори." },
  { speaker: "Баба Одарка", text: "Голова поставив скриньку скарг у кабінеті. Ключ у секретарки, читає скарги прибиральниця." },
  { speaker: "Колишній водій", text: "Чиновник підписав акт ремонту дороги з кабінету. Ремонтували на фотографії — тепер фото без ям." },
  { speaker: "Тітка Галя", text: "Сусід сказав дружині, що їде на рибалку. Повернувся без риби, зате з чужою помадою на комірі. Тепер вона перевіряє наживку." },
  { speaker: "Дід Панас", text: "У місцевого ловеласа телефон розблоковується трьома відбитками. Він каже — сімейна зручність. Дружина — доказова база." },
  { speaker: "Кривий", text: "Пара так голосно мирилася вночі, що сусіди принесли пиріг. Кажуть, давно не чули такого переконливого вибачення." },
  { speaker: "Сторож Петро", text: "Ловелас відправив коханці букет дружині. Дружина поставила у вазу й підписала: «Ти наступна»." },
  { speaker: "Рибалка Микита", text: "Пара ховала роман так, що коханець лазив через димар. Тепер чорні простирадла й чистий дах." },
  { speaker: "Баба Одарка", text: "Сусід має роман із фітнес-тренеркою. Дружина не свариться — купила абонемент і контролює тренування." },
  { speaker: "Колишній водій", text: "На танцях пані сказала чоловікові, що їде до сестри. Сестра того вечора теж була в залі. Обидві не розмовляють." },
  { speaker: "Семен", text: "У ловеласа алергія на троянди. Загострюється лише коли дружина знаходить чеки з квіткового." },
  { speaker: "Тітка Галя", text: "Чоловік написав коханці «Я сам». Дружина відповіла з його телефона: «Він не сам». Батарея сіла вчасно." },
  { speaker: "Дід Панас", text: "Сусідка застукала чоловіка з коханкою й попросила ту допомогти винести шафу. Тепер разом обирають шпалери." },
  { speaker: "Сторож Петро", text: "Чоловік сховав гроші від дружини в банці «огірки». Вона знайшла, доклала ще й підписала: «На твоє лікування»." },
  { speaker: "Рибалка Микита", text: "На хуторі повісили оголошення «Шукаю порядну людину». За годину зняли: порядні прийшли питати, скільки платять." },
  { speaker: "Баба Одарка", text: "У лазні куми сперечалися, хто молодший, аж пар закінчився. Тепер з’ясовують групу крові." },
  { speaker: "Колишній водій", text: "На весіллі наречений переплутав тости й подякував колишній. Тамада вийшов покурити, фотограф уперше зняв справжні емоції." },
  { speaker: "Семен", text: "Сусідський кіт ночами ходить до вдови. Кіт мовчить, але повертається ситим і з новим нашийником." },
  { speaker: "Тітка Галя", text: "Чоловік купив парфуми «Пристрасть». Дружина сказала, що пахне освіжувачем маршрутки. Романтика померла на касі." },
  { speaker: "Дід Панас", text: "Чоловік попросив барбера зробити його невпізнанним. Барбер зробив. Дружина не впізнала й не пустила додому." },
  { speaker: "Кривий", text: "Тамада оголосив конкурс на найвірнішого чоловіка. Переможців не знайшли, зате двоє прийшли не зі своїми дружинами." },
  { speaker: "Сторож Петро", text: "У готелі повісили «не турбувати» на двері двох номерів. Прибиральниця каже, найчесніша табличка в кар’єрі." },
  { speaker: "Рибалка Микита", text: "Пара посварилася через те, хто кому зраджував уві сні. Помирилися, але тепер сплять у різних кімнатах." },
  { speaker: "Колишній водій", text: "Рибалка хвалився щукою на десять кіло. На фото показав себе біля холодильника. Щука сором’язлива, каже." },
  { speaker: "Семен", text: "Грибник заблукав на знайомій стежці й три години кликав дружину. Вона знайшла його за запахом ковбаси." },
  { speaker: "Тітка Галя", text: "На Осницькому ловлять на шматок сала й називають секретною наживкою. Карасі не хочуть образити." },
  { speaker: "Дід Панас", text: "Мисливець купив тепловізор шукати лисицю. Знайшов сусіда, який потайки доїдав його самогон." },
  { speaker: "Кривий", text: "Рибалка так довго розповідав про найбільшу рибу, що онук виріс іхтіологом. Риби в родині досі немає." },
  { speaker: "Сторож Петро", text: "Мисливець бачив кабана розміром із мотоцикл. Товариш каже: то був мотоцикл, а кабан їхав." },
  { speaker: "Рибалка Микита", text: "На болоті лишили гумову качку з GPS. Троє шукачів і пес стежать за нею як за міжнародним злочинцем." },
  { speaker: "Баба Одарка", text: "Пес приносить додому чужі рукавиці. Господар відкрив пункт знахідок, але пес бере оплату ковбасою." },
  { speaker: "Колишній водій", text: "Місцевий грибник продає місця з опеньками за пляшку. Таємниця в тому, що він сам не пам’ятає, де вони." },
  { speaker: "Семен", text: "Рибалка каже, що карась клює лише під час грози. Насправді він просто не хоче вставати раніше." },
  { speaker: "Дід Панас", text: "На старій переправі бачили чоловіка у весільному костюмі й гумових чоботях. Питав автобус до молодості." },
  { speaker: "Кривий", text: "У болоті знайшли годинник, що відстає рівно на годину. Єдиний, хто не поспішає на роботу." },
  { speaker: "Сторож Петро", text: "У пляшці на березі лист «Я повернуся», датований 1987 роком. Місцеві сперечаються, чи чекати автора." },
  { speaker: "Рибалка Микита", text: "У лісі розставили стрілки до пенька з написом «Ти заблукав, але красиво»." },
  { speaker: "Баба Одарка", text: "У вагончику ночами грає радіо. Сторож знайшов батарейку й дуже впертого цвіркуна." },
  { speaker: "Колишній водій", text: "У болоті знайшли табличку «вихід», стрілка показує вниз. Геодезист попросив перевести його в бухгалтерію." },
  { speaker: "Семен", text: "Турист бачив світлову кулю в лісі. Місцеві кажуть болотний газ, Кривий — якщо світиться, може, золото." },
  { speaker: "Тітка Галя", text: "Уночі біля дороги монети викладені стрілкою до лісу. Там порожня банка «дякую за навігацію»." },
  { speaker: "Дід Панас", text: "У старій хаті під підлогою коробка листів про таємний роман і трьох поважних людей. Замок хтось міняє щотижня." },
  { speaker: "Кривий", text: "На фермі хтось записує дати й погоду. Останній запис: «завтра прийде той, хто читає»." },
  { speaker: "Рибалка Микита", text: "Сторож продав злодієві ключ від складу, а потім викликав поліцію, бо той не дав здачі. Конфлікт через дрібні гроші." },
  { speaker: "Баба Одарка", text: "Шахрай продає повітря з Чорнобильського лісу в банках. Люди повертають порожні банки на перезаправку." },
  { speaker: "Колишній водій", text: "На базарі продавали старовинну монету минулого року випуску. Продавець сказав: «Вона вже має історію»." },
  { speaker: "Семен", text: "Чоловік украв гуску, але вона повернулася й привела п’ятьох. Тепер сусід просить вибачення й орендує сарай." },
  { speaker: "Тітка Галя", text: "Злодій украв у злодія крадене, а той подав заяву. Поліцейський записав: «потерпілий — професійно ображений»." },
  { speaker: "Дід Панас", text: "Хтось украв знак «Об’їзд». Тепер усі їздять навпростець, а злодій відкрив приватну навігацію." },
  { speaker: "Кривий", text: "Сусід продав холодильник, а потім викупив назад: у ньому була заначка. Найдорожча перевірка пам’яті." },
  { speaker: "Сторож Петро", text: "У лісі закопали сейф, ключ лишили під килимком. Усередині інструкція, як правильно закопувати сейфи." },
  { speaker: "Рибалка Микита", text: "Майстер зробив металошукач із каструлі й дротів. Пищить біля кожної розетки, зате господар знає, де електрика." },
  { speaker: "Баба Одарка", text: "На базарі продають карту скарбів. Хрестик стоїть прямо на касі продавця. Каже, авторський маршрут." },
  { speaker: "Семен", text: "У покинутій хаті знайшли фото з підписом «до від’їзду». На звороті хтось дописав: «ми ще повернемось»." },
  { speaker: "Тітка Галя", text: "Старий дозиметрист каже, що в лісі є місце, де прилад клацає ритмом старого вальсу. Сам він туди більше не ходить." },
  { speaker: "Дід Панас", text: "На старій дорозі до зони хтось щороку кладе свіжі квіти біля порожньої зупинки. Ніхто не знає кому." },
  { speaker: "Кривий", text: "У бункері знайшли журнал чергувань. Останній запис: «зміна закінчилась, але хтось залишився»." },
  { speaker: "Сторож Петро", text: "Колишній водій стверджує, що вночі бачив автобус із табличкою «Рокитне», хоча дорога давно заросла." },
  { speaker: "Рибалка Микита", text: "На покинутій фермі зберігся календар, де всі дні після квітня закреслені. Хтось продовжував відмічати час на стіні." },
  { speaker: "Баба Одарка", text: "У старому радіоприймачі ловиться голос, який називає погоду на завтра й просить не йти до річки." },
  { speaker: "Колишній водій", text: "Сторож знайшов чоботи біля лісової дороги. Вони сухі всередині, хоча всю ніч ішов дощ." },
  { speaker: "Семен", text: "На старій карті зони олівцем позначено хутір, якого немає в архівах. Кривий хоче купити карту, не питаючи ціни." },
  { speaker: "Тітка Галя", text: "Біля покинутого поста хтось залишає свіжий хліб. Птахи не торкаються, а люди бояться." },
  { speaker: "Кривий", text: "Один чоловік так любить перерізати стрічки, що натягнув червону мотузку перед хвірткою й урочисто відкривав її тричі." },
  { speaker: "Сторож Петро", text: "Депутат має подвійника на нудні наради. Сам чиновник рибалить. Обидва повертаються з нулем риби." },
  { speaker: "Рибалка Микита", text: "Екскурсовод так прикрасив легенду про дуб, що туристи питають, чи можна сфотографуватися з його прадідом-привидом." },
  { speaker: "Баба Одарка", text: "На кладовищі свіжий слід велосипеда. Сторож каже привид, велосипедист — коротка дорога. Обидва не платять за вхід." },
  { speaker: "Колишній водій", text: "У селі з’явився романтик, що лишає троянду біля хвірток. Вдова виставила цінник: квіти не безкоштовні." },
  { speaker: "Семен", text: "У коваля зник молоток. Знайшовся в сусіда — той підковував коня. Коваль виставив рахунок за оренду." },
  { speaker: "Тітка Галя", text: "У чиновника три телефони: для роботи, для родини й щоб пояснювати, чому перші два вимкнені." },
  { speaker: "Дід Панас", text: "Голова громади фарбує волосся. Сам каже «оновлення іміджу», дружина — «ремонт даху»." },
  { speaker: "Кривий", text: "На районному святі чиновник переплутав промову з караоке й заспівав бюджетний звіт. Публіка вперше не заснула." },
  { speaker: "Сторож Петро", text: "Один бізнесмен позичив сусідові совість. Сусід повернув — не підійшла за розміром." }
];

const MARKET_STORIES: Record<string, StoryNode> = {
  board: { speaker: 'Старий Семен', text: 'На базарі язики довші за черги. Але не кожна чутка брехня. Про що хочеш почути?', choices: [{label:'Що нового в місті?',next:'news'},{label:'Про директора, що зникає після обіду',next:'director'},{label:'Про чиновника та його таємну пасію',next:'official'},{label:'Про нічний склад',next:'warehouse'},{label:'Назад до торгівлі',next:'back'}] },
  news: { speaker:'Семен', text:'Учора на вокзалі бачили незнайомий бус без номерів. Водій питав дорогу до старої переправи. А сьогодні зранку хтось скуповував старі годинники й радіодеталі. Місто наче прокинулося не з того боку.', choices:[{label:'Хто питав про переправу?',next:'ferry'},{label:'Хто скуповує речі?',next:'buyer'},{label:'Ще щось чув?',next:'events'},{label:'Повернутися',next:'board'}]},
  director: { speaker:'Тітка Галя', text:'Директор нашого комбінату знову прийшов на роботу під вечір. Кажуть, учора його знайшли сплячим у службовій машині біля кар’єру. А бухгалтерія тим часом шукає три накладні. Чи пов’язані ці речі — ніхто не доведе.', choices:[{label:'Де той кар’єр?',next:'quarry'},{label:'А що з накладними?',next:'papers'},{label:'Може, він просто пиячить?',next:'drunk'},{label:'Назад',next:'board'}]},
  drunk: { speaker:'Тітка Галя', text:'Та хто його зна! Одні кажуть — самогон, інші — нерви. Але сторож чув, як він серед ночі сварився з кимось телефоном і повторював: «Документи мають зникнути». Не лізь без голови.', choices:[{label:'Хто був на другому кінці?',next:'phone'},{label:'Де знайти сторожа?',next:'watchman'},{label:'Назад до чуток',next:'board'}]},
  official: { speaker:'Молодий листоноша', text:'Є одна історія про районного чиновника. Його чорну службову автівку кілька разів бачили біля дачі, де мешкає жінка, що не значиться в жодних офіційних списках. Місцеві вже охрестили її «пані з бузковими фіранками». Та доказів ніхто не має — поки що лише плітки.', choices:[{label:'Де та дача?',next:'dacha'},{label:'Хто ще про це знає?',next:'witness'},{label:'Не хочу лізти в чуже життя',next:'board'}]},
  dacha:{speaker:'Листоноша',text:'За старою водонапірною вежею, біля дороги на ліс. Увечері там горить світло, хоча господиня нібито давно виїхала. Кажуть, у сараї стоїть чужий мотоцикл.',choices:[{label:'Мотоцикл може бути крадений?',next:'stolen'},{label:'Хто може підтвердити?',next:'witness'},{label:'Назад',next:'official'}]},
  witness:{speaker:'Листоноша',text:'Колишній водій чиновника. Звати його Микола. Тепер він ремонтує велосипеди біля вокзалу. Але за язик він просить не гроші, а послугу.',choices:[{label:'Яку послугу?',next:'favor'},{label:'Де його знайти?',next:'station'},{label:'Назад',next:'board'}]},
  favor:{speaker:'Листоноша',text:'Передати конверт без підпису на старий склад. Не відкривати. Микола каже, що це не злочин, але очі в нього неспокійні.',choices:[{label:'Запам’ятаю адресу',next:'warehouse'},{label:'Не беру чужих конвертів',next:'board'}]},
  warehouse:{speaker:'Семен',text:'На старому складі після опівночі буває світло. Там з’являються речі без історії: інструменти, годинники, оптика, іноді військові рації. Один злодій називає це «товаром, що сам загубився».',choices:[{label:'Хто той злодій?',next:'buyer'},{label:'Чи можна купити щось цінне?',next:'valuable'},{label:'Чому речі підозрілі?',next:'stolen'},{label:'Назад',next:'board'}]},
  buyer:{speaker:'Семен',text:'Його кличуть Кривий. Приходить не щодня, а коли має гарячий товар. Сьогодні начебто привіз старий польовий бінокль і швейцарський механічний годинник. Каже, що дістав від родича, але серійні номери стерті.',choices:[{label:'Хочу подивитися товар',next:'valuable'},{label:'Звідки речі насправді?',next:'stolen'},{label:'Не купую краденого',next:'board'}]},
  valuable:{speaker:'Кривий',text:'Маю дещо з чужих комор і зачинених хат. Не питай, як дістав. Усе, що лежить тут, — справжні знахідки з Полісся, які вже трапляються у ваших пошуках. Дивись каталог, торгуйся, але швидко: товар довго не затримується.',choices:[{label:'Покажи рідкісні знахідки',next:'rare-offers'},{label:'Що ще маєш цінного',next:'rare-offers'},{label:'Переглянути весь крадений товар',next:'rare-offers'},{label:'Спершу перевірю походження',next:'stolen'},{label:'Відмовитися',next:'board'}]},
  binoculars:{speaker:'Кривий',text:'Оптика чиста, механізм фокусування тугий, але працює. Можу притримати до наступного базарного дня. Та якщо знайдеш власника — краще поверни. Не все вимірюється гривнями.',choices:[{label:'Запам’ятати пропозицію',next:'board'},{label:'Запитати про походження',next:'stolen'}]},
  watch:{speaker:'Кривий',text:'Ця річ уже є серед знахідок, які можна відкопати або витягти під час пошуку. У мене вона опинилася не зовсім чесно. За походження не ручаюся.',choices:[{label:'Дізнатися про ініціали',next:'papers'},{label:'Не ризикувати',next:'board'}]},
  stolen:{speaker:'Семен',text:'Якщо річ крадена, купівля може втягнути тебе в чужу історію. Шукай власника, перевіряй прикмети, не бери товар лише через низьку ціну. Інколи чесна відмова відкриває кращі двері, ніж швидка угода.',choices:[{label:'Де перевірити знахідку?',next:'police'},{label:'Хочу знати, хто господар',next:'papers'},{label:'Повернутися',next:'board'}]},
  police:{speaker:'Семен',text:'У відділку є черговий, який веде журнал загублених речей. Не називай чужих імен без доказів. Просто опиши предмет і прикмети.',choices:[{label:'Зрозумів',next:'board'},{label:'А якщо річ із лісу?',next:'ferry'}]},
  papers:{speaker:'Бухгалтерка',text:'У накладних фігурує партія інструментів, яку мали списати ще навесні. Частина інструментів зникла до інвентаризації. Якщо побачиш клеймо комбінату — запам’ятай номер.',choices:[{label:'Де шукати клеймо?',next:'quarry'},{label:'Хто мав доступ?',next:'watchman'},{label:'Назад',next:'board'}]},
  quarry:{speaker:'Сторож',text:'Кар’єр за сосновим урочищем. Там стара вагонетка й бетонний вагончик. Після дощу видно свіжі сліди шин. Уночі туди краще не ходити самому.',choices:[{label:'Хто туди їздить?',next:'phone'},{label:'Що в тому вагончику?',next:'ferry'},{label:'Назад',next:'board'}]},
  phone:{speaker:'Сторож',text:'Голос був жіночий, але зв’язок хрипів. Почув лише: «Не вези через міст, там уже питають». Може, йшлося про товар, а може, про щось зовсім інше.',choices:[{label:'Який міст?',next:'ferry'},{label:'Хто міг чути розмову?',next:'watchman'},{label:'Назад',next:'board'}]},
  watchman:{speaker:'Семен',text:'Сторож Петро чергує через день. Любить міцний чай і старі рибальські історії. Якщо не тиснути, розповість більше. Особливо коли згадає нічну зміну.',choices:[{label:'Що він бачив уночі?',next:'quarry'},{label:'Назад до чуток',next:'board'}]},
  ferry:{speaker:'Перевізник',text:'Стара переправа давно офіційно закрита. Але човен там іноді прив’язаний, а на березі знаходять сліди від ящиків. Місцеві кажуть, що хтось возить товар в обхід траси.',choices:[{label:'Коли там бувають?',next:'events'},{label:'Хто перевозить?',next:'buyer'},{label:'Назад',next:'board'}]},
  events:{speaker:'Семен',text:'На базарі все змінюється. У дощ приїздять злодійи, перед святами з’являється дефіцит снастей, а після ярмарку можна знайти рідкісні речі. Слухай людей — вони часто попереджають раніше за оголошення.',choices:[{label:'Що буде найближчим часом?',next:'festival'},{label:'Де шукати рідкісні речі?',next:'valuable'},{label:'Назад',next:'board'}]},
  festival:{speaker:'Семен',text:'За два дні ярмарок. Кажуть, приїде майстер із годинниками та старий мисливець із колекцією оптики. Можливо, хтось виставить на продаж те, чого в міському магазині не знайдеш.',choices:[{label:'Чекатиму ярмарку',next:'board'},{label:'Розкажи ще історію',next:'director'}]},
  station:{speaker:'Семен',text:'Біля вокзалу, у маленькій майстерні з синіми дверима. Після обіду він зазвичай там.',choices:[{label:'Зрозумів',next:'board'}]},
  back:{speaker:'Семен',text:'Ну що, до справи? Прилавок чекає.',choices:[{label:'До торгівлі',next:'back'}]},
};


export const MarketTrading: React.FC<Props> = ({ gameState, onSellFish, onSellLoot, onSellInventory, onBuyMarketLoot, onUpdateThiefDailyStock, onClose }) => {
  const [editor, setEditor] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Bubble[];
        if (Array.isArray(parsed) && parsed.length === 2 && parsed.every(b => ['buyer','seller'].includes(b.id) && [b.x,b.y,b.width,b.height].every(Number.isFinite))) return parsed;
      }
    } catch { /* use defaults */ }
    return DEFAULT_BUBBLES;
  });
  const [drag, setDrag] = useState<{ id: Bubble['id']; mode: 'move' | 'resize'; x: number; y: number; box: Bubble } | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<{ kind: 'fish' | 'loot' | 'inventory'; uid: string; name: string; price: number; itemKind?: string } | null>(null);
  const [offer, setOffer] = useState(0);
  const [status, setStatus] = useState('');
  const [showGoods, setShowGoods] = useState(false);
  const [goodsCategory, setGoodsCategory] = useState('Усі');
  const [storyNode, setStoryNode] = useState<string | null>(null);
  const [activeRumor, setActiveRumor] = useState<Rumor | null>(null);
  const [showRareOffers, setShowRareOffers] = useState(false);
  const getLocalDateKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  const [todayKey, setTodayKey] = useState(getLocalDateKey);
  useEffect(() => {
    const refreshDate = () => setTodayKey(current => {
      const next = getLocalDateKey();
      return current === next ? current : next;
    });
    const interval = window.setInterval(refreshDate, 60_000);
    window.addEventListener('focus', refreshDate);
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshDate);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);
  const createDailyStock = (date: string) => {
    const hash = (value: string) => [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
    const ordered = [...RARE_OFFERS].sort((a, b) => hash(date + a.id) - hash(date + b.id));
    return ordered.slice(0, 2).map(item => ({ itemId: item.itemId, price: Math.max(1, Math.round(item.price / 2)) }));
  };
  const dailyStock = gameState.thiefDailyStockDate === todayKey && gameState.thiefDailyStock?.length === 2
    ? gameState.thiefDailyStock
    : createDailyStock(todayKey);
  const purchasedToday = gameState.thiefDailyStockDate === todayKey ? (gameState.thiefDailyPurchasedIds ?? []) : [];
  useEffect(() => {
    if (gameState.thiefDailyStockDate !== todayKey || gameState.thiefDailyStock?.length !== 2) {
      onUpdateThiefDailyStock(todayKey, createDailyStock(todayKey));
    }
  }, [todayKey, gameState.thiefDailyStockDate, gameState.thiefDailyStock, onUpdateThiefDailyStock]);

  const goods = useMemo(() => {
    const fish = gameState.keepnet.filter(f => !f.isMutant).map(f => ({
      kind: 'fish' as const, uid: f.uid, name: FISH_MAP[f.speciesId]?.name ?? f.speciesId,
      detail: `${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см`, price: Math.max(1, f.value), category: 'Улов',
    }));
    const loot = gameState.foundLoot.filter(l => {
      const def = LOOT_MAP[l.itemId];
      if (!def || def.category === 'consumable' || BLOCKED_LOOT_IDS.has(l.itemId)) return false;
      const text = (l.itemId + ' ' + def.name).toLowerCase();
      return !/бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/.test(text);
    }).map(l => ({
      kind: 'loot' as const, uid: l.uid, name: LOOT_MAP[l.itemId]?.name ?? l.itemId,
      detail: 'Знахідка', price: Math.max(1, l.value), category: 'Знахідки',
    }));
    const stock = (kind: string, entries: { id: string; name: string; price: number }[], counts: Record<string, number>) =>
      entries.filter(item => (counts[item.id] ?? 0) > 0 && !BLOCKED_LOOT_IDS.has(item.id) && !/бурштин|amber|монет|карт|map|мутант/i.test(item.id + ' ' + item.name))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: `У наявності: ${counts[item.id]}`, price: Math.max(1, Math.round(item.price * 0.5)), category: 'Рюкзак' }));
    const owned = (kind: string, entries: { id: string; name: string; price: number }[], ids: string[], equipped: string[]) =>
      entries.filter(item => ids.includes(item.id) && !equipped.includes(item.id))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: 'Спорядження · не встановлено', price: Math.max(1, Math.round(item.price * 0.5)), category: 'Спорядження' }));
    const consumables = Object.entries(gameState.consumableInventory).filter(([id, qty]) => qty > 0 && !BLOCKED_LOOT_IDS.has(id)).flatMap(([id, qty]) => {
      const def = LOOT_MAP[id];
      if (!def || /бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/i.test(id + ' ' + def.name)) return [];
      return [{ kind: 'inventory' as const, uid: id, itemKind: 'consumable', name: def.name, detail: `У наявності: ${qty}`, price: Math.max(1, Math.round(def.sellValue * 0.5)), category: 'Рюкзак' }];
    });
    const stockItems = [
      ...stock('bait', BAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.baitInventory),
      ...stock('flavoring', FLAVORINGS.map(item => ({ ...item, price: item.pricePerPack })), gameState.flavoringInventory),
      ...stock('groundbait', GROUNDBAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.groundbaitInventory),
      ...consumables,
    ];
    const gear = [
      ...owned('rod', RODS, gameState.ownedRodIds, [gameState.equippedRodId]),
      ...owned('reel', REELS, gameState.ownedReelIds, [gameState.equippedReelId]),
      ...owned('line', LINES, gameState.ownedLineIds, [gameState.equippedLineId]),
      ...owned('float', FLOATS, gameState.ownedFloatIds, [gameState.equippedFloatId]),
      ...owned('hook', HOOKS, gameState.ownedHookIds, [gameState.equippedHookId]),
      ...owned('sinker', SINKERS, gameState.ownedSinkerIds, [gameState.equippedSinkerId]),
      ...owned('feeder', FEEDERS, gameState.ownedFeederIds, [gameState.equippedFeederId]),
      ...owned('accessory', ACCESSORIES, gameState.ownedAccessoryIds, gameState.equippedAccessoryIds),
      ...owned('bottomRig', BOTTOM_RIGS, gameState.ownedBottomRigIds, [gameState.equippedBottomRigId]),
      ...owned('gear', GEAR_ITEMS, gameState.ownedGearIds, gameState.equippedGearIds),
    ];
    return [...fish, ...loot, ...stockItems, ...gear];
  }, [gameState]);

  const saveBubbles = (next: Bubble[]) => {
    setBubbles(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* local save may be unavailable */ }
  };
  const pointerStart = (id: Bubble['id'], mode: 'move' | 'resize', e: React.PointerEvent<HTMLElement>) => {
    if (!editor) return;
    e.preventDefault(); e.stopPropagation();
    const box = bubbles.find(b => b.id === id);
    if (!box) return;
    setDrag({ id, mode, x: e.clientX, y: e.clientY, box });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!editor || !drag) return;
    const dx = (e.clientX - drag.x) / window.innerWidth * 100;
    const dy = (e.clientY - drag.y) / window.innerHeight * 100;
    saveBubbles(bubbles.map(b => {
      if (b.id !== drag.id) return b;
      if (drag.mode === 'move') return { ...b, x: clamp(drag.box.x + dx, 0, 100 - b.width), y: clamp(drag.box.y + dy, 7, 100 - b.height) };
      return { ...b, width: clamp(drag.box.width + dx, 25, 75), height: clamp(drag.box.height + dy, 12, 36) };
    }));
  };

  const startDialogue = () => { setStep(1); setStatus(''); setSelected(null); setShowGoods(false); setStoryNode(null); setActiveRumor(null); };
  const rollRumor = () => { setActiveRumor(DAILY_RUMORS[Math.floor(Math.random() * DAILY_RUMORS.length)]); setStoryNode(null); setShowGoods(false); setShowRareOffers(false); setStatus(''); };
  const advanceStory = (next: string) => { if (next === 'back') { setStoryNode(null); setStep(0); return; } if (next === 'rare-offers') { setShowRareOffers(true); setStoryNode(null); return; } setStoryNode(next); setShowGoods(false); setSelected(null); };
  const chooseGoods = () => { setShowGoods(true); setStatus(''); setStep(2); };
  const chooseItem = (item: typeof goods[number]) => {
    setSelected(item); setOffer(Math.max(1, Math.round(item.price * 0.85))); setStep(3); setShowGoods(false); setStatus('');
  };
  const accept = () => {
    if (!selected || offer <= 0 || offer > selected.price * 1.5) return;
    if (selected.kind === 'fish') onSellFish(selected.uid, offer);
    else if (selected.kind === 'loot') onSellLoot(selected.uid, offer);
    else onSellInventory(selected.itemKind ?? '', selected.uid, offer);
    setStatus(`Домовилися! «${selected.name}» продано за ₴ ${offer}.`);
    setSelected(null); setStep(4);
  };

  const buyerLine = activeRumor ? activeRumor.text : step === 0 ? 'Добридень! Що сьогодні маєте на продаж?' :
    step === 1 ? 'Покажіть, що привезли. Може, щось цікаве знайду.' :
    step === 2 ? 'О, непоганий товар. Скільки хочете?' :
    step === 3 ? `За «${selected?.name ?? 'товар'}» дам ₴ ${offer}. Зійдемося?` :
    'Гарна угода. Заходьте ще!';
  const sellerLine = step === 0 ? 'Підходьте, добрий товар із Полісся!' :
    step === 1 ? 'Є свіжий улов і різні знахідки. Дивіться.' :
    step === 2 ? 'Оберіть товар у списку.' :
    step === 3 ? 'Можемо трохи поторгуватися.' :
    status || 'Дякую за покупку!';

  return (
    <section className="absolute inset-0 z-30 overflow-hidden" aria-label="Торгівля на ринку">
      <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/75 pointer-events-none" />
      <div className="absolute left-3 top-[max(62px,env(safe-area-inset-top))] z-40 rounded-xl border border-amber-200/30 bg-[#100d08]/85 px-3 py-2 text-amber-50 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-amber-300"/><div><p className="text-[9px] font-black tracking-widest text-amber-200">ТОРГІВЛЯ</p><p className="text-xs font-bold">Ваш прилавок</p></div></div>
      </div>
      <div className="absolute right-3 top-[max(62px,env(safe-area-inset-top))] z-40 flex gap-2">
        <button type="button" onClick={() => { setEditor(v => !v); setDrag(null); }} className="rounded-xl border border-amber-200/35 bg-[#171108]/90 px-3 py-2 text-[10px] font-black text-amber-100 shadow-lg">{editor ? 'Завершити налаштування' : 'Налаштувати хмаринки'}</button>
        <button type="button" onClick={onClose} aria-label="Закрити ринок" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/65 text-white"><X className="h-5 w-5"/></button>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none" onPointerMove={pointerMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {bubbles.map(b => <article key={b.id} style={{ left: b.x+'%', top: b.y+'%', width: b.width+'%', minHeight: b.height+'%' }} className={`pointer-events-auto absolute rounded-[22px] border-[3px] border-[#49351f] bg-[linear-gradient(145deg,#fff8e7,#e9d5ad)] p-3 text-[#352719] shadow-[0_8px_28px_rgba(0,0,0,.55),inset_0_0_0_2px_rgba(255,255,255,.7)] ${b.id === 'buyer' ? 'rounded-bl-md' : 'rounded-br-md'}`}>
            <div className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-[#986a32]"/><span className="text-[9px] font-black uppercase tracking-widest">{b.id === 'buyer' ? (activeRumor ? `${activeRumor.speaker} · ЧУТКА` : 'Покупець') : 'Ви · продавець'}</span>{editor && <button onPointerDown={e => pointerStart(b.id,'move',e)} className="ml-auto flex items-center gap-1 text-[9px] font-bold text-[#76552e]"><Move className="h-3 w-3"/>Рухати</button>}</div>
            <p className="mt-1.5 text-[clamp(11px,2.7vw,15px)] font-bold leading-snug">{b.id === 'buyer' ? buyerLine : sellerLine}</p>
            {editor && <button onPointerDown={e => pointerStart(b.id,'resize',e)} className="absolute bottom-1 right-1 flex h-7 w-7 touch-none items-center justify-center rounded bg-[#79552c]/15 text-[#694a27]"><Maximize2 className="h-4 w-4"/></button>}
            <span className={`absolute -bottom-[12px] ${b.id === 'buyer' ? 'left-5' : 'right-5'} h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] border-[#49351f] bg-[#ead8b5]`}/>
          </article>)}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-h-[43dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-200/35 bg-[#100e0a]/95 p-3 text-white shadow-[0_-10px_35px_rgba(0,0,0,.6)] backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-black tracking-[.18em] text-amber-200">ПРИЛАВОК · РОЗМОВА ЗІ ЗЛОДІЄМ</p><span className="flex items-center gap-1 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5"/>{gameState.credits} ₴</span></div>
          {editor ? <p className="rounded-lg bg-amber-300/10 p-2 text-[10px] text-amber-100">Перетягни хмаринку за «Рухати», зміни розмір за куток. Позиції збережуться на цьому пристрої.</p> :
            showRareOffers ? <div className="space-y-2"><p className="rounded-lg border border-amber-300/25 bg-amber-300/10 p-2 text-[10px] text-amber-100">Лише дві особливі пропозиції на сьогодні. Нові з’являться наступного реального календарного дня.</p>{dailyStock.map((stock) => { const item = RARE_OFFERS.find(entry => entry.itemId === stock.itemId); if (!item) return null; const bought = purchasedToday.includes(stock.itemId); const regularPrice = item.price; return <article key={stock.itemId} className="rounded-xl border border-amber-200/20 bg-white/[.06] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs text-amber-100">{item.name}</b><div className="text-right"><s className="block text-[9px] text-white/40">₴ {regularPrice}</s><b className="shrink-0 text-xs text-amber-300">₴ {stock.price}</b></div></div><p className="my-2 text-[10px] leading-relaxed text-white/65">{item.description}</p><p className="mb-2 text-[9px] font-bold text-emerald-300">На 50% дешевше за звичайну ціну</p><button type="button" disabled={bought || gameState.credits < stock.price} onClick={() => { onBuyMarketLoot(stock.itemId, stock.price); setStatus(`Угода оформлюється: ${item.name}.`); setStep(4); }} className="w-full rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">{bought ? 'Сьогодні вже продано' : gameState.credits < stock.price ? 'Не вистачає грошей' : `Купити за ₴ ${stock.price}`}</button></article>; })}<button type="button" onClick={() => { setShowRareOffers(false); setStoryNode('valuable'); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">Назад до розмови</button></div> :
            activeRumor ? <div className="space-y-2"><p className="rounded-lg border border-amber-200/20 bg-amber-100/[.06] px-3 py-2 text-center text-[10px] text-amber-100">Слухаєш місцеві балачки. Кожне натискання — нова випадкова історія.</p><button type="button" onClick={rollRumor} className="w-full rounded-lg bg-amber-500 px-3 py-2.5 text-[11px] font-black text-black">ЩЕ ОДНУ ЧУТКУ</button><button type="button" onClick={() => { setActiveRumor(null); setStep(0); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">До розмови</button></div> : storyNode && MARKET_STORIES[storyNode] ? <div className="space-y-2"><div className="rounded-xl border border-amber-200/20 bg-amber-100/[.07] p-3"><p className="mb-1 text-[9px] font-black uppercase tracking-widest text-amber-200">{MARKET_STORIES[storyNode].speaker}</p><p className="text-xs leading-relaxed text-amber-50">{MARKET_STORIES[storyNode].text}</p></div><div className="grid grid-cols-1 gap-1.5">{MARKET_STORIES[storyNode].choices.map(choice => <button key={choice.label} type="button" onClick={() => advanceStory(choice.next)} className="rounded-lg border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left text-[11px] font-semibold text-white hover:bg-amber-200/10">{choice.label}</button>)}</div></div> :
            showGoods ? <div className="space-y-2">
              {(() => {
                const groupFor = (item: typeof goods[number]) => {
                  if (item.kind === 'fish') return 'Риба';
                  if (item.kind === 'loot') return 'Знахідки';
                  const itemKind = 'itemKind' in item ? item.itemKind : undefined;
                  if (itemKind === 'bait' || itemKind === 'flavoring' || itemKind === 'groundbait' || itemKind === 'consumable') return 'Витратні предмети';
                  if (itemKind === 'gear') return 'Інше спорядження';
                  return 'Рибальське спорядження';
                };
                const groups = ['Усі', 'Риба', 'Знахідки', 'Витратні предмети', 'Рибальське спорядження', 'Інше спорядження'];
                const visibleGoods = goodsCategory === 'Усі' ? goods : goods.filter(item => groupFor(item) === goodsCategory);
                return <>
                  <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Категорії товарів">
                    {groups.filter(group => group === 'Усі' || goods.some(item => groupFor(item) === group)).map(group => {
                      const count = group === 'Усі' ? goods.length : goods.filter(item => groupFor(item) === group).length;
                      return <button key={group} type="button" role="tab" aria-selected={goodsCategory === group} onClick={() => setGoodsCategory(group)} className={`shrink-0 rounded-lg border px-2.5 py-2 text-[10px] font-black ${goodsCategory === group ? 'border-amber-300 bg-amber-400 text-black' : 'border-amber-100/20 bg-white/[.06] text-amber-50'}`}>{group} <span className="opacity-70">{count}</span></button>;
                    })}
                  </div>
                  <div className="space-y-1.5">
                    {visibleGoods.length ? visibleGoods.map(item => <button key={item.kind + ':' + item.uid} type="button" onClick={() => chooseItem(item)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left hover:bg-amber-200/10"><span className="min-w-0"><b className="block truncate text-xs">{item.name}</b><small className="text-[10px] text-white/55">{groupFor(item)} · {item.detail}</small></span><b className="shrink-0 text-xs text-amber-200">₴ {item.price}</b></button>) : <p className="p-3 text-center text-xs text-white/60">У цій категорії зараз немає товарів.</p>}
                  </div>
                </>;
              })()}
              {!goods.length && <p className="p-3 text-center text-xs text-white/60">Немає доступного товару. Бурштин, золоті монети та інші преміальні валюти тут не приймають.</p>}
            </div> :
            selected ? <div className="space-y-2"><p className="text-xs">Покупець пропонує торг за <b>{selected.name}</b>. Початкова оцінка: ₴ {selected.price}.</p><div className="flex items-center gap-2"><label className="text-[10px] text-white/60" htmlFor="market-offer">Ціна</label><input id="market-offer" type="number" min="1" max={Math.round(selected.price*1.5)} value={offer} onChange={e => setOffer(Number(e.target.value))} className="min-w-0 flex-1 rounded-lg border border-amber-100/25 bg-black/40 px-3 py-2 text-sm font-bold text-amber-100"/></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setOffer(selected.price)} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-bold">Повна ціна</button><button type="button" onClick={accept} disabled={offer < 1 || offer > selected.price*1.5} className="rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">Погодитися · ₴ {offer}</button></div><button type="button" onClick={() => { setSelected(null); setStep(2); setShowGoods(true); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">Інший товар</button></div> :
            <div className="grid grid-cols-2 gap-2">{step === 0 ? <><button type="button" onClick={rollRumor} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-black tracking-widest text-amber-50">ЧУТКИ</button><button type="button" onClick={startDialogue} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-bold text-amber-50">Поговорити зі злодієм</button><button type="button" onClick={() => { setShowGoods(true); setStatus(''); setStep(2); setSelected(null); setStoryNode(null); setShowRareOffers(false); }} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button></> : <><button type="button" onClick={chooseGoods} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button><button type="button" onClick={() => { setStep(0); setStatus(''); setSelected(null); setShowGoods(false); setStoryNode(null); }} className="rounded-xl border border-white/15 px-3 py-3 text-xs font-bold">Завершити розмову</button></>}</div>}
          {!editor && <p className="mt-2 text-[9px] text-white/40">Можна продавати звичайний улов, дозволені знахідки, запаси та неекіпіроване спорядження. Мутантів, бурштин, карти та золоті монети не приймають.</p>}
        </div>
      </div>
    </section>
  );
};
