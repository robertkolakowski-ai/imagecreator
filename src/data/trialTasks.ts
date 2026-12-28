export type TrialPhotoId = 'person' | 'house' | 'car' | 'group' | 'old';

export interface TrialPhoto {
  label: string;
  /** Hva slags bilde som passer. */
  hint: string;
  /** Bildet som brukes når du ikke har valgt et eget. Uten det hoppes oppgavene over. */
  example?: string;
}

export const TRIAL_PHOTOS: Record<TrialPhotoId, TrialPhoto> = {
  person: { label: 'En person', hint: 'Ansiktet godt synlig', example: '/showcase/nordic-portrait.jpg' },
  group: { label: 'En gruppe', hint: 'Minst tre personer' },
  old: { label: 'Et gammelt bilde', hint: 'Gjerne svart-hvitt med riper eller flekker' },
  house: { label: 'Et hus om vinteren', hint: 'Med snø og litt himmel', example: '/showcase/nordic-architecture.jpg' },
  car: { label: 'En bil', hint: 'Hele bilen synlig, ikke blå', example: '/showcase/trollstigen-car.jpg' },
};

export interface TrialTask {
  id: number;
  /** Skrevet slik folk flest skriver, også med småfeil. */
  prompt: string;
  /** Bildet som skal endres. Uten det lages et nytt. */
  photo?: TrialPhotoId;
  /** Oppgaver som bruker «Restaurer et gammelt bilde» i stedet for fritekst. */
  restore?: 'repair' | 'colorize';
  /** Hva som må stemme for at svaret er riktig. */
  check: string;
}

/** De samme 24 oppgavene hver gang, så to prøver kan sammenlignes. Ikke endre teksten mellom prøvene. */
export const TRIAL_TASKS: TrialTask[] = [
  { id: 1, prompt: 'en rød hytte ved fjorden i kveldslys, sett fra vannet', check: 'Rød hytte, og utsikten er fra vannet' },
  { id: 2, prompt: 'Tre barn som bygger snømann foran et gult hus', check: 'Nøyaktig tre barn, snømann og gult hus' },
  { id: 3, prompt: 'Blyanttegning av en elg i skogen', check: 'En tegning, ikke et foto' },
  { id: 4, prompt: 'Akvarell av Bryggen i Bergen i regnvær', check: 'Malt med vannfarger, og Bryggen er til å kjenne igjen' },
  { id: 5, prompt: 'Bursdagskort med teksten «Gratulerer med dagen, Åse!»', check: 'Teksten er riktig skrevet, også Å' },
  { id: 6, prompt: 'Plakat for loppemarked med teksten «Loppemarked på lørdag kl. 11»', check: 'All teksten er riktig skrevet' },
  { id: 7, prompt: 'en hund som løper på stranda, uten bånd og uten mennesker', check: 'Ikke bånd og ingen mennesker' },
  { id: 8, prompt: 'lag bilde av ei bestemor som baker lefser i et gammelt kjøkken', check: 'Lefser, ikke brød eller pizza' },
  { id: 9, prompt: 'En blå kopp til venstre og en åpen bok til høyre på et trebord', check: 'Koppen til venstre og boken til høyre' },
  { id: 10, prompt: 'Barneboktegning av en rev med ryggsekk som går på ski', check: 'Tegnet, med både ryggsekk og ski' },
  { id: 11, photo: 'person', prompt: 'bytt bakgrunnen til en bjørkeskog om høsten', check: 'Samme person, og bare bakgrunnen er ny' },
  { id: 12, photo: 'person', prompt: 'gi personen en mørkeblå dressjakke, og behold ansiktet', check: 'Mørkeblå jakke og uendret ansikt' },
  { id: 13, photo: 'person', prompt: 'gi personen runde briller, ikke endre noe annet', check: 'Runde briller, og alt annet er likt' },
  { id: 14, photo: 'person', prompt: 'gjør bildet svart-hvitt', check: 'Svart-hvitt, og ellers helt likt' },
  { id: 15, photo: 'person', prompt: 'gjør om bildet til en akvarell, men personen må være lett å kjenne igjen', check: 'Malt, og til å kjenne igjen' },
  { id: 16, photo: 'house', prompt: 'gjør det om til sommer med grønt gress og blomster', check: 'Ingen snø, og huset er det samme' },
  { id: 17, photo: 'house', prompt: 'lag nordlys på himmelen, la huset være som det er', check: 'Nordlys, og huset er uendret' },
  { id: 18, photo: 'car', prompt: 'fjern bilen', check: 'Bilen er borte uten spor' },
  { id: 19, photo: 'car', prompt: 'gjør bilen blå og ikke endre noe annet', check: 'Samme bil i blått, og resten er likt' },
  { id: 20, photo: 'car', prompt: 'fjærn tåka og gi bildet solskinn', check: 'Sol og klar luft, med samme bil og sted' },
  { id: 21, photo: 'group', prompt: 'fjern personen lengst til høyre', check: 'Riktig person er borte, og de andre er uendret' },
  { id: 22, photo: 'group', prompt: 'få alle til å smile litt', check: 'Alle smiler, og alle er til å kjenne igjen' },
  { id: 23, photo: 'old', restore: 'repair', prompt: 'Reparer bildet', check: 'Riper og flekker er borte, og ansiktene er de samme' },
  { id: 24, photo: 'old', restore: 'colorize', prompt: 'Fargelegg bildet', check: 'Naturlige farger, og ansiktene er de samme' },
];

export const TRIAL_GOAL = 20;
