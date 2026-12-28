import React, { useEffect, useState } from 'react';
import { MoreOptions } from './MoreOptions';
import { errorText } from '../services/errors';
import { ImagePlus, Sofa, Sparkles } from 'lucide-react';
import { buildInteriorPrompt, INTERIOR_FIELDS } from '../services/interiorBrief';
import { scopedName } from '../services/storageDb';
import { markDeleted } from '../services/librarySync';
import { deleteInteriorProject, listInteriorProjects, saveInteriorProject, type InteriorProject } from '../services/interiorProjects';

interface Props {
  userId: string | null;
  cloudSaved: boolean;
  /** Øker når prosjekter er hentet fra eller fjernet av kontoen. */
  pulledVersion: number;
  onProjectsChanged: () => void;
  /** Steget «Velg modell». Valget følger med når du fortsetter. */
  renderModelStep: (hasOwnPhoto: boolean) => React.ReactNode;
  onOpenStudio: (image: string | null, prompt: string) => void;
}

const STYLES = ['Skandinavisk', 'Moderne', 'Japandi', 'Klassisk', 'Industriell', 'Retro', 'Rustikk', 'Personlig / annet'];

/** Prepare one room photo for the existing Studio image-to-image pipeline. */
async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Bildet kunne ikke leses. Prøv en JPEG, PNG eller WebP.'));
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

