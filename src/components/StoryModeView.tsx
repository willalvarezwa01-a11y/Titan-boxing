import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Dumbbell,
  Film,
  Flame,
  HeartPulse,
  Lock,
  Shield,
  Swords,
  Zap,
} from 'lucide-react';
import { BOXERS, STORY_CHAPTERS } from '../data/boxers';
import {
  BoxerProfile,
  CareerSaveData,
  StoryCampUpgrades,
  StoryChapter,
} from '../types/boxing';

interface StoryModeViewProps {
  save: CareerSaveData;
  onStartChapter: (chapter: StoryChapter, opponent: BoxerProfile) => void;
  onWatchVictoryCutscene: (chapter: StoryChapter, opponent: BoxerProfile) => void;
  onUpgradeCamp: (stat: keyof StoryCampUpgrades) => void;
  onBack: () => void;
}

const CAMP_STATS: Array<{
  key: keyof StoryCampUpgrades;
  label: string;
  bonusText: string;
  accent: string;
  icon: 'power' | 'speed' | 'defense' | 'chin';
}> = [
  {
    key: 'powerLevel',
    label: 'Poder de Impacto',
    bonusText: '+5% daño por nivel',
    accent: 'text-rose-400',
    icon: 'power',
  },
  {
    key: 'speedLevel',
    label: 'Velocidad y Estamina',
    bonusText: '+4% vel. golpe y +3% estamina',
    accent: 'text-amber-400',
    icon: 'speed',
  },
  {
    key: 'defenseLevel',
    label: 'Guardia de Acero',
    bonusText: '+5% mitigación y bloqueo',
    accent: 'text-sky-400',
    icon: 'defense',
  },
  {
    key: 'chinLevel',
    label: 'Quijada de Hierro',
    bonusText: '+6% salud máxima',
    accent: 'text-emerald-400',
    icon: 'chin',
  },
];

