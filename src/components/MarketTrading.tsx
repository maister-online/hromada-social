import React, { useEffect, useMemo, useState } from 'react';
import { Coins, MessageCircle, Move, Maximize2, ShoppingBag, X } from 'lucide-react';
import { BAITS, FEEDERS, FISH_MAP, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, LINES, LOOT_ITEMS, LOOT_MAP, REELS, RODS } from '../game/data';
import type { SaveState } from '../game/types';
import { AMBER_FRACTION_LABELS } from '../game/amberEconomy';

type Bubble = { id: 'buyer' | 'seller' | 'rumor'; x: number; y: number; width: number; height: number; tail: 'left' | 'right' };
type Props = {
  gameState: SaveState;
  onSellFish: (uid: string, finalPrice?: number) => void;
  onSellWildlife: (uid: string, finalPrice: number) => boolean;
  onSellLoot: (uid: string, finalPrice?: number) => void;
  onSellInventory: (kind: string, itemId: string, finalPrice: number, quantity?: number) => boolean;
  onSellAmberProduct: (uid: string, finalPrice: number) => boolean;
  onSellAllMarketGoods: (kind: 'fish' | 'loot' | 'all') => boolean;
  onBuyMarketLoot: (itemId: string, price: number) => boolean;
  onUpdateThiefDailyStock: (date: string, stock: { itemId: string; price: number }[]) => void;
  onClose: () => void;
};

