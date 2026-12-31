import React from 'react';
import type { MainTabId } from '../types/studio';
import { IphoneInstallSteps } from './InstallHelp';
import { ReportProblem } from './ReportProblem';

interface HelpTask {
  tab: MainTabId;
  title: string;
  steps: string[];
}

const HELP_TASKS: HelpTask[] = [
  {
    tab: 'studio',
    title: 'Lag et nytt bilde',
    steps: ['Skriv hva du vil se, på vanlig norsk.', 'Trykk «Lag bilde».', 'Trykk «Lagre» når du er fornøyd, eller «Endre» for å justere.'],
  },
  {
    tab: 'darkroom',
    title: 'Endre et bilde',
    steps: ['Velg et bilde, eller last opp ditt eget.', 'Skriv hva som skal endres, eller mal over stedet det gjelder.', 'Endringen lagres som en ny versjon. Du kan alltid gå tilbake til originalen.'],
  },
  {
    tab: 'restore',
    title: 'Restaurer et gammelt bilde',
    steps: ['Ta bilde av papirbildet i dagslys fra siden, uten blits.', 'Dra hjørnene til kanten av papiret, og trykk «Rens bildet».', 'Trykk på flekker som står igjen. Bruk AI bare når noe er ødelagt.'],
  },
  {
    tab: 'linkedin',
    title: 'Profilbilde',
    steps: ['Last opp et bilde av deg selv, helst tatt i dagslys.', 'Velg klær og bakgrunn.', 'Trykk «Lag profilbilde».'],
  },
  {
    tab: 'interior',
    title: 'Interiør',
    steps: ['Last opp et bilde av rommet, eller start uten.', 'Velg romtype og stil, og skriv hva du ønsker.', 'Gå videre, og trykk «Lag bilde».'],
  },
  {
    tab: 'video',
    title: 'Video',
    steps: ['Velg et bilde.', 'Velg hvordan kameraet skal bevege seg.', 'Trykk «Lag video».'],
  },
];

const QUESTIONS: Array<{ q: string; a: React.ReactNode }> = [
  { q: 'Hvordan får jeg appen på iPhone?', a: <IphoneInstallSteps /> },
  {
    q: 'Hvordan restaurerer jeg et gammelt papirbilde?',
    a: (
      <ol className="list-decimal space-y-2 pl-5">
        <li>Legg bildet flatt ved et vindu. Slå av blits og taklampe, og hold mobilen rett over.</li>
        <li>Er papiret blankt, ta to til fire bilder fra litt ulik vinkel, så gjenskinnet flytter seg.</li>
        <li>Velg «Restaurer et gammelt bilde», og last opp det beste. Dra hjørnene til kanten av papiret.</li>
        <li>Trykk «Legg til bilder» for å ta med de andre. Appen bruker delene uten gjenskinn.</li>
        <li>Trykk «Rens bildet». Det er gratis, og ansiktene tegnes ikke på nytt.</li>
        <li>Fjern flekker som står igjen med «Fjern flekker». Bruk AI bare når noe mangler, for den kan gjette feil på ansikter.</li>
        <li>Trykk «Lagre», eller «Lagre før og etter i ett bilde» for å dele begge.</li>
      </ol>
    ),
  },
  { q: 'Hvor lagres bildene mine?', a: 'I kontoen din når du er logget inn og godkjent. Ellers bare i nettleseren du bruker, og da kan de forsvinne hvis du sletter nettleserdata.' },
  { q: 'Kan andre se bildene mine?', a: 'Andre brukere av appen kan ikke se dem. Når du lager eller endrer bilder, sendes teksten og bildet til tjenesten som lager bildet.' },
  { q: 'Koster det noe?', a: 'Uten nøkkel eller kode er alt gratis. Med en betalt nøkkel koster de fleste bilder under én krone, og video mer. Du ser hva du har brukt under Meg og Forbruk.' },
  { q: 'Bildet ble ikke slik jeg ville. Hva gjør jeg?', a: 'Beskriv én ting mer: lyset, stedet eller klærne. Du kan også trykke «Endre» og skrive bare det som skal bli annerledes.' },
  { q: 'Hvorfor tar det lang tid?', a: 'Gratistjenesten har av og til kø. Vent litt, og prøv igjen hvis du får en feilmelding.' },
];

export const HelpView: React.FC<{ onNavigateTab: (tab: MainTabId) => void }> = ({ onNavigateTab }) => (
  <main className="mx-auto max-w-3xl space-y-8 px-4 py-6 lg:py-10">
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-white">Slik gjør du det</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {HELP_TASKS.map((task) => (
          <article key={task.tab} className="flex flex-col gap-3 rounded-2xl bg-[#141824] p-4">
            <h3 className="text-base font-semibold text-white">{task.title}</h3>
            <ol className="flex-1 list-decimal space-y-1.5 pl-5 text-sm text-zinc-300">
              {task.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <button
              type="button"
              onClick={() => onNavigateTab(task.tab)}
              className="self-start rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              Prøv
            </button>
          </article>
        ))}
      </div>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-white">Spørsmål</h2>
      <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#141824]">
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} className="px-4">
            <summary className="cursor-pointer py-3.5 text-base text-white">{q}</summary>
            <div className="pb-4 text-sm leading-relaxed text-zinc-300">{a}</div>
          </details>
        ))}
      </div>
    </section>
    <ReportProblem />
  </main>
);
