const MUSEUM_PHOTOS: Record<string, string> = {
  "md_roman_denarius": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/248033/536519/main-image",
  "md_roman_sestertius": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/246889/1392012/main-image",
  "md_roman_aureus": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/246869/1391924/main-image",
  "md_buckle": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/33923/1823334/main-image",
  "md_copper_medal": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/2160/1586553/main-image",
  "md_jewelry_brooch": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/478174/946656/main-image",
  "md_jewelry_signet": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/553209/2216136/main-image",
  "md_house_padlock": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/196991/1969384/main-image",
  "md_house_copper_kettle": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/2535/20716/main-image",
  "md_house_bell": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/326580/2306732/main-image",
  "md_jewelry_silver_spoon": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/13502/1420181/main-image",
  "md_house_candlestick": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/1248/1857172/main-image",
  "md_house_pocket_watch": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/206812/1561597/main-image",
  "md_key": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/576270/2298608/main-image",
  "md_nail": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/471692/968651/main-image",
  "md_chain": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/471614/968867/main-image",
  "md_hinge": "https://collectionapi.metmuseum.org/api/collection/v1/iiif/4298/9232/main-image",
};

export function detectorPhotoSearch(itemId: string, _itemName: string): { query: string; fallback: string[]; src?: string } {
  // Каталог металопошуку: тільки конкретні перевірені музейні фотографії.
  // Для всіх інших предметів не підставляємо схожі фото з пошуку.
  return {
    query: `museum-only:${itemId}`,
    fallback: [],
    src: MUSEUM_PHOTOS[itemId],
  };
}