const DEFAULT_BUBBLES: Bubble[] = [
  { id: 'buyer', x: 3, y: 15, width: 38, height: 17, tail: 'left' },
  { id: 'seller', x: 54, y: 39, width: 39, height: 17, tail: 'right' },
  { id: 'rumor', x: 61, y: 15, width: 36, height: 20, tail: 'right' },
];
const STORAGE_KEY = 'wild-polissya-market-bubbles-v1';
const BLOCKED_LOOT_IDS = new Set(['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map']);
const isBlockedMarketLoot = (itemId: string) => BLOCKED_LOOT_IDS.has(itemId) || /(^|[_-])map($|[_-])/i.test(itemId);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
type StoryChoice = { label: string; next: string };
type StoryNode = { speaker: string; text: string; choices: StoryChoice[] };
type RareOffer = { id: string; name: string; description: string; price: number; itemId: string };
// Пропозиції злодія формуються лише з реального каталогу знахідок гри.
const RARE_OFFERS: RareOffer[] = LOOT_ITEMS
  .filter(item => ['rare', 'epic', 'legendary'].includes(item.rarity) &&
    item.category !== 'consumable' &&
    !isBlockedMarketLoot(item.id))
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
  { speaker: "Семен", text: "На Чорному болоті після дощу металошукач пищить біля порожнього пенька, а вранці там знову виростає трава, ніби ніхто й не копав. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "На Чорному озері перед світанком поплавок сам пливе проти течії, Микита каже, що риба там уже навчилася керувати снастями. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "На Зниклому Хуторі опівночі у вікні порожньої хати з'являється тепле світло, але сліди ведуть не до дверей, а просто в ліс. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "Біля Старого Дуба у туман чути три удари зсередини стовбура, і кожен, хто рахує четвертий, забуває, навіщо прийшов. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "Біля Забутої Каплиці після грози свіжа свічка горить без кіптяви, Сторож Петро підозрює, що хтось просто дуже не любить темряву. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "На Осницьку на тихій воді риба збирається в коло навколо старого буя, рибалки сперечаються, чи це знак, чи просто риб'яча нарада. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "Біля старого бункера після опівночі рація передає короткий сигнал тричі, а на четвертий раз хтось називає прізвище того, хто слухає. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "На лісовій переправі уранці з'являються мокрі сліди від човна, хоча човен прив'язаний і ніхто ним не користувався. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "У Помаранчевому лісі під вечір на деревах висять однакові клаптики червоної тканини, ніхто не знає, чи це маршрут, чи чиясь дуже дивна білизна. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "На старій станції щоп'ятниці табло показує рейс до міста, якого немає на карті, і щоразу платформа виявляється порожньою. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "На районній раді під час засідання чиновник переплутав звіт із меню ресторану, але пункт про додаткові витрати прочитав без запинки. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "У кабінеті голови після обіду зникла папка з документами, її знайшли в холодильнику поруч із ковбасою та поясненням «надійне місце». Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "На ремонті дороги цього тижня урочисто відкрили ділянку, яку ще не почали асфальтувати, стрічку перерізали, бо чекати готовності вже набридло. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "У сільраді перед виборами обіцяють прозорий бюджет, але цифри настільки прозорі, що їх ніхто не може розгледіти. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "Біля службового гаража пізно ввечері чиновницький позашляховик застряг у калюжі, тепер калюжу хочуть внести до переліку стратегічних об'єктів. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "У бухгалтерії зранку знайшли три однакові рахунки, і кожен підписаний людиною, яка заперечує знайомство з принтером. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "На базарі у вихідний чиновник купував дешеві овочі й вимагав чек на кожну картоплину, продавчиня видала йому сертифікат на одну цибулину. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "Біля нового паркану після дощу табличка повідомляє про завершений ремонт, а за парканом досі стоїть стара дірка. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "У кабінеті начальника під вечір телефон дзвонить сам собою, секретар каже, що то совість нагадує про себе, але начальник не бере слухавку. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "На громадських слуханнях у п'ятницю обговорювали новий ставок, і найбільше сперечалися, кому дістанеться лавка біля нього. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "Біля пошти після роботи листоноша приніс троянду не тій адресатці, тепер дві сусідки з'ясовують, кому саме присвячений запах. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "На весіллі після першого танцю наречений зник із тамадою, а повернувся з тортом і поясненням, що шукав запасний мікрофон. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "У перукарні зранку перукар знає, хто з ким зустрічається, але бере плату за стрижку, а не за мовчання. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "Біля магазину увечері сусід ховав жіночі чоботи в багажнику, дружині сказав, що це подарунок тещі, і тепер теща вимагає другу пару. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "На танцях у суботу один ловелас запросив на танець двох жінок одночасно, тепер він танцює по черзі й платить за обидві кави. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "У лазні після парилки переплутали рушники й капці, троє чоловіків пішли додому з чужими речами та новими підозрами. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "На подвір'ї сусідів перед світанком хтось тихо переліз через паркан із букетом, але собака впізнав його раніше, ніж кохана. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "На святі під час караоке чоловік заспівав дружині серенаду, а вона попросила виконати її тихіше, бо сусід уже записує на диктофон. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "Біля ставка пізно ввечері пара домовилася про таємне побачення, але обоє прийшли з вудками й удавали, що не знайомі. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "У сусідньому дворі в неділю чоловік сказав, що був на риболовлі всю ніч, дружина показала фото з танців, де він теж був, але без вудки. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "На березі перед світанком рибалка витягнув старий черевик із запискою всередині, записка просила повернути черевик власнику, але адреси не було. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "У лісі після обіду грибник знайшов кошик, повний ґудзиків, він забрав лише один, бо решта, мабуть, ще комусь потрібні. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "Біля старого сараю під вечір металошукач знайшов латунний жетон, Кривий оцінив його дорого, але не зміг пояснити, від чого той. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "На рибальському місці уранці хтось залишив повне відро прикормки, Микита не торкнувся — каже, безкоштовна прикормка завжди має історію. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "У покинутій хаті після дощу знайшли валізу з чужими фотографіями, на кожній той самий дуб, але люди на задньому плані стають ближче. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "Біля лісової дороги вночі лежала свіжа підкова, кінь сусіда заявив, що це його стара власність і попросив повернути. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "На галявині після грози знайшли скляну банку із зерном і ключем, на кришці написано: «відчинити, коли згадаєш». Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "Біля човнової станції на світанку знайшли весло з вирізаними ініціалами, власник відгукнувся, але попросив не питати, чому ініціали чужі. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "У старій майстерні після зміни лежав кресленик невідомого приладу, на останньому аркуші хтось написав: «не показувати Кривому». Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "На грибній стежці після обіду собака привів господаря до чужого кошика, господар повернув кошик, але гриби пес залишив собі. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "У селі перед святом сусід купив новий холодильник і сховав у ньому заначку, тепер дружина перевіряє температуру, а не його кишені. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "На базарі зранку продавець пропонував повітря з лісу в банках, покупці торгувалися за свіжість і просили відкрити для проби. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "Біля клубу після концерту тамада переплутав імена всіх гостей, але кожен отримав привітання й ніхто не захотів виправляти. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Кривий", text: "У гаражах пізно ввечері майстер шукав викрутку, яка була в нього за вухом, знайшов три інші речі й нову причину не ремонтувати трактор. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Сторож Петро", text: "На вулиці після дощу зникла табличка з назвою провулка, листоноша тепер знаходить адреси за прізвиськами мешканців. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Рибалка Микита", text: "У магазині перед закриттям зникли всі батарейки, пульт від телевізора знову працює, але ніхто не визнає, що забрав останню. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Баба Одарка", text: "На подвір'ї опівночі півень закукурікав рівно о дванадцятій, Сторож Петро каже, що той просто працює нічну зміну. Баба Одарка каже, що так починаються найкращі історії." },
  { speaker: "Колишній водій", text: "Біля складу зранку знайшли коробку з написом «дуже цінне», усередині лежала інструкція, як не вірити написам на коробках. Семен радить не поспішати з висновками, але сам уже пішов перевіряти." },
  { speaker: "Семен", text: "У маршрутці під вечір пасажир передав водієві банку огірків замість грошей, водій прийняв, бо курс на базарі був вигідний. Місцеві вже сперечаються, чи це знак, чи чиясь витівка." },
  { speaker: "Тітка Галя", text: "На площі у вихідний лавки щоночі переставляють місцями, ніхто не бачив винного, але всі мають точну версію. Кривий почув про це й одразу запропонував купити мовчання." },
  { speaker: "Дід Панас", text: "Дід Панас каже, що біля Чорного болота є суха стежка, яка з'являється лише після трьох днів дощу. Сам він її не бачив, але вже продав маршрут двом туристам." },
  { speaker: "Кривий", text: "На Чорному озері знайшли буй із номером, якого немає в реєстрі. Микита хоче його забрати, але боїться, що буй теж має власника." },
  { speaker: "Сторож Петро", text: "На Зниклому Хуторі в комині хтось залишив свіжий попіл. Хата без даху, тому тепер усі сперечаються, хто там топив небо." },
  { speaker: "Рибалка Микита", text: "Старий Дуб нібито шелестить навіть без вітру. Один хлопець записав звук, а на записі чути, як хтось просить повернути лопату." },
  { speaker: "Баба Одарка", text: "Біля Забутої Каплиці з'явилася нова стежка. Вона веде до лавки, на якій хтось щодня залишає теплий хліб." },
  { speaker: "Колишній водій", text: "На Осницьку рибалка витягнув бляшану коробку з чужим прізвищем. Усередині була тільки суха наживка й записка «не сьогодні»." },
  { speaker: "Семен", text: "У бункері хтось перемкнув усі годинники на одну хвилину вперед. Сторож Петро каже, що це єдина модернізація, яку тут бачили." },
  { speaker: "Тітка Галя", text: "На старій переправі знайшли мокрий слід босої ноги посеред сухого пилу. Дід Панас радить не міряти його своєю ногою." },
  { speaker: "Дід Панас", text: "У Помаранчевому лісі дерева позначені маленькими зарубками. Кривий каже, що то карта, але не уточнює, чого саме — дерев чи боргів." },
  { speaker: "Кривий", text: "На покинутій станції в касі лежить квиток без дати. Продавчиня давно не працює, але решту на ньому хтось залишив точно." },
  { speaker: "Сторож Петро", text: "Чиновник пообіцяв поставити лавку біля кожної калюжі. Тепер у селі сперечаються, чи калюжа має бути зареєстрована як громадське місце." },
  { speaker: "Рибалка Микита", text: "У кабінеті начальника знайшли два однакові дипломи. Обидва справжні, але жоден не пояснює, як він став начальником." },
  { speaker: "Баба Одарка", text: "На нараді вирішили створити комісію з пошуку зниклої комісії. Тітка Галя каже, що це перший випадок самовідновлення бюрократії." },
  { speaker: "Колишній водій", text: "Місцевий депутат купив новий принтер, щоб друкувати звіти про економію паперу. Звіти вийшли на сорока сторінках." },
  { speaker: "Семен", text: "У сільраді з'явилася скринька для скарг. Її поставили в кабінеті того, на кого найчастіше скаржаться." },
  { speaker: "Тітка Галя", text: "Начальник сказав, що ремонт дороги завершено на дев'яносто відсотків. Десять відсотків — це сама дорога, пояснив майстер." },
  { speaker: "Дід Панас", text: "На святі чиновник роздавав магнітики зі своїм портретом. Тепер холодильники в селі вперше мають більше голосів, ніж виборці." },
  { speaker: "Кривий", text: "Бухгалтер попросила підписати акт виконаних робіт. Роботи ще не було, але акт уже мав гарний настрій." },
  { speaker: "Сторож Петро", text: "Секретарка каже, що начальник зник на обід. Кухар відповів, що бачив його ще до сніданку й відтоді не відпускав борщ." },
  { speaker: "Рибалка Микита", text: "На відкритті нового об'єкта стрічку перерізали двічі: перший раз не було фотографа, другий — самого об'єкта." },
  { speaker: "Баба Одарка", text: "У сусіда телефон підписаний «робота», а дзвонить тільки вночі. Дружина каже, що робота в нього дуже романтична." },
  { speaker: "Колишній водій", text: "Тітка Галя бачила, як двоє закоханих зустрілися біля магазину й обоє сказали, що просто вигулюють пакети." },
  { speaker: "Семен", text: "Один чоловік купив дружині троянди, а коханці — праску. Тепер обидві думають, що він став господарським." },
  { speaker: "Тітка Галя", text: "На танцях жінка запросила чоловіка на повільний танець. Він відмовився, бо вдома вже пообіцяв повільно помити посуд." },
  { speaker: "Дід Панас", text: "Сусідка знайшла в кишені чоловіка чужу сережку. Він сказав, що це деталь від металошукача, і тепер шукає другу." },
  { speaker: "Кривий", text: "На весіллі свідок загубив штани. Наречений сказав, що це добра прикмета: тепер у родині є спільна таємниця." },
  { speaker: "Сторож Петро", text: "Один ловелас написав «сумую» трьом жінкам. Усі відповіли одночасно й домовилися зустрітися без нього." },
  { speaker: "Рибалка Микита", text: "Баба Одарка каже, що в селі найкращий детектор брехні — сусідський пес. Він гавкає тільки на тих, хто прийшов не до того двору." },
  { speaker: "Баба Одарка", text: "Чоловік сказав, що затримався через поломку велосипеда. Дружина спитала, чому від нього пахне рестораном і чужими парфумами." },
  { speaker: "Колишній водій", text: "На подвір'ї хтось залишив записку «ти була неймовірна». Господиня повісила її на холодильник, щоб чоловік нарешті почав хвалити вечерю." },
  { speaker: "Семен", text: "Рибалка Микита витягнув старий замок із води. Кривий запропонував ключ, але не сказав, звідки знає, що той підходить." },
  { speaker: "Тітка Галя", text: "У грибника з кошика випала карта лісу. На ній позначено кожен пеньок, крім того, на якому він сидів." },
  { speaker: "Дід Панас", text: "На березі знайшли котушку без ручки. Микита сказав, що це снасть для терплячих, а Кривий — для тих, хто любить ремонтувати." },
  { speaker: "Кривий", text: "Металошукач запищав біля старої лавки. Під нею знайшли десяток монет і записку «за оренду місця»." },
  { speaker: "Сторож Петро", text: "Один шукач знайшов годинник, що зупинився рівно на його часі народження. Тепер він носить його тільки на свята." },
  { speaker: "Рибалка Микита", text: "У покинутій хаті виявили комору з порожніми банками. На кожній написано назву того, хто колись обіцяв повернутися." },
  { speaker: "Баба Одарка", text: "На лісовій стежці лежав компас, який показував на найближчу корчму. Дід Панас назвав це найкориснішим приладом у Поліссі." },
  { speaker: "Колишній водій", text: "Сторож Петро знайшов у бункері свіжий чай і дві чашки. Він не став питати, хто був другим гостем." },
  { speaker: "Семен", text: "На старому посту хтось залишив карту з одним великим хрестом. Підпис: «Тут я нарешті виспався»." },
  { speaker: "Тітка Галя", text: "У лісі хтось поставив табличку «обережно, слизько» посеред сухої галявини. Після цього послизнулися троє, бо читали на ходу." },
  { speaker: "Дід Панас", text: "Кривий купив старий сейф без дверцят. Каже, так легше довіряти людям — усі бачать, що всередині нічого немає." },
  { speaker: "Кривий", text: "На базарі продавали окуляри для пошуку скарбів. Вони нічого не збільшують, зате власник бачить ціну й одразу тверезіє." },
  { speaker: "Сторож Петро", text: "У селі з'явився майстер, який ремонтує все. Першим замовленням стала його власна репутація, але запчастин не знайшлося." },
  { speaker: "Рибалка Микита", text: "Дід Панас каже, що в молодості знав усі лісові стежки. Тепер знає лише ті, де є лавка й мобільний зв'язок." },
  { speaker: "Баба Одарка", text: "Семен чув, що в старому сараї живе привид. Виявилося, то сусід ховається від дружини, коли треба чистити картоплю." },
  { speaker: "Колишній водій", text: "На площі поставили новий годинник, який відстає на пів години. Місцеві кажуть, що це перший пристрій, який працює за графіком сільради." },
  { speaker: "Семен", text: "У маршрутці пасажир попросив зупинити біля лісу. Водій відповів, що це не автобус, а евакуація від родинних питань." },
  { speaker: "Тітка Галя", text: "Баба Одарка каже, що найцінніша знахідка — людина, яка повертає позичене. Кривий почув і тихо вийшов через задні двері." },
  { speaker: "Дід Панас", text: "На Чорному болоті знайшли гумовий чобіт із квітами всередині. Сторож Петро сказав, що навіть взуття тут намагається пустити коріння." },
  { speaker: "Кривий", text: "На старій переправі хтось прив'язав до поручня маленький дзвіночок. Тепер кожен перехід звучить так, ніби міст вітає гостей." }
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


export const MarketTrading: React.FC<Props> = ({ gameState, onSellFish, onSellWildlife, onSellLoot, onSellInventory, onSellAmberProduct, onSellAllMarketGoods, onBuyMarketLoot, onUpdateThiefDailyStock, onClose }) => {
  const [editor, setEditor] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Bubble[];
        if (Array.isArray(parsed) && parsed.every(b => ['buyer','seller','rumor'].includes(b.id) && [b.x,b.y,b.width,b.height].every(Number.isFinite))) {
          // Зберігаємо вже налаштовані дві старі хмаринки й додаємо нову для чуток.
          return ['buyer','seller','rumor'].map(id => parsed.find(b => b.id === id) ?? DEFAULT_BUBBLES.find(b => b.id === id)!) as Bubble[];
        }
      }
    } catch { /* use defaults */ }
    return DEFAULT_BUBBLES;
  });
  const [drag, setDrag] = useState<{ id: Bubble['id']; mode: 'move' | 'resize'; x: number; y: number; box: Bubble } | null>(null);
  const [step, setStep] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<{ kind: 'fish' | 'wildlife' | 'loot' | 'inventory' | 'amberProduct'; uid: string; name: string; price: number; itemKind?: string; quantity?: number; category?: string } | null>(null);
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [offer, setOffer] = useState(0);
  const [status, setStatus] = useState('');
  const [showGoods, setShowGoods] = useState(false);
  const [goodsCategory, setGoodsCategory] = useState('');
  const [bulkConfirmCategory, setBulkConfirmCategory] = useState<string | null>(null);
  const [storyNode, setStoryNode] = useState<string | null>(null);
  const [activeRumor, setActiveRumor] = useState<Rumor | null>(() => DAILY_RUMORS[Math.floor(Math.random() * DAILY_RUMORS.length)]);
  const [showRumor, setShowRumor] = useState(false);
  const [lastPlayerLine, setLastPlayerLine] = useState('');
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
  // Старі збереження могли містити ID, яких уже немає в каталозі. Такі записи
  // не повинні створювати порожню вітрину злодія.
  const savedDailyStock = gameState.thiefDailyStockDate === todayKey
    ? (gameState.thiefDailyStock ?? []).filter(stock => RARE_OFFERS.some(item => item.itemId === stock.itemId))
    : [];
  const dailyStock = savedDailyStock.length === 2 ? savedDailyStock : createDailyStock(todayKey);
  const purchasedToday = gameState.thiefDailyStockDate === todayKey ? (gameState.thiefDailyPurchasedIds ?? []) : [];
  useEffect(() => {
    const stored = gameState.thiefDailyStock ?? [];
    const hasValidStock = gameState.thiefDailyStockDate === todayKey &&
      stored.length === 2 &&
      stored.every(stock => RARE_OFFERS.some(item => item.itemId === stock.itemId));
    if (!hasValidStock) onUpdateThiefDailyStock(todayKey, createDailyStock(todayKey));
  }, [todayKey, gameState.thiefDailyStockDate, gameState.thiefDailyStock, onUpdateThiefDailyStock]);

  const goods = useMemo(() => {
    const fish = gameState.keepnet
      .filter(f => !f.isMutant && !FISH_MAP[f.speciesId]?.isMutant)
      .map(f => {
        const faunaKind = f.faunaKind ?? FISH_MAP[f.speciesId]?.faunaKind ?? 'fish';
        return {
          kind: faunaKind === 'fish' ? 'fish' as const : 'wildlife' as const, uid: f.uid, name: FISH_MAP[f.speciesId]?.name ?? f.speciesId,
          detail: `${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см`, price: Math.max(1, Math.round(f.value)),
          category: faunaKind === 'fish' ? 'Риба' : 'Раки та живність', quantity: 1,
        };
      });
    const loot = gameState.foundLoot.filter(entry => !!LOOT_MAP[entry.itemId] && !isBlockedMarketLoot(entry.itemId)).map(entry => {
      const def = LOOT_MAP[entry.itemId]!;
      const category = def.category === 'artifact' ? 'Артефакти'
        : def.category === 'consumable' ? 'Витратні предмети' : 'Знахідки';
      return {
        kind: 'loot' as const, uid: entry.uid, name: def.name,
        detail: def.marketGroup ? `Знахідка · ${def.marketGroup}` : 'Знахідка',
        price: Math.max(1, Math.round(entry.value)), category, quantity: 1,
      };
    });
    const stock = (
      kind: string, category: string,
      entries: { id: string; name: string; pricePerPack: number; packSize: number }[],
      counts: Record<string, number>,
    ) => entries.filter(item => (counts[item.id] ?? 0) > 0 && !isBlockedMarketLoot(item.id)).map(item => ({
      kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name,
      detail: `У наявності: ${counts[item.id]} шт.`,
      price: Math.max(1, Math.round((item.pricePerPack / Math.max(1, item.packSize)) * 0.5)),
      category, quantity: counts[item.id],
    }));
    const owned = (
      kind: string, entries: { id: string; name: string; price: number }[],
      ids: string[], equipped: string[],
    ) => entries.filter(item => ids.includes(item.id) && !equipped.includes(item.id)).map(item => ({
      kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name,
      detail: 'Спорядження · не встановлено', price: Math.max(1, Math.round(item.price * 0.5)),
      category: kind === 'gear' && ['gear_metal_detector', 'gear_magnet_fishing'].includes(item.id)
        ? 'Металошукач і магніт'
        : kind === 'gear' ? 'Інше спорядження' : 'Рибальське спорядження',
      quantity: 1,
    }));
    const consumables = Object.entries(gameState.consumableInventory)
      .filter(([id, qty]) => qty > 0 && !isBlockedMarketLoot(id))
      .flatMap(([id, qty]) => {
        const def = LOOT_MAP[id];
        if (!def || def.category !== 'consumable') return [];
        return [{
          kind: 'inventory' as const, uid: id, itemKind: 'consumable', name: def.name,
          detail: `У наявності: ${qty} шт.`, price: Math.max(1, Math.round(def.sellValue)),
          category: 'Витратні предмети', quantity: qty,
        }];
      });
    const amberProducts = (gameState.amberProducts ?? []).map(product => ({
      kind: 'amberProduct' as const,
      uid: product.uid,
      name: product.name,
      itemKind: 'amberProduct',
      detail: `${product.category} · ${product.weightG.toFixed(2)} г · ${AMBER_FRACTION_LABELS[product.fraction]}`,
      price: Math.max(1, Math.round(product.marketValueUah)),
      category: 'Бурштинові вироби',
      quantity: 1,
    }));
    const stockItems = [
      ...stock('bait', 'Наживки', BAITS, gameState.baitInventory),
      ...stock('flavoring', 'Ароматизатори', FLAVORINGS, gameState.flavoringInventory),
      ...stock('groundbait', 'Прикормки', GROUNDBAITS, gameState.groundbaitInventory),
      ...consumables,
    ];
    const gear = [
      ...owned('rod', RODS.filter((item) => ['rod_bamboo', 'rod_spin'].includes(item.id)), gameState.ownedRodIds, [gameState.equippedRodId]),
      ...owned('reel', REELS.filter((item) => ['reel_simple', 'reel_spinning', 'reel_heavy'].includes(item.id)), gameState.ownedReelIds, [gameState.equippedReelId]),
      ...owned('line', LINES.filter((item) => ['line_mono_4', 'line_medium', 'line_kevlar_40'].includes(item.id)), gameState.ownedLineIds, [gameState.equippedLineId]),
      ...owned('float', FLOATS.filter((item) => ['float_wood', 'float_night_glow'].includes(item.id)), gameState.ownedFloatIds, [gameState.equippedFloatId]),
      ...owned('feeder', FEEDERS.filter((item) => item.id === 'feeder_spring'), gameState.ownedFeederIds, [gameState.equippedFeederId]),
      ...owned('gear', GEAR_ITEMS, gameState.ownedGearIds, gameState.equippedGearIds),
    ];
    return [...fish, ...loot, ...amberProducts, ...stockItems, ...gear];
  }, [gameState]);
  const goodsCount = goods.reduce((sum, item) => sum + (item.quantity ?? 1), 0);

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

  const startDialogue = () => { setMenuOpen(true); setStep(1); setStatus(''); setSelected(null); setShowGoods(false); setShowRumor(false); setShowRareOffers(false); setStoryNode(null); setLastPlayerLine(''); };
  const rollRumor = () => { setMenuOpen(true); setActiveRumor(DAILY_RUMORS[Math.floor(Math.random() * DAILY_RUMORS.length)]); setShowRumor(true); setStoryNode(null); setShowGoods(false); setShowRareOffers(false); setStatus(''); setLastPlayerLine(''); setStep(0); };
  const advanceStory = (next: string, reply?: string) => { if (reply) setLastPlayerLine(reply); if (next === 'back') { setShowRumor(false); setStoryNode(null); setStep(0); return; } if (next === 'rare-offers') { setShowRareOffers(true); setStoryNode(null); return; } setStoryNode(next); setShowGoods(false); setSelected(null); };
  const chooseGoods = () => { setMenuOpen(true); setShowRumor(false); setGoodsCategory(''); setBulkConfirmCategory(null); setLastPlayerLine('Оберіть категорію або продайте весь дозволений товар одразу.'); setShowGoods(true); setShowRareOffers(false); setStatus(''); setStep(2); };
  const chooseItem = (item: typeof goods[number]) => {
    const initialOffer = Math.max(1, Math.round(item.price * 0.85));
    setSelected(item); setSaleQuantity(1); setOffer(initialOffer);
    setLastPlayerLine(`За «${item.name}» хочу ₴ ${initialOffer}.`);
    setStep(3); setShowGoods(false); setStatus('');
  };
  const accept = () => {
    if (!selected || offer <= 0 || offer > selected.price * saleQuantity * 1.5) return;
    if (selected.kind === 'fish') onSellFish(selected.uid, offer);
    else if (selected.kind === 'wildlife') {
      if (!onSellWildlife(selected.uid, offer)) { setStatus('Цю живність уже продано або її немає в садку.'); setSelected(null); setStep(2); setShowGoods(true); return; }
    }
    else if (selected.kind === 'loot') onSellLoot(selected.uid, offer);
    else if (selected.kind === 'amberProduct') {
      if (!onSellAmberProduct(selected.uid, offer)) { setStatus('Цей бурштиновий виріб уже продано або його немає в рюкзаку.'); setSelected(null); setStep(2); setShowGoods(true); return; }
    }
    else if (!onSellInventory(selected.itemKind ?? '', selected.uid, offer, saleQuantity)) { setStatus('Цей товар уже відсутній або його не можна продати.'); setSelected(null); setStep(2); setShowGoods(true); return; }
    setStatus(`Домовилися! «${selected.name}» продано за ₴ ${offer}.`);
    setLastPlayerLine(`Домовилися. «${selected.name}» за ₴ ${offer}.`); setSelected(null); setSaleQuantity(1); setStep(4);
  };

  const buyerLine = storyNode && MARKET_STORIES[storyNode] ? MARKET_STORIES[storyNode].text : step === 0 ? 'Добридень! Що сьогодні маєте на продаж?' :
    step === 1 ? 'Покажіть, що привезли. Може, щось цікаве знайду.' :
    step === 2 ? 'О, непоганий товар. Скільки хочете?' :
    step === 3 ? `За «${selected?.name ?? 'товар'}» дам ₴ ${offer}. Зійдемося?` :
    'Гарна угода. Заходьте ще!';
  const sellerLine = lastPlayerLine || (step === 0 ? 'Підходьте, добрий товар із Полісся!' :
    step === 1 ? 'Є свіжий улов і різні знахідки. Дивіться.' :
    step === 2 ? 'Оберіть товар у списку.' :
    step === 3 ? 'Можемо трохи поторгуватися.' :
    status || 'Дякую за покупку!');
  const buyerSpeaker = storyNode && MARKET_STORIES[storyNode] ? MARKET_STORIES[storyNode].speaker : 'Кривий · ЗЛОДІЙ';

  return (
    <section className="market-trading-screen absolute inset-0 z-30 overflow-hidden" aria-label="Торгівля на ринку">
      {/* No full-screen dark overlay: keep the market photograph at its original brightness. */}
      <div className="absolute right-3 top-[max(62px,env(safe-area-inset-top))] z-40 flex gap-2">
        <button type="button" onClick={() => { setEditor(v => !v); setDrag(null); }} className="rounded-xl border border-amber-200/35 bg-[#171108]/90 px-3 py-2 text-[10px] font-black text-amber-100 shadow-lg">{editor ? 'Завершити налаштування' : 'Налаштувати хмаринки'}</button>
        
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none" onPointerMove={pointerMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {bubbles.filter(b => menuOpen && (b.id === 'buyer' ? (step !== 0 || showGoods || Boolean(selected) || Boolean(storyNode) || showRareOffers || showRumor) : b.id === 'rumor' ? showRumor : (step !== 0 || showGoods || Boolean(selected) || Boolean(storyNode) || showRareOffers))).map(b => {
          const isRumor = b.id === 'rumor';
          const bubbleSpeaker = isRumor ? (activeRumor ? `${activeRumor.speaker} · ЧУТКИ` : 'ВІКНО ЧУТОК') : b.id === 'buyer' ? buyerSpeaker : 'Ви · гравець';
          const bubbleText = isRumor ? (activeRumor?.text ?? 'Тут з’являтимуться чутки, місцеві історії та підказки.') : b.id === 'buyer' ? buyerLine : sellerLine;
          return <article key={b.id} style={{ left: b.id === 'buyer' && !editor ? '4%' : b.x+'%', top: b.id === 'buyer' && !editor ? '12%' : b.y+'%', width: (b.id === 'buyer' ? (editor ? Math.max(b.width, 52) : 48) : b.width)+'%', minHeight: (b.id === 'buyer' ? (editor ? Math.max(b.height, 19) : 17) : b.height)+'%' }} className={`pointer-events-auto absolute overflow-hidden rounded-[7px] border-[3px] p-[3px] shadow-[0_16px_44px_rgba(0,0,0,.88)] ${isRumor ? 'border-[#75420d] bg-[linear-gradient(145deg,#f5c85b,#d99a32)] text-[#2b1a08] ring-2 ring-amber-200/70' : b.id === 'buyer' ? 'border-[#8c6a3c] bg-[linear-gradient(145deg,#3b3022,#100e0b_48%,#21190f)] text-[#f1e5ce] ring-1 ring-[#d8b77d]/50' : 'border-[#49351f] bg-[linear-gradient(145deg,#f3e2bd,#d8c096)] text-[#352719]'} ${b.id === 'buyer' ? 'rounded-sm' : 'rounded-br-[18px]'}`}>
            {b.id === 'buyer' ? (
              <div className="relative flex min-h-[112px] items-stretch gap-3 border border-[#b08a54]/55 bg-[linear-gradient(115deg,rgba(0,0,0,.32),rgba(32,24,14,.88))] p-2.5 sm:min-h-[132px]">
                <div className="absolute inset-[4px] border border-[#d3ad70]/15 pointer-events-none"/>
                <div className="relative w-[clamp(76px,23vw,112px)] shrink-0 self-stretch overflow-hidden border-2 border-[#a88755] bg-[#17120d] shadow-[0_4px_16px_rgba(0,0,0,.8)]">
                  <img src="https://images.pexels.com/photos/19828922/pexels-photo-19828922/free-photo-of-a-person-at-a-market-stall.jpeg?auto=compress&dpr=1&w=320" alt="Кривий — портрет персонажа" loading="eager" className="absolute inset-0 h-full w-full object-cover object-[50%_35%]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/10"/>
                </div>
                <div className="relative min-w-0 flex-1 py-1 pr-1">
                  <div className="flex items-center gap-2 border-b border-[#b18b55]/45 pb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-[.18em] text-[#e5bd72] drop-shadow">{bubbleSpeaker}</span>
                    {editor && <button onPointerDown={e => pointerStart(b.id,'move',e)} className="ml-auto flex items-center gap-1 text-[9px] font-bold text-[#d7bd91]"><Move className="h-3 w-3"/>Рухати</button>}
                  </div>
                  <div className="mt-2 flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#c59b5c] shadow-[0_0_8px_#c59b5c]"/>
                    <p className="text-[clamp(13px,3.5vw,17px)] font-semibold leading-[1.35] tracking-[.01em] text-[#f3eadb] drop-shadow-[0_2px_3px_rgba(0,0,0,.9)]">{bubbleText}</p>
                  </div>
                  <div className="absolute bottom-0 right-1 text-[8px] font-bold tracking-[.22em] text-[#8e7149]/75">ДИКЕ ПОЛІССЯ</div>
                </div>
                {editor && <button onPointerDown={e => pointerStart(b.id,'resize',e)} className="absolute bottom-1 right-1 flex h-7 w-7 touch-none items-center justify-center rounded border border-[#a98753] bg-[#17120d] text-[#e3c18a]"><Maximize2 className="h-4 w-4"/></button>}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2"><MessageCircle className={`h-3.5 w-3.5 ${isRumor ? 'text-[#74400c]' : 'text-[#805b2d]'}`}/><span className="text-[9px] font-black uppercase tracking-widest">{bubbleSpeaker}</span>{editor && <button onPointerDown={e => pointerStart(b.id,'move',e)} className={`ml-auto flex items-center gap-1 text-[9px] font-bold ${isRumor ? 'text-[#74400c]' : 'text-[#76552e]'}`}><Move className="h-3 w-3"/>Рухати</button>}</div>
                <p className="mt-1.5 text-[clamp(11px,2.7vw,15px)] font-bold leading-snug">{bubbleText}</p>
              </>
            )}
            {editor && b.id !== 'buyer' && <button onPointerDown={e => pointerStart(b.id,'resize',e)} className={`absolute bottom-1 right-1 flex h-7 w-7 touch-none items-center justify-center rounded ${isRumor ? 'bg-[#75420d]/15 text-[#56300b]' : 'bg-[#79552c]/15 text-[#694a27]'}`}><Maximize2 className="h-4 w-4"/></button>}
            {b.id !== 'buyer' && <span className={`absolute -bottom-[12px] right-5 h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] ${isRumor ? 'border-[#75420d] bg-[#e7ad42]' : 'border-[#49351f] bg-[#e4d0a8]'}`}/>}
          </article>;
        })}
      </div>

      {!menuOpen && <button type="button" onClick={() => setMenuOpen(true)} className="absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 rounded-md border-2 border-[#8c6a3c] bg-[linear-gradient(145deg,#3b3022,#100e0b_48%,#21190f)] px-5 py-2.5 text-[10px] font-black tracking-[.18em] text-[#f1e5ce] shadow-[0_8px_24px_rgba(0,0,0,.8),inset_0_1px_0_rgba(216,183,125,.25)]">ВЗАЄМОДІЯ · РИНОК</button>}
      {menuOpen && <div className="absolute inset-x-0 bottom-0 z-40 px-3 pb-[max(4px,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-h-[34dvh] w-full max-w-2xl overflow-y-auto rounded-[7px] border-[3px] border-[#8c6a3c] bg-[linear-gradient(145deg,rgba(59,48,34,.86),rgba(16,14,11,.84)_48%,rgba(33,25,15,.86))] p-3 text-[#f1e5ce] shadow-[0_-12px_32px_rgba(0,0,0,.62)] ring-1 ring-[#d8b77d]/50 backdrop-blur-[2px]">
          <div className="mb-2 flex items-center justify-between border-b border-[#b18b55]/45 pb-2"><span className="text-[10px] font-black uppercase tracking-[.18em] text-[#e5bd72]">Ринок · Дике Полісся</span><div className="flex items-center gap-3"><span className="flex items-center gap-1 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5"/>{gameState.credits} ₴</span><button type="button" onClick={() => setMenuOpen(false)} aria-label="Закрити меню ринку" className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#a98753]/70 bg-black/35 text-[#f1e5ce]"><X className="h-4 w-4"/></button></div></div>
          {editor ? <p className="rounded-lg bg-amber-300/10 p-2 text-[10px] text-amber-100">Перетягни хмаринку за «Рухати», зміни розмір за куток. Позиції збережуться на цьому пристрої.</p> :
            showRareOffers ? <div className="space-y-2"><p className="rounded-lg border border-amber-300/25 bg-amber-300/10 p-2 text-[10px] text-amber-100">Лише дві особливі пропозиції на сьогодні. Нові з’являться наступного реального календарного дня.</p>{dailyStock.length ? dailyStock.map((stock) => { const item = RARE_OFFERS.find(entry => entry.itemId === stock.itemId); if (!item) return null; const bought = purchasedToday.includes(stock.itemId); const regularPrice = item.price; return <article key={stock.itemId} className="rounded-xl border border-amber-200/20 bg-white/[.06] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs text-amber-100">{item.name}</b><div className="text-right"><s className="block text-[9px] text-white/40">₴ {regularPrice}</s><b className="shrink-0 text-xs text-amber-300">₴ {stock.price}</b></div></div><p className="my-2 text-[10px] leading-relaxed text-white/65">{item.description}</p><p className="mb-2 text-[9px] font-bold text-emerald-300">На 50% дешевше за звичайну ціну</p><button type="button" disabled={bought || gameState.credits < stock.price} onClick={() => { const boughtNow = onBuyMarketLoot(stock.itemId, stock.price); setStatus(boughtNow ? 'Придбано: ' + item.name + '.' : 'Не вдалося завершити покупку. Перевірте баланс і наявність пропозиції.'); setLastPlayerLine(boughtNow ? 'Забираю «' + item.name + '». Дякую.' : 'Ця пропозиція вже недоступна або не вистачає гривень.'); if (boughtNow) setStep(4); }} className="w-full rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">{bought ? 'Сьогодні вже продано' : gameState.credits < stock.price ? 'Не вистачає грошей' : `Купити за ₴ ${stock.price}`}</button></article>; }) : <p className="rounded-lg border border-red-300/25 bg-red-300/10 p-3 text-center text-xs text-red-100">Сьогоднішні пропозиції тимчасово відсутні. Зайди завтра або повернися до розмови.</p>}<div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => { setShowRareOffers(false); setShowGoods(false); setStoryNode(null); setSelected(null); setShowRumor(false); setStatus(''); setStep(0); setLastPlayerLine('Повертаюся до меню ринку.'); }} className="rounded-lg border border-amber-200/30 bg-amber-100/[.06] px-3 py-2.5 text-[10px] font-black text-amber-100">← Назад до меню ринку</button><button type="button" onClick={onClose} className="rounded-lg border border-white/20 bg-white/[.06] px-3 py-2.5 text-[10px] font-black text-white">Вийти з локації</button></div></div> :
            showRumor && activeRumor ? <div className="space-y-2"><p className="rounded-lg border border-amber-200/20 bg-amber-100/[.06] px-3 py-2 text-center text-[10px] text-amber-100">Слухаєш місцеві балачки. Кожне натискання — нова випадкова історія.</p><button type="button" onClick={rollRumor} className="w-full rounded-lg bg-amber-500 px-3 py-2.5 text-[11px] font-black text-black">ЩЕ ОДНУ ЧУТКУ</button><button type="button" onClick={() => { setShowRumor(false); setStep(0); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">До розмови</button></div> : storyNode && MARKET_STORIES[storyNode] ? <div className="space-y-2"><p className="px-1 text-[10px] font-bold text-amber-200">Оберіть свою відповідь — вона з’явиться у вашій хмаринці.</p><div className="grid grid-cols-1 gap-1.5">{MARKET_STORIES[storyNode].choices.map(choice => <button key={choice.label} type="button" onClick={() => advanceStory(choice.next, choice.label)} className="rounded-lg border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left text-[11px] font-semibold text-white hover:bg-amber-200/10">{choice.label}</button>)}</div></div> :
            showGoods ? <div className="space-y-2">
              {(() => {
                const categoryDefs = [
                  { id: 'Риба', label: 'Риба', matches: (item: typeof goods[number]) => item.kind === 'fish' && item.category === 'Риба', bulk: 'fish' as const },
                  { id: 'Бурштинові вироби', label: 'Готові бурштинові вироби', matches: (item: typeof goods[number]) => item.kind === 'amberProduct' },
                  { id: 'Предмети', label: 'Предмети та знахідки металошукачем', matches: (item: typeof goods[number]) => item.kind === 'loot' },
                  { id: 'Раки та живність', label: 'Раки та живність', matches: (item: typeof goods[number]) => item.category === 'Раки та живність' },
                  { id: 'Знахідки', label: 'Інші знахідки', matches: (item: typeof goods[number]) => item.category === 'Знахідки' || item.category === 'Артефакти' },
                  { id: 'Наживки', label: 'Наживки', matches: (item: typeof goods[number]) => item.category === 'Наживки' },
                  { id: 'Ароматизатори', label: 'Ароматизатори', matches: (item: typeof goods[number]) => item.category === 'Ароматизатори' },
                  { id: 'Прикормки', label: 'Прикормки', matches: (item: typeof goods[number]) => item.category === 'Прикормки' },
                  { id: 'Витратні предмети', label: 'Витратні предмети', matches: (item: typeof goods[number]) => item.category === 'Витратні предмети' },
                  { id: 'Рибальське спорядження', label: 'Рибальське спорядження', matches: (item: typeof goods[number]) => item.category === 'Рибальське спорядження' },
                  { id: 'Металошукач і магніт', label: 'Металошукач і магніт', matches: (item: typeof goods[number]) => item.category === 'Металошукач і магніт' },
                  { id: 'Інше спорядження', label: 'Інше спорядження', matches: (item: typeof goods[number]) => item.category === 'Інше спорядження' },
                ];
                const countFor = (group: typeof categoryDefs[number]) => goods.filter(group.matches).reduce((sum, item) => sum + (item.quantity ?? 1), 0);
                const selectedGroup = categoryDefs.find(group => group.id === goodsCategory);
                const visibleGoods = selectedGroup ? goods.filter(selectedGroup.matches) : [];
                const bulkKind = goodsCategory === 'Риба' ? 'fish' : goodsCategory === 'Предмети' ? 'loot' : null;
                const bulkItems = bulkKind ? visibleGoods : [];
                const bulkTotal = bulkItems.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0);
                // Бурштинові вироби залишаються окремою категорією та не входять у загальний продаж.
                const allSellableGoods = goods.filter(item => item.kind !== 'amberProduct');
                const allSellableCount = allSellableGoods.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
                const allSellableTotal = allSellableGoods.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0);
                return !goodsCategory ? <>
                  <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">Оберіть категорію</p>
                  {allSellableCount > 0 && <div className="rounded-xl border border-emerald-300/30 bg-emerald-300/[.08] p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2 text-[10px]"><span className="font-bold text-emerald-100">Увесь дозволений товар · {allSellableCount} од.</span><b className="text-emerald-200">₴ {allSellableTotal.toLocaleString('uk-UA')}</b></div>
                    {bulkConfirmCategory === '__all__' ? <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => { const ok = onSellAllMarketGoods('all'); setBulkConfirmCategory(null); setStatus(ok ? 'Увесь дозволений товар продано.' : 'Не вдалося продати: товарів більше немає.'); setGoodsCategory(''); }} className="rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black">Підтвердити продаж усього</button>
                      <button type="button" onClick={() => setBulkConfirmCategory(null)} className="rounded-lg border border-white/20 px-3 py-2 text-[10px] font-bold">Скасувати</button>
                    </div> : <button type="button" onClick={() => setBulkConfirmCategory('__all__')} className="w-full rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black">Продати все · ₴ {allSellableTotal.toLocaleString('uk-UA')}</button>}
                  </div>}
                  <div className="flex max-h-[22dvh] flex-col gap-1.5 overflow-y-auto">
                    {categoryDefs.filter(group => countFor(group) > 0).map(group => (
                      <button key={group.id} type="button" onClick={() => { setGoodsCategory(group.id); setBulkConfirmCategory(null); }} className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100/20 bg-white/[.06] px-3 py-3 text-left hover:bg-amber-200/10">
                        <span className="min-w-0 text-xs font-black text-amber-50">{group.label}</span>
                        <span className="shrink-0 rounded-lg bg-amber-400/15 px-2.5 py-1 text-[10px] font-black text-amber-200">{countFor(group)}</span>
                      </button>
                    ))}
                    {!goods.length && <p className="p-3 text-center text-xs text-white/60">Поки що немає товарів для продажу. Мутанти, карти, золоті монети й бурштин не приймаються.</p>}
                  </div>
                  <button type="button" onClick={() => { setShowGoods(false); setGoodsCategory(''); setSelected(null); setShowRumor(false); setStoryNode(null); setShowRareOffers(false); setStatus(''); setStep(0); }} className="w-full rounded-lg border border-amber-200/30 bg-amber-100/[.06] px-3 py-2.5 text-[10px] font-black text-amber-100">← Назад до меню торгівлі</button>
                </> : <>
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-xs text-amber-100">{selectedGroup?.label ?? goodsCategory}</b>
                    <button type="button" onClick={() => { setGoodsCategory(''); setBulkConfirmCategory(null); }} className="rounded-lg border border-white/20 px-3 py-1.5 text-[10px] font-bold text-white">← Категорії</button>
                  </div>
                  {bulkKind && bulkItems.length > 0 && <div className="rounded-xl border border-emerald-300/25 bg-emerald-300/[.07] p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2 text-[10px]"><span className="font-bold text-emerald-100">Оптова здача · {bulkItems.length} од.</span><b className="text-emerald-200">₴ {bulkTotal}</b></div>
                    {bulkConfirmCategory === goodsCategory ? <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => { const ok = onSellAllMarketGoods(bulkKind); setBulkConfirmCategory(null); setStatus(ok ? 'Усю категорію продано оптом.' : 'Не вдалося продати: товарів більше немає.'); }} className="rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black">Підтвердити продаж</button>
                      <button type="button" onClick={() => setBulkConfirmCategory(null)} className="rounded-lg border border-white/20 px-3 py-2 text-[10px] font-bold">Скасувати</button>
                    </div> : <button type="button" onClick={() => setBulkConfirmCategory(goodsCategory)} className="w-full rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black">Продати все оптом</button>}
                  </div>}
                  <div className="max-h-[22dvh] space-y-1.5 overflow-y-auto">
                    {visibleGoods.length ? visibleGoods.map(item => <button key={item.kind + ':' + item.uid} type="button" onClick={() => chooseItem(item)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left hover:bg-amber-200/10"><span className="min-w-0"><b className="block truncate text-xs">{item.name}</b><small className="text-[10px] text-white/55">{item.detail}</small></span><b className="shrink-0 text-xs text-amber-200">₴ {item.price}{item.kind === 'inventory' ? '/шт.' : ''}</b></button>) : <p className="p-3 text-center text-xs text-white/60">У цій категорії зараз немає товарів.</p>}
                  </div>
                  <button type="button" onClick={() => { setGoodsCategory(''); setBulkConfirmCategory(null); }} className="w-full rounded-lg border border-amber-200/30 bg-amber-100/[.06] px-3 py-2.5 text-[10px] font-black text-amber-100">← Назад до категорій</button>
                </>;
              })()}
            </div> :
            selected ? <div className="space-y-2"><p className="text-xs">Торг за <b>{selected.name}</b>. Базова ціна: ₴ {selected.price} за одиницю.</p>{selected.kind === 'inventory' && (selected.quantity ?? 1) > 1 && <div className="flex items-center justify-between gap-3"><label className="text-[10px] text-white/60" htmlFor="market-quantity">Кількість (до {selected.quantity})</label><input id="market-quantity" type="number" min="1" max={selected.quantity} value={saleQuantity} onChange={e => { const next = clamp(Math.floor(Number(e.target.value) || 1), 1, selected.quantity ?? 1); setSaleQuantity(next); setOffer(Math.max(1, Math.round(selected.price * next * 0.85))); }} className="w-24 rounded-lg border border-amber-100/25 bg-black/40 px-3 py-2 text-sm font-bold text-amber-100"/></div>}<p className="text-[10px] text-amber-200/70">Оцінка за вибрану кількість: ₴ {selected.price * saleQuantity}</p><div className="flex items-center gap-2"><label className="text-[10px] text-white/60" htmlFor="market-offer">Ваша ціна за все</label><input id="market-offer" type="number" min="1" max={Math.round(selected.price*saleQuantity*1.5)} value={offer} onChange={e => setOffer(Number(e.target.value))} className="min-w-0 flex-1 rounded-lg border border-amber-100/25 bg-black/40 px-3 py-2 text-sm font-bold text-amber-100"/></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setOffer(selected.price * saleQuantity)} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-bold">Повна оцінка</button><button type="button" onClick={accept} disabled={offer < 1 || offer > selected.price*saleQuantity*1.5} className="rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">Погодитися · ₴ {offer}</button></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => { setSelected(null); setStep(2); setShowGoods(true); }} className="rounded-lg border border-white/15 px-3 py-2 text-[10px]">До списку товарів</button><button type="button" onClick={() => { setSelected(null); setShowGoods(false); setGoodsCategory(''); setShowRumor(false); setStoryNode(null); setShowRareOffers(false); setStatus(''); setStep(0); }} className="rounded-lg border border-amber-200/30 bg-amber-100/[.06] px-3 py-2 text-[10px] font-black text-amber-100">← До категорій</button></div></div> :
            <div className="grid grid-cols-2 gap-2">{step === 0 ? <><button type="button" onClick={rollRumor} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-black tracking-widest text-amber-50">ЧУТКИ</button><button type="button" onClick={startDialogue} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-bold text-amber-50">Поговорити зі злодієм</button><button type="button" onClick={() => { setShowRumor(false); setGoodsCategory(''); setShowGoods(true); setGoodsCategory(''); setBulkConfirmCategory(null); setStatus(''); setStep(2); setSelected(null); setStoryNode(null); setShowRareOffers(false); }} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Торгівля · продати товар ({goodsCount})</button><button type="button" onClick={() => { setShowRareOffers(true); setShowGoods(false); setStoryNode(null); setSelected(null); setStatus(''); setLastPlayerLine('Показуй, що сьогодні маєш краденого.'); setStep(1); }} className="rounded-xl border border-amber-300/50 bg-amber-300/15 px-3 py-3 text-xs font-black text-amber-100">Купити крадене ({dailyStock.length})</button></> : <><button type="button" onClick={chooseGoods} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goodsCount})</button><button type="button" onClick={() => { setStep(0); setStatus(''); setSelected(null); setShowGoods(false); setStoryNode(null); }} className="rounded-xl border border-white/15 px-3 py-3 text-xs font-bold">Завершити розмову</button></>}</div>}

        </div>
      </div>}
    </section>
  );
};
