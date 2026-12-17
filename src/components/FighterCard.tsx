import React from 'react';
import { Shield, Zap, Flame } from 'lucide-react';
import { BoxerProfile } from '../types/boxing';

interface FighterCardProps {
  boxer: BoxerProfile;
  selected?: boolean;
  locked?: boolean;
  badgeText?: string;
  onSelect?: () => void;
}

export const FighterCard: React.FC<FighterCardProps> = ({
  boxer,
  selected = false,
  locked = false,
  badgeText,
  onSelect,
}) => {
  const trunksHex = `#${boxer.appearance.trunksPrimary.toString(16).padStart(6, '0')}`;
  const accentHex = `#${boxer.appearance.trunksAccent.toString(16).padStart(6, '0')}`;

  return (
    <button
      type="button"
      disabled={locked}
      onClick={onSelect}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-transform duration-150 active:scale-[0.98] ${
        locked
          ? 'cursor-not-allowed border-white/10 bg-[#11131A]/70 opacity-60'
          : selected
            ? 'border-amber-500 bg-[#161923] ring-1 ring-amber-500/60'
            : 'border-white/10 bg-[#12141C] hover:border-white/25'
      }`}
    >
      {/* Portrait / Custom Visual Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0D12]">
        {boxer.portraitUrl ? (
          <img
            src={boxer.portraitUrl}
            alt={boxer.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-4"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${trunksHex}55 0%, #0B0D12 78%)`,
            }}
          >
            {/* Custom Boxing Silhouette Crest */}
            <svg
              viewBox="0 0 120 120"
              className="h-24 w-24 drop-shadow-lg"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={accentHex}
                strokeWidth="2.5"
                strokeOpacity="0.65"
              />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1"
                strokeOpacity="0.2"
              />
              {/* Boxer Silhouette Head & Shoulders */}
              <circle cx="60" cy="40" r="14" fill="#e2e8f0" fillOpacity="0.9" />
              <path
                d="M32 88 C32 66, 44 58, 60 58 C76 58, 88 66, 88 88 Z"
                fill={trunksHex}
                stroke={accentHex}
                strokeWidth="2"
              />
              {/* Raised Gloves */}
              <circle cx="41" cy="54" r="9.5" fill={accentHex} />
              <circle cx="79" cy="54" r="9.5" fill={accentHex} />
            </svg>
            <span className="mt-1 font-display text-lg font-bold tracking-wider text-white/80">
              {boxer.countryCode} · {boxer.nickname.toUpperCase()}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12141C] via-[#12141C]/20 to-transparent" />

        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-amber-400">
              {boxer.eraLabel}
            </p>
            <h3 className="font-display text-2xl font-extrabold leading-none tracking-tight text-white">
              {boxer.name}
            </h3>
          </div>
          {badgeText && (
            <span className="shrink-0 text-xs font-semibold text-zinc-300">
              {badgeText}
            </span>
          )}
        </div>
      </div>

      {/* Body & Stats */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
          <span>{boxer.division}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-zinc-300">{boxer.record}</span>
          <span aria-hidden="true">·</span>
          <span>{boxer.styleLabel}</span>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
          {boxer.bio}
        </p>

        {/* Compact Stat Bars */}
        <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 text-[11px]">
          <div>
            <div className="flex items-center justify-between text-zinc-400">
              <span className="flex items-center gap-1">
                <Flame className="h-3 w-3 text-rose-400" />
                POD
              </span>
              <span className="font-mono-num font-bold text-white">
                {boxer.stats.power}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-rose-500"
                style={{ width: `${boxer.stats.power}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-zinc-400">
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3 text-amber-400" />
                VEL
              </span>
              <span className="font-mono-num font-bold text-white">
                {boxer.stats.speed}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${boxer.stats.speed}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-zinc-400">
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3 text-sky-400" />
                DEF
              </span>
              <span className="font-mono-num font-bold text-white">
                {boxer.stats.defense}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-sky-400"
                style={{ width: `${boxer.stats.defense}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </button>
  );
};
