import React, { useEffect, useState } from 'react';
import {
  Award,
  ChevronRight,
  FastForward,
  Flame,
  Newspaper,
  Shield,
  Swords,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BoxerProfile,
  CutsceneChoice,
  StoryChapter,
  StoryMatchBuffs,
} from '../types/boxing';

interface StoryCutsceneViewProps {
  mode: 'pre' | 'victory' | 'defeat';
  chapter: StoryChapter;
  opponent: BoxerProfile;
  playerBoxer: BoxerProfile;
  onProceedToFight?: (buffs: StoryMatchBuffs) => void;
  onFinishCutscene?: () => void;
}

export const StoryCutsceneView: React.FC<StoryCutsceneViewProps> = ({
  mode,
  chapter,
  opponent,
  playerBoxer,
  onProceedToFight,
  onFinishCutscene,
}) => {
  const lines =
    mode === 'pre'
      ? chapter.preFightLines
      : mode === 'victory'
        ? chapter.victoryLines
        : chapter.defeatLines;

  const [lineIndex, setLineIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<CutsceneChoice | null>(
    null,
  );

  const currentLine = lines[lineIndex] ?? lines[lines.length - 1];
  const fullText = selectedChoice
    ? selectedChoice.reactionLine
    : currentLine?.text ?? '';

  const isTypingDone = typedCount >= fullText.length;
  const isAtChoices =
    mode === 'pre' &&
    lineIndex >= lines.length - 1 &&
    isTypingDone &&
    !selectedChoice;

  useEffect(() => {
    setTypedCount(0);
  }, [lineIndex, selectedChoice, mode, chapter.chapter]);

  useEffect(() => {
    if (typedCount >= fullText.length) return;
    const timer = window.setTimeout(() => {
      setTypedCount((c) => Math.min(fullText.length, c + 2));
    }, 18);
    return () => clearTimeout(timer);
  }, [typedCount, fullText]);

  const handleAdvance = () => {
    soundEngine.unlockAudio();
    if (!isTypingDone) {
      setTypedCount(fullText.length);
      return;
    }

    if (mode === 'pre') {
      if (selectedChoice) {
        onProceedToFight?.({
          powerBonus: selectedChoice.powerDelta ?? 0,
          defenseBonus: selectedChoice.defenseDelta ?? 0,
          staminaBonus: selectedChoice.staminaDelta ?? 0,
          startRage: selectedChoice.startRage ?? 0,
        });
        return;
      }
      if (lineIndex < lines.length - 1) {
        setLineIndex((i) => i + 1);
      }
      return;
    }

    if (lineIndex < lines.length - 1) {
      setLineIndex((i) => i + 1);
    } else {
      onFinishCutscene?.();
    }
  };

  const handleSelectChoice = (choice: CutsceneChoice) => {
    soundEngine.playImpact(0.7, false);
    setSelectedChoice(choice);
  };

  const handleSkip = () => {
    soundEngine.unlockAudio();
    if (mode === 'pre') {
      const def = chapter.preFightChoices[0];
      onProceedToFight?.({
        powerBonus: def?.powerDelta ?? 0,
        defenseBonus: def?.defenseDelta ?? 0,
        staminaBonus: def?.staminaDelta ?? 0,
        startRage: def?.startRage ?? 0,
      });
    } else {
      onFinishCutscene?.();
    }
  };

  const speakerBadgeColor =
    selectedChoice
      ? 'bg-amber-500 text-black'
      : currentLine?.speaker === 'rival'
        ? 'bg-rose-600 text-white'
        : currentLine?.speaker === 'promoter'
          ? 'bg-purple-600 text-white'
          : currentLine?.speaker === 'coach'
            ? 'bg-amber-500 text-black'
            : currentLine?.speaker === 'player'
              ? 'bg-sky-500 text-black'
              : 'bg-zinc-200 text-black';

  const settingLabel =
    chapter.setting === 'gym'
      ? 'Gimnasio de Barrio · Noche'
      : chapter.setting === 'press'
        ? 'Conferencia de Prensa Mundial'
        : chapter.setting === 'locker'
          ? 'Vestidores · Tensión Previa'
          : chapter.setting === 'weigh_in'
            ? 'Ceremonia de Pesaje Oficial'
            : chapter.setting === 'ring_walkout'
              ? 'Túnel de Entrada · Reflectores'
              : 'Estadio Mundial · Estelar';

  const backdropSrc =
    currentLine?.speaker === 'rival' && opponent.portraitUrl
      ? opponent.portraitUrl
      : '/src/assets/images/arena_championship_ring_1797479408746.jpg';

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#06070A] text-white">
      {/* Cinematic Widescreen Backdrop */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          key={backdropSrc}
          src={backdropSrc}
          alt={opponent.name}
          referrerPolicy="no-referrer"
          className="h-full w-full scale-105 object-cover object-top opacity-50 transition-all duration-1000"
        />
        <div
          className={`absolute inset-0 ${
            mode === 'victory'
              ? 'bg-gradient-to-t from-[#06070A] via-[#0F0C04]/75 to-black/70'
              : mode === 'defeat'
                ? 'bg-gradient-to-t from-[#06070A] via-[#1B070B]/80 to-black/75'
                : 'bg-gradient-to-t from-[#06070A] via-[#090B12]/70 to-black/75'
          }`}
        />
      </div>

      {/* Top Letterbox Bar */}
      <header className="relative z-10 border-b border-white/10 bg-black/90 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
              {chapter.actTitle} · Episodio {chapter.chapter}/12
            </p>
            <h1 className="truncate font-display text-xl font-extrabold text-white sm:text-2xl">
              {mode === 'pre'
                ? chapter.title
                : mode === 'victory'
                  ? `¡VICTORIA EN ${chapter.venue.toUpperCase()}!`
                  : 'CHARLA EN LA ESQUINA'}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/15 hover:text-white"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>Saltar escena</span>
          </button>
        </div>
      </header>

      {/* Center Stage Headline / Matchup Visual */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-5 px-4 py-6 sm:px-8">
        {mode === 'pre' && (
          <div className="rounded-xl border border-amber-500/30 bg-black/80 px-4 py-3">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <Newspaper className="h-3.5 w-3.5" />
              <span>{settingLabel}</span>
            </div>
            <p className="mt-1 font-display text-lg font-extrabold tracking-wide text-white sm:text-2xl">
              {chapter.headline}
            </p>
          </div>
        )}

        {mode === 'victory' && (
          <div className="flex items-center gap-3 self-start rounded-xl border border-amber-400/50 bg-[#1B1406]/90 px-4 py-3">
            <Award className="h-7 w-7 text-amber-400" />
            <div>
              <p className="text-[11px] font-bold uppercase text-amber-300">
                Recompensa Conquistada
              </p>
              <p className="font-display text-xl font-extrabold text-white">
                {chapter.beltName} · +{chapter.trainingPointsReward} Pts Campamento
              </p>
            </div>
          </div>
        )}

        {/* Opponent Spotlight Portrait during Rival/Pre-Fight */}
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[auto_1fr]">
          {opponent.portraitUrl && (
            <div className="hidden h-28 w-28 overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-[#11131B] shadow-2xl sm:block">
              <img
                src={opponent.portraitUrl}
                alt={opponent.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-[#0D1018]/90 px-4 py-3">
            <p className="text-xs text-zinc-400">Combate Estelar · {chapter.venue}</p>
            <p className="font-display text-xl font-extrabold text-white sm:text-2xl">
              {playerBoxer.name}{' '}
              <span className="text-amber-400">VS</span> {opponent.name}
            </p>
            <p className="text-xs text-zinc-400">
              {chapter.rounds} Rounds · Cinturón: {chapter.beltName}
            </p>
          </div>
        </div>
      </main>

      {/* Bottom Cinematic Dialogue & Interactive Choice Box */}
      <section className="relative z-10 border-t border-white/15 bg-black/95 px-4 py-5 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-md px-2.5 py-1 font-display text-sm font-extrabold uppercase tracking-wide ${speakerBadgeColor}`}
              >
                {selectedChoice
                  ? 'Decisión Táctica'
                  : currentLine?.speakerName ?? 'Narrador'}
              </span>
              <span className="text-xs text-zinc-400">
                {selectedChoice ? playerBoxer.name : currentLine?.role}
              </span>
            </div>
            <span className="font-mono-num text-xs text-zinc-500">
              {Math.min(lineIndex + 1, lines.length)} / {lines.length}
            </span>
          </div>

          <p className="min-h-[68px] text-base leading-relaxed text-zinc-100 sm:text-lg">
            “{fullText.slice(0, typedCount)}”
          </p>

          {isAtChoices ? (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Elige tu postura antes de subir al ring:
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {chapter.preFightChoices.map((choice, idx) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleSelectChoice(choice)}
                    className="flex flex-col items-start rounded-xl border border-amber-500/40 bg-[#141722] p-3.5 text-left transition-colors hover:border-amber-400 hover:bg-[#1C2030]"
                  >
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-400">
                      {idx === 0 ? (
                        <Flame className="h-3.5 w-3.5" />
                      ) : (
                        <Shield className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      <span>{choice.effectLabel}</span>
                    </span>
                    <span className="mt-1 text-sm font-semibold text-white">
                      {choice.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAdvance}
                className="flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 font-display text-xl font-extrabold tracking-wide text-black transition-transform hover:bg-amber-400 active:scale-[0.98]"
              >
                {mode === 'pre' && selectedChoice ? (
                  <>
                    <Swords className="h-5 w-5" />
                    <span>¡SUBIR AL RING!</span>
                  </>
                ) : (
                  <>
                    <span>
                      {!isTypingDone
                        ? 'COMPLETAR TEXTO'
                        : lineIndex < lines.length - 1
                          ? 'SIGUIENTE'
                          : 'CONTINUAR'}
                    </span>
                    <ChevronRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
