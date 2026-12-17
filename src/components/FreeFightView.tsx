import React, { useState } from 'react';
import { ArrowLeft, Swords } from 'lucide-react';
import { BOXERS } from '../data/boxers';
import { BoxerEra, BoxerProfile, DifficultyLevel } from '../types/boxing';
import { FighterCard } from './FighterCard';

interface FreeFightViewProps {
  onStartFreeFight: (
    opponent: BoxerProfile,
    difficulty: DifficultyLevel,
    rounds: number,
  ) => void;
  onBack: () => void;
}

export const FreeFightView: React.FC<FreeFightViewProps> = ({
  onStartFreeFight,
  onBack,
}) => {
  const [eraFilter, setEraFilter] = useState<'all' | BoxerEra>('all');
  const [selectedBoxer, setSelectedBoxer] = useState<BoxerProfile>(BOXERS[4]); // Canelo default
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('campeon');
  const [rounds, setRounds] = useState<number>(3);

  const filtered =
    eraFilter === 'all'
      ? BOXERS
      : BOXERS.filter((b) => b.era === eraFilter);

  return (
    <div className="min-h-full bg-[#090A0D] pb-28 text-white">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090A0D]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Menú</span>
          </button>

          <h1 className="font-display text-xl font-extrabold tracking-wide text-white sm:text-2xl">
            COMBATE LIBRE · ELIGE TU RIVAL
          </h1>

          <div className="w-14" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
        {/* Era Filter + Match Settings Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#11131B] p-4 lg:flex-row lg:items-center">
          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1 self-start rounded-lg bg-[#090A0D] p-1">
            {(
              [
                { id: 'all', label: 'Todos (8)' },
                { id: 'modern', label: 'Actuales (4)' },
                { id: 'classic', label: 'Clásicos (4)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEraFilter(tab.id)}
                className={`min-h-[40px] whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  eraFilter === tab.id
                    ? 'bg-amber-500 text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Difficulty & Rounds Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#090A0D] p-1">
              {(
                [
                  { id: 'contendiente', label: 'Contendiente' },
                  { id: 'campeon', label: 'Campeón' },
                  { id: 'titan', label: 'Titán' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`min-h-[38px] whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    difficulty === d.id
                      ? 'bg-white text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#090A0D] p-1">
              {[3, 5, 12].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRounds(r)}
                  className={`min-h-[38px] whitespace-nowrap rounded-md px-3 py-1 font-mono-num text-xs font-bold transition-colors ${
                    rounds === r
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {r} Rds
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Boxer Selection Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((boxer) => (
            <FighterCard
              key={boxer.id}
              boxer={boxer}
              selected={selectedBoxer.id === boxer.id}
              badgeText={selectedBoxer.id === boxer.id ? 'Elegido' : undefined}
              onSelect={() => setSelectedBoxer(boxer)}
            />
          ))}
        </div>
      </main>

      {/* Sticky Bottom Fight Launch Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#090A0D]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">
              Rival seleccionado · {rounds} Rounds ·{' '}
              <span className="capitalize">{difficulty}</span>
            </p>
            <p className="truncate font-display text-xl font-extrabold text-white sm:text-2xl">
              {selectedBoxer.name} ({selectedBoxer.division})
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onStartFreeFight(selectedBoxer, difficulty, rounds)
            }
            className="flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 font-display text-xl font-extrabold tracking-wide text-black transition-transform hover:bg-amber-400 active:scale-[0.98]"
          >
            <Swords className="h-5 w-5" />
            <span>PELEAR AHORA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
