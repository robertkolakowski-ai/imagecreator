import { IMAGE_MODEL_ORDER, IMAGE_MODELS, isPaidImageModel } from '@agents/studio-graph/imageModels';
import React from 'react';
import { VIDEO_MODELS, videoPriceLabel } from '../services/videoEngine';
import { imageModelPriceLabel } from './ImageModelPicker';

const paid = IMAGE_MODEL_ORDER.filter(isPaidImageModel).map((id) => IMAGE_MODELS[id]);
const imageRow = (spec: (typeof paid)[number]) => ({
  name: spec.name,
  maker: spec.maker,
  price: imageModelPriceLabel(spec),
});

const GROUPS = [
  { title: 'Lage og endre bilder', rows: paid.filter((m) => m.supportsOwnPhoto && !m.requiresOwnPhoto).map(imageRow) },
  { title: 'Bare lage nye bilder', rows: paid.filter((m) => !m.supportsOwnPhoto).map(imageRow) },
  { title: 'Bare endre bilder', rows: paid.filter((m) => m.requiresOwnPhoto).map(imageRow) },
  {
    title: 'Lage video',
    rows: VIDEO_MODELS.filter((m) => m.costNok > 0).map((m) => ({
      name: m.name,
      maker: m.maker,
      price: videoPriceLabel(m.costNok),
    })),
  },
];

/** Modellene som åpnes med nøkkelen fra fal.ai. Bygges av de samme listene som «Velg modell». */
export const FalModelList: React.FC = () => (
  <section className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0D101B] p-4">
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-white">Én nøkkel fra fal.ai åpner alle disse modellene</h3>
      <p className="text-xs leading-relaxed text-zinc-400">
        Du trenger ikke egne nøkler fra Google eller OpenAI for å bruke dem. Prisen er per bilde eller video. I tillegg går det rundt
        1 øre til å tolke det du skriver på norsk.
      </p>
    </div>
    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {GROUPS.map((group) => (
        <div key={group.title}>
          <h4 className="mb-1 text-xs font-medium text-zinc-400">{group.title}</h4>
          <ul className="divide-y divide-white/[0.06]">
            {group.rows.map((row) => (
              <li key={row.name} className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
                <span className="text-white">
                  {row.name}{' '}
                  {!row.name.startsWith(row.maker) && <span className="text-zinc-400">{row.maker}</span>}
                </span>
                <span className="shrink-0 text-zinc-300">{row.price}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </section>
);
