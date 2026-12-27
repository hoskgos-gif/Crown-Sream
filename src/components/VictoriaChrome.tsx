import React, { useState } from 'react';
import {
  Landmark,
  Coins,
  Factory,
  Scale,
  Users,
  Lightbulb,
  Swords,
  ScrollText,
  Globe2,
  Pause,
  Play,
  Save,
  Volume2,
  VolumeX,
  Home,
  ChevronDown,
  ChevronRight,
  Hammer,
  AlertTriangle,
  Crown,
  Ship,
  BookOpen,
  X,
  SlidersHorizontal,
  Trophy,
  Settings,
} from 'lucide-react';
import { BUILDINGS, GOODS, LAWS, TECH_TREE } from '../data/world1836';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import { GRAPHICS_PRESETS } from '../data/graphicsConfig';
import { LANGUAGE_META, pickText, t } from '../data/i18n';
import { trLaw, trNation, trTech } from '../data/translations';
import { formatGameDate, formatMoney, formatNumber } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';
import { InfoTooltip } from './InfoTooltip';
import { NavMedallionIcon, ResourceEmblem } from './VictorianIcons';
import {
  ActiveTab,
  DiplomaticPlay,
  GraphicsQuality,
  JournalEntry,
  Language,
  NationData,
  NotificationLog,
} from '../types/game';

