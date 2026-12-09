import React, { useEffect, useState } from 'react';
import { ImagePlus, Sofa, Sparkles } from 'lucide-react';
import { Button, Field, Select, TextArea, TextInput } from './ui';
import { buildInteriorPrompt, INTERIOR_FIELDS } from '../services/interiorBrief';
import {
  deleteInteriorProject,
  listInteriorProjects,
  saveInteriorProject,
  type InteriorProject,
} from '../services/interiorProjects';

interface Props {
  onOpenStudio: (image: string | null, prompt: string) => void;
}

const STYLES = [
  'Skandinavisk',
  'Moderne',
  'Japandi',
  'Klassisk',
  'Industriell',
  'Retro',
  'Rustikk',
  'Personlig / annet',
];

/** Prepare one room photo for the existing Studio image-to-image pipeline. */
async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error('Bildet kunne ikke leses. Prøv en JPEG, PNG eller WebP.'));
      image.src = url;
    });
    const scale = Math.min(1, 1152 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Kunne ikke klargjøre bildet i nettleseren.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const InteriorView: React.FC<Props> = ({ onOpenStudio }) => {
  const [photo, setPhoto] = useState<string | null>(null);
  const [style, setStyle] = useState(STYLES[0]);
  const [wishes, setWishes] = useState('');
  const [keep, setKeep] = useState('');
  const [room, setRoom] = useState('Stue');
  const [colors, setColors] = useState('');
  const [budget, setBudget] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [intensity, setIntensity] = useState('Forsiktig oppfriskning');
  const [concept, setConcept] = useState('Balansert');
  const [palette, setPalette] = useState('');
  const [materials, setMaterials] = useState('');
  const [light, setLight] = useState('');
  const [framing, setFraming] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [projectName, setProjectName] = useState('Mitt rom');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<InteriorProject[]>([]);
  const [projectBusy, setProjectBusy] = useState(false);

  async function refreshProjects() {
    try {
      setProjects(await listInteriorProjects());
    } catch {
      setSaveMessage('Kunne ikke åpne lokal prosjektlagring.');
    }
  }
  useEffect(() => {
    void refreshProjects();
  }, []);
  function snapshot(id: string): InteriorProject {
    return {
      id,
      name: projectName.trim() || 'Mitt rom',
      photo,
      style,
      wishes,
      keep,
      room,
      colors,
      budget,
      dimensions,
      intensity,
      concept,
      palette,
      materials,
      light,
      framing,
      updatedAt: new Date().toISOString(),
    };
  }
  async function saveNamedProject(asNew = false) {
    setProjectBusy(true);
    try {
      const id = (!asNew && projectId) || crypto.randomUUID();
      await saveInteriorProject(snapshot(id));
      setProjectId(id);
      await refreshProjects();
      setSaveMessage('Prosjektet er lagret lokalt i denne nettleseren.');
    } catch {
      setSaveMessage('Kunne ikke lagre prosjektet. Kontroller lagring og ledig plass.');
    } finally {
      setProjectBusy(false);
    }
  }
  function openProject(p: InteriorProject) {
    setProjectId(p.id);
    setProjectName(p.name);
    setPhoto(p.photo);
    setStyle(p.style);
    setWishes(p.wishes);
    setKeep(p.keep);
    setRoom(p.room);
    setColors(p.colors);
    setBudget(p.budget);
    setDimensions(p.dimensions);
    setIntensity(p.intensity);
    setConcept(p.concept);
    setPalette(p.palette || '');
    setMaterials(p.materials || '');
    setLight(p.light || '');
    setFraming(p.framing || '');
    setSaveMessage('Prosjektet er åpnet.');
  }
  async function removeProject(id: string) {
    if (!window.confirm('Slette dette lagrede prosjektet fra nettleseren?')) return;
    setProjectBusy(true);
    try {
      await deleteInteriorProject(id);
      if (projectId === id) setProjectId(null);
      await refreshProjects();
      setSaveMessage('Prosjektet er slettet.');
    } catch {
      setSaveMessage('Kunne ikke slette prosjektet.');
    } finally {
      setProjectBusy(false);
    }
  }
  function exportProject() {
    const blob = new Blob(
      [
        JSON.stringify(
          { app: 'ImageCreator', version: 1, project: snapshot(projectId || 'export') },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'interiorprosjekt.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function saveProject() {
    try {
      localStorage.setItem(
        'imagecreator_interior_project_v1',
        JSON.stringify({
          photo,
          style,
          wishes,
          keep,
          room,
          colors,
          budget,
          dimensions,
          intensity,
          concept,
          palette,
          materials,
          light,
          framing,
        })
      );
      setSaveMessage('Prosjektet er lagret lokalt i denne nettleseren.');
    } catch {
      setSaveMessage('Kunne ikke lagre: nettleseren har kanskje ikke nok lagringsplass.');
    }
  }
  function loadProject() {
    try {
      const raw = localStorage.getItem('imagecreator_interior_project_v1');
      if (!raw) {
        setSaveMessage('Ingen lagret skisse funnet.');
        return;
      }
      const p = JSON.parse(raw);
      setPhoto(typeof p.photo === 'string' ? p.photo : null);
      setStyle(p.style || STYLES[0]);
      setWishes(p.wishes || '');
      setKeep(p.keep || '');
      setRoom(p.room || 'Stue');
      setColors(p.colors || '');
      setBudget(p.budget || '');
      setDimensions(p.dimensions || '');
      setIntensity(p.intensity || 'Forsiktig oppfriskning');
      setConcept(p.concept || 'Balansert');
      setPalette(p.palette || '');
      setMaterials(p.materials || '');
      setLight(p.light || '');
      setFraming(p.framing || '');
      setSaveMessage('Lagret skisse er hentet.');
    } catch {
      setSaveMessage('Kunne ikke åpne den lagrede skissen.');
    }
  }
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 20 * 1024 * 1024
    ) {
      setError('Velg en JPEG, PNG eller WebP på maks 20 MB.');
      return;
    }
    setLoading(true);
    try {
      setPhoto(await preparePhoto(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunne ikke lese bildet.');
    } finally {
      setLoading(false);
    }
  }

  function useInStudio() {
    if (photo && !wishes.trim()) return;
    const prompt = buildInteriorPrompt(
      {
        room,
        style,
        wishes,
        keep,
        colors,
        budget,
        dimensions,
        intensity,
        concept,
        palette,
        materials,
        light,
        framing,
      },
      Boolean(photo)
    );
    onOpenStudio(photo, prompt);
  }

  const opts = (list: string[]) => list.map((s) => <option key={s}>{s}</option>);
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-indigo-300 text-xs uppercase tracking-wider">
          <Sofa className="w-4 h-4" aria-hidden="true" /> Interiørforslag
        </div>
        <h1 className="text-2xl font-semibold text-white">Se nye muligheter i rommet ditt</h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Beskriv rommet du vil skape, med eller uten bilde. Send rombriefen til Skaperstudio og
          tilpass den før du genererer.
        </p>
      </header>
      <div className="grid md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[#0D101A] border border-white/10 p-5 space-y-4 md:self-start">
          <h2 className="text-white font-semibold">1. Bilde av rommet (valgfritt)</h2>
          {photo ? (
            <img
              src={photo}
              alt="Opplastet rom"
              decoding="async"
              className="w-full max-h-80 object-contain rounded-xl bg-black/30"
            />
          ) : (
            <div className="min-h-48 rounded-xl border border-dashed border-white/15 flex flex-col items-center justify-center gap-2 text-zinc-400 text-sm text-center px-4">
              <ImagePlus className="w-8 h-8" aria-hidden="true" /> Velg et godt opplyst bilde av
              rommet
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center justify-center cursor-pointer rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-sm text-white [@media(pointer:coarse)]:min-h-[44px] focus-within:ring-2 focus-within:ring-indigo-400">
              {photo ? 'Bytt bilde' : 'Last opp bilde'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={upload}
                className="sr-only"
                disabled={loading}
              />
            </label>
            {photo && (
              <Button
                variant="ghost"
                size="md"
                onClick={() => setPhoto(null)}
                className="font-normal text-zinc-300"
              >
                Fjern bilde
              </Button>
            )}
          </div>
          {loading && (
            <p role="status" className="text-sm text-zinc-400">
              Klargjør bildet …
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
          )}
          <p className="text-xs text-zinc-400">
            JPEG, PNG eller WebP, maks 20 MB. Bildet sendes til valgt AI-leverandør ved generering.
            Unngå sensitive bilder.
          </p>
        </section>
        <section className="rounded-2xl bg-[#0D101A] border border-white/10 p-5 space-y-4">
          <h2 className="text-white font-semibold">2. Dine ønsker</h2>
          <Field label="Romtype">
            <Select value={room} onChange={(e) => setRoom(e.target.value)}>
              {opts(['Stue', 'Soverom', 'Kjøkken', 'Bad', 'Hjemmekontor', 'Annet'])}
            </Select>
          </Field>
          <Field label="Stil">
            <Select value={style} onChange={(e) => setStyle(e.target.value)}>
              {opts(STYLES)}
            </Select>
          </Field>
          <Field
            label={`Hva ønsker du ${photo ? 'å endre' : 'å skape'}?`}
            required={Boolean(photo)}
          >
            <TextArea
              rows={4}
              value={wishes}
              onChange={(e) => setWishes(e.target.value)}
              placeholder="For eksempel: lysere vegger, en lun lesekrok og mer oppbevaring"
            />
          </Field>
          <Field
            label={
              <>
                Hva skal beholdes? <span className="text-zinc-400">(valgfritt)</span>
              </>
            }
          >
            <TextArea
              rows={2}
              value={keep}
              onChange={(e) => setKeep(e.target.value)}
              placeholder="For eksempel: sofaen, gulvet og vinduene"
            />
          </Field>
          <Field
            label={
              <>
                Farger og materialer <span className="text-zinc-400">(valgfritt)</span>
              </>
            }
          >
            <TextInput
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              placeholder="For eksempel varm hvit, eik og lin"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { key: 'palette', value: palette, set: setPalette },
                { key: 'materials', value: materials, set: setMaterials },
                { key: 'light', value: light, set: setLight },
                { key: 'framing', value: framing, set: setFraming },
              ] as const
            ).map(({ key, value, set }) => {
              const field = INTERIOR_FIELDS.find((item) => item.key === key)!;
              return (
                <Field
                  key={key}
                  label={
                    <>
                      {field.label} <span className="text-zinc-400">(valgfritt)</span>
                    </>
                  }
                >
                  <Select value={value} onChange={(e) => set(e.target.value)}>
                    <option value="">Ikke valgt</option>
                    {field.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>
              );
            })}
          </div>
          <Field
            label={
              <>
                Budsjettramme <span className="text-zinc-400">(valgfritt)</span>
              </>
            }
          >
            <TextInput
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="For eksempel 20 000 kr"
            />
          </Field>
          <Field
            label={
              <>
                Rommål <span className="text-zinc-400">(valgfritt, ikke målfast)</span>
              </>
            }
          >
            <TextInput
              value={dimensions}
              onChange={(e) => setDimensions(e.target.value)}
              placeholder="For eksempel 4 × 5 meter"
            />
          </Field>
          <Field label="Endringsnivå">
            <Select value={intensity} onChange={(e) => setIntensity(e.target.value)}>
              {opts(['Forsiktig oppfriskning', 'Moderat fornyelse', 'Omfattende redesign'])}
            </Select>
          </Field>
          <Field label="Konsept">
            <Select value={concept} onChange={(e) => setConcept(e.target.value)}>
              {opts(['Balansert', 'Rimelig oppfriskning', 'Familievennlig', 'Omfattende redesign'])}
            </Select>
          </Field>
          <Field label="Prosjektnavn">
            <TextInput value={projectName} onChange={(e) => setProjectName(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              size="md"
              disabled={projectBusy}
              onClick={() => void saveNamedProject()}
              className="rounded-xl font-normal"
            >
              Lagre prosjekt
            </Button>
            <Button
              variant="secondary"
              size="md"
              disabled={projectBusy}
              onClick={() => void saveNamedProject(true)}
              className="rounded-xl font-normal"
            >
              Lagre som nytt
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={exportProject}
              className="rounded-xl font-normal"
            >
              Eksporter JSON
            </Button>
          </div>
          <p className="text-xs text-zinc-400">
            Prosjekter lagres lokalt i nettleseren. JSON-eksporten inneholder rombildet og ønskene
            dine.
          </p>
          {projects.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm text-zinc-200">Lagrede prosjekter</h3>
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-2 rounded-lg bg-white/5 p-2 text-sm"
                >
                  <span className="flex-1 truncate text-zinc-200" title={p.name}>
                    {p.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openProject(p)}
                    className="font-normal text-indigo-300"
                  >
                    Åpne
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={projectBusy}
                    onClick={() => void removeProject(p.id)}
                    className="font-normal text-zinc-300"
                  >
                    Slett
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={saveProject}
              className="rounded-xl font-normal"
            >
              Lagre enkel skisse (eldre format)
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={loadProject}
              className="rounded-xl font-normal"
            >
              Åpne eldre skisse
            </Button>
          </div>
          {saveMessage && (
            <p role="status" className="text-xs text-zinc-300">
              {saveMessage}
            </p>
          )}
          <Button
            size="lg"
            disabled={Boolean(photo && !wishes.trim()) || loading}
            onClick={useInStudio}
            className="w-full rounded-xl"
            icon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
          >
            Fortsett til Skaperstudio
          </Button>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Når du bruker rombilde, må du beskrive hva som skal endres. Budsjett og mål er kun
            veiledende tekst og kontrolleres ikke automatisk. Dette er en visuell idé, ikke en
            målfast tegning. Resultatet og muligheten til å bevare rommet avhenger av tilgjengelig
            bilde-redigeringsmodell og valgte innstillinger.
          </p>
        </section>
      </div>
    </div>
  );
};
