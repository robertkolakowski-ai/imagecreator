import React from 'react';
import { TASKS } from '../data/navigation';
import type { MainTabId } from '../types/studio';

export const StartView: React.FC<{ onSelectTask: (tab: MainTabId) => void }> = ({ onSelectTask }) => {
  const [main, ...others] = TASKS;
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 lg:py-10 space-y-5">
      <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight text-white">Hva vil du gjøre?</h2>
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <button
          type="button"
          onClick={() => onSelectTask(main.id)}
          className="overflow-hidden rounded-2xl bg-[#141824] text-left hover:bg-[#1B2030] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 flex flex-col"
        >
          <img src={main.image} alt="" className="h-40 w-full object-cover lg:h-auto lg:min-h-0 lg:flex-1 lg:basis-0" />
          <span className="block p-4">
            <span className="block text-lg font-semibold text-white">{main.label}</span>
            <span className="block text-sm text-zinc-400">{main.hint}</span>
          </span>
        </button>
        <ul className="grid gap-3">
          {others.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onSelectTask(task.id)}
                className="flex w-full items-center gap-4 rounded-2xl bg-[#141824] p-3 text-left hover:bg-[#1B2030] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <img src={task.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                <span>
                  <span className="block text-base font-semibold text-white">{task.label}</span>
                  <span className="block text-sm text-zinc-400">{task.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
};