/* -------------------------------------------------------------------------- */
/* Compact Mobile Top Bar (< lg) — Auto-fits 360px–1023px without overlap     */
/* -------------------------------------------------------------------------- */
interface MobileTopBarProps {
  language: Language;
  nation: NationData;
  rankPosition: number;
  currentWeek: number;
  currentDay?: number;
  isPaused: boolean;
  speed: 1 | 2 | 3 | 4 | 5;
  audioMuted: boolean;
  savedToast: boolean;
  graphicsQuality: GraphicsQuality;
  achievementsDone: number;
  achievementsTotal: number;
  onCycleGraphics: () => void;
  onOpenTab: (tab: ActiveTab) => void;
  onInspectRuler?: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onSaveGame: () => void;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const VictoriaMobileTopBar: React.FC<MobileTopBarProps> = ({
  language,
  nation,
  rankPosition,
  currentWeek,
  currentDay = 0,
  isPaused,
  speed,
  audioMuted,
  savedToast,
  graphicsQuality,
  onCycleGraphics,
  onOpenTab,
  onInspectRuler,
  onTogglePause,
  onCycleSpeed,
  onSaveGame,
  onToggleMute,
  onToggleLang,
  onOpenSettings,
  onReturnTitle,
}) => {
  const copy = t(language);
  const netBalance = nation.weeklyIncome - nation.weeklyExpenses;
  const gfxPreset = GRAPHICS_PRESETS[graphicsQuality];

  return (
    <div className="vic-mobile-topbar pointer-events-auto lg:hidden w-full vic-brass-bar rounded-md px-1.5 sm:px-2 py-1.5 flex flex-col gap-1.5 z-30 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
      {/* Row 1: Identity + Date + Utility Buttons (never overflows on 320px+) */}
      <div className="vic-mobile-topbar-row1 flex items-center justify-between gap-1.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => (onInspectRuler ? onInspectRuler() : onOpenTab('overview'))}
            className="relative shrink-0 focus:outline-none active:scale-95 transition-transform"
            title={language === 'ar' ? nation.nameAr : nation.nameEn}
          >
            <RulerPortrait nationId={nation.id} className="vic-mobile-ruler-img w-8 h-8 border-[1.5px] border-[#E5C785]" />
            <span className="absolute -bottom-1 -end-1 w-4 h-4 rounded-full bg-[#3A281D] border border-[#E5C785] flex items-center justify-center text-[8.5px] font-mono-nums font-bold text-[#F5DC93]">
              {rankPosition}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('overview')}
            className="shrink-0 hidden min-[370px]:block"
            title={language === 'ar' ? nation.nameAr : nation.nameEn}
          >
            <HistoricalFlag nationId={nation.id} className="w-6 h-4 sm:w-7 sm:h-5 border border-[#C5A25C]/80" />
          </button>

          <div className="flex items-center gap-1 min-w-0">
            <span className="font-display text-[10.5px] sm:text-xs font-bold text-[#FFF3D1] tracking-wide tabular-nums whitespace-nowrap shrink-0 bg-[#131C1E]/95 border border-[#C5A25C]/55 rounded px-1.5 py-0.5 shadow-inner">
              {formatGameDate(currentWeek, language, currentDay)}
            </span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 border ${
                isPaused
                  ? 'bg-[#2B3E52] border-[#E5C785]/55 text-[#FFE69D]'
                  : 'bg-[#1D3B32] border-emerald-400/50 text-emerald-200'
              }`}
            >
              {isPaused ? '⏸' : `${speed}×`}
            </span>
          </div>
          <div className="hidden min-[880px]:block w-12 h-[3px] rounded-full bg-black/55 overflow-hidden shrink-0">
            <div
              className={`h-full transition-[width] duration-150 ${isPaused ? 'bg-[#C5A25C]/50' : 'bg-gradient-to-r from-[#C5A25C] to-[#F7DE98]'}`}
              style={{ width: `${Math.round(((currentDay + 1) / 7) * 100)}%` }}
            />
          </div>
        </div>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-0.5 min-[390px]:gap-1 shrink-0">
          <button
            type="button"
            onClick={onCycleGraphics}
            aria-label={pickText(language, { en: 'Cycle graphics quality', ar: 'تغيير مستوى الجرافيك', es: 'Cambiar gráficos', zh: '切换画质' })}
            title={language === 'ar' ? gfxPreset.labelAr : gfxPreset.labelEn}
            className="vic-mobile-util-btn w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 rounded bg-[#1A2426] border border-[#C5A25C]/45 flex items-center justify-center text-[#F5DC93] active:scale-95 transition-transform"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSaveGame}
            aria-label={copy.saveGame}
            className="vic-mobile-util-btn w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 rounded bg-[#1A2426] border border-[#C5A25C]/45 flex items-center justify-center text-[#DFC37E] active:scale-95 transition-transform"
          >
            {savedToast ? <span className="text-[11px] font-bold text-emerald-300">✓</span> : <Save className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            title={LANGUAGE_META[language].label}
            className="vic-mobile-util-btn h-7 min-[390px]:h-8 min-w-[28px] min-[390px]:min-w-[32px] px-1 rounded bg-[#1A2426] border border-[#C5A25C]/45 text-[10px] font-bold text-[#EAE4D6] active:scale-95 transition-transform"
          >
            {LANGUAGE_META[language].short}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle audio"
            className="vic-mobile-util-btn w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 rounded bg-[#1A2426] border border-[#C5A25C]/45 flex items-center justify-center text-[#CFC6B2] active:scale-95 transition-transform"
          >
            {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
            title={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
            className="vic-mobile-util-btn w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 rounded bg-[#1A2426] border border-[#C5A25C]/45 flex items-center justify-center text-[#F5DC93] active:scale-95 transition-transform"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            aria-label={copy.backToMenu}
            className="vic-mobile-util-btn w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 rounded bg-[#1A2426] border border-[#C5A25C]/45 flex items-center justify-center text-[#CFC6B2] active:scale-95 transition-transform"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact Wrapping KPI Strip + Speed & Play/Pause Controls */}
      <div className="vic-mobile-topbar-row2 flex items-center justify-between gap-1.5 pt-1 border-t border-[#C5A25C]/20 min-w-0">
        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] sm:text-[10.5px] font-mono-nums font-bold">
          <button
            type="button"
            onClick={() => onOpenTab('budget')}
            className="whitespace-nowrap shrink-0 flex items-center gap-0.5 bg-[#141D20] border border-[#C5A25C]/25 rounded px-1 py-0.5"
          >
            <span className={`ltr-num ${netBalance >= 0 ? 'text-[#7DD89B]' : 'text-red-400'}`}>
              {formatMoney(netBalance, true, true)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('politics')}
            className="whitespace-nowrap shrink-0 flex items-center gap-0.5 text-[#EFE6D2]"
            title={copy.bureaucracy}
          >
            <ResourceEmblem kind="bureaucracy" className="w-3 h-3 shrink-0" />
            <span className={`ltr-num ${nation.bureaucracy >= 0 ? 'text-[#7DD89B]' : 'text-red-400'}`}>
              {nation.bureaucracy >= 0 ? `+${nation.bureaucracy}` : nation.bureaucracy}
            </span>
          </button>
          <span className="text-[#EFE6D2] whitespace-nowrap shrink-0 flex items-center gap-0.5">
            <ResourceEmblem kind="gdp" className="w-3 h-3 shrink-0" />
            <span className="ltr-num">£{formatNumber(nation.gdp, true)}</span>
          </span>
          <span className="text-[#DFC37E] whitespace-nowrap shrink-0 flex items-center gap-0.5">
            <ResourceEmblem kind="sol" className="w-3 h-3 shrink-0" />
            <span className="ltr-num">{nation.sol}</span>
          </span>
          <span className="text-[#CFC6B2] whitespace-nowrap shrink-0 flex items-center gap-0.5">
            <ResourceEmblem kind="literacy" className="w-3 h-3 shrink-0" />
            <span className="ltr-num">{nation.literacy}%</span>
          </span>
          <span className="text-[#CFC6B2] whitespace-nowrap shrink-0 flex items-center gap-0.5">
            <ResourceEmblem kind="pop" className="w-3 h-3 shrink-0" />
            <span className="ltr-num">{formatNumber(nation.population, true)}</span>
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCycleSpeed}
            className="vic-mobile-speed-btn h-8 min-w-[32px] px-1.5 rounded bg-[#1A2426] border border-[#C5A25C]/55 text-[10.5px] font-mono-nums font-bold text-[#F5DC93] active:scale-95 transition-transform"
            title="Speed"
          >
            {speed}×
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? copy.playing : copy.paused}
            className={`vic-mobile-play-btn w-8 h-8 min-[390px]:w-9 min-[390px]:h-9 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-transform ${
              isPaused ? 'vic-medallion-active text-[#F5DC93]' : 'vic-medallion text-emerald-300'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Top-Left Flag + 2-Row Victoria 3 Resource Bar (Desktop lg+)                */
/* -------------------------------------------------------------------------- */
interface TopLeftClusterProps {
  language: Language;
  nation: NationData;
  rankPosition: number;
  diplomaticPlays: DiplomaticPlay[];
  achievementsDone: number;
  achievementsTotal: number;
  onOpenTab: (tab: ActiveTab) => void;
  onInspectRuler?: () => void;
}

export const VictoriaTopLeftCluster: React.FC<TopLeftClusterProps> = ({
  language,
  nation,
  rankPosition,
  diplomaticPlays,
  achievementsDone,
  achievementsTotal,
  onOpenTab,
  onInspectRuler,
}) => {
  const copy = t(language);
  const meta = PLAYABLE_NATION_META[nation.id];
  const netBalance = nation.weeklyIncome - nation.weeklyExpenses;
  const goldRatio = Math.max(0, Math.min(100, (nation.treasury / Math.max(1, nation.maxDebt)) * 100));
  const playerAtWar = diplomaticPlays.some(
    (p) => p.initiatorId === nation.id || p.targetId === nation.id
  );

  return (
    <div className="pointer-events-auto hidden lg:flex items-center gap-2 z-30 min-w-0 max-w-[66vw]">
      {/* Framed Historical 1836 Flag + Rank Shield Medallion */}
      <button
        type="button"
        onClick={() => onOpenTab('overview')}
        title={language === 'ar' ? nation.nameAr : nation.nameEn}
        className="relative shrink-0 group focus:outline-none"
      >
        <HistoricalFlag
          nationId={nation.id}
          title={language === 'ar' ? nation.nameAr : nation.nameEn}
          className="w-[68px] h-[46px] border-2 border-[#C5A25C] shadow-[0_6px_14px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-[1.03]"
        />
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full vic-medallion flex items-center justify-center text-[9.5px] font-mono-nums font-bold text-[#F5DC93]">
          {rankPosition}
        </div>
      </button>

      {/* Ornate Framed 1836 Ruler Portrait Medallion */}
      <button
        type="button"
        onClick={() => (onInspectRuler ? onInspectRuler() : onOpenTab('overview'))}
        title={meta ? `${language === 'ar' ? meta.rulerAr : meta.rulerEn}` : ''}
        className="relative shrink-0 group focus:outline-none hover:scale-105 transition-transform px-1"
      >
        <RulerPortrait
          nationId={nation.id}
          alt={meta ? (language === 'ar' ? meta.rulerAr : meta.rulerEn) : nation.nameEn}
          ornateFrame
          className="w-[46px] h-[46px]"
        />
      </button>

      {/* 2-Row Compact Brass Resource Telemetry Strip */}
      <div className="vic-brass-bar rounded-sm px-3 py-1.5 flex flex-col gap-1 min-w-0">
        {/* Row 1: Capacities + Treasury with Nested Breakdown Tooltip */}
        <div className="flex items-center gap-3 xl:gap-4 text-[11.5px] xl:text-[12px] font-mono-nums font-bold whitespace-nowrap">
          <button
            type="button"
            onClick={() => onOpenTab('budget')}
            className="flex items-center gap-1 hover:opacity-85"
            title={copy.bureaucracy}
          >
            <ResourceEmblem kind="bureaucracy" className="w-[18px] h-[18px] shrink-0" />
            <span className={`ltr-num ${nation.bureaucracy >= 0 ? 'text-[#7DD89B]' : 'text-red-400'}`}>
              {nation.bureaucracy >= 0 ? `+${nation.bureaucracy}` : nation.bureaucracy}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('politics')}
            className="flex items-center gap-1 hover:opacity-85"
            title={copy.authority}
          >
            <ResourceEmblem kind="authority" className="w-[18px] h-[18px] shrink-0" />
            <span className="ltr-num text-[#7DD89B]">+{nation.authority}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('diplomacy')}
            className="flex items-center gap-1 hover:opacity-85"
            title={copy.influence}
          >
            <ResourceEmblem kind="influence" className="w-[18px] h-[18px] shrink-0" />
            <span className="ltr-num text-[#7DD89B]">+{nation.influence}</span>
          </button>

          <div className="h-4 w-px bg-[#C5A25C]/30" />

          <InfoTooltip
            title={copy.treasury}
            text={pickText(language, {
              en: 'Weekly national cashflow after taxes, tariffs, wages, and interest.',
              ar: 'التدفق المالي الأسبوعي بعد الضرائب والجمارك والأجور والفوائد.',
              es: 'Flujo semanal tras impuestos, aranceles, salarios e intereses.',
              zh: '扣除税收、关税、薪资与利息后的每周国库净收支。',
            })}
            lines={[
              {
                label: pickText(language, { en: 'Weekly Income', ar: 'الإيرادات الأسبوعية', es: 'Ingresos', zh: '每周收入' }),
                value: formatMoney(nation.weeklyIncome, true, true),
                tone: 'positive',
              },
              {
                label: pickText(language, { en: 'Weekly Expenses', ar: 'المصروفات الأسبوعية', es: 'Gastos', zh: '每周支出' }),
                value: formatMoney(-nation.weeklyExpenses, true),
                tone: 'negative',
                detail: {
                  title: pickText(language, { en: 'Expense Note', ar: 'تفصيل المصروفات', es: 'Detalle de gasto', zh: '支出说明' }),
                  text: pickText(language, {
                    en: 'Includes government wages, military upkeep, subsidies, and loan interest.',
                    ar: 'تشمل أجور الإدارة والجيش والدعم وفوائد القروض.',
                    es: 'Incluye salarios públicos, ejército, subsidios e intereses.',
                    zh: '包含行政薪资、军费维持、补贴与贷款利息。',
                  }),
                  lines: [
                    {
                      label: pickText(language, { en: 'Debt Balance', ar: 'إجمالي الدين', es: 'Deuda', zh: '国债余额' }),
                      value: formatMoney(nation.loanBalance || 0, true),
                      tone: (nation.loanBalance || 0) > 0 ? 'negative' : 'neutral',
                    },
                  ],
                },
              },
              {
                label: pickText(language, { en: 'Gold Reserves', ar: 'رصيد الخزينة', es: 'Reservas', zh: '国库储备' }),
                value: formatMoney(nation.treasury, true),
                tone: nation.treasury >= 0 ? 'accent' : 'negative',
              },
            ]}
          >
            <button
              type="button"
              onClick={() => onOpenTab('budget')}
              className="flex items-center gap-1.5 hover:opacity-90"
            >
              <ResourceEmblem kind="treasury" className="w-[18px] h-[18px] shrink-0" />
              <div className="flex flex-col items-start leading-none">
                <span className={`ltr-num ${netBalance >= 0 ? 'text-[#7DD89B]' : 'text-red-400'}`}>
                  {formatMoney(netBalance, true, true)}
                </span>
                <div className="w-16 h-1 mt-0.5 rounded-full bg-[#0F171F] border border-[#C5A25C]/35 overflow-hidden">
                  <div
                    className={`h-full ${nation.treasury >= 0 ? 'bg-gradient-to-r from-[#B89038] to-[#F4D680]' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(100, Math.max(8, goldRatio))}%` }}
                  />
                </div>
              </div>
            </button>
          </InfoTooltip>
        </div>

        {/* Row 2: GDP, Literacy, SoL, Population, Radicals, Loyalists with Original Emblems */}
        <div className="flex items-center gap-3 xl:gap-4 text-[10.5px] xl:text-[11px] font-mono-nums text-[#EFE6D2] border-t border-[#C5A25C]/20 pt-1 whitespace-nowrap">
          <span className="flex items-center gap-1" title={copy.gdp}>
            <ResourceEmblem kind="gdp" className="w-3.5 h-3.5 shrink-0" />
            <span>£{formatNumber(nation.gdp, true)}</span>
          </span>
          <span className="flex items-center gap-1 text-[#DCD2BC]" title={copy.literacy}>
            <ResourceEmblem kind="literacy" className="w-3.5 h-3.5 shrink-0" />
            <span>{nation.literacy}%</span>
          </span>
          <span className="flex items-center gap-1 text-[#F0D58B]" title={copy.sol}>
            <ResourceEmblem kind="sol" className="w-3.5 h-3.5 shrink-0" />
            <span>{nation.sol}</span>
          </span>
          <span className="hidden xl:flex items-center gap-1" title={copy.population}>
            <ResourceEmblem kind="pop" className="w-3.5 h-3.5 shrink-0" />
            <span>{formatNumber(nation.population, true)}</span>
          </span>
          <span className="flex items-center gap-1 text-red-300" title={copy.radicals}>
            <ResourceEmblem kind="radicals" className="w-3.5 h-3.5 shrink-0" />
            <span>{formatNumber(nation.radicals, true)}</span>
          </span>
          <span className="flex items-center gap-1 text-emerald-300" title={copy.loyalists}>
            <ResourceEmblem kind="loyalists" className="w-3.5 h-3.5 shrink-0" />
            <span>{formatNumber(nation.loyalists, true)}</span>
          </span>
        </div>
      </div>

      {/* Circular Victorian Alert Medallions */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onOpenTab('overview')}
          title={language === 'ar' ? 'ملف الدولة والإنجازات والتأثيرات' : 'Modifiers & Achievements'}
          className="h-8 px-2 rounded-full vic-medallion flex items-center gap-1 text-[10.5px] font-mono-nums font-bold text-[#F5DC93] hover:scale-105 transition-transform"
        >
          <Trophy className="w-3.5 h-3.5 text-[#E5C785]" />
          <span>{achievementsDone}/{achievementsTotal}</span>
        </button>
        {!nation.activeTechId && (
          <button
            type="button"
            onClick={() => onOpenTab('technology')}
            title={language === 'ar' ? 'لا يوجد بحث علمي نشط' : 'No Active Research'}
            className="w-8 h-8 rounded-full vic-medallion border-amber-400 flex items-center justify-center text-amber-300 hover:scale-105 transition-transform"
          >
            <Lightbulb className="w-3.5 h-3.5" />
          </button>
        )}
        {nation.activeEnactment && (
          <button
            type="button"
            onClick={() => onOpenTab('politics')}
            title={language === 'ar' ? 'قانون قيد التشريع' : 'Law Enactment in Progress'}
            className="w-8 h-8 rounded-full vic-medallion flex items-center justify-center text-[#E5C785] hover:scale-105 transition-transform"
          >
            <Landmark className="w-3.5 h-3.5" />
          </button>
        )}
        {playerAtWar && (
          <button
            type="button"
            onClick={() => onOpenTab('diplomacy')}
            title={language === 'ar' ? 'أزمة أو حرب نشطة' : 'Active Diplomatic Crisis / War'}
            className="w-8 h-8 rounded-full bg-[#5A1919] border-2 border-red-400 flex items-center justify-center text-red-200 hover:scale-105 transition-transform"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Top-Right Brass Date / Clock Dial & Construction Queue (Desktop lg+)       */
/* -------------------------------------------------------------------------- */
interface TopRightClockProps {
  language: Language;
  nation: NationData;
  currentWeek: number;
  currentDay?: number;
  isPaused: boolean;
  speed: 1 | 2 | 3 | 4 | 5;
  audioMuted: boolean;
  savedToast: boolean;
  graphicsQuality: GraphicsQuality;
  onCycleGraphics: () => void;
  onTogglePause: () => void;
  onSetSpeed: (s: 1 | 2 | 3 | 4 | 5) => void;
  onSaveGame: () => void;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
  onOpenBuildings: () => void;
  onCancelConstruction?: (itemId: string) => void;
}

export const VictoriaTopRightClock: React.FC<TopRightClockProps> = ({
  language,
  nation,
  currentWeek,
  currentDay = 0,
  isPaused,
  speed,
  audioMuted,
  savedToast,
  graphicsQuality,
  onCycleGraphics,
  onTogglePause,
  onSetSpeed,
  onSaveGame,
  onToggleMute,
  onToggleLang,
  onOpenSettings,
  onReturnTitle,
  onOpenBuildings,
  onCancelConstruction,
}) => {
  const copy = t(language);
  const gfxPreset = GRAPHICS_PRESETS[graphicsQuality];
  const activeBuild = nation.constructionQueue[0];
  const buildPct = activeBuild
    ? Math.min(100, Math.round((activeBuild.progress / activeBuild.totalCost) * 100))
    : 0;

  const romanSpeeds: Array<{ s: 1 | 2 | 3 | 4 | 5; numeral: string; angle: number }> = [
    { s: 1, numeral: 'I', angle: -64 },
    { s: 2, numeral: 'II', angle: -32 },
    { s: 3, numeral: 'III', angle: 0 },
    { s: 4, numeral: 'IV', angle: 32 },
    { s: 5, numeral: 'V', angle: 64 },
  ];
  const needleAngle = isPaused ? -80 : romanSpeeds[speed - 1]?.angle ?? 0;

  return (
    <div className="pointer-events-auto hidden lg:flex flex-col items-end gap-1 z-30 shrink-0">
      {/* Row 1: Ornate Date Plate & Semi-Circular Brass Roman-Numeral Clock Dial */}
      <div className="vic-brass-bar rounded-sm px-3 py-1.5 flex items-center gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
        <div className="flex flex-col items-end leading-tight gap-1">
          <div className="bg-[#111922] border border-[#C5A25C]/70 rounded px-2.5 py-0.5 shadow-inner">
            <span className="font-display text-[13.5px] font-bold text-[#FFF5D6] tracking-wide tabular-nums whitespace-nowrap">
              {formatGameDate(currentWeek, language, currentDay)}
            </span>
          </div>
          <div className="flex items-center gap-2 w-full justify-end">
            <span
              className={`text-[9.5px] font-bold whitespace-nowrap ${
                isPaused ? 'text-[#F2D58E]' : 'text-[#82E0A6]'
              }`}
            >
              {isPaused
                ? pickText(language, { en: 'Paused', ar: 'متوقف', es: 'Pausa', zh: '已暂停' })
                : `${pickText(language, { en: 'Speed', ar: 'السرعة', es: 'Vel.', zh: '速度' })} ${speed}×`}
            </span>
            <div className="w-20 h-[4px] rounded-full bg-black/60 border border-[#C5A25C]/30 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-150 ${
                  isPaused ? 'bg-[#C5A25C]/45' : 'bg-gradient-to-r from-[#B99038] to-[#FAE096]'
                }`}
                style={{ width: `${Math.round(((currentDay + 1) / 7) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Clock-Style Brass Semi-Circular Speed Dial (I–V) + Pause Button */}
        <div className="relative flex items-center gap-1.5 shrink-0" dir="ltr">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? copy.playing : copy.paused}
            title={isPaused ? copy.playing : copy.paused}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-105 ${
              isPaused ? 'vic-medallion-active text-[#F8E09B]' : 'vic-medallion text-[#82E0A6]'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <div className="relative w-[108px] h-[54px] shrink-0 select-none">
            <svg viewBox="0 0 108 54" className="w-full h-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="clk-rim" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5DC94" />
                  <stop offset="100%" stopColor="#8E6B2B" />
                </linearGradient>
                <radialGradient id="clk-face" cx="50%" cy="95%" r="80%">
                  <stop offset="0%" stopColor="#26384B" />
                  <stop offset="100%" stopColor="#121C27" />
                </radialGradient>
              </defs>
              {/* Semi-circular antique brass dial face */}
              <path d="M4 50 A50 50 0 0 1 104 50 Z" fill="url(#clk-face)" stroke="url(#clk-rim)" strokeWidth="2.4" />
              <path d="M10 50 A44 44 0 0 1 98 50" fill="none" stroke="rgba(240,213,140,0.28)" strokeWidth="0.8" />
              {/* Brass active sector ticks */}
              {romanSpeeds.map(({ s, angle }) => {
                const rad = ((angle - 90) * Math.PI) / 180;
                const x1 = 54 + Math.cos(rad) * 41;
                const y1 = 50 + Math.sin(rad) * 41;
                const x2 = 54 + Math.cos(rad) * 46;
                const y2 = 50 + Math.sin(rad) * 46;
                const active = !isPaused && speed >= s;
                return (
                  <line
                    key={s}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={active ? '#FFE290' : '#7D6A43'}
                    strokeWidth={active ? '2.2' : '1.2'}
                    strokeLinecap="round"
                  />
                );
              })}
              {/* Rotating brass clock needle */}
              <g
                style={{
                  transform: `rotate(${needleAngle}deg)`,
                  transformOrigin: '54px 50px',
                  transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <path d="M54 50 L51.8 49 L54 15 L56.2 49 Z" fill="#F2CE74" stroke="#3E2A0E" strokeWidth="0.7" />
              </g>
              {/* Center brass hub cap */}
              <circle cx="54" cy="50" r="5" fill="url(#clk-rim)" stroke="#2C1D0B" strokeWidth="1" />
              <circle cx="54" cy="50" r="2" fill="#FFF2C4" />
            </svg>
            {/* Interactive clickable Roman numeral buttons overlaid around the arc */}
            {romanSpeeds.map(({ s, numeral, angle }) => {
              const rad = ((angle - 90) * Math.PI) / 180;
              const px = 54 + Math.cos(rad) * 32;
              const py = 50 + Math.sin(rad) * 32;
              const active = !isPaused && speed === s;
              const passed = !isPaused && speed >= s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSetSpeed(s)}
                  aria-label={`Speed ${s}x`}
                  title={`${pickText(language, { en: 'Speed', ar: 'السرعة', es: 'Vel.', zh: '速度' })} ${s}×`}
                  style={{ left: `${px}px`, top: `${py}px`, transform: 'translate(-50%, -50%)' }}
                  className={`absolute w-5 h-5 rounded-full text-[9px] font-display font-bold flex items-center justify-center transition-colors ${
                    active
                      ? 'text-[#FFF6D4] bg-[#8C5F1C]/85 ring-1 ring-[#FFE396]'
                      : passed
                      ? 'text-[#F0D589] hover:bg-white/10'
                      : 'text-[#9BA8B4] hover:text-[#F5E4B2]'
                  }`}
                >
                  {numeral}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Compact Construction Strip + Utility Icons */}
      <div className="flex items-center gap-1">
        <div className="min-w-[165px] max-w-[240px] w-auto vic-brass-bar rounded-sm px-2.5 py-1 text-[10px] flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenBuildings}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-start hover:opacity-90"
          >
            <Hammer className="w-3 h-3 text-[#DFC37E] shrink-0" />
            <div className="flex-1 min-w-0">
              {activeBuild ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#F2EBDC] whitespace-nowrap">
                    <span className="whitespace-nowrap">
                      {language === 'ar'
                        ? BUILDINGS[activeBuild.buildingTypeId].nameAr
                        : BUILDINGS[activeBuild.buildingTypeId].nameEn}
                    </span>
                    <span className="font-mono-nums text-[#DFC37E] shrink-0">{buildPct}%</span>
                  </div>
                  <div className="w-full h-1 bg-[#111819] rounded-full overflow-hidden mt-0.5">
                    <div className="h-full bg-[#C8A45D]" style={{ width: `${buildPct}%` }} />
                  </div>
                </>
              ) : (
                <div className="text-[10px] text-[#B8B09C] whitespace-nowrap">
                  {copy.noConstruction}
                </div>
              )}
            </div>
          </button>
          {activeBuild && onCancelConstruction && (
            <button
              type="button"
              onClick={() => onCancelConstruction(activeBuild.id)}
              title={pickText(language, { en: 'Cancel construction', ar: 'إلغاء البناء', es: 'Cancelar obra', zh: '取消建造' })}
              aria-label="Cancel construction"
              className="w-4 h-4 rounded-full bg-[#2A1C19] hover:bg-[#5E2020] border border-[#C5A25C]/40 flex items-center justify-center text-[#F2EBDC] shrink-0"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onCycleGraphics}
          title={language === 'ar' ? `الجرافيك: ${gfxPreset.labelAr}` : `Graphics: ${gfxPreset.labelEn}`}
          className="vic-brass-bar w-7 h-7 rounded flex items-center justify-center text-[#F5DC93] hover:border-[#F0D58C] transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onSaveGame}
          title={copy.saveGame}
          className="vic-brass-bar w-7 h-7 rounded flex items-center justify-center text-[#DFC37E] hover:border-[#F0D58C] transition-colors"
        >
          {savedToast ? <span className="text-[11px] font-bold text-emerald-300">✓</span> : <Save className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onToggleLang}
          title={LANGUAGE_META[language].label}
          className="vic-brass-bar h-7 min-w-[30px] px-1.5 rounded text-[10px] font-bold text-[#EAE4D6] hover:border-[#F0D58C] transition-colors"
        >
          {LANGUAGE_META[language].short}
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label="Toggle audio"
          className="vic-brass-bar w-7 h-7 rounded flex items-center justify-center text-[#CFC6B2] hover:text-white hover:border-[#F0D58C] transition-colors"
        >
          {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
          aria-label={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
          className="vic-brass-bar w-7 h-7 rounded flex items-center justify-center text-[#F5DC93] hover:border-[#F0D58C] transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          title={copy.backToMenu}
          className="vic-brass-bar w-7 h-7 rounded flex items-center justify-center text-[#CFC6B2] hover:text-white hover:border-[#F0D58C] transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Left Vertical Rail of Ornate Circular Medallions (Desktop lg+)             */
/* -------------------------------------------------------------------------- */
interface LeftRailProps {
  language: Language;
  activeTab: ActiveTab;
  panelOpen: boolean;
  onSelectTab: (tab: ActiveTab) => void;
}

const RAIL_ITEMS: { id: ActiveTab; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', icon: ScrollText },
  { id: 'politics', icon: Landmark },
  { id: 'budget', icon: Coins },
  { id: 'buildings', icon: Factory },
  { id: 'market', icon: Scale },
  { id: 'diplomacy', icon: Swords },
  { id: 'technology', icon: Lightbulb },
  { id: 'pops', icon: Users },
];

export const VictoriaLeftRail: React.FC<LeftRailProps> = ({
  language,
  activeTab,
  panelOpen,
  onSelectTab,
}) => {
  const copy = t(language);
  return (
    <nav
      aria-label="Primary actions"
      className="pointer-events-auto hidden lg:flex flex-col items-center gap-1.5 xl:gap-2 z-30 py-1.5 px-1 rounded-full bg-[#131E29]/75 border border-[#B5924C]/45 shadow-[0_10px_28px_rgba(0,0,0,0.58)] max-h-full overflow-y-auto no-scrollbar"
    >
      {RAIL_ITEMS.map(({ id }) => {
        const active = panelOpen && activeTab === id;
        return (
          <button
            key={id}
            type="button"
            title={copy.tabs[id]}
            onClick={() => onSelectTab(id)}
            className={`group relative w-11 h-11 xl:w-12 xl:h-12 shrink-0 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 ${
              active ? 'vic-medallion-active' : 'vic-medallion'
            }`}
          >
            <NavMedallionIcon tab={id} className="w-6 h-6 xl:w-[26px] xl:h-[26px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute start-14 whitespace-nowrap vic-brass-bar px-2.5 py-1 rounded text-xs font-semibold text-[#F5EBD4] shadow-lg">
              {copy.tabs[id]}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

/* -------------------------------------------------------------------------- */
/* Bottom Lens Bar (Desktop: 5-Lens Medallions | Mobile: Full 8-Tab Dock)     */
/* -------------------------------------------------------------------------- */
interface BottomLensBarProps {
  language: Language;
  activeTab: ActiveTab;
  panelOpen: boolean;
  onSelectLens: (tab: ActiveTab) => void;
  onOpenArmyDrawer?: () => void;
}

const LENS_BUTTONS: {
  id: ActiveTab | 'army';
  icon: React.FC<{ className?: string }>;
  labels: { en: string; ar: string; es: string; zh: string };
}[] = [
  { id: 'buildings', icon: Factory, labels: { en: 'Production', ar: 'الإنتاج', es: 'Producción', zh: '生产' } },
  { id: 'politics', icon: Scale, labels: { en: 'Political', ar: 'السياسة', es: 'Política', zh: '政治' } },
  { id: 'diplomacy', icon: Globe2, labels: { en: 'Diplomatic', ar: 'الدبلوماسية', es: 'Diplomacia', zh: '外交' } },
  { id: 'army', icon: Swords, labels: { en: 'Military', ar: 'الجيش والتشكيلات', es: 'Ejército', zh: '军事' } },
  { id: 'market', icon: Ship, labels: { en: 'Trade', ar: 'التجارة', es: 'Comercio', zh: '贸易' } },
];

const MOBILE_SHORT_LABELS: Record<ActiveTab, { en: string; ar: string; es: string; zh: string }> = {
  overview: { en: 'Nation', ar: 'الدولة', es: 'Nación', zh: '国家' },
  politics: { en: 'Politics', ar: 'السياسة', es: 'Política', zh: '政治' },
  budget: { en: 'Budget', ar: 'الميزانية', es: 'Gasto', zh: '预算' },
  buildings: { en: 'Build', ar: 'البناء', es: 'Obras', zh: '建设' },
  market: { en: 'Market', ar: 'السوق', es: 'Mercado', zh: '市场' },
  diplomacy: { en: 'Diplo', ar: 'الحرب', es: 'Diplo', zh: '外交' },
  technology: { en: 'Tech', ar: 'التقنية', es: 'Ciencia', zh: '科技' },
  pops: { en: 'Pops', ar: 'السكان', es: 'Pobl.', zh: '人口' },
};

export const VictoriaBottomLensBar: React.FC<BottomLensBarProps> = ({
  language,
  activeTab,
  panelOpen,
  onSelectLens,
  onOpenArmyDrawer,
}) => {
  return (
    <>
      {/* Desktop Iconic 5-Lens Circular Medallion Bar */}
      <div className="pointer-events-auto hidden lg:flex absolute bottom-2 left-1/2 -translate-x-1/2 z-30 items-end gap-2 px-4 py-1.5 rounded-t-2xl bg-gradient-to-t from-[#16222E]/96 via-[#1F3042]/94 to-transparent border-t border-x border-[#C5A25C]/65 shadow-[0_-6px_24px_rgba(0,0,0,0.65)]">
        {LENS_BUTTONS.map(({ id, labels }) => {
          const active = id !== 'army' && panelOpen && activeTab === id;
          const label = pickText(language, labels);
          const navTab: ActiveTab = id === 'army' ? 'diplomacy' : id;
          return (
            <button
              key={`${id}-${labels.en}`}
              type="button"
              title={label}
              onClick={() => {
                if (id === 'army') {
                  if (onOpenArmyDrawer) onOpenArmyDrawer();
                  else onSelectLens('diplomacy');
                } else {
                  onSelectLens(id);
                }
              }}
              className={`group relative w-11 h-11 xl:w-12 xl:h-12 rounded-full flex items-center justify-center transition-all hover:-translate-y-1 active:scale-95 ${
                active ? 'vic-medallion-active -translate-y-0.5' : 'vic-medallion'
              }`}
            >
              <NavMedallionIcon tab={navTab} className="w-6 h-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap vic-brass-bar px-2.5 py-1 rounded text-[11px] font-bold text-[#F5EBD4]">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile Full-Width Touch Navigation Dock (< lg): All 8 items fit at 360px portrait */}
      <nav
        aria-label="Mobile game navigation"
        className="vic-mobile-dock pointer-events-auto lg:hidden fixed bottom-0 inset-x-0 z-30 bg-gradient-to-t from-[#111A24] via-[#1B2A3A] to-[#24374B] border-t-2 border-[#C5A25C]/75 shadow-[0_-6px_24px_rgba(0,0,0,0.75)]"
      >
        <div className="vic-mobile-dock-inner grid grid-cols-8 items-stretch px-0.5 py-1 gap-0.5">
          {RAIL_ITEMS.map(({ id }) => {
            const active = panelOpen && activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectLens(id)}
                className={`vic-mobile-dock-btn min-w-0 min-h-[48px] rounded flex flex-col items-center justify-center gap-0.5 px-0 transition-colors ${
                  active
                    ? 'bg-gradient-to-b from-[#34506B] to-[#1D2E40] text-[#FFE69D] border border-[#E5C785]/80'
                    : 'text-[#CFC6B2] hover:bg-white/5 border border-transparent'
                }`}
              >
                <NavMedallionIcon tab={id} className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                <span className="text-[8.5px] sm:text-[9.5px] font-bold leading-tight tracking-tight whitespace-nowrap">
                  {pickText(language, MOBILE_SHORT_LABELS[id])}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* Right-Side Outliner & Bottom-Right News Ticker (Desktop lg+)               */
/* -------------------------------------------------------------------------- */
interface RightOutlinerProps {
  language: Language;
  nation: NationData;
  allNations?: Record<string, NationData>;
  journalEntries: JournalEntry[];
  notifications: NotificationLog[];
  onOpenTab: (tab: ActiveTab) => void;
  onInspectJournal?: (je: JournalEntry) => void;
  onInspectCommander?: () => void;
  onOpenArmyDrawer?: () => void;
  onInspectCountry?: (nationId: string) => void;
}

export const VictoriaRightOutliner: React.FC<RightOutlinerProps> = ({
  language,
  nation,
  allNations,
  journalEntries,
  notifications,
  onOpenTab,
  onInspectJournal,
  onInspectCommander,
  onOpenArmyDrawer,
  onInspectCountry,
}) => {
  const copy = t(language);
  const [openJournal, setOpenJournal] = useState(true);
  const [openIG, setOpenIG] = useState(false);
  const [openTies, setOpenTies] = useState(true);
  const [openMarket, setOpenMarket] = useState(true);
  const [openArmy, setOpenArmy] = useState(true);
  const meta = PLAYABLE_NATION_META[nation.id];

  // Collect all active diplomatic links/treaties for the Outliner (matching Image 1 Treaties!)
  const activeTies = Object.values(nation.relations).filter((r) => r.pact !== 'none');

  const topMarketGoods = Object.values(nation.market)
    .sort((a, b) => Math.abs(b.priceDeltaPct) - Math.abs(a.priceDeltaPct))
    .slice(0, 4);

  const activeLaw = nation.activeEnactment ? LAWS[nation.activeEnactment.lawId] : null;
  const activeTech = TECH_TREE.find((tech) => tech.id === nation.activeTechId);

  return (
    <div className="pointer-events-auto hidden lg:flex flex-col gap-2 w-[242px] z-20 max-h-[calc(100dvh-185px)]">
      {/* Outliner Ledger */}
      <div className="vic-panel vic-brass-corners rounded-sm overflow-hidden flex flex-col max-h-[60%]">
        {/* Journal Entries */}
        <button
          type="button"
          onClick={() => setOpenJournal((v) => !v)}
          className="vic-header-ribbon px-2.5 py-1.5 flex items-center justify-between text-xs font-display font-bold text-[#F3E6C6]"
        >
          <span>{copy.journalEntries}</span>
          {openJournal ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openJournal && (
          <div className="p-2 space-y-1.5 text-[11px] bg-[#192426]/90 overflow-y-auto">
            {journalEntries
              .filter((j) => !j.completed)
              .slice(0, 2)
              .map((je) => (
                <button
                  key={je.id}
                  type="button"
                  onClick={() => (onInspectJournal ? onInspectJournal(je) : onOpenTab('overview'))}
                  className="w-full text-start px-2 py-1.5 rounded hover:bg-white/10 border border-[#C5A25C]/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1 text-[#EFE6D2] font-semibold">
                    <span className="whitespace-normal break-normal">{language === 'ar' ? je.titleAr : je.titleEn}</span>
                    <span className="font-mono-nums text-[#DFC37E] shrink-0 ltr-num">{je.progress}%</span>
                  </div>
                  <div className="w-full h-1 bg-[#111819] rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-[#C8A45D]" style={{ width: `${je.progress}%` }} />
                  </div>
                </button>
              ))}
            {activeLaw && nation.activeEnactment && (
              <button
                type="button"
                onClick={() => onOpenTab('politics')}
                className="w-full text-start px-2 py-2 rounded bg-gradient-to-b from-[#263B50] to-[#172533] border border-[#E5C785]/55 space-y-1 hover:brightness-110 transition-all"
              >
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="text-[#FFE69D] font-bold">{copy.enacting} ({nation.activeEnactment.phase}/3)</span>
                  <span className="font-mono-nums text-emerald-300 font-bold ltr-num">{nation.activeEnactment.successChance}%</span>
                </div>
                <div className="text-[#F7EFE0] font-display font-bold whitespace-normal break-normal text-[11px]">
                  {trLaw(activeLaw.id, language, activeLaw.nameEn)}
                </div>
                <div className="w-full h-1.5 bg-[#111819] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#C8A45D] to-[#FFE69D]"
                    style={{ width: `${nation.activeEnactment.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono-nums text-[#CFC6B2]">
                  <span className="text-emerald-400 ltr-num">✓ {nation.activeEnactment.successChance}%</span>
                  <span className="text-red-300 ltr-num">⏸ {nation.activeEnactment.stallChance}%</span>
                </div>
              </button>
            )}
            {activeTech && (
              <button
                type="button"
                onClick={() => onOpenTab('technology')}
                className="w-full text-start px-2 py-1 rounded hover:bg-white/5 text-[#CFC6B2] whitespace-normal break-normal"
              >
                ★ {trTech(activeTech.id, language, activeTech.nameEn)}
              </button>
            )}
          </div>
        )}

        {/* Interest Groups Watchlist */}
        <button
          type="button"
          onClick={() => setOpenIG((v) => !v)}
          className="px-2.5 py-1.5 bg-[#253538] border-y border-[#C5A25C]/25 flex items-center justify-between text-[11px] font-bold text-[#E6D6AE]"
        >
          <span>{pickText(language, { en: `Interest Groups (${nation.interestGroups.length})`, ar: `جماعات المصالح (${nation.interestGroups.length})`, es: `Grupos (${nation.interestGroups.length})`, zh: `利益集团 (${nation.interestGroups.length})` })}</span>
          {openIG ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openIG && (
          <div className="p-2 space-y-1 text-[10.5px] bg-[#182224]/90 max-h-[115px] overflow-y-auto">
            {nation.interestGroups
              .slice()
              .sort((a, b) => b.clout - a.clout)
              .slice(0, 5)
              .map((ig) => (
                <button
                  key={ig.id}
                  type="button"
                  onClick={() => onOpenTab('politics')}
                  className="w-full flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded hover:bg-white/10 text-start"
                >
                  <span className="text-[#EFE6D2] whitespace-normal break-normal">
                    {ig.inGovernment ? '★ ' : ''}
                    {copy.igNames[ig.id]}
                  </span>
                  <span className="font-mono-nums text-[#DFC37E] shrink-0">{ig.clout.toFixed(0)}%</span>
                </button>
              ))}
          </div>
        )}

        {/* Treaties & Diplomatic Links */}
        <button
          type="button"
          onClick={() => setOpenTies((v) => !v)}
          className="px-2.5 py-1.5 bg-[#253538] border-y border-[#C5A25C]/25 flex items-center justify-between text-[11px] font-bold text-[#E6D6AE]"
        >
          <span>
            {pickText(language, {
              en: `Treaties & Links (${activeTies.length + nation.tradeRoutes.length})`,
              ar: `المعاهدات والروابط (${activeTies.length + nation.tradeRoutes.length})`,
              es: `Tratados (${activeTies.length + nation.tradeRoutes.length})`,
              zh: `条约与联系 (${activeTies.length + nation.tradeRoutes.length})`,
            })}
          </span>
          {openTies ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openTies && (
          <div className="p-2 space-y-1 text-[10.5px] bg-[#182224]/90 max-h-[120px] overflow-y-auto">
            {activeTies.length === 0 && nation.tradeRoutes.length === 0 ? (
              <button
                type="button"
                onClick={() => onOpenTab('diplomacy')}
                className="w-full text-start text-[#9E9683] hover:text-[#DFC37E] px-1 py-0.5"
              >
                {pickText(language, {
                  en: 'No active treaties — open Diplomacy',
                  ar: 'لا توجد معاهدات بعد — افتح الدبلوماسية',
                  es: 'Sin tratados — abrir Diplomacia',
                  zh: '暂无条约 — 打开外交',
                })}
              </button>
            ) : (
              <>
                {activeTies.map((rel) => {
                  const target = allNations?.[rel.targetNationId];
                  const tName = target ? trNation(rel.targetNationId, language, target.nameEn) : rel.targetNationId;
                  const badge =
                    rel.pact === 'alliance'
                      ? { icon: '★', cls: 'text-[#FFE8A3]' }
                      : rel.pact === 'defensive_pact'
                      ? { icon: '🛡', cls: 'text-indigo-300' }
                      : rel.pact === 'rivalry'
                      ? { icon: '⚔', cls: 'text-red-400' }
                      : { icon: '🤝', cls: 'text-sky-300' };
                  return (
                    <button
                      key={rel.targetNationId}
                      type="button"
                      onClick={() => (onInspectCountry ? onInspectCountry(rel.targetNationId) : onOpenTab('diplomacy'))}
                      className="w-full flex items-center justify-between gap-1.5 px-1.5 py-1 rounded hover:bg-white/10 text-start"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <HistoricalFlag nationId={rel.targetNationId} className="w-4 h-3 shrink-0" />
                        <span className="text-[#EFE6D2] whitespace-normal break-normal">{tName}</span>
                      </span>
                      <span className={`shrink-0 ${badge.cls}`}>{badge.icon}</span>
                    </button>
                  );
                })}
                {nation.tradeRoutes.slice(0, 3).map((tr) => {
                  const target = allNations?.[tr.partnerId];
                  const tName = target ? trNation(tr.partnerId, language, target.nameEn) : tr.partnerId;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => onOpenTab('market')}
                      className="w-full flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded hover:bg-white/10 text-start text-[10px]"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <HistoricalFlag nationId={tr.partnerId} className="w-4 h-2.5 shrink-0" />
                        <span className="text-[#B8D8C8] whitespace-normal break-normal">{GOODS[tr.goodId].symbol} {tName}</span>
                      </span>
                      <span className="text-emerald-400 font-mono-nums shrink-0">{tr.direction === 'export' ? '↗' : '↙'}</span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* Markets */}
        <button
          type="button"
          onClick={() => setOpenMarket((v) => !v)}
          className="px-2.5 py-1.5 bg-[#253538] border-y border-[#C5A25C]/25 flex items-center justify-between text-[11px] font-bold text-[#E6D6AE]"
        >
          <span>{copy.tabs.market}</span>
          {openMarket ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openMarket && (
          <button
            type="button"
            onClick={() => onOpenTab('market')}
            className="p-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] font-mono-nums bg-[#182224]/90 hover:bg-[#1E2B2D] text-start"
          >
            {topMarketGoods.map((mg) => {
              const bal = mg.sellOrders - mg.buyOrders;
              return (
                <span key={mg.goodId} className="whitespace-nowrap">
                  <span>{GOODS[mg.goodId].symbol}</span>{' '}
                  <span className={bal >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {bal >= 0 ? `+${bal}` : bal}
                  </span>
                </span>
              );
            })}
          </button>
        )}

        {/* Army & Navy */}
        <button
          type="button"
          onClick={() => setOpenArmy((v) => !v)}
          className="px-2.5 py-1.5 bg-[#253538] border-y border-[#C5A25C]/25 flex items-center justify-between text-[11px] font-bold text-[#E6D6AE]"
        >
          <span>{pickText(language, { en: 'Army & Navy', ar: 'الجيش والأسطول', es: 'Ejército y Armada', zh: '陆海军' })}</span>
          {openArmy ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        {openArmy && (
          <div className="p-2 space-y-1.5 text-[11px] font-mono-nums bg-[#182224]/90 w-full">
            <button
              type="button"
              onClick={() => onOpenTab('diplomacy')}
              className="w-full space-y-1 text-start hover:opacity-90"
            >
              <div className="flex justify-between text-[#EAE4D6]">
                <span>⚔ {pickText(language, { en: 'Battalions', ar: 'الكتائب', es: 'Batallones', zh: '营' })}</span>
                <span className="text-[#DFC37E] font-bold">{nation.battalions}</span>
              </div>
              <div className="flex justify-between text-[#EAE4D6]">
                <span>⚓ {pickText(language, { en: 'Flotillas', ar: 'الأساطيل', es: 'Flotillas', zh: '舰队' })}</span>
                <span className="text-[#7FC4DA] font-bold">{nation.flotillas ?? meta?.flotillas ?? 0}</span>
              </div>
            </button>
            <div className="flex flex-wrap gap-1">
              {onOpenArmyDrawer && (
                <button
                  type="button"
                  onClick={onOpenArmyDrawer}
                  className="flex-1 min-w-[95px] py-1 px-2 rounded bg-[#2D2225] hover:bg-[#3E2C30] border border-[#E5C785]/45 text-[10px] font-sans font-bold text-[#FFE8A3] transition-colors whitespace-nowrap"
                >
                  {pickText(language, { en: '⚔ 1st Army', ar: '⚔ الجيش', es: '⚔ 1.º Ejército', zh: '⚔ 第一军' })}
                </button>
              )}
              {onInspectCommander && (
                <button
                  type="button"
                  onClick={onInspectCommander}
                  className="flex-1 min-w-[85px] py-1 px-2 rounded bg-[#2A3A40] hover:bg-[#364A52] border border-[#C5A25C]/40 text-[10px] font-sans font-bold text-[#F5DC93] transition-colors whitespace-nowrap"
                >
                  {pickText(language, { en: '★ General', ar: '★ القائد', es: '★ General', zh: '★ 将领' })}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Right Event Chronicle Ticker */}
      <div className="vic-brass-bar rounded-sm overflow-hidden flex flex-col max-h-[175px]">
        <div className="px-2.5 py-1 bg-[#251A14] border-b border-[#C5A25C]/30 text-[10px] font-bold text-[#DFC37E]">
          {copy.recentEvents}
        </div>
        <div className="p-1.5 space-y-1 overflow-y-auto text-[10px]">
          {notifications.length === 0 ? (
            <div className="text-[#9E9683] px-1 py-1">
              {pickText(language, {
                en: 'Unpause time to receive dispatches...',
                ar: 'أطلق الزمن لمتابعة أخبار الإمبراطورية...',
                es: 'Reanuda el tiempo para recibir despachos...',
                zh: '继续时间以接收帝国简报...',
              })}
            </div>
          ) : (
            notifications.slice(0, 6).map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-2 px-1.5 py-1 rounded bg-[#141A1B]/80 border border-white/5"
              >
                <span className="text-[#EAE2CF] whitespace-normal break-normal">
                  {language === 'ar' ? n.textAr : n.textEn}
                </span>
                <span className="text-[#B8A06A] font-mono-nums shrink-0">{n.dateLabel}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
