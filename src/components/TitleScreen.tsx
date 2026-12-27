import React from 'react';
import {
  Anchor,
  ArrowLeft,
  Award,
  Crown,
  Droplets,
  Flame,
  FolderOpen,
  Gem,
  Globe2,
  Mountain,
  Pickaxe,
  Play,
  Scale,
  Search,
  Settings,
  Swords,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { LANGUAGE_META, LANGUAGE_ORDER, pickText, t } from '../data/i18n';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import { INITIAL_NATION_MODIFIERS, createInitialAchievements } from '../data/modifiersAndAchievements';
import { getDifficultyProfile } from '../data/victoriaSystems';
import { trDifficulty, trGood, trLaw, trLawCategory, trNation, trState } from '../data/translations';
import { GOODS, LAWS, MineralResourceKind, summarizeNationDeposits } from '../data/world1836';
import { soundFX } from '../utils/audio';
import {
  Achievement,
  GraphicsQuality,
  Language,
  LawCategoryId,
  NationData,
  StateData,
} from '../types/game';
import { formatGameDate, formatNumber } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';
import { MapTheme, VictoriaAtlasMap } from './VictoriaAtlasMap';

export interface SavedGameSummary {
  nationId: string;
  nationNameEn: string;
  nationNameAr: string;
  currentWeek: number;
  dayOffset?: number;
  gdp: number;
  treasury: number;
  savedAt?: number;
}

interface TitleScreenProps {
  language: Language;
  nations: Record<string, NationData>;
  states: Record<string, StateData>;
  hasSavedGame: boolean;
  savedGameSummary?: SavedGameSummary | null;
  graphicsQuality: GraphicsQuality;
  audioMuted?: boolean;
  achievements?: Achievement[];
  onChangeGraphics: (q: GraphicsQuality) => void;
  onSelectLanguage: (lang: Language) => void;
  onToggleMute?: () => void;
  onOpenSettings: () => void;
  onStartNation: (nationId: string) => void;
  onResumeSaved: () => void;
  onDeleteSaved?: () => void;
}

const FEATURED_ORDER = ['gbr', 'fra', 'pru', 'aus', 'rus', 'usa', 'tur', 'egy', 'jap'];
const GREAT_POWERS = new Set(['gbr', 'fra', 'pru', 'aus', 'rus', 'usa']);

const LAW_CATEGORY_LABELS: Record<LawCategoryId, { ar: string; en: string; es: string; zh: string }> = {
  governance: { ar: 'الحكم', en: 'Governance', es: 'Gobierno', zh: '政体' },
  economy: { ar: 'الاقتصاد', en: 'Economy', es: 'Economía', zh: '经济' },
  trade: { ar: 'التجارة', en: 'Trade', es: 'Comercio', zh: '贸易' },
  taxation: { ar: 'الضرائب', en: 'Taxation', es: 'Impuestos', zh: '税收' },
  labor: { ar: 'العمل', en: 'Labor', es: 'Trabajo', zh: '劳工' },
  education: { ar: 'التعليم', en: 'Education', es: 'Educación', zh: '教育' },
};

const DEPOSIT_META: Array<{
  kind: MineralResourceKind;
  color: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { kind: 'coal', color: 'text-slate-200 border-slate-400/40 bg-slate-900/60', icon: Mountain },
  { kind: 'iron', color: 'text-zinc-200 border-zinc-400/40 bg-zinc-900/60', icon: Pickaxe },
  { kind: 'sulfur', color: 'text-yellow-300 border-yellow-500/40 bg-yellow-950/50', icon: Flame },
  { kind: 'lead', color: 'text-sky-200 border-sky-400/40 bg-sky-950/50', icon: Mountain },
  { kind: 'gold', color: 'text-amber-300 border-amber-400/50 bg-amber-950/50', icon: Gem },
  { kind: 'oil', color: 'text-emerald-300 border-emerald-400/40 bg-emerald-950/50', icon: Droplets },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  language,
  nations,
  states,
  hasSavedGame,
  savedGameSummary = null,
  graphicsQuality,
  audioMuted = false,
  achievements,
  onSelectLanguage,
  onOpenSettings,
  onStartNation,
  onResumeSaved,
  onDeleteSaved,
}) => {
  const copy = t(language);
  const [view, setView] = React.useState<'menu' | 'select'>('menu');
  const [activeModal, setActiveModal] = React.useState<'load' | 'achievements' | null>(null);
  const [selectedId, setSelectedId] = React.useState<string>('egy');
  const [tierFilter, setTierFilter] = React.useState<'all' | 'great' | 'regional'>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [dossierTab, setDossierTab] = React.useState<'overview' | 'laws'>('overview');
  const [selectionMapTheme, setSelectionMapTheme] = React.useState<MapTheme>('paper');
  const [bgError, setBgError] = React.useState<boolean>(false);

  const rankedIds = React.useMemo(() => {
    return FEATURED_ORDER.filter((id) => Boolean(nations[id])).sort(
      (a, b) => (nations[b]?.prestige ?? 0) - (nations[a]?.prestige ?? 0)
    );
  }, [nations]);

  const rankMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    rankedIds.forEach((id, idx) => {
      map[id] = idx + 1;
    });
    return map;
  }, [rankedIds]);

  const filteredIds = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedIds.filter((id) => {
      if (tierFilter === 'great' && !GREAT_POWERS.has(id)) return false;
      if (tierFilter === 'regional' && GREAT_POWERS.has(id)) return false;
      if (q) {
        const n = nations[id];
        const m = PLAYABLE_NATION_META[id];
        const hay = `${n?.nameAr} ${n?.nameEn} ${m?.rulerAr} ${m?.rulerEn} ${m?.govTypeAr} ${m?.govTypeEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rankedIds, tierFilter, searchQuery, nations]);

  const selectedNation = nations[selectedId];
  const selectedMeta = PLAYABLE_NATION_META[selectedId];
  const selectedStates = React.useMemo(
    () => Object.values(states).filter((s) => s.ownerId === selectedId),
    [states, selectedId]
  );
  const capitalState = selectedStates.find((s) => s.isCapital) || selectedStates[0];
  const totalPop = selectedStates.reduce((sum, s) => sum + s.population, 0);
  const deposits = React.useMemo(
    () => summarizeNationDeposits(selectedId, states),
    [selectedId, states]
  );

  const displayAchievements = React.useMemo<Achievement[]>(() => {
    if (achievements && achievements.length > 0) return achievements;
    return createInitialAchievements(savedGameSummary?.nationId || selectedId);
  }, [achievements, savedGameSummary?.nationId, selectedId]);

  const unlockedCount = displayAchievements.filter((a) => a.completed).length;

  // Build dossier subtitle parts without ANY trailing separator dot
  const dossierMetaParts = React.useMemo(() => {
    const parts: string[] = [];
    if (selectedMeta) {
      const gov = language === 'ar' ? selectedMeta.govTypeAr : selectedMeta.govTypeEn;
      const rel = language === 'ar' ? selectedMeta.religionAr : selectedMeta.religionEn;
      if (gov?.trim()) parts.push(gov.trim());
      if (rel?.trim()) parts.push(rel.trim());
    }
    if (capitalState) {
      const capName = trState(capitalState.id, language, language === 'ar' ? capitalState.nameAr : capitalState.nameEn);
      parts.push(
        pickText(language, {
          en: `Capital: ${capName}`,
          ar: `العاصمة: ${capName}`,
          es: `Capital: ${capName}`,
          zh: `首都：${capName}`,
        })
      );
    }
    return parts;
  }, [selectedMeta, capitalState, language]);

  // Esc closes modal or returns to Main Menu
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeModal) {
        setActiveModal(null);
      } else if (view === 'select') {
        setView('menu');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, view]);

  const noOp = React.useCallback(() => {}, []);

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="vic-title-root relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden vic-wood-desk text-[#F2EBDC] flex flex-col"
    >
      {/* Full-bleed Original 19th-Century Harbor Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {!bgError && (
          <img
            src="./src/assets/images/victorian_title_backdrop_1797290476436.jpg"
            alt=""
            decoding="async"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className={`h-full w-full object-cover transition-opacity duration-500 ${
              view === 'menu' ? 'opacity-85' : 'opacity-18 mix-blend-luminosity'
            }`}
          />
        )}
        <div
          className={`absolute inset-0 ${
            view === 'menu'
              ? language === 'ar'
                ? 'bg-gradient-to-l from-[#120D09]/92 via-[#17110C]/68 to-[#120D09]/35'
                : 'bg-gradient-to-r from-[#120D09]/92 via-[#17110C]/68 to-[#120D09]/35'
              : 'bg-gradient-to-b from-[#17110C]/85 via-[#1C140E]/75 to-[#120D09]/92'
          }`}
        />
      </div>

      {/* ========================= VIEW 1: MAIN MENU ========================= */}
      {view === 'menu' && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between gap-3 sm:gap-5 p-3 sm:p-6 lg:p-10 overflow-y-auto">
          {/* Top-end language selector */}
          <div className="flex items-center justify-end gap-1.5 shrink-0">
            <div className="vic-brass-bar rounded-md p-1 flex items-center gap-0.5">
              {LANGUAGE_ORDER.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    soundFX.playTab();
                    onSelectLanguage(lang);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                    language === lang
                      ? 'vic-btn-gold'
                      : 'text-[#DFD5BC] hover:bg-white/10'
                  }`}
                >
                  {LANGUAGE_META[lang].short}
                </button>
              ))}
            </div>
          </div>

          {/* Floating Start-Side Grand Strategy Menu */}
          <div className="my-auto max-w-[520px] md:max-w-[400px] w-full space-y-3 sm:space-y-4">
            {/* Crest & Game Title */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full vic-medallion flex items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.75)] shrink-0">
                  <Crown className="w-5 h-5 sm:w-7 sm:h-7 text-[#F5DC93]" />
                </div>
                <div className="min-w-0">
                  <h1 className={`font-display text-xl sm:text-4xl font-bold text-[#F7E8C2] drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)] leading-tight ${language === 'ar' ? '' : 'tracking-wide'}`}>
                    {copy.gameTitle}
                  </h1>
                  <div className={`text-[11px] sm:text-xs text-[#D9BD7E] ${language === 'ar' ? 'font-bold tracking-normal' : 'tracking-[0.18em] uppercase font-mono-nums'}`}>
                    {pickText(language, {
                      en: 'Grand Strategy · 1836',
                      ar: 'استراتيجية كبرى · 1836',
                      es: 'Gran Estrategia · 1836',
                      zh: '大战略 · 1836',
                    })}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#DED3BA] max-w-md drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] leading-relaxed hidden lg:block">
                {copy.gameSubtitle}
              </p>
            </div>

            {/* Responsive Brass Menu Stack: 2 columns on short landscape phones, vertical on portrait/desktop */}
            <nav className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2 sm:gap-2.5 w-full max-w-[480px] md:max-w-[300px]">
              {hasSavedGame && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playWaxSeal();
                    onResumeSaved();
                  }}
                  className="vic-btn-gold w-full py-2.5 sm:py-3 px-4 rounded-md text-sm font-bold flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Play className="w-4 h-4 shrink-0" />
                    <span>{pickText(language, { en: 'Continue', ar: 'متابعة الحملة', es: 'Continuar', zh: '继续游戏' })}</span>
                  </span>
                  {savedGameSummary && (
                    <span className="flex items-center gap-1.5 text-[11px] font-mono-nums opacity-90">
                      <HistoricalFlag nationId={savedGameSummary.nationId} className="w-5 h-3.5 border border-[#1B130A]/60" />
                      <span>{formatGameDate(savedGameSummary.currentWeek, language, savedGameSummary.dayOffset ?? 0).split(' ').slice(-1)[0]}</span>
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setView('select');
                }}
                className={`${hasSavedGame ? 'vic-brass-bar text-[#F6EBD0] hover:border-[#FFE49A]' : 'vic-btn-gold'} w-full py-2.5 sm:py-3 px-4 rounded-md text-sm font-bold flex items-center justify-start gap-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.55)] transition-all`}
              >
                <Globe2 className="w-4 h-4 shrink-0 text-[#F5DC93]" />
                <span>{pickText(language, { en: 'New Game', ar: 'لعبة جديدة', es: 'Nueva Partida', zh: '新游戏' })}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setActiveModal('load');
                }}
                className="vic-brass-bar hover:border-[#FFE49A] w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#F2E6CB] flex items-center justify-start gap-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-all"
              >
                <FolderOpen className="w-4 h-4 shrink-0 text-[#DFC37E]" />
                <span>{pickText(language, { en: 'Load Game', ar: 'تحميل حفظ', es: 'Cargar Partida', zh: '读取存档' })}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  onOpenSettings();
                }}
                className="vic-brass-bar hover:border-[#FFE49A] w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#F2E6CB] flex items-center justify-start gap-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-all"
              >
                <Settings className="w-4 h-4 shrink-0 text-[#DFC37E]" />
                <span>{pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setActiveModal('achievements');
                }}
                className="vic-brass-bar hover:border-[#FFE49A] w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#F2E6CB] flex items-center justify-between gap-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-all"
              >
                <span className="flex items-center gap-2.5">
                  <Trophy className="w-4 h-4 shrink-0 text-[#DFC37E]" />
                  <span>{pickText(language, { en: 'Achievements', ar: 'الإنجازات', es: 'Logros', zh: '成就' })}</span>
                </span>
                <span className="font-mono-nums text-[11px] text-[#E5C785]">
                  {unlockedCount}/{displayAchievements.length}
                </span>
              </button>
            </nav>
          </div>

          {/* Subtle bottom caption */}
          <div className="flex items-center justify-between text-[10.5px] text-[#CFC3A8]/85 font-mono-nums">
            <span>
              {pickText(language, {
                en: 'Jan 1, 1836 · Offline Ready',
                ar: '١ يناير ١٨٣٦ · يعمل دون إنترنت',
                es: '1 ene 1836 · Modo sin conexión',
                zh: '1836年1月1日 · 支持离线',
              })}
            </span>
            <span className="hidden sm:inline">
              {pickText(language, {
                en: 'Space Pause · 1-5 Speed · WASD Pan · Wheel Zoom',
                ar: 'Space إيقاف · 1-5 السرعة · WASD تحريك · عجلة تكبير',
                es: 'Space Pausa · 1-5 Vel. · WASD Mover · Rueda Zoom',
                zh: '空格 暂停 · 1-5 速度 · WASD 平移 · 滚轮缩放',
              })}
            </span>
          </div>
        </div>
      )}

      {/* ===================== VIEW 2: NATION SELECTION (MAP-CENTERED) ===================== */}
      {view === 'select' && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Compact Top Selection Header */}
          <header className="vic-header-ribbon px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 border-b border-[#C5A25C]/45">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setView('menu');
                }}
                className="vic-brass-bar hover:border-[#FFE49A] px-2.5 py-1.5 rounded text-xs font-bold text-[#F5DC93] flex items-center gap-1.5 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{pickText(language, { en: 'Menu', ar: 'القائمة', es: 'Menú', zh: '主菜单' })}</span>
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-sm sm:text-base font-bold text-[#F5E7C4] leading-tight whitespace-normal break-normal">
                  {pickText(language, {
                    en: 'Select a Nation — January 1, 1836',
                    ar: 'اختر دولتك — ١ يناير ١٨٣٦',
                    es: 'Elige una Nación — 1 de enero de 1836',
                    zh: '选择国家 — 1836年1月1日',
                  })}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="vic-brass-bar rounded p-0.5 flex items-center gap-0.5">
                {LANGUAGE_ORDER.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      soundFX.playTab();
                      onSelectLanguage(lang);
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition-colors whitespace-nowrap ${
                      language === lang ? 'vic-btn-gold' : 'text-[#DFD5BC] hover:bg-white/10'
                    }`}
                  >
                    {LANGUAGE_META[lang].short}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  onOpenSettings();
                }}
                title={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
                aria-label={pickText(language, { en: 'Settings', ar: 'الإعدادات', es: 'Configuración', zh: '设置' })}
                className="vic-brass-bar hover:border-[#FFE49A] w-8 h-8 rounded flex items-center justify-center text-[#F5DC93] shrink-0"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* 3-Column Desktop Layout: List | Large Central World Map | Dossier */}
          <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-2 p-2 overflow-y-auto md:overflow-hidden">
            {/* LEFT: Compact Searchable Nation List */}
            <aside className="vic-panel vic-brass-corners rounded-md flex flex-col overflow-hidden md:w-[205px] lg:w-[225px] shrink-0 max-h-[140px] md:max-h-none">
              <div className="p-2 border-b border-[#C5A25C]/25 space-y-1.5 bg-[#1B1714]/95 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#B8A06A] absolute top-1/2 -translate-y-1/2 start-2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={pickText(language, { en: 'Search nations...', ar: 'ابحث...', es: 'Buscar...', zh: '搜索...' })}
                    className="w-full rounded bg-[#121718] border border-[#C5A25C]/35 ps-7 pe-2 py-1 text-[11px] text-[#F5EBD4] placeholder:text-[#8E8775] focus:outline-none focus:border-[#E5C785]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'all', en: 'All', ar: 'الكل', es: 'Todo', zh: '全部' },
                      { id: 'great', en: 'Great', ar: 'كبرى', es: 'Grandes', zh: '列强' },
                      { id: 'regional', en: 'Power', ar: 'إقليمية', es: 'Reg.', zh: '地区' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTierFilter(f.id)}
                      className={`py-0.5 rounded text-[10px] font-bold transition-colors ${
                        tierFilter === f.id
                          ? 'vic-btn-gold'
                          : 'bg-[#171D1E] text-[#BFB6A2] hover:bg-white/10'
                      }`}
                    >
                      {pickText(language, f)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto p-1.5 flex md:flex-col gap-1">
                {filteredIds.map((id) => {
                  const n = nations[id];
                  if (!n) return null;
                  const active = selectedId === id;
                  const rank = rankMap[id] ?? 9;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        soundFX.playTab();
                        setSelectedId(id);
                      }}
                      className={`rounded border px-2 py-1.5 text-start transition-all shrink-0 md:w-full flex items-center gap-2 ${
                        active
                          ? 'border-[#E5C785] bg-[#2D3E42] shadow-[0_0_12px_rgba(229,199,133,0.25)]'
                          : 'border-[#C5A25C]/20 bg-[#182022]/85 hover:border-[#C5A25C]/55'
                      }`}
                    >
                      <HistoricalFlag nationId={id} className="w-6 h-4 shrink-0 border border-[#C5A25C]/50" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-[#F5EBD4] whitespace-normal break-normal">
                          {trNation(id, language, language === 'ar' ? n.nameAr.split('(')[0].trim() : n.nameEn)}
                        </div>
                        <div className="text-[9.5px] font-mono-nums text-[#C9BA98] flex items-center justify-between gap-1">
                          <span className="ltr-num">#{rank}</span>
                          <span className="ltr-num text-[#9FD8B4]">£{formatNumber(n.gdp, true)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* CENTER: Large Interactive Paper-Style World Map with Rich Hover Tooltips */}
            <main className="relative flex-1 min-h-[200px] min-w-0 rounded-md overflow-hidden border-2 border-[#B99852]/75 shadow-[0_12px_36px_rgba(0,0,0,0.72)] bg-[#CBB994]">
              <VictoriaAtlasMap
                language={language}
                mapMode="political"
                mapTheme={selectionMapTheme}
                graphicsQuality={graphicsQuality}
                isPaused={true}
                playerNationId={selectedId}
                nations={nations}
                states={states}
                diplomaticPlays={[]}
                selectedStateId={null}
                onSelectState={noOp}
                onSelectNationCountry={(nid) => {
                  soundFX.playTab();
                  setSelectedId(nid);
                }}
                onSetMapMode={noOp}
                onToggleMapTheme={() => setSelectionMapTheme((t) => (t === 'paper' ? 'terrain' : 'paper'))}
                onQueueBuilding={noOp}
                onLaunchPlayFromState={noOp}
                onImproveRelations={noOp}
                onOpenDiplomacy={noOp}
                onEnterProvince3D={noOp}
                selectionMode={true}
                onSelectNationForStart={(nid) => setSelectedId(nid)}
              />
              <div className="pointer-events-none absolute top-2 start-2 px-2.5 py-1 rounded bg-[#181410]/85 border border-[#C5A25C]/55 text-[10px] font-semibold text-[#F5DC93] shadow">
                {pickText(language, {
                  en: 'Hover a nation for details · Click to select',
                  ar: 'مرّر فوق الدولة للتفاصيل · انقر للاختيار',
                  es: 'Pasa sobre un país · Clic para elegir',
                  zh: '悬停查看国家详情 · 点击选择',
                })}
              </div>
            </main>

            {/* RIGHT: Victoria 3–Inspired Nation Dossier & Start Button */}
            {selectedNation && (
              <aside className="vic-panel vic-brass-corners rounded-md overflow-hidden flex flex-col md:w-[278px] lg:w-[318px] xl:w-[345px] shrink-0 max-h-[55dvh] md:max-h-none">
                {/* Header */}
                <div className="vic-header-ribbon px-3 py-2.5 flex items-center gap-2.5 shrink-0 border-b border-[#C5A25C]/45">
                  <div className="relative shrink-0">
                    <RulerPortrait
                      nationId={selectedNation.id}
                      alt={language === 'ar' ? selectedMeta?.rulerAr : selectedMeta?.rulerEn}
                      ornateFrame
                      className="w-14 h-14 lg:w-16 lg:h-16"
                    />
                    <HistoricalFlag
                      nationId={selectedNation.id}
                      title={language === 'ar' ? selectedNation.nameAr : selectedNation.nameEn}
                      className="w-6 h-4 absolute -bottom-0.5 -end-0.5 border border-[#E5C785] shadow"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h2 className="font-display text-sm lg:text-base font-bold text-[#F6EFE0] leading-tight">
                        {trNation(selectedNation.id, language, language === 'ar' ? selectedNation.nameAr : selectedNation.nameEn)}
                      </h2>
                      <span className="ltr-num font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/45 border border-[#E5C785]/60 text-[#F5DC93] shrink-0">
                        #{rankMap[selectedNation.id] ?? 9}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-[#DFC37E] leading-tight mt-0.5">
                      {selectedMeta
                        ? `${language === 'ar' ? selectedMeta.rulerAr : selectedMeta.rulerEn} · ${language === 'ar' ? selectedMeta.rulerTitleAr : selectedMeta.rulerTitleEn}`
                        : ''}
                    </div>
                    {/* Clean separator list — zero trailing dot ever */}
                    {dossierMetaParts.length > 0 && (
                      <div className="text-[10px] text-[#C8D2D4] mt-0.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 leading-tight">
                        {dossierMetaParts.map((part, idx) => (
                          <React.Fragment key={idx}>
                            {idx > 0 && <span className="opacity-55">·</span>}
                            <span>{part}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Dossier Tabs */}
                <div className="flex border-b border-[#C5A25C]/30 bg-[#152023] shrink-0">
                  {(
                    [
                      { id: 'overview', en: 'Overview', ar: 'نظرة عامة', es: 'Resumen', zh: '概览', icon: Globe2 },
                      { id: 'laws', en: 'Laws & Mines', ar: 'القوانين والمناجم', es: 'Leyes y Minas', zh: '法律与矿产', icon: Scale },
                    ] as const
                  ).map(({ id, icon: Icon, ...lbl }) => {
                    const active = dossierTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          soundFX.playTab();
                          setDossierTab(id);
                        }}
                        className={`flex-1 py-2 px-2 text-[11px] font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                          active
                            ? 'border-[#E5C785] text-[#FFF1C6] bg-[#1D2D32]'
                            : 'border-transparent text-[#A9B8BC] hover:text-[#EAE2CF]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="whitespace-normal leading-tight">{pickText(language, lbl)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Dossier Body */}
                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 text-xs">
                  {dossierTab === 'overview' ? (
                    <>
                      {/* Compact Military Badges */}
                      <div className="grid grid-cols-2 gap-1.5 font-mono-nums text-[11px]">
                        <div className="vic-card px-2.5 py-1.5 rounded flex items-center justify-between">
                          <span className="flex items-center gap-1 text-[#D8CFC0]">
                            <Swords className="w-3.5 h-3.5 text-red-400" />
                            <span>{pickText(language, { en: 'Armies', ar: 'الكتائب', es: 'Ejército', zh: '陆军' })}</span>
                          </span>
                          <span className="font-bold text-[#F5DC93]">{selectedNation.battalions}</span>
                        </div>
                        <div className="vic-card px-2.5 py-1.5 rounded flex items-center justify-between">
                          <span className="flex items-center gap-1 text-[#D8CFC0]">
                            <Anchor className="w-3.5 h-3.5 text-sky-400" />
                            <span>{pickText(language, { en: 'Fleets', ar: 'الأسطول', es: 'Flota', zh: '海军' })}</span>
                          </span>
                          <span className="font-bold text-sky-300">{selectedNation.flotillas ?? selectedMeta?.flotillas ?? 0}</span>
                        </div>
                      </div>

                      {/* 2-Column Core Statistics */}
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{copy.gdp}</div>
                          <div className="font-mono-nums font-bold text-[#E5C785] text-sm">£{formatNumber(selectedNation.gdp, true)}</div>
                        </div>
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{copy.treasury}</div>
                          <div className="font-mono-nums font-bold text-emerald-300 text-sm">£{formatNumber(selectedNation.treasury, true)}</div>
                        </div>
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{copy.population}</div>
                          <div className="font-mono-nums font-bold text-[#F5EBD4] text-sm">{formatNumber(totalPop, true)}</div>
                        </div>
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{copy.sol}</div>
                          <div className="font-mono-nums font-bold text-sky-300 text-sm">{selectedNation.sol}</div>
                        </div>
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{copy.literacy}</div>
                          <div className="font-mono-nums font-bold text-[#F5EBD4] text-sm">{selectedNation.literacy}%</div>
                        </div>
                        <div className="vic-card p-2 rounded">
                          <div className="text-[9.5px] text-[#B8B09C]">{pickText(language, { en: 'Difficulty', ar: 'الصعوبة', es: 'Dificultad', zh: '难度' })}</div>
                          <div className="font-bold text-[#F5DC93] text-[11.5px]">
                            {trDifficulty(selectedNation.id, language, 'label', getDifficultyProfile(selectedNation.id).labelEn)}
                          </div>
                        </div>
                      </div>

                      {/* Starting Situation */}
                      <div className="vic-parchment p-2.5 rounded space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6E4B18]">
                          {pickText(language, { en: '1836 Outlook', ar: 'موقف 1836', es: 'Panorama 1836', zh: '1836局势' })}
                        </div>
                        <p className="text-[11px] text-[#2A1F14] leading-relaxed font-medium">
                          {trDifficulty(selectedNation.id, language, 'desc', getDifficultyProfile(selectedNation.id).descEn)}
                        </p>
                      </div>

                      {/* National Modifiers */}
                      {INITIAL_NATION_MODIFIERS[selectedNation.id]?.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFC37E]">
                            {pickText(language, { en: 'National Traits', ar: 'السمات الوطنية', es: 'Rasgos', zh: '国家特质' })}
                          </div>
                          {INITIAL_NATION_MODIFIERS[selectedNation.id].slice(0, 2).map((mod) => (
                            <div
                              key={mod.id}
                              className="vic-card px-2 py-1.5 rounded flex items-center justify-between gap-2 text-[10.5px]"
                            >
                              <span className="font-semibold text-[#F4EAD2]">
                                {language === 'ar' ? mod.nameAr : mod.nameEn}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Active Laws */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFC37E]">
                          {pickText(language, { en: 'Starting Laws', ar: 'القوانين الابتدائية', es: 'Leyes Iniciales', zh: '初始法律' })}
                        </div>
                        {(Object.keys(selectedNation.laws) as LawCategoryId[]).map((cat) => {
                          const lawDef = LAWS[selectedNation.laws[cat]];
                          return (
                            <div
                              key={cat}
                              className="vic-card px-2.5 py-1.5 rounded flex items-center justify-between gap-2 text-[10.5px]"
                            >
                              <span className="text-[#AFA692]">{trLawCategory(cat, language, LAW_CATEGORY_LABELS[cat].en)}</span>
                              <span className="font-bold text-[#F5EBD4] text-end">
                                {trLaw(selectedNation.laws[cat], language, lawDef?.nameEn || selectedNation.laws[cat])}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Mineral Deposits */}
                      <div className="space-y-1.5 pt-1 border-t border-[#C5A25C]/25">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFC37E]">
                          {pickText(language, { en: 'Mineral Reserves', ar: 'احتياطيات المعادن', es: 'Reservas Minerales', zh: '矿产储量' })}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {DEPOSIT_META.map(({ kind, color, icon: Icon }) => {
                            const amount = deposits[kind] ?? 0;
                            const good = GOODS[kind];
                            return (
                              <div
                                key={kind}
                                className={`rounded border px-2 py-1 flex items-center justify-between text-[10.5px] font-mono-nums ${color}`}
                              >
                                <span className="flex items-center gap-1 font-sans">
                                  <Icon className="w-3 h-3 shrink-0" />
                                  <span>{trGood(kind, language, good?.nameEn || kind)}</span>
                                </span>
                                <span className="ltr-num font-bold">{amount}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Start Campaign Button */}
                <div className="p-2.5 border-t border-[#C5A25C]/45 bg-[#151D20] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playWaxSeal();
                      onStartNation(selectedNation.id);
                    }}
                    className="vic-btn-gold w-full py-2.5 rounded-md text-sm font-bold flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {pickText(language, {
                        en: 'Start Campaign',
                        ar: 'ابدأ الحملة',
                        es: 'Iniciar Campaña',
                        zh: '开始战役',
                      })}
                    </span>
                  </button>
                </div>
              </aside>
            )}
          </div>
        </div>
      )}

      {/* ========================= MODALS (Load / Achievements) ========================= */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/72 flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="vic-panel vic-brass-corners rounded-md w-full max-w-[460px] max-h-[82dvh] flex flex-col overflow-hidden border-2 border-[#C5A25C]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="vic-header-ribbon px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#C5A25C]/45">
              <div className="flex items-center gap-2">
                {activeModal === 'load' && <FolderOpen className="w-4 h-4 text-[#F5DC93]" />}
                {activeModal === 'achievements' && <Trophy className="w-4 h-4 text-[#F5DC93]" />}
                <h3 className="font-display text-sm font-bold text-[#F5E7C4]">
                  {activeModal === 'load'
                    ? pickText(language, { en: 'Load Saved Game', ar: 'تحميل الحفظ', es: 'Cargar Partida', zh: '读取存档' })
                    : pickText(language, {
                        en: `Achievements (${unlockedCount}/${displayAchievements.length})`,
                        ar: `الإنجازات (${unlockedCount}/${displayAchievements.length})`,
                        es: `Logros (${unlockedCount}/${displayAchievements.length})`,
                        zh: `成就 (${unlockedCount}/${displayAchievements.length})`,
                      })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close"
                className="w-7 h-7 rounded-full border border-[#C5A25C]/60 bg-[#1B2628] flex items-center justify-center text-[#F2EBDC] hover:bg-[#2B3C3F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {activeModal === 'load' && (
                <>
                  {hasSavedGame && savedGameSummary ? (
                    <div className="vic-card rounded-md p-3.5 space-y-3 border border-[#C5A25C]/50">
                      <div className="flex items-center gap-3">
                        <HistoricalFlag nationId={savedGameSummary.nationId} className="w-10 h-6 border border-[#C5A25C]/70 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-bold text-[#F5EBD4] whitespace-normal break-normal">
                            {language === 'ar' ? savedGameSummary.nationNameAr : savedGameSummary.nationNameEn}
                          </div>
                          <div className="text-[11px] font-mono-nums text-[#DFC37E]">
                            {formatGameDate(savedGameSummary.currentWeek, language, savedGameSummary.dayOffset ?? 0)}
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 font-mono-nums text-[11px]">
                        <div className="bg-[#12191C] rounded p-2">
                          <div className="text-[9.5px] text-[#AFA692]">{copy.gdp}</div>
                          <div className="font-bold text-[#E5C785]">£{formatNumber(savedGameSummary.gdp, true)}</div>
                        </div>
                        <div className="bg-[#12191C] rounded p-2">
                          <div className="text-[9.5px] text-[#AFA692]">{copy.treasury}</div>
                          <div className="font-bold text-emerald-300">£{formatNumber(savedGameSummary.treasury, true)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.playWaxSeal();
                            setActiveModal(null);
                            onResumeSaved();
                          }}
                          className="vic-btn-gold flex-1 py-2 rounded font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{pickText(language, { en: 'Load Save', ar: 'تحميل', es: 'Cargar', zh: '读取' })}</span>
                        </button>
                        {onDeleteSaved && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playClick();
                              onDeleteSaved();
                            }}
                            className="px-3 py-2 rounded bg-[#3A1B1E] hover:bg-[#542429] border border-red-400/50 text-red-200 font-bold text-xs flex items-center gap-1"
                            title={pickText(language, { en: 'Delete Save', ar: 'حذف الحفظ', es: 'Eliminar', zh: '删除' })}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="vic-card rounded-md p-6 text-center space-y-2 text-[#CFC6B2]">
                      <FolderOpen className="w-8 h-8 mx-auto text-[#B8A06A] opacity-70" />
                      <div className="font-bold text-[#F5EBD4]">
                        {pickText(language, { en: 'No Saved Campaign Found', ar: 'لا يوجد حفظ بعد', es: 'No hay partidas guardadas', zh: '暂无存档' })}
                      </div>
                      <p className="text-[11px]">
                        {pickText(language, {
                          en: 'Start a new campaign and save your progress to see it here.',
                          ar: 'ابدأ حملة جديدة واحفظ تقدمك لتظهر هنا.',
                          es: 'Inicia una nueva campaña y guarda para verla aquí.',
                          zh: '开始新战役并保存后将显示在这里。',
                        })}
                      </p>
                    </div>
                  )}
                </>
              )}

              {activeModal === 'achievements' && (
                <div className="space-y-2">
                  {displayAchievements.map((ach) => (
                    <div
                      key={ach.id}
                      className={`vic-card rounded p-2.5 flex items-start gap-2.5 border ${
                        ach.completed ? 'border-[#E5C785]/70 bg-[#27261A]/80' : 'border-[#C5A25C]/20 opacity-85'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                          ach.completed
                            ? 'bg-[#6A521E] border-[#F5DC93] text-[#FFF1BE]'
                            : 'bg-[#182022] border-[#C5A25C]/35 text-[#8E8775]'
                        }`}
                      >
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#F5EBD4]">
                            {language === 'ar' ? ach.titleAr : ach.titleEn}
                          </span>
                          <span
                            className={`text-[9.5px] font-bold uppercase shrink-0 ${
                              ach.completed ? 'text-emerald-400' : 'text-[#9F9785]'
                            }`}
                          >
                            {ach.completed
                              ? pickText(language, { en: 'Unlocked', ar: 'مكتمل', es: 'Logrado', zh: '已解锁' })
                              : `${Math.round(ach.progress)}%`}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[#CFC6B2] mt-0.5 leading-snug">
                          {language === 'ar' ? ach.descAr : ach.descEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
