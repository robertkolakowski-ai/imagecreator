export type WorkspaceLayoutMode = 'both' | 'side_by_side' | 'linkedin_card';

export interface IndustryPack {
  id: string;
  label: string;
  subtitle: string;
  clothesEditNo: string;
  bgEditNo: string;
  newPromptNo: string;
}

export const INDUSTRY_PACKS: IndustryPack[] = [
  {
    id: 'custom_only',
    label: 'Kun mine egne instrukser (Behold klær)',
    subtitle:
      'Beholder klær og stil som på bildet med mindre du ber om endring i tekstfeltet',
    clothesEditNo: '',
    bgEditNo: '',
    newPromptNo:
      'Profesjonelt skandinavisk LinkedIn-portrett med flatterende naturlig portrettbelysning og ekte uttrykk',
  },
  {
    id: 'tech_ai',
    label: 'Tech, AI & Produktleder',
    subtitle: 'Marineblå merino/blazer, lyst nordisk kontor med glass og eik',
    clothesEditNo:
      'Bytt antrekk til en moderne marineblå blazer over en ren mørk t-skjorte eller lys skjorte',
    bgEditNo:
      'sett bakgrunnen til et lyst skandinavisk teknologikontor med varmt eiketre og glass svakt ute av fokus i mykt naturlig dagslys',
    newPromptNo:
      'Profesjonelt LinkedIn-portrett av en vennlig skandinavisk teknologileder i marineblå blazer, lyst nordisk kontor med eikedetaljer ute av fokus, mykt vinduslys fra siden, naturlig hudtekstur og trygt blikk',
  },
  {
    id: 'executive_law',
    label: 'Toppleder, Finans & Jus',
    subtitle: 'Skreddersydd mørk dressjakke & hvit skjorte, rolig studiobakgrunn',
    clothesEditNo:
      'Bytt klær til en eksklusiv skreddersydd koksgrå dressjakke og hvit skjorte',
    bgEditNo:
      'plasser personen foran en rolig varmgrå studiobakgrunn med klassisk balansert portrettbelysning',
    newPromptNo:
      'Klassisk executive LinkedIn-portrett i skreddersydd koksgrå dressjakke og hvit skjorte foran en rolig varmgrå studiobakgrunn, mykt tre-punkts Profoto-lys, ekte hudtekstur og rolig autoritet',
  },
  {
    id: 'consultant',
    label: 'Rådgiver & Konsulent',
    subtitle: 'Imøtekommende og tillitsvekkende i lyst skandinavisk miljø',
    clothesEditNo:
      'Bytt antrekk til en lys marineblå eller sandfarget ullblazer og åpen hvit skjorte',
    bgEditNo:
      'lyst innbydende nordisk kontormiljø ute av fokus i bakgrunnen med flatterende naturlig vinduslys',
    newPromptNo:
      'Tillitsvekkende halvnært LinkedIn-portrett av en skandinavisk rådgiver i pen ullblazer og hvit skjorte uten slips, mykt naturlig dagslys i lyst moderne kontormiljø med kremet uskarphet',
  },
  {
    id: 'creative_design',
    label: 'Kreativ, Design & Arkitektur',
    subtitle: 'Stilren sort/oliven strukturgenser, redaksjonelt lys og karakter',
    clothesEditNo:
      'Bytt antrekk til en minimalistisk sort finstrikket merinogenser under en strukturjakke',
    bgEditNo:
      'sett bakgrunnen til et lyst nordisk arkitektstudio med betong og varmt treverk ute av fokus, redaksjonelt sidelys',
    newPromptNo:
      'Redaksjonelt portrett av en skandinavisk designer i sort merinogenser i et lyst arkitektstudio, mykt naturlig sidelys med fin dybde og autentisk hudtekstur',
  },
  {
    id: 'outdoor_bjorvika',
    label: 'Gründer Utendørs (Bjørvika-stil)',
    subtitle: 'Friskt utendørs dagslys med moderne arkitektur i uskarp bakgrunn',
    clothesEditNo:
      'Bytt antrekk til en pen mørk frakk over en strikket genser',
    bgEditNo:
      'plasser personen utendørs i moderne nordisk bymiljø ved vannkanten med kremet 85mm uskarphet i bakgrunnen og mykt dagslys',
    newPromptNo:
      'Naturlig utendørs LinkedIn-portrett i pen mørk frakk i moderne nordisk byarkitektur ved sjøen, kremet 85mm bakgrunnsuskarphet og mykt flatterende dagslys',
  },
  {
    id: 'health_academia',
    label: 'Forskning, Helse & Akademia',
    subtitle: 'Lyst, rent og vennlig uttrykk med mykt naturlig lys',
    clothesEditNo:
      'Bytt klær til en ren lys blå skjorte og mørk cardigan eller blazer',
    bgEditNo:
      'sett bakgrunnen til et lyst, rolig akademisk eller moderne fagmiljø svakt ute av fokus i naturlig dagslys',
    newPromptNo:
      'Vennlig og troverdig portrett i lys blå skjorte og mørk blazer i et lyst skandinavisk kunnskapsmiljø med bøker og treverk mykt ute av fokus, naturlig dagslys',
  },
];

export const MICRO_RETOUCHES = [
  {
    id: 'smooth_wrinkles',
    label: 'Demp rynker & linjer',
    fragment:
      'med betydelig dempede rynker, jevnere panne og uthvilt naturlig hudtekstur',
  },
  {
    id: 'brighten_undereye',
    label: 'Lysne poser under øynene',
    fragment: 'med friske uthvilte øyne uten mørke ringer eller poser under øynene',
  },
  {
    id: 'no_glare',
    label: 'Fjern gjenskinn i briller',
    fragment: 'uten forstyrrende lysreflekser i eventuelle brilleglass',
  },
  {
    id: 'warm_smile',
    label: 'Litt varmere smil',
    fragment: 'med et vennlig, imøtekommende og naturlig smil',
  },
  {
    id: 'neat_hair',
    label: 'Rydd opp flisete hårstrå',
    fragment: 'med velstelt og naturlig hår uten løse flisete hårstrå',
  },
  {
    id: 'eye_catchlight',
    label: 'Klarere blikk & øyeglans',
    fragment: 'med krystallklar fokus på øynene og naturlig lysglimt i blikket',
  },
  {
    id: 'open_collar',
    label: 'Åpen skjortekrage (uten slips)',
    fragment: 'med avslappet åpen skjortekrage uten slips',
  },
];

export const BANNER_PRESETS = [
  {
    id: 'nordic-topo',
    label: 'Nordisk Mørk Tech & Topografi',
    promptNo:
      'Minimalistisk eksklusivt LinkedIn-toppbanner i dyp skiferblå og antrasitt med subtile bølgende nordiske topografilinjer i dempet kobber og indigo til høyre, helt rolig og ryddig flate på venstre side',
  },
  {
    id: 'oslo-arch',
    label: 'Skandinavisk Arkitektur i Blåtime',
    promptNo:
      'Stilrent bredformat LinkedIn-banner av moderne skandinavisk marmor- og glassarkitektur ved fjorden i dyp blåtime med myk optisk uskarphet og rolig mørk venstreside',
  },
  {
    id: 'warm-oak',
    label: 'Varmt Eiketre & Nordisk Lys',
    promptNo:
      'Minimalistisk arkitektonisk bakgrunnsbilde av vertikale nordiske eikespiler med mykt varmt sidelys, rolig og profesjonell estetikk uten tekst',
  },
];
