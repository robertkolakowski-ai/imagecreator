import type { PromptCatalogItem } from '../../../types/promptLibrary';

// Interiør er en fremhevet underkategori av arkitektur, slik at gamle ID-er og filtre bevares.
const rooms = [
  ['stue', 'living room', 'Fargerik retrostue', 'Colorful retro living room', 'Retrostue med terrakottafargede vegger, valnøtt og tekstiler i dempede farger, mykt ettermiddagslys', 'Retro living room with terracotta walls, walnut and muted textiles, soft afternoon light'],
  ['kjøkken', 'kitchen', 'Rustikt kjøkken', 'Rustic kitchen', 'Rustikt kjøkken med kalkpuss, mørkt tre og keramikk, naturlig sidelys gjennom vinduet', 'Rustic kitchen with lime plaster, dark wood and ceramics, natural side light through a window'],
  ['soverom', 'bedroom', 'Japandi-soverom', 'Japandi bedroom', 'Rolig japandi-soverom med lin, lys ask og varme jordfarger, diffust morgenlys', 'Calm Japandi bedroom with linen, pale ash and warm earth tones, diffuse morning light'],
  ['bad', 'bathroom', 'Fargerikt flislagt bad', 'Colorful tiled bathroom', 'Lite bad med grønne fliser, messingdetaljer og pudderrosa vegger, mykt vinduslys', 'Small bathroom with green tiles, brass details and dusty pink walls, soft window light'],
  ['hjemmekontor', 'home office', 'Kreativt hjemmekontor', 'Creative home office', 'Kreativt hjemmekontor med blå vegger, bokhyller og et trebord, varm belysning en regnfull kveld', 'Creative home office with blue walls, bookshelves and a wooden desk, warm lighting on a rainy evening'],
];

export const interiorPrompts: PromptCatalogItem[] = rooms.map(([roomNo, roomEn, titleNo, titleEn, promptNo, promptEn], index) => ({
  id: `img-interior-room-00${index + 1}`,
  mediaType: 'image', categoryId: 'architecture', categoryNo: 'Arkitektur', categoryEn: 'Architecture',
  subcategoryNo: 'Interiør', subcategoryEn: 'Interior', titleNo, titleEn,
  promptNo: `${promptNo}, troverdig romgeometri og materialer, interiørfoto`,
  promptEn: `${promptEn}, plausible room geometry and materials, interior photography`,
  negativePromptNo: 'skjeve vegger, forvrengt perspektiv', negativePromptEn: 'crooked walls, distorted perspective',
  tagsNo: [roomNo, 'interiør'], tagsEn: [roomEn, 'interior'],
  useCasesNo: ['interiørinspirasjon'], useCasesEn: ['interior inspiration'],
  genre: 'architecture', aspectRatio: '16:9', lens: 'auto', lighting: 'auto',
  difficulty: 'enkel', status: 'active',
}));
