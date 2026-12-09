import type { PromptCatalogItem } from '../../../types/promptLibrary';

export const portraitPrompts: PromptCatalogItem[] = [
  {
    "id": "img-portrait-linkedin-001",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "LinkedIn-headshot i lyst studio",
    "titleEn": "LinkedIn headshot in bright studio",
    "promptNo": "Profesjonelt LinkedIn-portrett av [person], naturlig smil, skarp fokus på øynene, nøytral lys grå studiobakgrunn, myk profesjonell belysning, realistisk hudtekstur, fotorealistisk",
    "promptEn": "Professional LinkedIn headshot of [person], natural smile, sharp focus on the eyes, neutral light gray studio background, soft professional lighting, realistic skin texture, photorealistic",
    "tagsNo": [
      "linkedin",
      "headshot",
      "portrett",
      "business",
      "profilbilde",
      "cv"
    ],
    "tagsEn": [
      "linkedin",
      "headshot",
      "portrait",
      "business",
      "profile photo",
      "cv"
    ],
    "useCasesNo": [
      "LinkedIn",
      "CV",
      "firmaprofil",
      "nettside"
    ],
    "useCasesEn": [
      "LinkedIn",
      "CV",
      "company profile",
      "website"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "negativePromptNo": "overretusjert hud, plastisk utseende, uklart ansikt",
    "negativePromptEn": "over-retouched skin, plastic look, blurry face",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person/rolle",
        "labelEn": "Person/role",
        "exampleNo": "en norsk markedsleder i 40-årene",
        "exampleEn": "a Norwegian marketing director in her 40s"
      }
    ],
    "notesNo": "Bruk referansebilde for best identitetslikhet.",
    "notesEn": "Use a reference image for best identity match."
  },
  {
    "id": "img-portrait-linkedin-002",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "Executive-portrett med mørk bakgrunn",
    "titleEn": "Executive portrait with dark background",
    "promptNo": "Selvsikkert executive-portrett av [person] i [antrekk], mørk elegant bakgrunn, dramatisk men flatterende studiobelysning, skarpe øyne, naturlig hud, premium forretningsuttrykk",
    "promptEn": "Confident executive portrait of [person] wearing [outfit], dark elegant background, dramatic but flattering studio lighting, sharp eyes, natural skin, premium business look",
    "tagsNo": [
      "executive",
      "leder",
      "portrett",
      "mørk bakgrunn",
      "business"
    ],
    "tagsEn": [
      "executive",
      "leader",
      "portrait",
      "dark background",
      "business"
    ],
    "useCasesNo": [
      "Styreportrett",
      "PR",
      "LinkedIn",
      "årsrapport"
    ],
    "useCasesEn": [
      "Board portrait",
      "PR",
      "LinkedIn",
      "annual report"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en mannlig CEO i 50-årene",
        "exampleEn": "a male CEO in his 50s"
      },
      {
        "key": "antrekk",
        "labelNo": "Antrekk",
        "labelEn": "Outfit",
        "exampleNo": "mørk dress uten slips",
        "exampleEn": "dark suit without tie"
      }
    ]
  },
  {
    "id": "img-portrait-linkedin-003",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "Vennlig konsulentportrett ved vindu",
    "titleEn": "Friendly consultant portrait by window",
    "promptNo": "Varmt og troverdig portrett av [person], stående ved et stort vindu med naturlig dagslys, moderne kontormiljø i bakgrunnen, myk uskarphet, avslappet profesjonelt uttrykk, fotorealistisk",
    "promptEn": "Warm and trustworthy portrait of [person], standing by a large window with natural daylight, modern office environment in background, soft blur, relaxed professional expression, photorealistic",
    "tagsNo": [
      "konsulent",
      "vindu",
      "naturlig lys",
      "kontor",
      "portrett"
    ],
    "tagsEn": [
      "consultant",
      "window",
      "natural light",
      "office",
      "portrait"
    ],
    "useCasesNo": [
      "Nettside",
      "LinkedIn",
      "konsulentprofil"
    ],
    "useCasesEn": [
      "Website",
      "LinkedIn",
      "consultant profile"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en kvinnelig rådgiver i 30-årene",
        "exampleEn": "a female consultant in her 30s"
      }
    ]
  },
  {
    "id": "img-portrait-linkedin-004",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "Startup-gründer i coworking-miljø",
    "titleEn": "Startup founder in coworking space",
    "promptNo": "Moderne portrett av [person], startup-gründer i smart casual antrekk, kreativt coworking-miljø i bakgrunnen, naturlig lys, selvsikkert og vennlig uttrykk, skarp fotorealisme",
    "promptEn": "Modern portrait of [person], startup founder in smart casual outfit, creative coworking space in background, natural light, confident and friendly expression, sharp photorealism",
    "tagsNo": [
      "startup",
      "gründer",
      "coworking",
      "smart casual"
    ],
    "tagsEn": [
      "startup",
      "founder",
      "coworking",
      "smart casual"
    ],
    "useCasesNo": [
      "LinkedIn",
      "presse",
      "pitch deck",
      "om oss-side"
    ],
    "useCasesEn": [
      "LinkedIn",
      "press",
      "pitch deck",
      "about page"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "auto",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en ung tech-gründer",
        "exampleEn": "a young tech founder"
      }
    ]
  },
  {
    "id": "img-portrait-linkedin-005",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "Teamportrett på skandinavisk kontor",
    "titleEn": "Team portrait in Scandinavian office",
    "promptNo": "Profesjonelt teamportrett av [person] på et moderne skandinavisk kontor, stående med avslappet kroppsspråk, nøytrale farger, naturlig dagslys, konsistent firmastil, høy kvalitet",
    "promptEn": "Professional team portrait of [person] in a modern Scandinavian office, standing with relaxed body language, neutral colors, natural daylight, consistent company style, high quality",
    "tagsNo": [
      "team",
      "kontor",
      "firmaprofil",
      "ansatt"
    ],
    "tagsEn": [
      "team",
      "office",
      "company profile",
      "employee"
    ],
    "useCasesNo": [
      "Team-side",
      "internprofil",
      "LinkedIn"
    ],
    "useCasesEn": [
      "Team page",
      "internal profile",
      "LinkedIn"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "50mm-leica",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person/rolle",
        "labelEn": "Person/role",
        "exampleNo": "en prosjektleder i tech-bransjen",
        "exampleEn": "a project manager in tech"
      }
    ]
  },
  {
    "id": "img-portrait-outdoor-006",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Utendørs",
    "subcategoryEn": "Outdoor",
    "titleNo": "Utendørs portrett i gyllen time",
    "titleEn": "Outdoor portrait in golden hour",
    "promptNo": "Vakkert utendørs portrett av [person] i gyllen time, varmt sollys bakfra, myk bokeh i bakgrunnen, naturlige farger, skarpe øyne, filmatisk men realistisk stil",
    "promptEn": "Beautiful outdoor portrait of [person] during golden hour, warm backlight, soft bokeh background, natural colors, sharp eyes, cinematic but realistic style",
    "tagsNo": [
      "utendørs",
      "golden hour",
      "bokeh",
      "sollys"
    ],
    "tagsEn": [
      "outdoor",
      "golden hour",
      "bokeh",
      "sunlight"
    ],
    "useCasesNo": [
      "Personlig profil",
      "sosiale medier",
      "speakerside"
    ],
    "useCasesEn": [
      "Personal profile",
      "social media",
      "speaker page"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en kvinne i beige kåpe",
        "exampleEn": "a woman in a beige coat"
      }
    ]
  },
  {
    "id": "img-portrait-outdoor-007",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Utendørs",
    "subcategoryEn": "Outdoor",
    "titleNo": "Nordisk portrett i vinterlys",
    "titleEn": "Nordic portrait in winter light",
    "promptNo": "Nordisk utendørsportrett av [person] i vinterlandskap, mykt kaldt dagslys, diskret snø i bakgrunnen, varm jakke, naturlig hud, rolig og autentisk uttrykk",
    "promptEn": "Nordic outdoor portrait of [person] in winter landscape, soft cold daylight, subtle snow in background, warm jacket, natural skin, calm and authentic expression",
    "tagsNo": [
      "nordisk",
      "vinter",
      "snø",
      "utendørs"
    ],
    "tagsEn": [
      "nordic",
      "winter",
      "snow",
      "outdoor"
    ],
    "useCasesNo": [
      "Personlig merkevare",
      "kampanje",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Personal brand",
      "campaign",
      "social media"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en mann med skjegg og ulljakke",
        "exampleEn": "a man with beard and wool jacket"
      }
    ]
  },
  {
    "id": "img-portrait-outdoor-008",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Utendørs",
    "subcategoryEn": "Outdoor",
    "titleNo": "Byportrett i blåtime",
    "titleEn": "City portrait in blue hour",
    "promptNo": "Stilrent byportrett av [person] i blåtime, bylys i uskarp bakgrunn, moderne urban stil, naturlig posering, filmatisk fargepalett, fotorealistisk",
    "promptEn": "Stylish city portrait of [person] at blue hour, city lights blurred in background, modern urban style, natural pose, cinematic color palette, photorealistic",
    "tagsNo": [
      "by",
      "blåtime",
      "urban",
      "kveldslys"
    ],
    "tagsEn": [
      "city",
      "blue hour",
      "urban",
      "evening lights"
    ],
    "useCasesNo": [
      "Sosiale medier",
      "artistprofil",
      "personlig branding"
    ],
    "useCasesEn": [
      "Social media",
      "artist profile",
      "personal branding"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "blue-hour",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en ung kvinne i skinnjakke",
        "exampleEn": "a young woman in leather jacket"
      }
    ]
  },
  {
    "id": "img-portrait-studio-009",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Studio",
    "subcategoryEn": "Studio",
    "titleNo": "Høy-key studioportrett",
    "titleEn": "High-key studio portrait",
    "promptNo": "Lyst høy-key studioportrett av [person], hvit bakgrunn, mykt og jevnt lys, rent og moderne uttrykk, skarp detalj i øyne og hud, profesjonell fotografering",
    "promptEn": "Bright high-key studio portrait of [person], white background, soft even lighting, clean modern look, sharp detail in eyes and skin, professional photography",
    "tagsNo": [
      "high key",
      "studio",
      "hvit bakgrunn",
      "rent"
    ],
    "tagsEn": [
      "high key",
      "studio",
      "white background",
      "clean"
    ],
    "useCasesNo": [
      "CV",
      "firma",
      "profil",
      "helsebransjen"
    ],
    "useCasesEn": [
      "CV",
      "company",
      "profile",
      "healthcare"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "85mm-f1.4",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en smilende lege",
        "exampleEn": "a smiling doctor"
      }
    ]
  },
  {
    "id": "img-portrait-studio-010",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Studio",
    "subcategoryEn": "Studio",
    "titleNo": "Kreativt studioportrett med fargelys",
    "titleEn": "Creative studio portrait with colored light",
    "promptNo": "Kreativt studioportrett av [person], farget rim-lys i [farge1] og [farge2], mørk bakgrunn, moderne editorial stil, skarpt ansikt, kontrollert studiobelysning",
    "promptEn": "Creative studio portrait of [person], colored rim light in [color1] and [color2], dark background, modern editorial style, sharp face, controlled studio lighting",
    "tagsNo": [
      "kreativt",
      "fargelys",
      "editorial",
      "studio"
    ],
    "tagsEn": [
      "creative",
      "colored light",
      "editorial",
      "studio"
    ],
    "useCasesNo": [
      "Artist",
      "kampanje",
      "sosiale medier",
      "cover"
    ],
    "useCasesEn": [
      "Artist",
      "campaign",
      "social media",
      "cover"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en musiker",
        "exampleEn": "a musician"
      },
      {
        "key": "farge1",
        "labelNo": "Farge 1",
        "labelEn": "Color 1",
        "exampleNo": "blå",
        "exampleEn": "blue"
      },
      {
        "key": "farge2",
        "labelNo": "Farge 2",
        "labelEn": "Color 2",
        "exampleNo": "oransje",
        "exampleEn": "orange"
      }
    ]
  },
  {
    "id": "img-portrait-lifestyle-011",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Lifestyle",
    "subcategoryEn": "Lifestyle",
    "titleNo": "Lifestyle-portrett på kafé",
    "titleEn": "Lifestyle portrait at café",
    "promptNo": "Naturlig lifestyle-portrett av [person] på en hyggelig kafé, sittende ved vinduet med kaffe, mykt dagslys, uformell stemning, autentisk og varm følelse, fotorealistisk",
    "promptEn": "Natural lifestyle portrait of [person] at a cozy café, sitting by the window with coffee, soft daylight, casual mood, authentic and warm feeling, photorealistic",
    "tagsNo": [
      "lifestyle",
      "kafé",
      "kaffe",
      "naturlig",
      "uformell"
    ],
    "tagsEn": [
      "lifestyle",
      "cafe",
      "coffee",
      "natural",
      "casual"
    ],
    "useCasesNo": [
      "Personlig merkevare",
      "sosiale medier",
      "blogg"
    ],
    "useCasesEn": [
      "Personal brand",
      "social media",
      "blog"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en ung kvinne som leser en bok",
        "exampleEn": "a young woman reading a book"
      }
    ]
  },
  {
    "id": "img-portrait-lifestyle-012",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Lifestyle",
    "subcategoryEn": "Lifestyle",
    "titleNo": "Hjemmekontor-portrett",
    "titleEn": "Home office portrait",
    "promptNo": "Moderne hjemmekontor-portrett av [person], sitter ved et ryddig skrivebord med laptop, naturlig lys fra vindu, varme nøytrale farger, profesjonell men avslappet stemning",
    "promptEn": "Modern home office portrait of [person], sitting at a tidy desk with laptop, natural window light, warm neutral colors, professional but relaxed mood",
    "tagsNo": [
      "hjemmekontor",
      "remote work",
      "laptop",
      "portrett"
    ],
    "tagsEn": [
      "home office",
      "remote work",
      "laptop",
      "portrait"
    ],
    "useCasesNo": [
      "LinkedIn",
      "firma",
      "innholdsproduksjon"
    ],
    "useCasesEn": [
      "LinkedIn",
      "company",
      "content creation"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en konsulent som jobber hjemmefra",
        "exampleEn": "a consultant working from home"
      }
    ]
  },
  {
    "id": "img-portrait-editorial-013",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Editorial",
    "subcategoryEn": "Editorial",
    "titleNo": "Magasinportrett med dramatisk lys",
    "titleEn": "Magazine portrait with dramatic light",
    "promptNo": "Editorial magasinportrett av [person], sterk komposisjon, dramatisk sidelys, tekstur i hud og klær, premium mote- og kulturmagasin-stil, fotorealistisk",
    "promptEn": "Editorial magazine portrait of [person], strong composition, dramatic side light, texture in skin and clothing, premium fashion and culture magazine style, photorealistic",
    "tagsNo": [
      "editorial",
      "magasin",
      "dramatisk",
      "mote"
    ],
    "tagsEn": [
      "editorial",
      "magazine",
      "dramatic",
      "fashion"
    ],
    "useCasesNo": [
      "Magasin",
      "kampanje",
      "artistprofil"
    ],
    "useCasesEn": [
      "Magazine",
      "campaign",
      "artist profile"
    ],
    "genre": "portrait",
    "difficulty": "avansert",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en skuespiller i svart skjorte",
        "exampleEn": "an actor in black shirt"
      }
    ]
  },
  {
    "id": "img-portrait-editorial-014",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Editorial",
    "subcategoryEn": "Editorial",
    "titleNo": "Film-noir portrett",
    "titleEn": "Film noir portrait",
    "promptNo": "Klassisk film-noir portrett av [person], hardt sidelys gjennom persienner, sterke skygger, svart-hvitt preg, mystisk stemning, høy kontrast, kinomatisk",
    "promptEn": "Classic film noir portrait of [person], hard side light through blinds, strong shadows, black-and-white feel, mysterious mood, high contrast, cinematic",
    "tagsNo": [
      "film noir",
      "svart hvitt",
      "skygger",
      "kino"
    ],
    "tagsEn": [
      "film noir",
      "black and white",
      "shadows",
      "cinematic"
    ],
    "useCasesNo": [
      "Plakat",
      "kunstprosjekt",
      "editorial"
    ],
    "useCasesEn": [
      "Poster",
      "art project",
      "editorial"
    ],
    "genre": "portrait",
    "difficulty": "avansert",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "3:2",
    "lens": "50mm-leica",
    "lighting": "cinema-noir"
  },
  {
    "id": "img-portrait-fitness-015",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Fitness / helse",
    "subcategoryEn": "Fitness / health",
    "titleNo": "Fitness-portrett i treningsstudio",
    "titleEn": "Fitness portrait in gym",
    "promptNo": "Energisk fitness-portrett av [person] i et moderne treningsstudio, dramatisk men naturlig lys, svetteglans, sterk og sunn utstråling, skarp fotorealisme",
    "promptEn": "Energetic fitness portrait of [person] in a modern gym, dramatic but natural light, subtle sweat sheen, strong and healthy look, sharp photorealism",
    "tagsNo": [
      "fitness",
      "trening",
      "styrke",
      "helse"
    ],
    "tagsEn": [
      "fitness",
      "training",
      "strength",
      "health"
    ],
    "useCasesNo": [
      "PT-profil",
      "treningssenter",
      "sosiale medier"
    ],
    "useCasesEn": [
      "PT profile",
      "gym",
      "social media"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en personlig trener",
        "exampleEn": "a personal trainer"
      }
    ]
  },
  {
    "id": "img-portrait-beauty-016",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Beauty / close-up",
    "subcategoryEn": "Beauty / close-up",
    "titleNo": "Beauty close-up med naturlig hud",
    "titleEn": "Beauty close-up with natural skin",
    "promptNo": "Nærbilde beauty-portrett av [person], ekstrem detalj i hud og øyne, mykt studiolyss, naturlig makeup, ren kommersiell skjønnhetsfotografering, fotorealistisk",
    "promptEn": "Close-up beauty portrait of [person], extreme detail in skin and eyes, soft studio light, natural makeup, clean commercial beauty photography, photorealistic",
    "tagsNo": [
      "beauty",
      "nærbilde",
      "hud",
      "makeup",
      "skjønnhet"
    ],
    "tagsEn": [
      "beauty",
      "close-up",
      "skin",
      "makeup"
    ],
    "useCasesNo": [
      "Skjønnhetsmerke",
      "kampanje",
      "magasin"
    ],
    "useCasesEn": [
      "Beauty brand",
      "campaign",
      "magazine"
    ],
    "genre": "portrait",
    "difficulty": "avansert",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "1:1",
    "lens": "100mm-macro",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en kvinne med naturlig makeup",
        "exampleEn": "a woman with natural makeup"
      }
    ]
  },
  {
    "id": "img-portrait-family-017",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Familie / personlig",
    "subcategoryEn": "Family / personal",
    "titleNo": "Varmt familieportrett (forelder og barn)",
    "titleEn": "Warm family portrait (parent and child)",
    "promptNo": "Varmt og naturlig portrett av [person] med [barn], tett samspill, mykt naturlig lys, nøytrale klær, ekte følelser, tidløs familiefotostil",
    "promptEn": "Warm and natural portrait of [person] with [child], close connection, soft natural light, neutral clothing, genuine emotions, timeless family photo style",
    "tagsNo": [
      "familie",
      "barn",
      "forelder",
      "varm",
      "naturlig"
    ],
    "tagsEn": [
      "family",
      "child",
      "parent",
      "warm",
      "natural"
    ],
    "useCasesNo": [
      "Familiealbum",
      "kort",
      "personlig"
    ],
    "useCasesEn": [
      "Family album",
      "cards",
      "personal"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Forelder",
        "labelEn": "Parent",
        "exampleNo": "en mor",
        "exampleEn": "a mother"
      },
      {
        "key": "barn",
        "labelNo": "Barn",
        "labelEn": "Child",
        "exampleNo": "et lite barn",
        "exampleEn": "a small child"
      }
    ]
  },
  {
    "id": "img-portrait-corporate-018",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "LinkedIn / business",
    "subcategoryEn": "LinkedIn / business",
    "titleNo": "Juridisk/finans profilportrett",
    "titleEn": "Legal/finance profile portrait",
    "promptNo": "Tillitsvekkende profilportrett av [person] i [antrekk], sober mørk blå bakgrunn, klassisk studiobelysning, alvorlig men vennlig uttrykk, premium corporate stil",
    "promptEn": "Trustworthy profile portrait of [person] in [outfit], sober dark blue background, classic studio lighting, serious but friendly expression, premium corporate style",
    "tagsNo": [
      "advokat",
      "finans",
      "corporate",
      "tillit"
    ],
    "tagsEn": [
      "lawyer",
      "finance",
      "corporate",
      "trust"
    ],
    "useCasesNo": [
      "Advokatprofil",
      "finans",
      "styreside"
    ],
    "useCasesEn": [
      "Lawyer profile",
      "finance",
      "board page"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en advokat i 45-årene",
        "exampleEn": "a lawyer in her mid 40s"
      },
      {
        "key": "antrekk",
        "labelNo": "Antrekk",
        "labelEn": "Outfit",
        "exampleNo": "mørk blazer og hvit skjorte",
        "exampleEn": "dark blazer and white shirt"
      }
    ]
  },
  {
    "id": "img-portrait-creative-019",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Kreativ",
    "subcategoryEn": "Creative",
    "titleNo": "Kunstnerportrett i atelier",
    "titleEn": "Artist portrait in studio atelier",
    "promptNo": "Karakterfullt portrett av [person] i et kunstneratelier, omgitt av verktøy og materialer, naturlig sidelys, autentisk kreativ atmosfære, dokumentarisk men estetisk",
    "promptEn": "Character-rich portrait of [person] in an artist atelier, surrounded by tools and materials, natural side light, authentic creative atmosphere, documentary yet aesthetic",
    "tagsNo": [
      "kunstner",
      "atelier",
      "kreativ",
      "håndverk"
    ],
    "tagsEn": [
      "artist",
      "atelier",
      "creative",
      "craft"
    ],
    "useCasesNo": [
      "Portefølje",
      "intervju",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Portfolio",
      "interview",
      "social media"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en keramiker",
        "exampleEn": "a ceramic artist"
      }
    ]
  },
  {
    "id": "img-portrait-chef-020",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Yrkesportrett",
    "subcategoryEn": "Professional",
    "titleNo": "Kokk i restaurantkjøkken",
    "titleEn": "Chef in restaurant kitchen",
    "promptNo": "Autentisk portrett av [person] på et restaurantkjøkken, iført kokkejakke, varmt praktisk lys, damp og bevegelse i bakgrunnen, stolthet og håndverk, fotorealistisk",
    "promptEn": "Authentic portrait of [person] in a restaurant kitchen, wearing chef jacket, warm practical light, steam and motion in background, pride and craft, photorealistic",
    "tagsNo": [
      "kokk",
      "restaurant",
      "kjøkken",
      "yrke"
    ],
    "tagsEn": [
      "chef",
      "restaurant",
      "kitchen",
      "profession"
    ],
    "useCasesNo": [
      "Restaurant",
      "PR",
      "meny/nettside"
    ],
    "useCasesEn": [
      "Restaurant",
      "PR",
      "menu/website"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "auto",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en norsk kokk",
        "exampleEn": "a Norwegian chef"
      }
    ]
  },
  {
    "id": "img-portrait-doctor-021",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Yrkesportrett",
    "subcategoryEn": "Professional",
    "titleNo": "Helsepersonell-portrett",
    "titleEn": "Healthcare professional portrait",
    "promptNo": "Tillitsvekkende portrett av [person] i klinikkmiljø, lys og ren bakgrunn, myk naturlig belysning, vennlig og kompetent uttrykk, profesjonell helsekommunikasjon",
    "promptEn": "Trustworthy portrait of [person] in a clinic environment, bright clean background, soft natural lighting, friendly and competent expression, professional healthcare communication",
    "tagsNo": [
      "helse",
      "lege",
      "tannlege",
      "klinikk",
      "tillit"
    ],
    "tagsEn": [
      "healthcare",
      "doctor",
      "dentist",
      "clinic",
      "trust"
    ],
    "useCasesNo": [
      "Klinikk-nettside",
      "bookingprofil",
      "LinkedIn"
    ],
    "useCasesEn": [
      "Clinic website",
      "booking profile",
      "LinkedIn"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en tannlege i hvit frakk",
        "exampleEn": "a dentist in white coat"
      }
    ]
  },
  {
    "id": "img-portrait-teacher-022",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Yrkesportrett",
    "subcategoryEn": "Professional",
    "titleNo": "Lærer/foredragsholder-portrett",
    "titleEn": "Teacher/speaker portrait",
    "promptNo": "Engasjerende portrett av [person] i et lyst klasserom eller foredragssal, naturlig smil, smart casual antrekk, troverdig og varm formidling, fotorealistisk",
    "promptEn": "Engaging portrait of [person] in a bright classroom or lecture hall, natural smile, smart casual outfit, trustworthy and warm communication, photorealistic",
    "tagsNo": [
      "lærer",
      "foredragsholder",
      "kurs",
      "skole"
    ],
    "tagsEn": [
      "teacher",
      "speaker",
      "course",
      "school"
    ],
    "useCasesNo": [
      "Kursnettside",
      "konferanse",
      "LinkedIn"
    ],
    "useCasesEn": [
      "Course website",
      "conference",
      "LinkedIn"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en foredragsholder",
        "exampleEn": "a public speaker"
      }
    ]
  },
  {
    "id": "img-portrait-couple-023",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Par / personlig",
    "subcategoryEn": "Couple / personal",
    "titleNo": "Naturlig parportrett utendørs",
    "titleEn": "Natural couple portrait outdoors",
    "promptNo": "Naturlig og varm portrett av [par] utendørs i [miljø], mykt kveldslys, ekte samspill og smil, elegante nøytrale klær, tidløs stil",
    "promptEn": "Natural and warm portrait of [couple] outdoors in [environment], soft evening light, genuine interaction and smiles, elegant neutral clothing, timeless style",
    "tagsNo": [
      "par",
      "forlovelse",
      "kjærlighet",
      "utendørs"
    ],
    "tagsEn": [
      "couple",
      "engagement",
      "love",
      "outdoor"
    ],
    "useCasesNo": [
      "Forlovelse",
      "save the date",
      "personlig"
    ],
    "useCasesEn": [
      "Engagement",
      "save the date",
      "personal"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "par",
        "labelNo": "Par",
        "labelEn": "Couple",
        "exampleNo": "et ungt par",
        "exampleEn": "a young couple"
      },
      {
        "key": "miljø",
        "labelNo": "Miljø",
        "labelEn": "Environment",
        "exampleNo": "en norsk eng ved sjøen",
        "exampleEn": "a Norwegian meadow by the sea"
      }
    ]
  },
  {
    "id": "img-portrait-senior-024",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Karakterportrett",
    "subcategoryEn": "Character portrait",
    "titleNo": "Verdig portrett av eldre person",
    "titleEn": "Dignified portrait of an older person",
    "promptNo": "Verdig og vakker portrett av [person], rikelig naturlig lys, tydelige livslinjer og karakter i ansiktet, rolig uttrykk, respektfull dokumentarisk stil, fotorealistisk",
    "promptEn": "Dignified and beautiful portrait of [person], rich natural light, visible life lines and character in the face, calm expression, respectful documentary style, photorealistic",
    "tagsNo": [
      "eldre",
      "senior",
      "karakter",
      "verdighet"
    ],
    "tagsEn": [
      "older",
      "senior",
      "character",
      "dignity"
    ],
    "useCasesNo": [
      "Familie",
      "dokumentar",
      "portefølje"
    ],
    "useCasesEn": [
      "Family",
      "documentary",
      "portfolio"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en eldre kvinne med hvitt hår",
        "exampleEn": "an older woman with white hair"
      }
    ]
  },
  {
    "id": "img-portrait-child-025",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Familie / personlig",
    "subcategoryEn": "Family / personal",
    "titleNo": "Barneportrett med naturlig lys",
    "titleEn": "Child portrait with natural light",
    "promptNo": "Mykt og naturlig portrett av [barn], lekent men rolig uttrykk, naturlig lys fra vindu, enkel bakgrunn, tidløs og varm barnfotostil",
    "promptEn": "Soft and natural portrait of [child], playful but calm expression, natural window light, simple background, timeless and warm child photography style",
    "tagsNo": [
      "barn",
      "barneportrett",
      "naturlig lys"
    ],
    "tagsEn": [
      "child",
      "kids portrait",
      "natural light"
    ],
    "useCasesNo": [
      "Familiealbum",
      "gave",
      "minne"
    ],
    "useCasesEn": [
      "Family album",
      "gift",
      "memory"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "nordic-overcast",
    "variables": [
      {
        "key": "barn",
        "labelNo": "Barn",
        "labelEn": "Child",
        "exampleNo": "et smilende barn i 5-årsalderen",
        "exampleEn": "a smiling 5-year-old child"
      }
    ]
  },
  {
    "id": "img-portrait-street-026",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Street style",
    "subcategoryEn": "Street style",
    "titleNo": "Street-style portrett i byen",
    "titleEn": "Street-style portrait in the city",
    "promptNo": "Stilig street-style portrett av [person] i [by], naturlig bymiljø, moteprofil, 35mm dokumentarisk følelse, naturlig lys, kul og moderne estetikk",
    "promptEn": "Stylish street-style portrait of [person] in [city], natural urban environment, fashion profile, 35mm documentary feel, natural light, cool modern aesthetic",
    "tagsNo": [
      "street style",
      "by",
      "mote",
      "urban"
    ],
    "tagsEn": [
      "street style",
      "city",
      "fashion",
      "urban"
    ],
    "useCasesNo": [
      "Instagram",
      "mote",
      "personlig merkevare"
    ],
    "useCasesEn": [
      "Instagram",
      "fashion",
      "personal brand"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "auto",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en mann i lang frakk",
        "exampleEn": "a man in a long coat"
      },
      {
        "key": "by",
        "labelNo": "By",
        "labelEn": "City",
        "exampleNo": "Oslo",
        "exampleEn": "Oslo"
      }
    ]
  },
  {
    "id": "img-portrait-music-027",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Kreativ",
    "subcategoryEn": "Creative",
    "titleNo": "Musiker promo-portrett",
    "titleEn": "Musician promo portrait",
    "promptNo": "Atmosfærisk promo-portrett av [person], musiker med [instrument], scenelys i bakgrunnen, dramatisk stemning, sterk identitet, redaksjonell musikkfotostil",
    "promptEn": "Atmospheric promo portrait of [person], musician with [instrument], stage lights in background, dramatic mood, strong identity, editorial music photography style",
    "tagsNo": [
      "musiker",
      "promo",
      "artist",
      "scene"
    ],
    "tagsEn": [
      "musician",
      "promo",
      "artist",
      "stage"
    ],
    "useCasesNo": [
      "Pressebilde",
      "Spotify",
      "plakat"
    ],
    "useCasesEn": [
      "Press photo",
      "Spotify",
      "poster"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "50mm-leica",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en gitarist",
        "exampleEn": "a guitarist"
      },
      {
        "key": "instrument",
        "labelNo": "Instrument",
        "labelEn": "Instrument",
        "exampleNo": "elgitar",
        "exampleEn": "electric guitar"
      }
    ]
  },
  {
    "id": "img-portrait-sport-028",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Sport",
    "subcategoryEn": "Sport",
    "titleNo": "Idrettsutøver-portrett",
    "titleEn": "Athlete portrait",
    "promptNo": "Kraftfullt portrett av [person], idrettsutøver i [sport], intens blikk, dramatisk studiobelysning, svette og energi, premium sportsfotoprofil",
    "promptEn": "Powerful portrait of [person], athlete in [sport], intense gaze, dramatic studio lighting, sweat and energy, premium sports photo profile",
    "tagsNo": [
      "sport",
      "idrett",
      "styrke",
      "profil"
    ],
    "tagsEn": [
      "sport",
      "athlete",
      "strength",
      "profile"
    ],
    "useCasesNo": [
      "Klubbprofil",
      "sponsor",
      "sosiale medier"
    ],
    "useCasesEn": [
      "Club profile",
      "sponsor",
      "social media"
    ],
    "genre": "portrait",
    "difficulty": "middels",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "cinema-noir",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en kvinnelig fotballspiller",
        "exampleEn": "a female football player"
      },
      {
        "key": "sport",
        "labelNo": "Sport",
        "labelEn": "Sport",
        "exampleNo": "fotballdrakt",
        "exampleEn": "football kit"
      }
    ]
  },
  {
    "id": "img-portrait-travel-029",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Reise",
    "subcategoryEn": "Travel",
    "titleNo": "Reiseportrett i ikonisk by",
    "titleEn": "Travel portrait in iconic city",
    "promptNo": "Reiseportrett av [person] i [sted], naturlig øyeblikk, ikonisk bakgrunn litt uskarp, reisemagasin-stil, varmt lys, autentisk uttrykk",
    "promptEn": "Travel portrait of [person] in [place], natural moment, iconic background slightly blurred, travel magazine style, warm light, authentic expression",
    "tagsNo": [
      "reise",
      "travel",
      "by",
      "turist",
      "ferie"
    ],
    "tagsEn": [
      "travel",
      "city",
      "tourism",
      "vacation"
    ],
    "useCasesNo": [
      "Reiseblogg",
      "sosiale medier",
      "minne"
    ],
    "useCasesEn": [
      "Travel blog",
      "social media",
      "memory"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "35mm-f2",
    "lighting": "golden-hour",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en reisende med ryggsekk",
        "exampleEn": "a traveler with backpack"
      },
      {
        "key": "sted",
        "labelNo": "Sted",
        "labelEn": "Place",
        "exampleNo": "Paris",
        "exampleEn": "Paris"
      }
    ]
  },
  {
    "id": "img-portrait-minimal-030",
    "mediaType": "image",
    "categoryId": "portrait",
    "categoryNo": "Portrett",
    "categoryEn": "Portrait",
    "subcategoryNo": "Studio",
    "subcategoryEn": "Studio",
    "titleNo": "Minimalistisk portrett med fargebakgrunn",
    "titleEn": "Minimalist portrait with color backdrop",
    "promptNo": "Minimalistisk studioportrett av [person] foran en jevn [farge]-bakgrunn, moderne grafisk uttrykk, rent lys, skarp styling, perfekt til profil og kampanje",
    "promptEn": "Minimalist studio portrait of [person] in front of a solid [color] backdrop, modern graphic look, clean light, sharp styling, perfect for profile and campaign",
    "tagsNo": [
      "minimalistisk",
      "fargebakgrunn",
      "studio",
      "grafisk"
    ],
    "tagsEn": [
      "minimalist",
      "color backdrop",
      "studio",
      "graphic"
    ],
    "useCasesNo": [
      "Kampanje",
      "profil",
      "plakat"
    ],
    "useCasesEn": [
      "Campaign",
      "profile",
      "poster"
    ],
    "genre": "portrait",
    "difficulty": "enkel",
    "status": "active",
    "recommendedTier": "studio_hd",
    "aspectRatio": "4:5",
    "lens": "85mm-f1.4",
    "lighting": "studio-softbox",
    "variables": [
      {
        "key": "person",
        "labelNo": "Person",
        "labelEn": "Person",
        "exampleNo": "en designer",
        "exampleEn": "a designer"
      },
      {
        "key": "farge",
        "labelNo": "Bakgrunnsfarge",
        "labelEn": "Background color",
        "exampleNo": "terracotta",
        "exampleEn": "terracotta"
      }
    ]
  }
];
