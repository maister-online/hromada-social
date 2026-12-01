export function detectorPhotoSearch(itemId: string, itemName: string): { query: string; fallback: string[]; src?: string } {
  const scrapAsset = (file: string) => `${import.meta.env.BASE_URL}assets/scrap/${file}`;
  const directPhotos: Record<string, string> = {
    md_bearing: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ball_bearing.jpg',
    md_iron_weight: 'https://commons.wikimedia.org/wiki/Special:FilePath/Metal_Scale_Weight.jpg',
    md_bullet_belt: 'https://commons.wikimedia.org/wiki/Special:FilePath/U.S._M1910_Ammunition_Belt.jpg',
    md_milkfoil: 'https://commons.wikimedia.org/wiki/Special:FilePath/1940s_milk_bottle_cap_National_Savings.jpg',
    md_bullet_case: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cartridge32sw.JPG',
    md_pipe: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_pipe_(52363906206).jpg',
    md_hinge: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_hinge_of_weather_worn_barn_gate.jpg',
    md_rail_spike: 'https://commons.wikimedia.org/wiki/Special:FilePath/OLD_RAILROAD_SPIKES.jpg',
    loot_boot: 'https://commons.wikimedia.org/wiki/Special:FilePath/Neglected_boot.jpg',
    loot_fishing_net: 'https://commons.wikimedia.org/wiki/Special:FilePath/Derelict_Fishing_Nets_(32651155722).jpg',
    md_chain: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_chain.jpg',
    loot_bottle: 'https://commons.wikimedia.org/wiki/Special:FilePath/Old_Glass_Soft_Drink_Bottles.jpg',
    loot_tire: 'https://commons.wikimedia.org/wiki/Special:FilePath/Abandoned_tire.jpg',
    loot_pot: 'https://commons.wikimedia.org/wiki/Special:FilePath/Old_cooking_pot.jpg',
    loot_chain: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_chain.jpg',
    md_screw: 'https://commons.wikimedia.org/wiki/Special:FilePath/An_old_and_rusted_screw_(original).jpg',
    md_beercap: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bottle_cap_texture.jpg',
    md_can_tab: 'https://commons.wikimedia.org/wiki/Special:FilePath/A_steel_pull-off_bottle_cap.jpg',
    md_button: 'https://commons.wikimedia.org/wiki/Special:FilePath/Post-Medieval_Button_(FindID_849329).jpg',
    md_spoon: 'https://commons.wikimedia.org/wiki/Special:FilePath/Broken_aluminium_spoon.jpg',
    md_key: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_keys.jpg',
    md_can: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_can.jpg',
    loot_bicycle: 'https://commons.wikimedia.org/wiki/Special:FilePath/Old_bicycleML.jpg',
    loot_bucket: 'https://commons.wikimedia.org/wiki/Special:FilePath/A_metal_bucket.jpg',
    loot_horseshoe: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rust,_an_old_horseshoe.jpg',
    loot_tin_can: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rusty_can.jpg',
    md_horseshoe: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rust,_an_old_horseshoe.jpg',
    md_nail: 'https://upload.wikimedia.org/wikipedia/commons/0/0f/Rusted_Nails.jpeg',
    md_wire: scrapAsset('steel-cable.jpg'),
    mdx_junk_01: scrapAsset('bottle-caps.jpg'),
    mdx_junk_02: scrapAsset('steel-cable.jpg'),
    mdx_junk_03: scrapAsset('rusty-nails.jpg'),
    mdx_junk_04: scrapAsset('rusty-metal.jpg'),
    mdx_junk_05: scrapAsset('rusty-metal.jpg'),
    mdx_junk_06: scrapAsset('rusty-metal.jpg'),
    mdx_junk_07: scrapAsset('steel-cable.jpg'),
    mdx_junk_08: scrapAsset('steel-cable.jpg'),
    mdx_junk_09: scrapAsset('tin-can.jpg'),
    mdx_junk_10: scrapAsset('bottle-caps.jpg'),
    mdx_junk_11: scrapAsset('steel-cable.jpg'),
    mdx_junk_12: scrapAsset('rusty-metal.jpg'),
    mdx_junk_13: scrapAsset('steel-cable.jpg'),
    mdx_junk_14: scrapAsset('rusty-metal.jpg'),
    mdx_junk_15: scrapAsset('rusty-metal.jpg'),
  };
  const id = itemId.toLowerCase();
  const lower = itemName.trim().toLocaleLowerCase('uk-UA');
  const isCoin = /coin|poland|polish|ussr|ukraine|roman|catherine|imperial|kopeck|grosz|zlot|numis|денар|ауреус|копійк|гривенник|пфеніг|крейцер|грош|злот|монет|жетон/.test(id + ' ' + lower);
  // Для монет не запускаємо пошук схожих зображень: до появи перевіреного музейного
  // відповідника показуємо стан «Фото не знайдено», а не випадкову монету.
  if (isCoin) return { query: `museum-only:${itemId}`, fallback: [] };

  const name = itemName.trim();
  const context = isCoin
    ? 'historical numismatic coin'
    : /перст|каблуч|обручк|ланцюж|сереж|браслет|кулон|брош|хрест|бурштин|підвіс|jewel|ring|chain/.test(lower + ' ' + id)
      ? 'antique jewelry ring pendant necklace brooch'
      : /медал|нагород|значок|жетон|кокард|орел|емблем|medal|badge/.test(lower + ' ' + id)
        ? 'historical medal badge insignia'
        : /військов|армійськ|солдат|фляг|казанок|амуніц|бінокл|радіостанц|шолом|military/.test(lower + ' ' + id)
          ? 'military equipment relic'
          : /скрин|сейф|глечик|скарб|коробк|футляр|гаманець|chest|safe/.test(lower + ' ' + id)
            ? 'antique chest container'
            : /ложк|виделк|чайник|мис|круж|казан|посуд|ополон|свічник|самовар/.test(lower)
              ? 'antique metal kitchen utensil'
              : /ключ|молот|плоскогуб|зубил|напил|секатор|пилк|рубан|інструмент/.test(lower)
                ? 'old hand tool'
                : /артефакт|аномал|ізотоп|кристал/.test(lower + ' ' + id)
                  ? 'fictional anomaly artifact crystal'
                  : 'historical metal object';
  const idSearch: Array<[RegExp, string]> = [
    [/md_roman_(as|dupondius|sestertius|denarius|antoninianus|aureus)/, 'ancient Roman coin'],
    [/md_(poland|polish|poland_)/, 'historical Polish coin'],
    [/md_ussr|soviet/, 'Soviet Union coin'],
    [/md_(imperial|catherine)/, 'Russian Empire coin'],
    [/md_ukraine/, 'Ukrainian hryvnia coin'],
    [/mdx_coins_/, 'European antique coin'],
    [/mdx_jewelry|md_jewelry/, 'antique jewelry'],
    [/mdx_military|md_mil_/, 'historical military insignia equipment'],
    [/mdx_tools_/, 'antique hand tool'],
    [/mdx_crockery_/, 'antique metal kitchenware'],
    [/mdx_personal_/, 'antique personal accessory'],
    [/mdx_new_1[6-9][0-9]|mdx_new_200/, 'antique gold silver jewelry historical collectible'],
    [/mdx_new_12[1-9]|mdx_new_13[0-9]|mdx_new_14[0-9]|mdx_new_15[0-9]/, 'European historical coin token'],
    [/mdx_new_0[0-9][0-9]|mdx_new_1[0-1][0-9]/, 'antique metal relic collectible'],
    [/loot_/, 'historical recovered object'],
  ];
  const idHint = idSearch.find(([pattern]) => pattern.test(id))?.[1] ?? '';
  const wordMap: Array<[RegExp, string]> = [
    [/цвях|цвяхи/, 'rusty nail'], [/шуруп/, 'rusted screw'], [/пробк|ковпач/, 'bottle cap'],
    [/дрот|кабель/, 'metal wire cable'], [/ґудзик|гудзик/, 'antique button'],
    [/гільз/, 'cartridge case'], [/ложк/, 'spoon'], [/ключ/, 'old key'],
    [/банка|бляшан/, 'tin can'], [/труб/, 'metal pipe'], [/підков/, 'horseshoe'],
    [/пряжк/, 'belt buckle'], [/значок|кокард/, 'military badge insignia'],
    [/монет/, 'coin'], [/грош/, 'groschen coin'], [/злот/, 'Polish zloty coin'],
    [/копійк/, 'kopeck coin'], [/денар/, 'Roman denarius coin'], [/ауреус/, 'Roman aureus coin'],
    [/перстень|каблуч|обручк/, 'ring'], [/ланцюж/, 'chain necklace'], [/сережк/, 'earring'],
    [/браслет/, 'bracelet'], [/кулон|підвіск/, 'pendant'], [/брош/, 'brooch'],
    [/хрест/, 'cross pendant'], [/бурштин/, 'amber gemstone'], [/медал/, 'medal'],
    [/компас/, 'brass field compass'], [/годинник/, 'antique pocket watch'],
    [/свічник/, 'brass candlestick'], [/самовар/, 'antique samovar'], [/чайник/, 'metal kettle'],
    [/виделк/, 'fork'], [/казанок/, 'military mess tin'], [/фляг/, 'military canteen'],
    [/бінокл/, 'field binoculars'], [/радіостанц/, 'military field radio'],
    [/сейф/, 'small antique safe'], [/скрин/, 'antique chest'], [/гаманець/, 'leather wallet'],
    [/черевик/, 'old leather boot'], [/сітка/, 'abandoned fishing net'], [/велосипед/, 'old bicycle'],
    [/пляшк/, 'old glass bottle'], [/шина/, 'abandoned tire'], [/каструл/, 'enamel cooking pot'],
    [/відро/, 'metal bucket'], [/ніж/, 'folding knife'], [/телефон/, 'old mobile phone'],
    [/документ|карт/, 'historical document map'], [/кристал|сльоза|артефакт/, 'fictional glowing crystal artifact'],
  ];
  const translated = wordMap.filter(([pattern]) => pattern.test(lower)).map(([, value]) => value);
  const specific = [idHint, ...translated].filter(Boolean).join(' ').trim();
  const query = specific || name;
  const fallback = [...new Set([specific ? `${specific} ${context}` : '', `${name} ${context}`, name].filter(Boolean))];
  return { query, fallback, src: directPhotos[id] };
}