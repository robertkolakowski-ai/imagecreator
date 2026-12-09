import type { DarkroomToolTab } from '../DarkroomView';
import type { MainTabId } from '../../types/studio';
import type { TourChapter } from './types';

/** Kapitlene i omvisningen. Handlingene (navigasjon) sendes inn utenfra. */
export function buildTourChapters(
  onNavigateTab: (tab: MainTabId) => void,
  onOpenDarkroomTool: (tool: DarkroomToolTab) => void
): TourChapter[] {
  return [
    {
      id: 'studio',
      badge: '1 · Hovedrommet',
      title: 'Skaperstudioet – fra vanlig norsk setning til ferdig bilde',
      subtitle:
        'Her lager du helt nye bilder fra tekst eller redigerer egne bilder med full kontroll over kamera, linse og lys – uten at du trenger å kunne engelske faguttrykk.',
      costNote: '0,00 kr i gratismodus · 4–38 øre med Pro-nøkkel',
      ctaLabel: 'Åpne Skaperstudioet',
      action: () => onNavigateTab('studio'),
      steps: [
        {
          num: 1,
          title: 'Venstre kontrollpanel (Kamera, Sjanger & Bildeopplasting)',
          desc: 'Velg hvilken type bilde du vil lage (Fotorealisme, Portrett, Produkt, Kunst, 3D, Logo), velg bildeformat (f.eks. 16:9 bredformat eller 4:5 portrett) og optikk (f.eks. 85mm portrettlinse med uskarp bakgrunn). Du kan også laste opp et eget bilde her.',
        },
        {
          num: 2,
          title: 'Hovedlerretet med Før/Etter-sammenligning',
          desc: 'Midt på skjermen vises det ferdige bildet i full størrelse. Har du redigert et bilde eller lagt på fargeprofil, kan du dra skillelinjen frem og tilbake for å sammenligne Før og Etter.',
        },
        {
          num: 3,
          title: 'AI-Regissør & Hurtigknapper under bildet',
          desc: 'Ett klikk på «AI-Regissør» måler lysstyrke, kontrast, fargestikk og skarphet i bildet og gir deg 1-klikks automatisk forbedring. Herfra kan du også sende bildet rett til Pensel-redigering eller Video.',
        },
        {
          num: 4,
          title: 'Norsk Prompt-Coach nederst',
          desc: 'Skriv akkurat hva du ser for deg på helt vanlig norsk. Coachen gir deg en kvalitetsmåler (0–100) i sanntid og klikkbare forslag hvis du mangler f.eks. lyssetting eller bakgrunnsmiljø.',
        },
      ],
    },
    {
      id: 'linkedin',
      badge: '2 · Portrett & Karriere',
      title: 'LinkedIn Studio – gjør en vanlig selfie om til et studiobilde',
      subtitle:
        'I stedet for å betale 400–500 kr hos utenlandske portrett-apper, laster du opp et mobilbilde tatt i dagslys. Motoren beholder ditt ekte ansikt og bytter kun antrekk, lys og bakgrunn.',
      costNote: '0,00 kr via ZeroGPU · ~42 øre via fal.ai FLUX Kontext',
      ctaLabel: 'Åpne LinkedIn Studio',
      action: () => onNavigateTab('linkedin'),
      steps: [
        {
          num: 1,
          title: 'Last opp selfie med ansiktslås (FLUX.1 Kontext)',
          desc: 'Last opp et vanlig bilde av deg selv tatt ved et vindu. Spesialmodellen FLUX.1 Kontext låser øyne, ansiktsform og uttrykk slik at kollegaer kjenner deg igjen umiddelbart.',
        },
        {
          num: 2,
          title: '6 skandinaviske bransjestiler + mikro-justeringer',
          desc: 'Velg f.eks. «Tech & AI», «Toppleder & Jus» eller «Rådgiver», og kryss av for detaljer som «Fjern gjenskinn i briller», «Litt varmere smil» eller «Åpen skjortekrage uten slips».',
        },
        {
          num: 3,
          title: 'Live LinkedIn-sirkel med Øyehøyde-guide (38 %)',
          desc: 'Se bildet direkte inne i en ekte rund LinkedIn-ramme mens du finjusterer Zoom og plassering. Den grønne stiplede linjen viser nøyaktig hvor øynene bør ligge for best blikkontakt.',
        },
        {
          num: 4,
          title: 'Matchende Toppbanner (1584×396) & ferdig PNG-eksport',
          desc: 'Generer et rolig bakgrunnsbanner komponert slik at profilsirkelen til venstre aldri dekker motivet, og last ned ferdig beskjærte filer klar til opplasting.',
        },
      ],
    },
    {
      id: 'darkroom',
      badge: '3 · Presisjons-retusj & Utklipp',
      title: 'Mørkerom, Pensel-Redigering & 1-Klikks Bakgrunnsfjerner',
      subtitle:
        'Når 95 % av et bilde er perfekt, men du bare vil fjerne én ting, bytte farge på en jakke eller klippe ut motivet til gjennomsiktig PNG, bruker du Mørkerommets tre verktøyfaner.',
      costNote: 'Fargegrading & 4K: 0,00 kr · Utklipp/Pensel: 0 kr – 42 øre',
      ctaLabel: 'Åpne Mørkerom & Pensel',
      action: () => onOpenDarkroomTool('inpaint'),
      steps: [
        {
          num: 1,
          title: '3 verktøyfaner øverst på skjermen',
          desc: 'Bytt sømløst mellom «Lys, Farge & 4K», «Pensel-Redigering» og «Fjern Bakgrunn» på hvilket som helst bilde i studioet.',
        },
        {
          num: 2,
          title: 'Lilla Penselmaske med 100 % piksel-lås utenfor strøket',
          desc: 'Mal direkte over detaljen du vil endre. Etter at AI-en har tegnet det nye innholdet, smeltes det inn gjennom en myk 22px overgangsmaske slik at hver eneste piksel ellers i bildet forblir 100 % uendret.',
        },
        {
          num: 3,
          title: '1-Klikks Bakgrunnsfjerner (BiRefNet AI)',
          desc: 'Klipper ut personer, hårstrå og produkter med kirurgisk presisjon. Velg gjennomsiktig PNG (sjakkmønster), ren hvit nettbutikk-bakgrunn eller varmgrå/marineblå studiobakgrunn.',
        },
        {
          num: 4,
          title: 'Analog filmprofil (LUT) & 4K Master-oppskalering',
          desc: 'Gi bildet ekte Kodak Portra- eller Fuji-toner, finjuster optisk skarphet og eksporter oppskalert opptil 3840 px i PNG, JPG eller WebP.',
        },
      ],
    },
    {
      id: 'video',
      badge: '4 · Levende Film',
      title: 'Video Studio – gjør ethvert bilde om til en 5 sekunders video',
      subtitle:
        'Bruk et bilde du nettopp har laget i studioet (eller last opp et eget) som startbilde, velg kamerabevegelse og lag en ferdig video på sekunder.',
      costNote: '0,00 kr med innebygd HD Kino-motor / ZeroGPU · 1,60–3,80 kr med fal.ai',
      ctaLabel: 'Åpne Video Studio',
      action: () => onNavigateTab('video'),
      steps: [
        {
          num: 1,
          title: '4 videomotorer – fra 0 kr uten kø til Kling 2.6 Pro',
          desc: 'Velg «Studio Kino-Kameramotor HD» for lynrask gratis video rett i nettleseren uten ventetid, gratis «LTX-Video AI», eller flaggskipet «Kling 2.6 Pro» for levende ansikter og bevegelse.',
        },
        {
          num: 2,
          title: 'Kamerabevegelser & nordiske partikkeleffekter',
          desc: 'Velg mellom Rolig Kino-Zoom, Levende Portrett, Horisontal Panorering eller Kran-løft, og legg eventuelt til gyllent lysstøv, snø eller regn.',
        },
        {
          num: 3,
          title: 'Videospiller i loop & direkte nedlasting',
          desc: 'Se det ferdige klippet spilles av sømløst i høyre vindu og last det rett ned til PC eller mobil.',
        },
      ],
    },
    {
      id: 'agents',
      badge: '5 · Motoren under panseret',
      title: 'Slik jobber de 6 AI-agentene sammen',
      subtitle:
        'Grunnen til at korte norske setninger gir så realistiske bilder i denne appen, er at en kjede på 6 spesialiserte noder bearbeider bestillingen din før selve bildemotoren starter.',
      costNote: 'Alltid aktiv i bakgrunnen · 0,00 kr ekstra kostnad',
      ctaLabel: 'Utforsk Agent-grafen live',
      action: () => onNavigateTab('graph'),
      steps: [
        {
          num: 1,
          title: 'Steg 1–2: Norsk Språktolk & Norske Landemerker',
          desc: 'Oversetter norsk til presist engelsk studiospråk og kjenner igjen norske steder (som Operaen i Oslo, Trollstigen, Bryggen i Bergen og Preikestolen) med ekte arkitektur- og naturbeskrivelser.',
        },
        {
          num: 2,
          title: 'Steg 3: Virtuell Foto-Regissør (Kamera & Optikk)',
          desc: 'Legger automatisk på riktig kamerahus, brennvidde (f.eks. 85mm f/1.4 for portrett), naturlig hudtekstur og fysisk korrekt lyssetting.',
        },
        {
          num: 3,
          title: 'Steg 4: Master-Prompt & Kvalitetsfilter',
          desc: 'Setter sammen den komplette fagprompten og et negativt sikkerhetsfilter som hindrer plastikk-hud, feil hender og kunstige vannmerker.',
        },
        {
          num: 4,
          title: 'Steg 5–6: Smart Modell-Ruter & Feilsikker Fallback',
          desc: 'Velger automatisk FLUX Kontext ved bilderedigering, Ideogram V3 ved tekst/skilt, og FLUX Pro/Schnell ved foto. Hvis én gratisserver har full kø, bytter motoren automatisk til neste uten å krasje!',
        },
      ],
    },
  ];
}
