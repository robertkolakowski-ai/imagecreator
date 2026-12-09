import type { PromptCatalogItem } from '../../../types/promptLibrary';

export const productPrompts: PromptCatalogItem[] = [
  {
    "id": "img-product-studio-001",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Studio / packshot",
    "subcategoryEn": "Studio / packshot",
    "titleNo": "Luksus parfyme på skiferstein",
    "titleEn": "Luxury perfume on slate stone",
    "promptNo": "Nærbilde av minimalistisk [produkt] på våt skiferstein med vanndråper og barnål, dramatisk studiolys, presise høylys, taktilt materiale, luksuriøs kampanjestil, fotorealistisk",
    "promptEn": "Close-up of minimalist [product] on wet slate stone with water droplets and pine needles, dramatic studio light, precise highlights, tactile material, luxury campaign style, photorealistic",
    "tagsNo": [
      "parfyme",
      "luksus",
      "studio",
      "packshot",
      "produkt",
      "skifer"
    ],
    "tagsEn": [
      "perfume",
      "luxury",
      "studio",
      "packshot",
      "product",
      "slate"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "kampanje",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Webshop",
      "campaign",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "negativePromptNo": "rot bakgrunn, klønete skygger, lav oppløsning",
    "negativePromptEn": "messy background, messy shadows, low resolution",
    "recommendedTier": "master_4k",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en mørk parfymeflaske med messingkork",
        "exampleEn": "a dark perfume bottle with brass cap"
      }
    ],
    "notesNo": "Bruk 100mm makro for best materialdetalj.",
    "notesEn": "Use 100mm macro for best material detail."
  },
  {
    "id": "img-product-studio-002",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Studio / packshot",
    "subcategoryEn": "Studio / packshot",
    "titleNo": "Klokke i mørkt studio med rimlys",
    "titleEn": "Watch in dark studio with rim light",
    "promptNo": "Premium klokke [produkt] på mørk bakgrunn, kontrollert rimlys som tegner metall og glass, dype skygger, redaksjonell komposisjon, ekstrem skarphet, kommersiell fotografering",
    "promptEn": "Premium watch [product] on dark background, controlled rim light defining metal and glass, deep shadows, editorial composition, extreme sharpness, commercial photography",
    "tagsNo": [
      "klokke",
      "luksus",
      "rimlys",
      "mørk bakgrunn",
      "premium"
    ],
    "tagsEn": [
      "watch",
      "luxury",
      "rim light",
      "dark background",
      "premium"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "magasin"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "magazine"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "master_4k",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en stålklokke med mørk skive",
        "exampleEn": "a steel watch with dark dial"
      }
    ]
  },
  {
    "id": "img-product-studio-003",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Studio / packshot",
    "subcategoryEn": "Studio / packshot",
    "titleNo": "Sneaker på fargebakgrunn",
    "titleEn": "Sneaker on color backdrop",
    "promptNo": "Moderne sneaker [produkt] svevende over en jevn [farge]-bakgrunn, mykt studio­lys, skarp såledetalj, lekent men premium uttrykk, perfekt til e-handel og annonse",
    "promptEn": "Modern sneaker [product] floating over a solid [color] backdrop, soft studio light, sharp sole detail, playful yet premium look, perfect for e-commerce and ads",
    "tagsNo": [
      "sneaker",
      "sko",
      "fargebakgrunn",
      "e-handel",
      "annonse"
    ],
    "tagsEn": [
      "sneaker",
      "shoes",
      "color backdrop",
      "e-commerce",
      "ad"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "annonse",
      "Instagram"
    ],
    "useCasesEn": [
      "Webshop",
      "ad",
      "Instagram"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "50mm-leica",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en hvit sneaker med rød såle",
        "exampleEn": "a white sneaker with red sole"
      },
      {
        "key": "farge",
        "labelNo": "Bakgrunnsfarge",
        "labelEn": "Background color",
        "exampleNo": "salviegrønn",
        "exampleEn": "sage green"
      }
    ]
  },
  {
    "id": "img-product-studio-004",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Studio / packshot",
    "subcategoryEn": "Studio / packshot",
    "titleNo": "Kosmetikk med vannsprut",
    "titleEn": "Cosmetics with water splash",
    "promptNo": "Skjønnhetsprodukt [produkt] med dynamisk vannsprut og friske dråper, lyst rent studio­lys, fargesterk men elegant, kommersiell skjønnhetsreklame, fotorealistisk",
    "promptEn": "Beauty product [product] with dynamic water splash and fresh droplets, bright clean studio light, vibrant yet elegant, commercial beauty advertising, photorealistic",
    "tagsNo": [
      "kosmetikk",
      "vannsprut",
      "skjønnhet",
      "reklame"
    ],
    "tagsEn": [
      "cosmetics",
      "water splash",
      "beauty",
      "advertising"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en serumflaske i glass",
        "exampleEn": "a glass serum bottle"
      }
    ]
  },
  {
    "id": "img-product-studio-005",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Studio / packshot",
    "subcategoryEn": "Studio / packshot",
    "titleNo": "Briller på stein med skygger",
    "titleEn": "Sunglasses on stone with shadows",
    "promptNo": "Stilige solbriller [produkt] på naturlig stein, hardt sollys med myke skygger, sommerlig premium stemning, skarp tekstur i stein og metall, mote­kampanje",
    "promptEn": "Stylish sunglasses [product] on natural stone, hard sunlight with soft shadows, summery premium mood, sharp texture in stone and metal, fashion campaign",
    "tagsNo": [
      "solbriller",
      "mote",
      "sommer",
      "stein",
      "kampanje"
    ],
    "tagsEn": [
      "sunglasses",
      "fashion",
      "summer",
      "stone",
      "campaign"
    ],
    "useCasesNo": [
      "Mote­kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Fashion campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "svarte solbriller med acetatramme",
        "exampleEn": "black acetate sunglasses"
      }
    ]
  },
  {
    "id": "img-product-lifestyle-006",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Lifestyle",
    "subcategoryEn": "Lifestyle",
    "titleNo": "Kaffepakke i nordisk kjøkken",
    "titleEn": "Coffee bag in Nordic kitchen",
    "promptNo": "Miljøfoto av [produkt] på et lyst nordisk kjøkken i tre og hvit, naturlig vinduslys, kaffebønner og keramikk­kopp i bakgrunnen, varm hjemmefølelse, kommersiell lifestyle",
    "promptEn": "Lifestyle photo of [product] in a bright Nordic kitchen in wood and white, natural window light, coffee beans and ceramic cup in background, warm home feeling, commercial lifestyle",
    "tagsNo": [
      "kaffe",
      "kjøkken",
      "nordisk",
      "lifestyle",
      "hjem"
    ],
    "tagsEn": [
      "coffee",
      "kitchen",
      "nordic",
      "lifestyle",
      "home"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "sosiale medier",
      "merkevare"
    ],
    "useCasesEn": [
      "Webshop",
      "social media",
      "brand"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en kaffepakke med fjellmotiv",
        "exampleEn": "a coffee bag with mountain motif"
      }
    ]
  },
  {
    "id": "img-product-lifestyle-007",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Lifestyle",
    "subcategoryEn": "Lifestyle",
    "titleNo": "Ryggsekk på tur i fjellet",
    "titleEn": "Backpack on mountain hike",
    "promptNo": "Produkt i bruk: [produkt] båret av en vandrer i norsk fjellandskap, naturlig lys, vind i klær, autentisk eventyrfølelse, skarp produkt­detalj i miljø, fotorealistisk",
    "promptEn": "Product in use: [product] worn by a hiker in Norwegian mountain landscape, natural light, wind in clothing, authentic adventure feeling, sharp product detail in environment, photorealistic",
    "tagsNo": [
      "ryggsekk",
      "tur",
      "fjell",
      "outdoor",
      "eventyr"
    ],
    "tagsEn": [
      "backpack",
      "hiking",
      "mountain",
      "outdoor",
      "adventure"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en tursekk i olivenfarget canvas",
        "exampleEn": "an olive canvas hiking backpack"
      }
    ]
  },
  {
    "id": "img-product-lifestyle-008",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Lifestyle",
    "subcategoryEn": "Lifestyle",
    "titleNo": "Lampe i levende stue",
    "titleEn": "Lamp in living room",
    "promptNo": "Interiør­miljøfoto av [produkt] i en varm stue med sofa og planter, kveldslys fra lampen, myke skygger, koselig skandinavisk stemning, arkitektur­magasin­kvalitet",
    "promptEn": "Interior lifestyle photo of [product] in a warm living room with sofa and plants, evening light from the lamp, soft shadows, cozy Scandinavian mood, architecture magazine quality",
    "tagsNo": [
      "lampe",
      "stue",
      "interiør",
      "hygge",
      "skandinavisk"
    ],
    "tagsEn": [
      "lamp",
      "living room",
      "interior",
      "cozy",
      "scandinavian"
    ],
    "useCasesNo": [
      "Interiør­katalog",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Interior catalog",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "35mm-f2",
    "lighting": "blue-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en gulvlampe i eik og lin",
        "exampleEn": "an oak and linen floor lamp"
      }
    ]
  },
  {
    "id": "img-product-food-009",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Mat & drikke",
    "subcategoryEn": "Food & drink",
    "titleNo": "Chokolade med kakaobønner",
    "titleEn": "Chocolate with cocoa beans",
    "promptNo": "Nærbilde av [produkt] med kakaobønner og smeltet sjokolade, mørk steinplate, mykt sidelys, taktile teksturer, luksuriøs matreklame, ekstrem detalj",
    "promptEn": "Close-up of [product] with cocoa beans and melted chocolate, dark stone plate, soft side light, tactile textures, luxury food advertising, extreme detail",
    "tagsNo": [
      "sjokolade",
      "mat",
      "luksus",
      "nærbilde",
      "reklame"
    ],
    "tagsEn": [
      "chocolate",
      "food",
      "luxury",
      "close-up",
      "advertising"
    ],
    "useCasesNo": [
      "Emballasje",
      "kampanje",
      "nettbutikk"
    ],
    "useCasesEn": [
      "Packaging",
      "campaign",
      "webshop"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "master_4k",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en sjokoladebar med 70% kakao",
        "exampleEn": "a 70% cocoa chocolate bar"
      }
    ]
  },
  {
    "id": "img-product-food-010",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Mat & drikke",
    "subcategoryEn": "Food & drink",
    "titleNo": "Olivenolje med olivenkvister",
    "titleEn": "Olive oil with olive branches",
    "promptNo": "Elegant flaske [produkt] med friske olivenkvister og gyllen olje i glass, lyst middelhavslys, ren komposisjon, premium mat­merkevare, fotorealistisk",
    "promptEn": "Elegant bottle [product] with fresh olive branches and golden oil in glass, bright Mediterranean light, clean composition, premium food brand, photorealistic",
    "tagsNo": [
      "olivenolje",
      "mat",
      "premium",
      "middelhavet"
    ],
    "tagsEn": [
      "olive oil",
      "food",
      "premium",
      "mediterranean"
    ],
    "useCasesNo": [
      "Emballasje",
      "nettbutikk",
      "kampanje"
    ],
    "useCasesEn": [
      "Packaging",
      "webshop",
      "campaign"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "100mm-macro",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en olivenoljeflaske i mørkt glass",
        "exampleEn": "an olive oil bottle in dark glass"
      }
    ]
  },
  {
    "id": "img-product-tech-011",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Tech",
    "subcategoryEn": "Tech",
    "titleNo": "Hodetelefoner på fargebakgrunn",
    "titleEn": "Headphones on color backdrop",
    "promptNo": "Moderne hodetelefoner [produkt] på jevn [farge]-bakgrunn, mykt studio­lys, skarp pute- og metall­detalj, minimalistisk tech­estetikk, perfekt til lansering",
    "promptEn": "Modern headphones [product] on solid [color] backdrop, soft studio light, sharp cushion and metal detail, minimalist tech aesthetic, perfect for launch",
    "tagsNo": [
      "hodetelefoner",
      "tech",
      "minimalistisk",
      "lansering"
    ],
    "tagsEn": [
      "headphones",
      "tech",
      "minimalist",
      "launch"
    ],
    "useCasesNo": [
      "Lansering",
      "nettbutikk",
      "annonse"
    ],
    "useCasesEn": [
      "Launch",
      "webshop",
      "ad"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "50mm-leica",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "svarte hodetelefoner i lær",
        "exampleEn": "black leather headphones"
      },
      {
        "key": "farge",
        "labelNo": "Bakgrunnsfarge",
        "labelEn": "Background color",
        "exampleNo": "dyp blå",
        "exampleEn": "deep blue"
      }
    ]
  },
  {
    "id": "img-product-tech-012",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Tech",
    "subcategoryEn": "Tech",
    "titleNo": "Smartklokke på håndledd i miljø",
    "titleEn": "Smartwatch on wrist in context",
    "promptNo": "Smartklokke [produkt] på håndledd i et moderne miljø, naturlig lys, skjerm med tydelig UI, aktiv livsstil, skarp produkt­detalj, kommersiell tech­foto",
    "promptEn": "Smartwatch [product] on wrist in modern environment, natural light, screen with clear UI, active lifestyle, sharp product detail, commercial tech photography",
    "tagsNo": [
      "smartklokke",
      "tech",
      "håndledd",
      "lifestyle"
    ],
    "tagsEn": [
      "smartwatch",
      "tech",
      "wrist",
      "lifestyle"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "auto",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en smartklokke med stål­lenke",
        "exampleEn": "a smartwatch with steel band"
      }
    ]
  },
  {
    "id": "img-product-jewelry-013",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Smykker",
    "subcategoryEn": "Jewelry",
    "titleNo": "Ring på marmor med mykt lys",
    "titleEn": "Ring on marble with soft light",
    "promptNo": "Nærbilde av [produkt] på hvit marmor med myke skygger og gyldent lys, glitrende stein, elegant luksus­komposisjon, ekstrem skarphet, smykke­kampanje",
    "promptEn": "Close-up of [product] on white marble with soft shadows and golden light, sparkling stone, elegant luxury composition, extreme sharpness, jewelry campaign",
    "tagsNo": [
      "ring",
      "smykke",
      "luksus",
      "marmor",
      "glitrende"
    ],
    "tagsEn": [
      "ring",
      "jewelry",
      "luxury",
      "marble",
      "sparkling"
    ],
    "useCasesNo": [
      "Smykke­kampanje",
      "nettbutikk",
      "magasin"
    ],
    "useCasesEn": [
      "Jewelry campaign",
      "webshop",
      "magazine"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "master_4k",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en gullring med diamant",
        "exampleEn": "a gold ring with diamond"
      }
    ]
  },
  {
    "id": "img-product-jewelry-014",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Smykker",
    "subcategoryEn": "Jewelry",
    "titleNo": "Øredobber på hudnær bakgrunn",
    "titleEn": "Earrings on skin-tone backdrop",
    "promptNo": "Øredobber [produkt] på varm hudtonet bakgrunn, mykt diffust lys, moderne smykke­estetikk, skarp metall­glans, ren e-handels­komposisjon",
    "promptEn": "Earrings [product] on warm skin-tone backdrop, soft diffused light, modern jewelry aesthetic, sharp metal shine, clean e-commerce composition",
    "tagsNo": [
      "øredobber",
      "smykke",
      "e-handel",
      "moderne"
    ],
    "tagsEn": [
      "earrings",
      "jewelry",
      "e-commerce",
      "modern"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "sosiale medier",
      "kampanje"
    ],
    "useCasesEn": [
      "Webshop",
      "social media",
      "campaign"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "gull­øreringe med perler",
        "exampleEn": "gold earrings with pearls"
      }
    ]
  },
  {
    "id": "img-product-furniture-015",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Møbler",
    "subcategoryEn": "Furniture",
    "titleNo": "Lenestol i skandinavisk stue",
    "titleEn": "Armchair in Scandinavian living room",
    "promptNo": "Lenestol [produkt] i en lys skandinavisk stue med eikegulv og ullpledd, naturlig dagslys, rolig og varm stemning, arkitektur­foto­kvalitet, fotorealistisk",
    "promptEn": "Armchair [product] in a bright Scandinavian living room with oak floor and wool throw, natural daylight, calm warm mood, architectural photo quality, photorealistic",
    "tagsNo": [
      "lenestol",
      "møbel",
      "skandinavisk",
      "stue",
      "interiør"
    ],
    "tagsEn": [
      "armchair",
      "furniture",
      "scandinavian",
      "living room",
      "interior"
    ],
    "useCasesNo": [
      "Katalog",
      "nettbutikk",
      "interiør­magasin"
    ],
    "useCasesEn": [
      "Catalog",
      "webshop",
      "interior magazine"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "24mm-wide",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en lenestol i bouclé og eik",
        "exampleEn": "a bouclé and oak armchair"
      }
    ]
  },
  {
    "id": "img-product-furniture-016",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Møbler",
    "subcategoryEn": "Furniture",
    "titleNo": "Bord med keramikk og blomster",
    "titleEn": "Table with ceramics and flowers",
    "promptNo": "Stilrent bord [produkt] med håndlaget keramikk og friske blomster, mykt vinduslys, nordisk bord­dekking, taktile materialer, redaksjonell interiør­stil",
    "promptEn": "Stylish table [product] with handmade ceramics and fresh flowers, soft window light, Nordic table setting, tactile materials, editorial interior style",
    "tagsNo": [
      "bord",
      "keramikk",
      "blomster",
      "nordisk",
      "borddekking"
    ],
    "tagsEn": [
      "table",
      "ceramics",
      "flowers",
      "nordic",
      "table setting"
    ],
    "useCasesNo": [
      "Katalog",
      "sosiale medier",
      "merkevare"
    ],
    "useCasesEn": [
      "Catalog",
      "social media",
      "brand"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "et spisebord i eik",
        "exampleEn": "an oak dining table"
      }
    ]
  },
  {
    "id": "img-product-beauty-017",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Beauty",
    "subcategoryEn": "Beauty",
    "titleNo": "Hudkrem med ingredienser rundt",
    "titleEn": "Skincare cream with ingredients around",
    "promptNo": "Hudkrem [produkt] omgitt av friske ingredienser som [ingrediens], lyst rent studio­lys, naturlig og troverdig skjønnhets­estetikk, kommersiell foto­kvalitet",
    "promptEn": "Skincare cream [product] surrounded by fresh ingredients like [ingredient], bright clean studio light, natural trustworthy beauty aesthetic, commercial photo quality",
    "tagsNo": [
      "hudkrem",
      "skjønnhet",
      "ingredienser",
      "naturlig"
    ],
    "tagsEn": [
      "skincare",
      "beauty",
      "ingredients",
      "natural"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "emballasje"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "packaging"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en hudkrem i glasskrukke",
        "exampleEn": "a skincare cream in glass jar"
      },
      {
        "key": "ingrediens",
        "labelNo": "Ingrediens",
        "labelEn": "Ingredient",
        "exampleNo": "havre og honning",
        "exampleEn": "oat and honey"
      }
    ]
  },
  {
    "id": "img-product-beauty-018",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Beauty",
    "subcategoryEn": "Beauty",
    "titleNo": "Leppestift i dramatisk lys",
    "titleEn": "Lipstick in dramatic light",
    "promptNo": "Leppestift [produkt] i dramatisk sidelys på mørk bakgrunn, intens farge, skarp tekstur, luksuriøs skjønnhets­reklame, redaksjonell komposisjon",
    "promptEn": "Lipstick [product] in dramatic side light on dark background, intense color, sharp texture, luxury beauty advertising, editorial composition",
    "tagsNo": [
      "leppestift",
      "skjønnhet",
      "dramatisk",
      "luksus"
    ],
    "tagsEn": [
      "lipstick",
      "beauty",
      "dramatic",
      "luxury"
    ],
    "useCasesNo": [
      "Kampanje",
      "magasin",
      "nettbutikk"
    ],
    "useCasesEn": [
      "Campaign",
      "magazine",
      "webshop"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en rød leppestift i gull­hylse",
        "exampleEn": "a red lipstick in gold case"
      }
    ]
  },
  {
    "id": "img-product-fashion-019",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Mote",
    "subcategoryEn": "Fashion",
    "titleNo": "Veske på skulptur­bakgrunn",
    "titleEn": "Bag on sculptural backdrop",
    "promptNo": "Moteveske [produkt] foran en skulpturell [farge]-bakgrunn, mykt studio­lys, premium mote­estetikk, skarp lær­tekstur, redaksjonell kampanje­stil",
    "promptEn": "Fashion bag [product] in front of a sculptural [color] backdrop, soft studio light, premium fashion aesthetic, sharp leather texture, editorial campaign style",
    "tagsNo": [
      "veske",
      "mote",
      "lær",
      "kampanje",
      "premium"
    ],
    "tagsEn": [
      "bag",
      "fashion",
      "leather",
      "campaign",
      "premium"
    ],
    "useCasesNo": [
      "Mote­kampanje",
      "nettbutikk",
      "magasin"
    ],
    "useCasesEn": [
      "Fashion campaign",
      "webshop",
      "magazine"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en veske i cognac­farget lær",
        "exampleEn": "a cognac leather bag"
      },
      {
        "key": "farge",
        "labelNo": "Bakgrunnsfarge",
        "labelEn": "Background color",
        "exampleNo": "sand",
        "exampleEn": "sand"
      }
    ]
  },
  {
    "id": "img-product-fashion-020",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Mote",
    "subcategoryEn": "Fashion",
    "titleNo": "Sko i bevegelse med sprut",
    "titleEn": "Shoes in motion with splash",
    "promptNo": "Dynamisk bilde av [produkt] i bevegelse med farget sprut, skarp fokus på skoen, energisk reklame­stil, moderne sport­mote, fotorealistisk",
    "promptEn": "Dynamic image of [product] in motion with colored splash, sharp focus on the shoe, energetic advertising style, modern sport fashion, photorealistic",
    "tagsNo": [
      "sko",
      "bevegelse",
      "sprut",
      "sport",
      "reklame"
    ],
    "tagsEn": [
      "shoes",
      "motion",
      "splash",
      "sport",
      "advertising"
    ],
    "useCasesNo": [
      "Annonse",
      "kampanje",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Ad",
      "campaign",
      "social media"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en løpesko i neon­farger",
        "exampleEn": "a neon running shoe"
      }
    ]
  },
  {
    "id": "img-product-home-021",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Hjem",
    "subcategoryEn": "Home",
    "titleNo": "Stearinlys med varmt lys",
    "titleEn": "Candle with warm glow",
    "promptNo": "Stearinlys [produkt] med varm glød på tre­bord med tørkede blomster, mykt kveldslys, hyggelig nordisk stemning, taktil voks­tekstur, hjemme­kampanje",
    "promptEn": "Candle [product] with warm glow on wooden table with dried flowers, soft evening light, cozy Nordic mood, tactile wax texture, home campaign",
    "tagsNo": [
      "lys",
      "hygge",
      "nordisk",
      "hjem",
      "varmt"
    ],
    "tagsEn": [
      "candle",
      "cozy",
      "nordic",
      "home",
      "warm"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "sosiale medier",
      "gave"
    ],
    "useCasesEn": [
      "Webshop",
      "social media",
      "gift"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "50mm-leica",
    "lighting": "blue-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "et duftlys i amber­glass",
        "exampleEn": "a scented candle in amber glass"
      }
    ]
  },
  {
    "id": "img-product-home-022",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Hjem",
    "subcategoryEn": "Home",
    "titleNo": "Pledd og pute i rolig stue",
    "titleEn": "Throw and cushion in calm living room",
    "promptNo": "Tekstiler [produkt] i en rolig stue med natur­materialer, mykt dagslys, varme nøytrale farger, skandinavisk hjemme­følelse, interiør­foto­kvalitet",
    "promptEn": "Textiles [product] in a calm living room with natural materials, soft daylight, warm neutral colors, Scandinavian home feeling, interior photo quality",
    "tagsNo": [
      "pledd",
      "pute",
      "tekstiler",
      "skandinavisk",
      "hjem"
    ],
    "tagsEn": [
      "throw",
      "cushion",
      "textiles",
      "scandinavian",
      "home"
    ],
    "useCasesNo": [
      "Katalog",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Catalog",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "et pledd i ull og bomull",
        "exampleEn": "a wool and cotton throw"
      }
    ]
  },
  {
    "id": "img-product-drink-023",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Drikke",
    "subcategoryEn": "Drink",
    "titleNo": "Brennevinflaske med is og urter",
    "titleEn": "Spirit bottle with ice and herbs",
    "promptNo": "Premium flaske [produkt] med isbiter og friske urter, mørk bakgrunn med mykt rimlys, kondens på glass, luksuriøs drikke­reklame, ekstrem detalj",
    "promptEn": "Premium bottle [product] with ice cubes and fresh herbs, dark background with soft rim light, condensation on glass, luxury drink advertising, extreme detail",
    "tagsNo": [
      "brennevin",
      "flaske",
      "is",
      "luksus",
      "reklame"
    ],
    "tagsEn": [
      "spirits",
      "bottle",
      "ice",
      "luxury",
      "advertising"
    ],
    "useCasesNo": [
      "Kampanje",
      "emballasje",
      "bar­meny"
    ],
    "useCasesEn": [
      "Campaign",
      "packaging",
      "bar menu"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "master_4k",
    "aspectRatio": "4:5",
    "lens": "100mm-macro",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en ginflaske med botanisk etikett",
        "exampleEn": "a gin bottle with botanical label"
      }
    ]
  },
  {
    "id": "img-product-drink-024",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Drikke",
    "subcategoryEn": "Drink",
    "titleNo": "Kaffekopp med melkeskum",
    "titleEn": "Coffee cup with milk foam",
    "promptNo": "Nærbilde av [produkt] med melkeskum og kanel, varm kafé­stemning, mykt vinduslys, taktil keramikk­tekstur, kommersiell mat- og drikke­foto",
    "promptEn": "Close-up of [product] with milk foam and cinnamon, warm café mood, soft window light, tactile ceramic texture, commercial food and drink photography",
    "tagsNo": [
      "kaffe",
      "melkeskum",
      "kafé",
      "nærbilde"
    ],
    "tagsEn": [
      "coffee",
      "milk foam",
      "cafe",
      "close-up"
    ],
    "useCasesNo": [
      "Kafé­meny",
      "sosiale medier",
      "nettbutikk"
    ],
    "useCasesEn": [
      "Cafe menu",
      "social media",
      "webshop"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en cappuccino i steingods­kopp",
        "exampleEn": "a cappuccino in stoneware cup"
      }
    ]
  },
  {
    "id": "img-product-pet-025",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Kjæledyr",
    "subcategoryEn": "Pet",
    "titleNo": "Hunde­fôr med hund i bakgrunnen",
    "titleEn": "Dog food with dog in background",
    "promptNo": "Hunde­fôr [produkt] med en glad hund uskarpt i bakgrunnen, lyst naturlig lys, troverdig kjæledyr­merkevare, skarp emballasje­detalj, varm stemning",
    "promptEn": "Dog food [product] with a happy dog softly blurred in background, bright natural light, trustworthy pet brand, sharp packaging detail, warm mood",
    "tagsNo": [
      "hund",
      "kjæledyr",
      "fôr",
      "merkevare"
    ],
    "tagsEn": [
      "dog",
      "pet",
      "food",
      "brand"
    ],
    "useCasesNo": [
      "Emballasje",
      "nettbutikk",
      "annonse"
    ],
    "useCasesEn": [
      "Packaging",
      "webshop",
      "ad"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en pose med hundemat med laks",
        "exampleEn": "a salmon dog food bag"
      }
    ]
  },
  {
    "id": "img-product-kids-026",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Barn",
    "subcategoryEn": "Kids",
    "titleNo": "Leke­bil på lekematte",
    "titleEn": "Toy car on play mat",
    "promptNo": "Lekebil [produkt] på en fargerik lekematte, mykt lekelys, lekent og trygt uttrykk, skarp plast­detalj, barne­merkevare­foto, fotorealistisk",
    "promptEn": "Toy car [product] on a colorful play mat, soft playful light, playful safe look, sharp plastic detail, kids brand photography, photorealistic",
    "tagsNo": [
      "leke",
      "barn",
      "bil",
      "fargerik"
    ],
    "tagsEn": [
      "toy",
      "kids",
      "car",
      "colorful"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "katalog",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Webshop",
      "catalog",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "50mm-leica",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en rød leke­bil i tre",
        "exampleEn": "a red wooden toy car"
      }
    ]
  },
  {
    "id": "img-product-sport-027",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Sport",
    "subcategoryEn": "Sport",
    "titleNo": "Sykkelhjelm i fart",
    "titleEn": "Bike helmet in motion",
    "promptNo": "Sykkelhjelm [produkt] i fart med uskarp natur i bakgrunnen, dynamisk sport­reklame, skarp hjelm­detalj, energisk og moderne stil, fotorealistisk",
    "promptEn": "Bike helmet [product] in motion with blurred nature in background, dynamic sport advertising, sharp helmet detail, energetic modern style, photorealistic",
    "tagsNo": [
      "sykkelhjelm",
      "sport",
      "fart",
      "outdoor"
    ],
    "tagsEn": [
      "bike helmet",
      "sport",
      "motion",
      "outdoor"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "annonse"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "ad"
    ],
    "genre": "product",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en matt svart sykkelhjelm",
        "exampleEn": "a matte black bike helmet"
      }
    ]
  },
  {
    "id": "img-product-office-028",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Kontor",
    "subcategoryEn": "Office",
    "titleNo": "Skrivebords­lampe på ryddig pult",
    "titleEn": "Desk lamp on tidy desk",
    "promptNo": "Skrivebords­lampe [produkt] på en ryddig pult med laptop og notatbok, mykt kontorlys, moderne arbeids­miljø, skarp produkt­detalj, kontor­merkevare",
    "promptEn": "Desk lamp [product] on a tidy desk with laptop and notebook, soft office light, modern work environment, sharp product detail, office brand",
    "tagsNo": [
      "lampe",
      "kontor",
      "pult",
      "arbeid"
    ],
    "tagsEn": [
      "lamp",
      "office",
      "desk",
      "work"
    ],
    "useCasesNo": [
      "Nettbutikk",
      "katalog",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Webshop",
      "catalog",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en lampe i børstet metall",
        "exampleEn": "a brushed metal lamp"
      }
    ]
  },
  {
    "id": "img-product-sustainable-029",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Bærekraft",
    "subcategoryEn": "Sustainable",
    "titleNo": "Gjenbruks­flaske i natur­miljø",
    "titleEn": "Reusable bottle in nature",
    "promptNo": "Gjenbruks­flaske [produkt] i et natur­miljø med stein og vann, naturlig lys, bærekraftig merkevare­følelse, skarp metall­tekstur, fotorealistisk",
    "promptEn": "Reusable bottle [product] in a natural environment with stone and water, natural light, sustainable brand feeling, sharp metal texture, photorealistic",
    "tagsNo": [
      "flaske",
      "bærekraft",
      "natur",
      "gjenbruk"
    ],
    "tagsEn": [
      "bottle",
      "sustainable",
      "nature",
      "reusable"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en stålflaske i matt grønn",
        "exampleEn": "a matte green steel bottle"
      }
    ]
  },
  {
    "id": "img-product-seasonal-030",
    "mediaType": "image",
    "categoryId": "product",
    "categoryNo": "Produkt",
    "categoryEn": "Product",
    "subcategoryNo": "Sesong",
    "subcategoryEn": "Seasonal",
    "titleNo": "Jule­produkt med varmt lys",
    "titleEn": "Christmas product with warm light",
    "promptNo": "Jule­produkt [produkt] med varmt lys, grankvister og nøytrale farger, hyggelig sesong­stemning, premium gave­estetikk, kommersiell foto­kvalitet",
    "promptEn": "Christmas product [product] with warm light, pine branches and neutral colors, cozy seasonal mood, premium gift aesthetic, commercial photo quality",
    "tagsNo": [
      "jul",
      "sesong",
      "gave",
      "varmt",
      "hygge"
    ],
    "tagsEn": [
      "christmas",
      "seasonal",
      "gift",
      "warm",
      "cozy"
    ],
    "useCasesNo": [
      "Kampanje",
      "nettbutikk",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Campaign",
      "webshop",
      "social media"
    ],
    "genre": "product",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "50mm-leica",
    "lighting": "blue-hour",
    "variables": [
      {
        "key": "produkt",
        "labelNo": "Produkt",
        "labelEn": "Product",
        "exampleNo": "en jule­pakke med bånd",
        "exampleEn": "a Christmas gift box with ribbon"
      }
    ]
  }
];
