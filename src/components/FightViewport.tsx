import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Flame,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { COMBO_LIST, PUNCH_LABELS } from '../data/boxers';
import { BoxingEngine, OnlineEngineBridge } from '../three/BoxingEngine';
import {
  BoxerProfile,
  DifficultyLevel,
  FightHudState,
  FightResult,
  OnlineFighterSnapshot,
  OnlineMatchEvent,
  PunchType,
  StoryMatchBuffs,
} from '../types/boxing';

interface FightViewportProps {
  opponent: BoxerProfile;
  playerBoxer?: BoxerProfile;
  difficulty: DifficultyLevel;
  totalRounds: number;
  venueLabel: string;
  storyBuffs?: StoryMatchBuffs;
  onlineSocket?: WebSocket | null;
  onlineYouSlot?: 0 | 1;
  onFightComplete: (result: FightResult) => void;
  onExitFight: () => void;
}

const INITIAL_HUD: FightHudState = {
  playerHp: 100,
  playerMaxHp: 100,
  playerStamina: 100,
  playerMaxStamina: 100,
  playerGuardHp: 100,
  titanRage: 0,
  opponentHp: 120,
  opponentMaxHp: 120,
  opponentGuardHp: 100,
  opponentStun: 0,
  opponentDazed: false,
  round: 1,
  totalRounds: 3,
  roundTimeRemaining: 90,
  phase: 'intro',
  knockdownTarget: null,
  knockdownCount: 0,
  comboCount: 0,
  activeComboName: null,
  activeChain: [],
  nextHintPunch: null,
  counterWindowActive: false,
  eventBanner: null,
  playerHitFlash: 0,
  opponentTelegraph: 'none',
  isBlocking: false,
  outcome: null,
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const FightViewport: React.FC<FightViewportProps> = ({
  opponent,
  playerBoxer,
  difficulty,
  totalRounds,
  venueLabel,
  storyBuffs,
  onlineSocket,
  onlineYouSlot,
  onFightComplete,
  onExitFight,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BoxingEngine | null>(null);
  const reportedResultRef = useRef(false);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );

  const [hud, setHud] = useState<FightHudState>(INITIAL_HUD);
  const [paused, setPaused] = useState(false);
  const [showCombos, setShowCombos] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [musicMuted, setMusicMuted] = useState(() => soundEngine.isMusicMuted());
  const [matchKey, setMatchKey] = useState(0);

  const isOnline = Boolean(onlineSocket && onlineYouSlot !== undefined);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    reportedResultRef.current = false;
    setPaused(false);
    setShowCombos(false);

    const onlineBridge: OnlineEngineBridge | undefined =
      onlineSocket && onlineYouSlot !== undefined
        ? {
            youSlot: onlineYouSlot,
            sendPunch: (punchType) => {
              if (onlineSocket.readyState === WebSocket.OPEN) {
                onlineSocket.send(JSON.stringify({ type: 'punch', punchType }));
              }
            },
            sendDodge: (dir) => {
              if (onlineSocket.readyState === WebSocket.OPEN) {
                onlineSocket.send(JSON.stringify({ type: 'dodge', dir }));
              }
            },
            sendGuard: (active) => {
              if (onlineSocket.readyState === WebSocket.OPEN) {
                onlineSocket.send(JSON.stringify({ type: 'guard', active }));
              }
            },
            sendTapGetUp: () => {
              if (onlineSocket.readyState === WebSocket.OPEN) {
                onlineSocket.send(JSON.stringify({ type: 'tap_getup' }));
              }
            },
          }
        : undefined;

    const engine = new BoxingEngine({
      container,
      opponent,
      playerBoxer,
      difficulty,
      totalRounds,
      roundDurationSec: 90,
      storyBuffs,
      onlineBridge,
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
        if (nextHud.outcome && !reportedResultRef.current) {
          reportedResultRef.current = true;
          onFightComplete(nextHud.outcome);
        }
      },
    });
    engineRef.current = engine;

    const handleSocketMessage = (evt: MessageEvent) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (msg.type === 'match_state') {
        engine.applyRemoteMatchState({
          phase: msg.phase as FightHudState['phase'],
          round: Number(msg.round ?? 1),
          totalRounds: Number(msg.totalRounds ?? totalRounds),
          roundTimeRemaining: Number(msg.roundTimeRemaining ?? 90),
          knockdownTargetSlot:
            msg.knockdownTargetSlot === 0 || msg.knockdownTargetSlot === 1
              ? msg.knockdownTargetSlot
              : null,
          knockdownCount: Number(msg.knockdownCount ?? 0),
          fighters: msg.fighters as [
            OnlineFighterSnapshot,
            OnlineFighterSnapshot,
          ],
        });
      } else if (msg.type === 'event' && msg.event) {
        engine.applyRemoteMatchEvent(msg.event as OnlineMatchEvent);
      } else if (msg.type === 'match_finished' && msg.result) {
        engine.applyRemoteMatchFinished(
          msg.result as FightResult,
          Boolean(msg.forfeit),
        );
      }
    };

    const handleSocketClose = () => {
      if (!reportedResultRef.current) {
        engine.applyRemoteMatchFinished(
          {
            outcome: 'opponent_decision',
            roundEnded: 1,
            timeElapsedSec: 1,
            landedPunches: 0,
            thrownPunches: 0,
            maxCombo: 0,
            countersLanded: 0,
            knockdownsScored: 0,
            playerScore: 0,
            opponentScore: 0,
          },
          true,
        );
      }
    };

    if (onlineSocket) {
      onlineSocket.addEventListener('message', handleSocketMessage);
      onlineSocket.addEventListener('close', handleSocketClose);
    }

    return () => {
      if (onlineSocket) {
        onlineSocket.removeEventListener('message', handleSocketMessage);
        onlineSocket.removeEventListener('close', handleSocketClose);
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    opponent,
    playerBoxer,
    difficulty,
    totalRounds,
    storyBuffs,
    matchKey,
    onlineSocket,
    onlineYouSlot,
    onFightComplete,
  ]);

  // Keyboard bindings for desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const engine = engineRef.current;
      if (!engine) return;
      const k = e.key.toLowerCase();
      if (k === 'q' || k === 'j') engine.triggerPunch('jab');
      else if (k === 'e' || k === 'k') engine.triggerPunch('cross');
      else if (k === 'a' || k === 'u') engine.triggerPunch('left_hook');
      else if (k === 'd' || k === 'i') engine.triggerPunch('uppercut');
      else if (k === 'f') engine.triggerPunch('titan_finisher');
      else if (k === 'arrowleft' || k === 'z') engine.triggerDodge('dodge_left');
      else if (k === 'arrowright' || k === 'c') engine.triggerDodge('dodge_right');
      else if (k === ' ' || k === 's') {
        e.preventDefault();
        engine.setGuard(true);
      } else if (k === 'escape') {
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          return next;
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 's') {
        engineRef.current?.setGuard(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    engineRef.current?.setPaused(next);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const toggleMusic = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    soundEngine.setMusicMuted(next);
  };

  const handlePunch = (p: PunchType) => (e: React.PointerEvent) => {
    e.preventDefault();
    soundEngine.unlockAudio();
    engineRef.current?.triggerPunch(p);
  };

  const handleDodge =
    (dir: 'dodge_left' | 'dodge_right') => (e: React.PointerEvent) => {
      e.preventDefault();
      soundEngine.unlockAudio();
      engineRef.current?.triggerDodge(dir);
    };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    soundEngine.unlockAudio();
    swipeStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  };

  const handleCanvasPointerUp = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dt = Date.now() - start.time;
    if (dt > 420) return;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      engineRef.current?.triggerDodge(dx < 0 ? 'dodge_left' : 'dodge_right');
    } else if (dy < -48 && Math.abs(dy) > Math.abs(dx)) {
      engineRef.current?.triggerPunch('uppercut');
    }
  };

  const handleGuardStart = (e: React.PointerEvent) => {
    e.preventDefault();
    engineRef.current?.setGuard(true);
  };

  const handleGuardEnd = (e: React.PointerEvent) => {
    e.preventDefault();
    engineRef.current?.setGuard(false);
  };

  const playerHpPct = Math.max(
    0,
    Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100),
  );
  const playerStaminaPct = Math.max(
    0,
    Math.min(100, (hud.playerStamina / hud.playerMaxStamina) * 100),
  );
  const oppHpPct = Math.max(
    0,
    Math.min(100, (hud.opponentHp / hud.opponentMaxHp) * 100),
  );

  const recentHit = Date.now() - hud.playerHitFlash < 240;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#07080C] select-none">
      {/* Isolated 3D WebGL Canvas Mount + Swipe Gesture Area */}
      <div
        ref={mountRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        className="touch-control absolute inset-0 h-full w-full"
      />

      {/* Red Hit Vignette Flash */}
      {recentHit && (
        <div
          key={hud.playerHitFlash}
          className="animate-hit-flash pointer-events-none absolute inset-0 z-10 border-[12px] border-red-600/80 bg-red-600/20"
        />
      )}

      {/* Golden Counter-Window Border Cue */}
      {hud.counterWindowActive && (
        <div className="pointer-events-none absolute inset-0 z-10 border-4 border-amber-400/75" />
      )}

      {/* Incoming Opponent Telegraph Side Glow */}
      {hud.opponentTelegraph === 'left' && (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-rose-600/45 to-transparent" />
      )}
      {hud.opponentTelegraph === 'right' && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-rose-600/45 to-transparent" />
      )}
      {hud.opponentTelegraph === 'center' && (
        <div className="pointer-events-none absolute inset-x-0 top-1/4 z-10 h-20 bg-gradient-to-b from-rose-600/35 to-transparent" />
      )}

      {/* TOP HUD BAR (Compact, <= 12% viewport height, solid dark backing for WebGL speed) */}
      <header className="pointer-events-auto absolute inset-x-0 top-0 z-20 px-3 pt-2.5 sm:px-6 sm:pt-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0D14]/90 px-3 py-2">
          {/* Player Vital Bars */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px] font-bold tracking-wide text-white">
              <span className="truncate">
                {playerBoxer?.name ? playerBoxer.name.toUpperCase() : 'TÚ (TITÁN)'}
              </span>
              <span className="font-mono-num text-emerald-400">
                {Math.round(playerHpPct)}%
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-white/10">
              <div
                className={`h-full transition-[width] duration-150 ${
                  playerHpPct > 45
                    ? 'bg-emerald-500'
                    : playerHpPct > 22
                      ? 'bg-amber-500'
                      : 'bg-rose-600'
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            {/* Stamina + Guard + Furia Titan */}
            <div className="mt-1 grid grid-cols-3 gap-1">
              <div className="h-1.5 overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-100"
                  style={{ width: `${playerStaminaPct}%` }}
                />
              </div>
              <div className="h-1.5 overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-sky-400 transition-[width] duration-100"
                  style={{ width: `${hud.playerGuardHp}%` }}
                />
              </div>
              <div className="h-1.5 overflow-hidden rounded-sm bg-white/10">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-100"
                  style={{ width: `${hud.titanRage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Center Round & Timer */}
          <div className="flex shrink-0 flex-col items-center px-2 sm:px-4">
            <span className="text-[10px] font-semibold tracking-wider text-zinc-400">
              ROUND {hud.round}/{hud.totalRounds}
            </span>
            <span className="font-mono-num text-lg font-bold leading-tight text-amber-400 sm:text-xl">
              {formatClock(hud.roundTimeRemaining)}
            </span>
          </div>

          {/* Opponent Vital Bars + Quick Actions */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-wide text-white">
                <span className="font-mono-num text-rose-400">
                  {Math.round(oppHpPct)}%
                </span>
                <span className="truncate text-right">{opponent.name}</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-white/10">
                <div
                  className="ml-auto h-full bg-rose-600 transition-[width] duration-150"
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
              {/* Opponent Stun Meter */}
              <div className="mt-1 h-1.5 overflow-hidden rounded-sm bg-white/10">
                <div
                  className="ml-auto h-full bg-amber-400 transition-[width] duration-100"
                  style={{
                    width: `${hud.opponentDazed ? 100 : hud.opponentStun}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={toggleMusic}
                aria-label={musicMuted ? 'Activar música' : 'Silenciar música'}
                className={`hidden h-10 w-10 items-center justify-center rounded-lg border sm:flex ${
                  musicMuted
                    ? 'border-white/10 bg-[#151822] text-zinc-500'
                    : 'border-amber-500/35 bg-[#19150E] text-amber-400'
                }`}
              >
                <Music className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#151822] text-zinc-300 hover:text-white"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={togglePause}
                aria-label="Pausar combate"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#151822] text-zinc-300 hover:text-white"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* FLOATING EVENT BANNER & COMBO COUNTER (Top-Center below HUD, unobstructed face) */}
      <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex flex-col items-center gap-1.5 px-4 sm:top-24">
        {hud.eventBanner && (
          <div
            key={hud.eventBanner.id}
            className={`animate-combo-pop rounded-lg border px-4 py-1.5 font-display text-xl font-extrabold tracking-wider uppercase shadow-lg sm:text-2xl ${
              hud.eventBanner.tone === 'gold'
                ? 'border-amber-400/60 bg-[#1A1405]/95 text-amber-400'
                : hud.eventBanner.tone === 'crimson'
                  ? 'border-rose-500/60 bg-[#1F090E]/95 text-rose-400'
                  : hud.eventBanner.tone === 'cyan'
                    ? 'border-sky-400/60 bg-[#081724]/95 text-sky-300'
                    : 'border-white/15 bg-[#0F121B]/95 text-white'
            }`}
          >
            {hud.eventBanner.text}
          </div>
        )}

        {hud.comboCount >= 2 && (
          <div className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-[#14110A]/90 px-3 py-0.5 text-xs font-bold text-amber-300">
            <span className="font-mono-num text-base font-extrabold text-amber-400">
              {hud.comboCount}x
            </span>
            <span>{hud.activeComboName ?? 'CADENA DE COMBO'}</span>
          </div>
        )}
      </div>

      {/* KNOCKDOWN 10-COUNT OVERLAY */}
      {hud.phase === 'knockdown' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/55 px-4 text-center">
          <p className="font-display text-xl font-bold tracking-widest text-amber-400">
            {hud.knockdownTarget === 'opponent'
              ? '¡EL RIVAL ESTÁ EN LA LONA!'
              : '¡HAS CAÍDO A LA LONA!'}
          </p>
          <div className="mt-2 font-display text-8xl font-extrabold leading-none text-white">
            {hud.knockdownCount}
          </div>
          {hud.knockdownTarget === 'player' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.tapGetUp();
              }}
              className="touch-control mt-6 rounded-xl bg-amber-500 px-8 py-4 font-display text-2xl font-extrabold tracking-wider text-black shadow-lg active:scale-95"
            >
              ¡TOCA RÁPIDO PARA LEVANTARTE!
            </button>
          )}
        </div>
      )}

      {/* ERGONOMIC THUMB-ZONE COMBAT CONTROLS (Bottom) */}
      {hud.phase !== 'finished' && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 px-2.5 pb-3 sm:px-6 sm:pb-5">
          {/* Titan Super Finisher CTA when Furia reaches 100% */}
          {hud.titanRage >= 100 && (
            <div className="mx-auto mb-2 flex max-w-2xl justify-center">
              <button
                type="button"
                onPointerDown={handlePunch('titan_finisher')}
                className="touch-control animate-combo-pop flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-amber-300 bg-amber-500 px-6 py-2 font-display text-xl font-extrabold tracking-wider text-black shadow-lg active:scale-95"
              >
                <Flame className="h-5 w-5" />
                <span>¡GOLPE TITÁN SUPREMO! · F</span>
              </button>
            </div>
          )}

          {/* Active Combo Chain & Next Hint Strip */}
          <div className="mx-auto mb-2 flex max-w-2xl items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 overflow-hidden text-[11px] font-semibold">
              <span className="text-zinc-400">Combo:</span>
              {hud.activeChain.length === 0 ? (
                <span className="text-zinc-500">
                  Combina Jab → Cross → Gancho → Upper
                </span>
              ) : (
                hud.activeChain.map((p, idx) => (
                  <span
                    key={`${p}-${idx}`}
                    className="rounded bg-[#1B1F2E] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-300"
                  >
                    {PUNCH_LABELS[p]}
                  </span>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCombos(true);
                setPaused(true);
                engineRef.current?.setPaused(true);
              }}
              className="flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-[#121520]/95 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-500/50"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              <span>Combos</span>
            </button>
          </div>

          {/* 3-Zone Mobile Thumb Deck */}
          <div className="mx-auto grid max-w-2xl grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-4">
            {/* LEFT THUMB CLUSTER */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={handlePunch('jab')}
                className={`touch-control flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-transform active:scale-95 ${
                  hud.nextHintPunch === 'jab'
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : 'border-white/15 bg-[#141824]/95 text-white hover:border-white/30'
                }`}
              >
                <span className="font-display text-lg font-extrabold leading-none">
                  JAB
                </span>
                <span className="mt-0.5 text-[10px] text-zinc-400">
                  Izq rápido · Q
                </span>
              </button>

              <button
                type="button"
                onPointerDown={handlePunch('left_hook')}
                className={`touch-control flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-transform active:scale-95 ${
                  hud.nextHintPunch === 'left_hook'
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : 'border-rose-500/35 bg-[#221118]/95 text-white hover:border-rose-400'
                }`}
              >
                <span className="font-display text-lg font-extrabold leading-none">
                  GANCHO
                </span>
                <span className="mt-0.5 text-[10px] text-rose-300/80">
                  Poder Izq · A
                </span>
              </button>

              <button
                type="button"
                onPointerDown={handleDodge('dodge_left')}
                className="touch-control col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-500/30 bg-[#0E1826]/95 px-3 py-2 text-xs font-bold tracking-wide text-sky-200 transition-transform active:scale-95"
              >
                <span>◀ ESQUIVE IZQ</span>
              </button>
            </div>

            {/* CENTER GUARD HOLD BUTTON */}
            <button
              type="button"
              onPointerDown={handleGuardStart}
              onPointerUp={handleGuardEnd}
              onPointerLeave={handleGuardEnd}
              onPointerCancel={handleGuardEnd}
              className={`touch-control flex h-[106px] w-[78px] flex-col items-center justify-center rounded-2xl border-2 px-1 transition-transform active:scale-95 sm:w-[96px] ${
                hud.isBlocking
                  ? 'border-sky-400 bg-sky-500/30 text-white'
                  : 'border-white/20 bg-[#121622]/95 text-zinc-200'
              }`}
            >
              <Shield className="h-6 w-6 text-sky-400" />
              <span className="mt-1 font-display text-base font-extrabold tracking-wide">
                GUARDIA
              </span>
              <span className="text-[9px] text-zinc-400">Mantener</span>
            </button>

            {/* RIGHT THUMB CLUSTER */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={handlePunch('cross')}
                className={`touch-control flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-transform active:scale-95 ${
                  hud.nextHintPunch === 'cross'
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : 'border-white/15 bg-[#141824]/95 text-white hover:border-white/30'
                }`}
              >
                <span className="font-display text-lg font-extrabold leading-none">
                  CROSS
                </span>
                <span className="mt-0.5 text-[10px] text-zinc-400">
                  Recto Der · E
                </span>
              </button>

              <button
                type="button"
                onPointerDown={handlePunch('uppercut')}
                className={`touch-control flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-transform active:scale-95 ${
                  hud.nextHintPunch === 'uppercut'
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : 'border-amber-500/35 bg-[#23190D]/95 text-white hover:border-amber-400'
                }`}
              >
                <span className="font-display text-lg font-extrabold leading-none">
                  UPPER
                </span>
                <span className="mt-0.5 text-[10px] text-amber-300/80">
                  Remate · D
                </span>
              </button>

              <button
                type="button"
                onPointerDown={handleDodge('dodge_right')}
                className="touch-control col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-500/30 bg-[#0E1826]/95 px-3 py-2 text-xs font-bold tracking-wide text-sky-200 transition-transform active:scale-95"
              >
                <span>ESQUIVE DER ▶</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE / COMBO GUIDE MODAL */}
      {(paused || showCombos) && hud.phase !== 'finished' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12141D] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs text-zinc-400">{venueLabel}</p>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  {showCombos ? 'GUÍA DE COMBOS' : 'COMBATE EN PAUSA'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCombos(false);
                  setPaused(false);
                  engineRef.current?.setPaused(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-zinc-200 hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {showCombos ? (
              <div className="mt-3 max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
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
                <div className="rounded-xl border border-sky-500/30 bg-[#0A1624] p-3 text-xs text-sky-200">
                  <strong>Tip de Contragolpe:</strong> Presiona{' '}
                  <strong>Esquive Izq/Der</strong> justo cuando el rival lance
                  un golpe para abrir una ventana dorada de{' '}
                  <strong>+65% de daño</strong>.
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3.5 font-display text-xl font-extrabold text-black hover:bg-amber-400"
                >
                  <Play className="h-5 w-5" />
                  <span>REANUDAR PELEA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCombos(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <BookOpen className="h-4 w-4 text-amber-400" />
                  <span>Ver Combos y Controles</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMatchKey((k) => k + 1)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reiniciar Combate</span>
                </button>
                <button
                  type="button"
                  onClick={onExitFight}
                  className="flex w-full items-center justify-center rounded-xl border border-rose-500/30 bg-rose-950/40 py-3 text-sm font-semibold text-rose-300 hover:bg-rose-950/70"
                >
                  Abandonar Ring
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POST-FIGHT RESULT MODAL */}
      {hud.phase === 'finished' && hud.outcome && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#12141D] p-6 shadow-2xl">
            <p className="text-center text-xs font-semibold tracking-wider text-zinc-400">
              {venueLabel} · Round {hud.outcome.roundEnded}
            </p>
            <h2
              className={`mt-1 text-center font-display text-4xl font-extrabold tracking-tight ${
                hud.outcome.outcome === 'player_ko' ||
                hud.outcome.outcome === 'player_decision'
                  ? 'text-amber-400'
                  : 'text-rose-500'
              }`}
            >
              {hud.outcome.outcome === 'player_ko'
                ? '¡VICTORIA POR NOCAUT!'
                : hud.outcome.outcome === 'player_decision'
                  ? '¡VICTORIA POR DECISIÓN!'
                  : hud.outcome.outcome === 'opponent_ko'
                    ? 'DERROTA POR NOCAUT'
                    : 'DERROTA POR DECISIÓN'}
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#0B0D13] p-4 text-sm">
              <div>
                <p className="text-xs text-zinc-400">Golpes Conectados</p>
                <p className="font-mono-num text-lg font-bold text-white">
                  {hud.outcome.landedPunches} / {hud.outcome.thrownPunches}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Combo Máximo</p>
                <p className="font-mono-num text-lg font-bold text-amber-400">
                  {hud.outcome.maxCombo}x
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Contragolpes</p>
                <p className="font-mono-num text-lg font-bold text-sky-400">
                  {hud.outcome.countersLanded}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Caídas Logradas</p>
                <p className="font-mono-num text-lg font-bold text-rose-400">
                  {hud.outcome.knockdownsScored}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {!isOnline && (
                <button
                  type="button"
                  onClick={() => setMatchKey((k) => k + 1)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 py-3.5 font-display text-lg font-bold text-white hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>REVANCHA INMEDIATA</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitFight}
                className="w-full rounded-xl bg-amber-500 py-3.5 font-display text-xl font-extrabold text-black hover:bg-amber-400"
              >
                CONTINUAR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
