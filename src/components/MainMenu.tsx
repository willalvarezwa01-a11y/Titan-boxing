import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Globe,
  Music,
  Palette,
  RotateCcw,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { BOXERS, COMBO_LIST, PUNCH_LABELS, STORY_CHAPTERS } from '../data/boxers';
import { BoxerProfile, CareerSaveData } from '../types/boxing';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  save: CareerSaveData;
  customBoxer: BoxerProfile;
  onOpenStory: () => void;
  onOpenFreeFight: () => void;
  onOpenCreator: () => void;
  onOpenOnline: () => void;
  onResetCareer: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  customBoxer,
  onOpenStory,
  onOpenFreeFight,
  onOpenCreator,
  onOpenOnline,
  onResetCareer,
}) => {
  const [showCombos, setShowCombos] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [musicMuted, setMusicMuted] = useState(() => soundEngine.isMusicMuted());

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const toggleMusic = () => {
    soundEngine.unlockAudio();
    const next = !musicMuted;
    setMusicMuted(next);
    soundEngine.setMusicMuted(next);
  };

  return (
    <div className="relative min-h-full w-full overflow-x-hidden bg-[#090A0D] text-white">
      {/* Arena Hero Backdrop */}
      <div className="absolute inset-0 h-[560px] w-full overflow-hidden lg:h-[640px]">
        <img
          src="/src/assets/images/arena_championship_ring_1797479408746.jpg"
          alt="Arena de campeonato Clash of Titans Boxing"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/70 to-black/55" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-full max-w-6xl flex-col justify-between px-4 pb-10 pt-4 sm:px-8">
        {/* Clean 3-Zone Top Bar */}
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <span className="font-display text-xl font-extrabold tracking-wider text-white whitespace-nowrap shrink-0 sm:text-2xl">
            CLASH OF TITANS BOXING
          </span>

          <nav className="hidden items-center gap-5 text-sm font-medium text-zinc-300 md:flex">
            <button
              type="button"
              onClick={onOpenStory}
              className="whitespace-nowrap hover:text-white"
            >
              Modo Historia
            </button>
            <button
              type="button"
              onClick={onOpenFreeFight}
              className="whitespace-nowrap hover:text-white"
            >
              Combate Libre
            </button>
            <button
              type="button"
              onClick={onOpenOnline}
              className="whitespace-nowrap text-sky-300 hover:text-sky-200"
            >
              Online PvP
            </button>
            <button
              type="button"
              onClick={onOpenCreator}
              className="whitespace-nowrap text-amber-300 hover:text-amber-200"
            >
              Crear Boxeador
            </button>
            <button
              type="button"
              onClick={() => setShowCombos(true)}
              className="whitespace-nowrap hover:text-white"
            >
              Combos
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={musicMuted ? 'Activar música' : 'Silenciar música'}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                musicMuted
                  ? 'border-white/15 bg-[#121520]/90 text-zinc-500'
                  : 'border-amber-500/40 bg-[#1B150B]/90 text-amber-400'
              }`}
            >
              <Music className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#121520]/90 text-zinc-200 hover:border-white/30"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenStory}
              className="whitespace-nowrap rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400"
            >
              Jugar Historia
            </button>
          </div>
        </header>

        {/* Main Hero Split */}
        <section className="my-auto grid grid-cols-1 items-end gap-8 py-8 lg:grid-cols-12 lg:py-12">
          <div className="space-y-5 lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-amber-400">
              Boxeo 3D en Primera Persona · Leyendas Reales Actuales y Clásicas
            </p>
            <h1 className="max-w-2xl text-balance font-display text-5xl font-extrabold leading-[0.94] tracking-tight text-white sm:text-7xl">
              DOMINA EL RING. CONQUISTA LA CORONA.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Sube al cuadrilátero en primera persona. Encadena jabs, crosses,
              ganchos y uppercuts para desatar combos devastadores, esquiva a
              tiempo y derrota a los grandes titanes del boxeo mundial.
            </p>

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onOpenStory}
                className="flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 font-display text-2xl font-extrabold tracking-wide text-black shadow-lg transition-transform hover:bg-amber-400 active:scale-[0.98]"
              >
                <Trophy className="h-5 w-5" />
                <span>MODO HISTORIA</span>
              </button>

              <button
                type="button"
                onClick={onOpenFreeFight}
                className="flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl border border-white/20 bg-[#141824] px-6 py-3.5 font-display text-2xl font-extrabold tracking-wide text-white transition-transform hover:border-amber-400/60 active:scale-[0.98]"
              >
                <Swords className="h-5 w-5 text-rose-400" />
                <span>COMBATE LIBRE</span>
              </button>

              <button
                type="button"
                onClick={onOpenOnline}
                className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-sky-400/40 bg-[#0D1A2B] px-5 py-3 font-display text-xl font-extrabold tracking-wide text-sky-200 transition-transform hover:border-sky-400 active:scale-[0.98]"
              >
                <Globe className="h-5 w-5 text-sky-400" />
                <span>JUEGO ONLINE PvP</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreator}
                className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-amber-500/40 bg-[#1C160C] px-5 py-3 font-display text-xl font-extrabold tracking-wide text-amber-300 transition-transform hover:border-amber-400 active:scale-[0.98]"
              >
                <Palette className="h-5 w-5 text-amber-400" />
                <span>CREAR BOXEADOR Y MARCA</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-zinc-400">
              <span>
                Tu Boxeador:{' '}
                <strong className="text-white">{customBoxer.name}</strong> · Marca{' '}
                <strong className="text-amber-400">
                  {customBoxer.appearance.brandName || 'TITAN PRO'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setShowCombos(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-zinc-300 underline decoration-white/25 hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                <span>Ver Manual de Combos</span>
              </button>
            </div>
          </div>

          {/* Career Record Card */}
          <div className="rounded-2xl border border-white/10 bg-[#11131B]/95 p-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs text-zinc-400">Tu Carrera Profesional</p>
                <h2 className="font-display text-2xl font-bold text-white">
                  Récord del Titán
                </h2>
              </div>
              <Award className="h-6 w-6 text-amber-400" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-[#090A0F] p-3">
                <p className="text-xs text-zinc-400">Victorias / Derrotas</p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-white">
                  {save.wins} - {save.losses}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090A0F] p-3">
                <p className="text-xs text-zinc-400">Nocauts (KO)</p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-rose-400">
                  {save.kos}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090A0F] p-3">
                <p className="text-xs text-zinc-400">Cinturones</p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-amber-400">
                  {save.belts.length}/{STORY_CHAPTERS.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090A0F] p-3">
                <p className="text-xs text-zinc-400">Combo Máximo</p>
                <p className="mt-1 font-mono-num text-2xl font-bold text-sky-400">
                  {save.bestCombo}x
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-400">
              <span>
                Progreso Historia: Ep.{' '}
                {Math.min(save.unlockedChapter, STORY_CHAPTERS.length)}/
                {STORY_CHAPTERS.length}
              </span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-zinc-500 hover:text-zinc-300"
                >
                  Reiniciar carrera
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetCareer();
                      setConfirmReset(false);
                    }}
                    className="flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Featured Real Boxers Strip */}
        <section className="space-y-3 border-t border-white/10 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold tracking-wide text-white">
              PLANTILLA OFICIAL · ACTUALES Y LEYENDAS HISTÓRICAS
            </h2>
            <button
              type="button"
              onClick={onOpenFreeFight}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Ver los 8 boxeadores →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {BOXERS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={onOpenFreeFight}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#11131B] text-left transition-colors hover:border-amber-500/60"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0C12]">
                  {b.portraitUrl && (
                    <img
                      src={b.portraitUrl}
                      alt={b.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#11131B] via-transparent to-transparent" />
                </div>
                <div className="p-2.5">
                  <span className="block text-[10px] font-semibold text-amber-400">
                    {b.era === 'modern' ? 'Actual' : 'Clásico'} · {b.countryCode}
                  </span>
                  <span className="mt-0.5 line-clamp-1 font-display text-base font-bold text-white">
                    {b.name}
                  </span>
                  <span className="mt-0.5 block font-mono-num text-[11px] text-zinc-400">
                    POD {b.stats.power} · VEL {b.stats.speed}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Combo Guide Modal */}
      {showCombos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#12141D] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl font-extrabold text-white">
                MANUAL DE COMBOS Y CONTRAGOLPES
              </h2>
              <button
                type="button"
                onClick={() => setShowCombos(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-zinc-200 hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
              {COMBO_LIST.map((combo) => (
                <div
                  key={combo.id}
                  className="rounded-xl border border-white/10 bg-[#0B0D13] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-amber-400">
                      {combo.name}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-emerald-400">
                      x{combo.damageBonus.toFixed(2)} DAÑO
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {combo.sequence.map((s, idx) => (
                      <React.Fragment key={`${combo.id}-${idx}`}>
                        <span className="rounded bg-[#1B1F2E] px-2 py-0.5 font-mono-num text-xs font-bold text-white">
                          {PUNCH_LABELS[s]}
                        </span>
                        {idx < combo.sequence.length - 1 && (
                          <span className="text-zinc-500">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    {combo.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
};