export const StoryModeView: React.FC<StoryModeViewProps> = ({
  save,
  onStartChapter,
  onWatchVictoryCutscene,
  onUpgradeCamp,
  onBack,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<StoryChapter>(() => {
    const current = STORY_CHAPTERS.find(
      (c) => c.chapter === save.unlockedChapter,
    );
    return current ?? STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
  });
  const [activeAct, setActiveAct] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [showCamp, setShowCamp] = useState(false);

  const selectedOpponent =
    BOXERS.find((b) => b.id === selectedChapter.opponentId) ?? BOXERS[0];

  const isSelectedUnlocked = selectedChapter.chapter <= save.unlockedChapter;
  const isSelectedCompleted = save.completedChapters.includes(
    selectedChapter.chapter,
  );

  const filteredChapters =
    activeAct === 0
      ? STORY_CHAPTERS
      : STORY_CHAPTERS.filter((c) => c.act === activeAct);

  return (
    <div className="min-h-full bg-[#090A0D] text-white">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090A0D]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Menú</span>
          </button>

          <h1 className="truncate font-display text-xl font-extrabold tracking-wide text-white sm:text-2xl">
            MODO HISTORIA · CAMINO AL TÍTULO
          </h1>

          <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setShowCamp((s) => !s)}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 transition-colors ${
                showCamp
                  ? 'border-amber-400 bg-amber-500 text-black'
                  : 'border-amber-500/40 bg-[#1B150A] text-amber-300 hover:border-amber-400'
              }`}
            >
              <Dumbbell className="h-4 w-4" />
              <span className="font-mono-num">
                Campamento ({save.trainingPoints} Pts)
              </span>
            </button>
            <div className="hidden items-center gap-1.5 text-amber-400 sm:flex">
              <Award className="h-4 w-4" />
              <span className="font-mono-num">
                {save.belts.length}/{STORY_CHAPTERS.length}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
        {/* Training Camp Expandable Panel */}
        {showCamp && (
          <section className="rounded-2xl border border-amber-500/35 bg-[#12141E] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Gimnasio de Don Héctor
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  CAMPAMENTO DE ENTRENAMIENTO
                </h2>
              </div>
              <div className="rounded-xl border border-amber-500/40 bg-[#1C1609] px-4 py-2 text-right">
                <p className="text-[10px] uppercase tracking-wider text-amber-300/80">
                  Puntos Disponibles
                </p>
                <p className="font-mono-num text-xl font-extrabold text-amber-400">
                  {save.trainingPoints} PTS
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CAMP_STATS.map((stat) => {
                const level = save.campUpgrades[stat.key] ?? 0;
                const isMax = level >= 5;
                const cost = level + 1;
                const canAfford = !isMax && save.trainingPoints >= cost;

                return (
                  <div
                    key={stat.key}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0B0D14] p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                          {stat.icon === 'power' && (
                            <Flame className="h-4 w-4 text-rose-400" />
                          )}
                          {stat.icon === 'speed' && (
                            <Zap className="h-4 w-4 text-amber-400" />
                          )}
                          {stat.icon === 'defense' && (
                            <Shield className="h-4 w-4 text-sky-400" />
                          )}
                          {stat.icon === 'chin' && (
                            <HeartPulse className="h-4 w-4 text-emerald-400" />
                          )}
                          <span>{stat.label}</span>
                        </span>
                        <span
                          className={`font-mono-num text-xs font-bold ${stat.accent}`}
                        >
                          Nv. {level}/5
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {stat.bonusText}
                      </p>

                      {/* Level pips */}
                      <div className="mt-2.5 grid grid-cols-5 gap-1">
                        {[1, 2, 3, 4, 5].map((pip) => (
                          <div
                            key={pip}
                            className={`h-1.5 rounded-sm ${
                              pip <= level ? 'bg-amber-400' : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeCamp(stat.key)}
                      className="mt-3 min-h-[40px] w-full rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500 hover:text-black disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/5 disabled:text-zinc-500"
                    >
                      {isMax
                        ? 'NIVEL MÁXIMO'
                        : `Entrenar (${cost} ${cost === 1 ? 'Pt' : 'Pts'})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Chapter Ladder (Left / Top) */}
          <section className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Campaña Dramática · 12 Episodios
              </h2>
              <span className="font-mono-num text-xs text-zinc-400">
                Desbloqueado: Ep.{' '}
                {Math.min(save.unlockedChapter, STORY_CHAPTERS.length)} de{' '}
                {STORY_CHAPTERS.length}
              </span>
            </div>

            {/* Act Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 0, label: 'Todos (12)' },
                  { id: 1, label: 'Acto I · Barrio' },
                  { id: 2, label: 'Acto II · Ascenso' },
                  { id: 3, label: 'Acto III · Traición' },
                  { id: 4, label: 'Acto IV · Trono' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveAct(tab.id)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                    activeAct === tab.id
                      ? 'border-amber-500 bg-amber-500 text-black'
                      : 'border-white/10 bg-[#11131B] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredChapters.map((chap) => {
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
                          chap.chapter.toString().padStart(2, '0')
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/85">
                          {chap.actTitle}
                        </p>
                        <p className="truncate font-display text-lg font-bold text-white">
                          {chap.title} · vs {opp.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                          <span>{chap.venue}</span>
                          <span aria-hidden="true">·</span>
                          <span>{chap.rounds} Rounds</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300">
                            +{chap.trainingPointsReward} Pts Campamento
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="hidden shrink-0 text-xs font-semibold text-amber-400 sm:block">
                      {completed
                        ? 'Completado'
                        : unlocked
                          ? 'Disponible'
                          : 'Bloqueado'}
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
                    Episodio {selectedChapter.chapter}/12 ·{' '}
                    {selectedChapter.beltName}
                  </p>
                  <h2 className="font-display text-3xl font-extrabold leading-none text-white">
                    {selectedOpponent.name}
                  </h2>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="rounded-lg border border-amber-500/25 bg-[#0B0D13] px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Titular de Prensa
                  </p>
                  <p className="font-display text-base font-bold text-white">
                    {selectedChapter.headline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                  <span>{selectedOpponent.division}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-zinc-200">
                    {selectedOpponent.record}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">
                    {selectedChapter.difficulty}
                  </span>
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

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!isSelectedUnlocked}
                    onClick={() =>
                      onStartChapter(selectedChapter, selectedOpponent)
                    }
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-display text-2xl font-extrabold tracking-wide text-black transition-transform hover:bg-amber-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Swords className="h-5 w-5" />
                    <span>VER CINEMÁTICA Y PELEAR</span>
                  </button>

                  {isSelectedCompleted && (
                    <button
                      type="button"
                      onClick={() =>
                        onWatchVictoryCutscene(selectedChapter, selectedOpponent)
                      }
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      <Film className="h-4 w-4 text-amber-400" />
                      <span>Reproducir Escena de Victoria</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