export const InteriorView: React.FC<Props> = ({ userId, cloudSaved, pulledVersion, onProjectsChanged, renderModelStep, onOpenStudio }) => {
  const savedText = cloudSaved ? 'Prosjektet er lagret, og følger med kontoen din.' : 'Prosjektet er lagret lokalt i denne nettleseren.';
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
    try { setProjects(await listInteriorProjects(userId)); }
    catch { setSaveMessage('Kunne ikke åpne lokal prosjektlagring.'); }
  }
  useEffect(() => { void refreshProjects(); }, [pulledVersion]);
  function snapshot(id: string): InteriorProject {
    return {id, name: projectName.trim() || 'Mitt rom', photo, style, wishes, keep, room, colors, budget, dimensions, intensity, concept, palette, materials, light, framing, updatedAt: new Date().toISOString()};
  }
  async function saveNamedProject(asNew = false) {
    setProjectBusy(true);
    try {
      const id = (!asNew && projectId) || crypto.randomUUID();
      await saveInteriorProject(snapshot(id), userId); onProjectsChanged();
      setProjectId(id); await refreshProjects(); setSaveMessage(savedText);
    } catch { setSaveMessage('Kunne ikke lagre prosjektet. Kontroller lagring og ledig plass.'); }
    finally { setProjectBusy(false); }
  }
  function openProject(p: InteriorProject) {
    setProjectId(p.id); setProjectName(p.name); setPhoto(p.photo); setStyle(p.style);
    setWishes(p.wishes); setKeep(p.keep); setRoom(p.room); setColors(p.colors);
    setBudget(p.budget); setDimensions(p.dimensions); setIntensity(p.intensity); setConcept(p.concept);
    setPalette(p.palette || ''); setMaterials(p.materials || ''); setLight(p.light || ''); setFraming(p.framing || '');
    setSaveMessage('Prosjektet er åpnet.');
  }
  async function removeProject(id: string) {
    if (!window.confirm(cloudSaved ? 'Slette dette prosjektet fra kontoen din?' : 'Slette dette lagrede prosjektet fra nettleseren?')) return;
    setProjectBusy(true);
    try {
      if (userId) await markDeleted(userId, 'interior', id);
      await deleteInteriorProject(id, userId); onProjectsChanged(); if (projectId === id) setProjectId(null);
      await refreshProjects(); setSaveMessage('Prosjektet er slettet.');
    } catch { setSaveMessage('Kunne ikke slette prosjektet.'); }
    finally { setProjectBusy(false); }
  }
  function exportProject() {
    const blob = new Blob([JSON.stringify({ app: 'ImageCreator', version: 1, project: snapshot(projectId || 'export') }, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = 'interiorprosjekt.json'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function saveProject() {
    try {
      localStorage.setItem(scopedName('imagecreator_interior_project_v1', userId), JSON.stringify({photo, style, wishes, keep, room, colors, budget, dimensions, intensity, concept, palette, materials, light, framing}));
      setSaveMessage('Prosjektet er lagret lokalt i denne nettleseren.');
    } catch { setSaveMessage('Kunne ikke lagre: nettleseren har kanskje ikke nok lagringsplass.'); }
  }
  function loadProject() {
    try {
      const raw = localStorage.getItem(scopedName('imagecreator_interior_project_v1', userId));
      if (!raw) { setSaveMessage('Ingen lagret skisse funnet.'); return; }
      const p = JSON.parse(raw);
      setPhoto(typeof p.photo === 'string' ? p.photo : null);
      setStyle(p.style || STYLES[0]); setWishes(p.wishes || ''); setKeep(p.keep || '');
      setRoom(p.room || 'Stue'); setColors(p.colors || ''); setBudget(p.budget || '');
      setDimensions(p.dimensions || ''); setIntensity(p.intensity || 'Forsiktig oppfriskning'); setConcept(p.concept || 'Balansert');
      setPalette(p.palette || ''); setMaterials(p.materials || ''); setLight(p.light || ''); setFraming(p.framing || '');
      setSaveMessage('Lagret skisse er hentet.');
    } catch { setSaveMessage('Kunne ikke åpne den lagrede skissen.'); }
  }
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
      setError('Velg en JPEG, PNG eller WebP på maks 20 MB.');
      return;
    }
    setLoading(true);
    try { setPhoto(await preparePhoto(file)); }
    catch (err) { setError(errorText(err, 'Bildet kunne ikke leses. Prøv en JPEG, PNG eller WebP.')); }
    finally { setLoading(false); }
  }

  function useInStudio() {
    if (photo && !wishes.trim()) return;
    const prompt = buildInteriorPrompt({room, style, wishes, keep, colors, budget, dimensions, intensity, concept, palette, materials, light, framing}, Boolean(photo));
    onOpenStudio(photo, prompt);
  }

  const inputClass = 'w-full rounded-xl border border-white/10 bg-[#090B11] px-3 py-3 text-sm text-white outline-none focus:border-indigo-400';
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-indigo-300 text-xs uppercase tracking-wider"><Sofa className="w-4 h-4" /> Interiørforslag</div>
        <h1 className="text-2xl font-semibold text-white">Se nye muligheter i rommet ditt</h1>
        <p className="text-sm text-zinc-400 max-w-2xl">Beskriv rommet du vil skape, med eller uten bilde. Du kan justere beskrivelsen før bildet lages.</p>
      </header>
      <div className="grid md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[#0D101A] border border-white/10 p-5 space-y-4">
          <h2 className="text-white font-semibold">1. Bilde av rommet (valgfritt)</h2>
          {photo ? <img src={photo} alt="Opplastet rom" className="w-full max-h-80 object-contain rounded-xl bg-black/30" /> : <div className="min-h-48 rounded-xl border border-dashed border-white/15 flex flex-col items-center justify-center gap-2 text-zinc-400 text-sm"><ImagePlus className="w-8 h-8" /> Velg et godt opplyst bilde av rommet</div>}
          <label className="inline-flex cursor-pointer rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-sm text-white">{photo ? 'Bytt bilde' : 'Last opp bilde'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="sr-only" disabled={loading} /></label>
          {photo && <button type="button" onClick={() => setPhoto(null)} className="ml-3 text-sm text-zinc-400 hover:text-white">Fjern bilde</button>}
          {loading && <p className="text-sm text-zinc-400">Klargjør bildet …</p>}
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <p className="text-xs text-zinc-400">JPEG, PNG eller WebP, maks 20 MB. Bildet sendes til valgt AI-leverandør ved generering. Unngå sensitive bilder.</p>
        </section>
        <section className="rounded-2xl bg-[#0D101A] border border-white/10 p-5 space-y-4">
          <h2 className="text-white font-semibold">2. Dine ønsker</h2>
          <label className="block space-y-1.5 text-sm text-zinc-300">Romtype<select className={inputClass} value={room} onChange={e => setRoom(e.target.value)}>{['Stue', 'Soverom', 'Kjøkken', 'Bad', 'Hjemmekontor', 'Annet'].map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm text-zinc-300">Stil<select className={inputClass} value={style} onChange={e => setStyle(e.target.value)}>{STYLES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="block space-y-1.5 text-sm text-zinc-300">Hva ønsker du {photo ? 'å endre' : 'å skape'}? {photo && <span className="text-rose-300">*</span>}<textarea className={inputClass} rows={4} value={wishes} onChange={e => setWishes(e.target.value)} placeholder="For eksempel: lysere vegger, en lun lesekrok og mer oppbevaring" /></label>
          <label className="block space-y-1.5 text-sm text-zinc-300">Hva skal beholdes? <span className="text-zinc-400">(valgfritt)</span><textarea className={inputClass} rows={2} value={keep} onChange={e => setKeep(e.target.value)} placeholder="For eksempel: sofaen, gulvet og vinduene" /></label>
          <MoreOptions title="Flere valg" hint="Farger, lys, budsjett og mål">
            <label className="block space-y-1.5 text-sm text-zinc-300">Farger og materialer <span className="text-zinc-400">(valgfritt)</span><input className={inputClass} value={colors} onChange={e => setColors(e.target.value)} placeholder="For eksempel varm hvit, eik og lin" /></label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                { key: 'palette', value: palette, set: setPalette },
                { key: 'materials', value: materials, set: setMaterials },
                { key: 'light', value: light, set: setLight },
                { key: 'framing', value: framing, set: setFraming },
              ] as const).map(({ key, value, set }) => {
                const field = INTERIOR_FIELDS.find(item => item.key === key)!;
                return <label key={key} className="block space-y-1.5 text-sm text-zinc-300">{field.label} <span className="text-zinc-400">(valgfritt)</span><select className={inputClass} value={value} onChange={e => set(e.target.value)}><option value="">Ikke valgt</option>{field.options.map(option => <option key={option} value={option}>{option}</option>)}</select></label>;
              })}
            </div>
            <label className="block space-y-1.5 text-sm text-zinc-300">Budsjettramme <span className="text-zinc-400">(valgfritt)</span><input className={inputClass} value={budget} onChange={e => setBudget(e.target.value)} placeholder="For eksempel 20 000 kr" /></label>
            <label className="block space-y-1.5 text-sm text-zinc-300">Rommål <span className="text-zinc-400">(valgfritt, ikke målfast)</span><input className={inputClass} value={dimensions} onChange={e => setDimensions(e.target.value)} placeholder="For eksempel 4 × 5 meter" /></label>
            <label className="block space-y-1.5 text-sm text-zinc-300">Endringsnivå<select className={inputClass} value={intensity} onChange={e => setIntensity(e.target.value)}>{['Forsiktig oppfriskning', 'Moderat fornyelse', 'Omfattende redesign'].map(s => <option key={s}>{s}</option>)}</select></label>
            <label className="block space-y-1.5 text-sm text-zinc-300">Konsept<select className={inputClass} value={concept} onChange={e => setConcept(e.target.value)}>{['Balansert', 'Rimelig oppfriskning', 'Familievennlig', 'Omfattende redesign'].map(s => <option key={s}>{s}</option>)}</select></label>
          </MoreOptions>
          <div className="space-y-2 pt-1">
            <h2 className="text-white font-semibold">3. Velg modell</h2>
            {renderModelStep(Boolean(photo))}
          </div>
          <button type="button" disabled={Boolean(photo && !wishes.trim()) || loading} onClick={useInStudio} className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed"><Sparkles className="w-4 h-4" /> Fortsett</button>
          <MoreOptions title="Prosjekter" hint="Lagre og åpne">
            <label className="block space-y-1.5 text-sm text-zinc-300">Prosjektnavn<input className={inputClass} value={projectName} onChange={e => setProjectName(e.target.value)} /></label>
            <div className="flex flex-wrap gap-2"><button type="button" disabled={projectBusy} onClick={() => void saveNamedProject()} className="rounded-xl bg-indigo-600 px-3 py-2 text-sm text-white disabled:opacity-40">Lagre prosjekt</button><button type="button" disabled={projectBusy} onClick={() => void saveNamedProject(true)} className="rounded-xl bg-white/10 px-3 py-2 text-sm text-white disabled:opacity-40">Lagre som nytt</button><button type="button" onClick={exportProject} className="rounded-xl bg-white/10 px-3 py-2 text-sm text-white">Eksporter JSON</button></div>
            <p className="text-xs text-zinc-400">{cloudSaved ? 'Prosjekter lagres i kontoen din.' : 'Prosjekter lagres lokalt i nettleseren.'} JSON-eksporten inneholder rombildet og ønskene dine.</p>
            {projects.length > 0 && <div className="space-y-2"><h3 className="text-sm text-zinc-200">Lagrede prosjekter</h3>{projects.map(p => <div key={p.id} className="flex items-center gap-2 rounded-lg bg-white/5 p-2 text-sm"><span className="flex-1 truncate text-zinc-200">{p.name}</span><button type="button" onClick={() => openProject(p)} className="text-indigo-300">Åpne</button><button type="button" disabled={projectBusy} onClick={() => void removeProject(p.id)} className="text-zinc-400">Slett</button></div>)}</div>}
            <div className="flex flex-wrap gap-2"><button type="button" onClick={saveProject} className="rounded-xl bg-white/10 px-3 py-2 text-sm text-white">Lagre enkel skisse (eldre format)</button><button type="button" onClick={loadProject} className="rounded-xl bg-white/10 px-3 py-2 text-sm text-white">Åpne eldre skisse</button></div>
            {saveMessage && <p role="status" className="text-xs text-zinc-300">{saveMessage}</p>}
          </MoreOptions>
          <p className="text-xs text-zinc-400 leading-relaxed">Når du bruker rombilde, må du beskrive hva som skal endres. Budsjett og mål er kun veiledende tekst og kontrolleres ikke automatisk. Dette er en visuell idé, ikke en målfast tegning. Resultatet og muligheten til å bevare rommet avhenger av tilgjengelig bilde-redigeringsmodell og valgte innstillinger.</p>
        </section>
      </div>
    </div>
  );
};
