import React, { useState } from 'react';
import { ArrowLeft, Award, Lock, CheckCircle2, Swords } from 'lucide-react';
import { BOXERS, STORY_CHAPTERS } from '../data/boxers';
import { BoxerProfile, CareerSaveData, StoryChapter } from '../types/boxing';

interface StoryModeViewProps {
  save: CareerSaveData;
  onStartChapter: (chapter: StoryChapter, opponent: BoxerProfile) => void;
  onBack: () => void;
}

export const StoryModeView: React.FC<StoryModeViewProps> = ({
  save,
  onStartChapter,
  onBack,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<StoryChapter>(() => {
    const current = STORY_CHAPTERS.find(
      (c) => c.chapter === save.unlockedChapter,
    );
    return current ?? STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
  });

  const selectedOpponent =
    BOXERS.find((b) => b.id === selectedChapter.opponentId) ?? BOXERS[0];

  const isSelectedUnlocked = selectedChapter.chapter <= save.unlockedChapter;

  return (
    <div className="min-h-full bg-[#090A0D] text-white">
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
            MODO HISTORIA · CAMINO AL TÍTULO
          </h1>

          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Award className="h-4 w-4" />
            <span className="font-mono-num">
              {save.belts.length}/{STORY_CHAPTERS.length} Cinturones
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-12">
        {/* Chapter Ladder (Left / Top) */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Cartelera de Campeonatos
            </h2>
            <span className="text-xs text-zinc-400">
              Desbloqueado: Capítulo {Math.min(save.unlockedChapter, 8)} de 8
            </span>
          </div>

          <div className="space-y-2.5">
            {STORY_CHAPTERS.map((chap) => {
              const opp = BOXERS.find((b) => b.id === chap.opponentId)!;
              const unlocked = chap.chapter <= save.unlockedChapter;
              const completed = save.completedChapters.includes(chap.chapter);
              const isSelected = selectedChapter.chapter === chap.chapter;

              return (
                <button
                  key={chap.chapter}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setSelectedChapter(chap)}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors ${
                    !unlocked
                      ? 'cursor-not-allowed border-white/5 bg-[#0E1016] opacity-50'
                      : isSelected
                        ? 'border-amber-500 bg-[#171A26]'
                        : 'border-white/10 bg-[#11131B] hover:border-white/25'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-xl font-extrabold ${
                        completed
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : unlocked
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-white/5 text-zinc-500'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : unlocked ? (
                        `0${chap.chapter}`
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-display text-lg font-bold text-white">
                        {chap.title} · vs {opp.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                        <span>{chap.venue}</span>
                        <span aria-hidden="true">·</span>
                        <span>{chap.rounds} Rounds</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{chap.difficulty}</span>
                      </div>
                    </div>
                  </div>

                  <span className="hidden shrink-0 text-xs font-semibold text-amber-400 sm:block">
                    {completed ? 'Completado' : unlocked ? 'Disponible' : 'Bloqueado'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Tale of the Tape Spotlight (Right / Bottom) */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 overflow-hidden rounded-2xl border border-white/10 bg-[#12141D]">
            <div className="relative h-56 w-full overflow-hidden bg-[#0B0D13]">
              {selectedOpponent.portraitUrl ? (
                <img
                  src={selectedOpponent.portraitUrl}
                  alt={selectedOpponent.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: `radial-gradient(circle at 50% 40%, #${selectedOpponent.appearance.trunksPrimary
                      .toString(16)
                      .padStart(6, '0')}66 0%, #0B0D13 80%)`,
                  }}
                >
                  <span className="font-display text-5xl font-extrabold tracking-widest text-white/25">
                    {selectedOpponent.countryCode}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#12141D] via-[#12141D]/35 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <p className="text-xs font-semibold text-amber-400">
                  Capítulo {selectedChapter.chapter} · {selectedChapter.beltName}
                </p>
                <h2 className="font-display text-3xl font-extrabold leading-none text-white">
                  {selectedOpponent.name}
                </h2>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                <span>{selectedOpponent.division}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-zinc-200">
                  {selectedOpponent.record}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedOpponent.styleLabel}</span>
              </div>

              <p className="text-sm leading-relaxed text-zinc-300">
                {selectedChapter.narrative}
              </p>

              <blockquote className="rounded-xl border border-white/10 bg-[#0B0D13] p-3 text-xs italic text-zinc-300">
                “{selectedOpponent.preFightQuote}”
              </blockquote>

              <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                <div>
                  <p className="text-[11px] text-zinc-400">Poder</p>
                  <p className="font-mono-num text-lg font-bold text-rose-400">
                    {selectedOpponent.stats.power}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-400">Velocidad</p>
                  <p className="font-mono-num text-lg font-bold text-amber-400">
                    {selectedOpponent.stats.speed}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-400">Defensa</p>
                  <p className="font-mono-num text-lg font-bold text-sky-400">
                    {selectedOpponent.stats.defense}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!isSelectedUnlocked}
                onClick={() =>
                  onStartChapter(selectedChapter, selectedOpponent)
                }
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-display text-2xl font-extrabold tracking-wide text-black transition-transform hover:bg-amber-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Swords className="h-5 w-5" />
                <span>SUBIR AL RING</span>
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
