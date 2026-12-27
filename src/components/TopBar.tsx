import React from 'react';
import {
  Pause,
  Play,
  FastForward,
  Save,
  Volume2,
  VolumeX,
  Home,
} from 'lucide-react';
import { LANGUAGE_META, t } from '../data/i18n';
import { formatGameDate, formatMoney, formatNumber } from '../engine/simulation';
import { Language, NationData } from '../types/game';

interface TopBarProps {
  language: Language;
  nation: NationData;
  currentWeek: number;
  isPaused: boolean;
  speed: 1 | 2 | 3 | 4 | 5;
  audioMuted: boolean;
  savedToast: boolean;
  onTogglePause: () => void;
  onSetSpeed: (s: 1 | 2 | 3 | 4 | 5) => void;
  onSaveGame: () => void;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onReturnTitle: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  language,
  nation,
  currentWeek,
  isPaused,
  speed,
  audioMuted,
  savedToast,
  onTogglePause,
  onSetSpeed,
  onSaveGame,
  onToggleMute,
  onToggleLang,
  onReturnTitle,
}) => {
  const copy = t(language);
  const netBalance = nation.weeklyIncome - nation.weeklyExpenses;

  return (
    <header className="h-14 w-full bg-[#131922] border-b border-[#C8A45D]/25 px-3 lg:px-5 flex items-center justify-between gap-4 shrink-0 z-30">
      {/* Zone 1: Nation Identity */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <div className="w-8 h-6 rounded-sm overflow-hidden border border-[#C8A45D]/50 shrink-0 flex">
          <span className="flex-1 h-full" style={{ backgroundColor: nation.flagColors[0] }} />
          <span className="flex-1 h-full" style={{ backgroundColor: nation.flagColors[1] }} />
          <span className="flex-1 h-full" style={{ backgroundColor: nation.flagColors[2] }} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#F3EDE0] leading-tight whitespace-normal break-normal">
            {language === 'ar' ? nation.nameAr : nation.nameEn}
          </div>
          <div className="text-[11px] text-[#B8A06A] leading-tight whitespace-normal">
            {language === 'ar' ? nation.rankTitleAr : nation.rankTitleEn} · #{nation.worldRank ?? '—'} · {nation.prestige}
          </div>
        </div>
      </div>

      {/* Zone 2: Core Victoria 3 Capacities & Macro Metrics */}
      <div className="hidden xl:flex items-center gap-5 text-xs">
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.bureaucracy}</span>
          <span className={`font-mono-nums font-bold ${nation.bureaucracy >= 0 ? 'text-[#EAE4D6]' : 'text-red-400'}`}>
            {nation.bureaucracy >= 0 ? `+${nation.bureaucracy}` : nation.bureaucracy}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.authority}</span>
          <span className="font-mono-nums font-bold text-[#EAE4D6]">{nation.authority}</span>
        </div>
        <div className="h-6 w-px bg-white/10" />
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.treasury}</span>
          <div className="flex items-center gap-1.5 font-mono-nums font-bold">
            <span className={nation.treasury >= 0 ? 'text-[#E5C785]' : 'text-red-400'}>
              {formatMoney(nation.treasury, true)}
            </span>
            <span className={netBalance >= 0 ? 'text-emerald-400 text-[11px]' : 'text-red-400 text-[11px]'}>
              ({formatMoney(netBalance, true, true)})
            </span>
          </div>
        </div>
        <div className="h-6 w-px bg-white/10" />
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.gdp}</span>
          <span className="font-mono-nums font-bold text-[#EAE4D6]">£{formatNumber(nation.gdp, true)}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.sol}</span>
          <span className="font-mono-nums font-bold text-[#E5C785]">{nation.sol}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.population}</span>
          <span className="font-mono-nums font-bold text-[#EAE4D6]">{formatNumber(nation.population, true)}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#8E9AA9]">{copy.literacy}</span>
          <span className="font-mono-nums font-bold text-[#EAE4D6]">{nation.literacy}%</span>
        </div>
      </div>

      {/* Zone 3: Date, Time Controls & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 bg-[#1B232F] border border-[#C8A45D]/25 rounded-md px-2.5 py-1">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? copy.playing : copy.paused}
            className={`p-1 rounded transition-colors ${
              isPaused ? 'bg-amber-500/20 text-amber-300' : 'text-emerald-400 hover:bg-white/5'
            }`}
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <span className="font-mono-nums text-xs font-semibold text-[#F3EDE0] min-w-[92px] text-center whitespace-nowrap">
            {formatGameDate(currentWeek, language)}
          </span>
          <div className="flex items-center gap-0.5">
            {([1, 2, 3, 4, 5] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSetSpeed(s)}
                className={`px-1.5 py-0.5 text-[11px] font-mono-nums rounded transition-colors ${
                  speed === s && !isPaused
                    ? 'bg-[#C8A45D] text-[#11161E] font-bold'
                    : 'text-[#9AA5B4] hover:text-[#EAE4D6]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <FastForward className="w-3.5 h-3.5 text-[#8E9AA9] hidden sm:block" />
        </div>

        <button
          type="button"
          onClick={onSaveGame}
          title={copy.saveGame}
          className="px-2.5 py-1.5 text-xs font-semibold rounded border border-[#C8A45D]/30 bg-[#1B232F] hover:bg-[#253040] text-[#E5C785] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{savedToast ? copy.savedSuccess : copy.saveGame}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          title={LANGUAGE_META[language].label}
          className="px-2 py-1.5 text-xs font-semibold rounded border border-white/10 bg-[#1B232F] hover:bg-[#253040] text-[#EAE4D6] transition-colors whitespace-nowrap shrink-0"
        >
          {LANGUAGE_META[language].short}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label="Audio toggle"
          className="p-1.5 rounded border border-white/10 bg-[#1B232F] hover:bg-[#253040] text-[#B8B0A0] transition-colors shrink-0"
        >
          {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          title={copy.backToMenu}
          className="p-1.5 rounded border border-white/10 bg-[#1B232F] hover:bg-[#253040] text-[#B8B0A0] transition-colors shrink-0"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
