import React, { useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  ThumbsDown,
  ThumbsUp,
  User,
  X,
} from 'lucide-react';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import { t } from '../data/i18n';
import { TECH_TREE } from '../data/world1836';
import { InterestGroupId, JournalEntry, Language, NationData } from '../types/game';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';

/* -------------------------------------------------------------------------- */
/* 1. Technology Unlocked Popup Modal (matching "Stock Exchange Unlocked")    */
/* -------------------------------------------------------------------------- */
const TECH_BONUS_HINTS: Record<string, { ar: string[]; en: string[] }> = {
  railways: {
    ar: ['يفتح بناء السكك الحديدية', '+25 البنية التحتية في الولايات', 'يربط السوق الوطنية بأسرع وتيرة'],
    en: ['Unlocks Railway building', '+25 State Infrastructure', 'Accelerates national market access'],
  },
  central_banking: {
    ar: ['+55% حد الائتمان الوطني', '-45% فوائد الديون الأسبوعية', 'يعزز استقرار الخزينة العامة'],
    en: ['+55% Max Credit Limit', '-45% Weekly Debt Interest', 'Stabilizes treasury reserves'],
  },
  open_hearth_steel: {
    ar: ['+10% كفاءة البناء الوطني', 'يرفع إنتاج مصانع الصلب والأدوات'],
    en: ['+10% Construction Efficiency', 'Boosts steel mill and tooling output'],
  },
  electrical_generation: {
    ar: ['+18% سرعة البناء والصناعة', 'دفعة كبرى للناتج المحلي الإجمالي'],
    en: ['+18% Construction & Industry', 'Major boost to national GDP'],
  },
  nationalism: {
    ar: ['+85 سلطة وطنية أسبوعية', 'يعزز الوحدة والاستقرار الداخلي'],
    en: ['+85 Weekly Authority', 'Strengthens national cohesion'],
  },
  general_staff: {
    ar: ['+8 هجوم / +6 دفاع في المعارك', '+20% فعالية خطط الجبهة'],
    en: ['+8 Offense / +6 Defense in battles', '+20% Front order effectiveness'],
  },
  rifling: {
    ar: ['+6 هجوم / +5 دفاع لقوات المشاة', 'تفوق ناري حاسم في القتال'],
    en: ['+6 Offense / +5 Defense', 'Decisive infantry firepower'],
  },
  repeating_rifles: {
    ar: ['+10 هجوم / +10 دفاع في كل معركة', 'تفوق تكتيكي عسكري كبير'],
    en: ['+10 Offense / +10 Defense', 'Massive tactical army advantage'],
  },
  ironclads: {
    ar: ['+40 هيبة وطنية', 'يعزز الحصار البحري وتفوق الأساطيل'],
    en: ['+40 Prestige', 'Strengthens naval blockades & fleets'],
  },
  romanticism: {
    ar: ['+30 هيبة وطنية', 'يزيد جاذبية الدولة الثقافية'],
    en: ['+30 Prestige', 'Enhances national cultural prestige'],
  },
};

export const TechUnlockedModal: React.FC<{
  language: Language;
  techId: string;
  nation: NationData;
  onClose: () => void;
  onOpenTechTree: () => void;
}> = ({ language, techId, nation, onClose, onOpenTechTree }) => {
  const tech = TECH_TREE.find((t) => t.id === techId);
  if (!tech) return null;

  const hints = TECH_BONUS_HINTS[tech.id];
  const leadsTo = TECH_TREE.filter((t) => t.prerequisites.includes(tech.id));
  const branchLabel =
    tech.branch === 'production'
      ? language === 'ar' ? 'الإنتاج' : 'Production'
      : tech.branch === 'military'
      ? language === 'ar' ? 'العسكرية' : 'Military'
      : language === 'ar' ? 'المجتمع' : 'Society';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_64px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A3942] via-[#1C262B] to-[#131A1D]">
        {/* Header */}
        <div className="px-5 py-3 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2">
          <div className="w-6 shrink-0" />
          <h2 className="font-display text-base sm:text-lg font-bold text-[#F5DC93] text-center whitespace-normal break-normal">
            {language === 'ar' ? `تم اكتشاف ${tech.nameAr}` : `${tech.nameEn} Unlocked`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-6 h-6 rounded-full border border-[#C5A25C]/60 bg-[#182226] hover:bg-[#26373D] flex items-center justify-center text-[#F2EBDC] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-center">
          <div className="mx-auto w-14 h-14 rounded-full vic-medallion-active flex items-center justify-center text-[#F5DC93] shadow-lg">
            <Lightbulb className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7FC4DA]">
              {branchLabel} · {language === 'ar' ? `المستوى ${tech.tier}` : `Tier ${tech.tier}`}
            </div>
            <p className="text-xs text-[#E4DEC9] leading-relaxed">
              {language === 'ar' ? tech.descAr : tech.descEn}
            </p>
          </div>

          <div className="text-start bg-[#131B1E]/90 border border-[#C5A25C]/30 rounded p-3 space-y-2">
            <div className="text-[10.5px] font-bold text-[#DFC37E] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>{language === 'ar' ? 'المكافآت والفتوحات:' : 'Modifiers & Unlocks:'}</span>
            </div>
            <ul className="space-y-1 text-[11px] text-emerald-300">
              {(hints ? (language === 'ar' ? hints.ar : hints.en) : [language === 'ar' ? '+15 هيبة وطنية وتقدم تقني عام' : '+15 Prestige & technological advancement']).map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-400">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            {leadsTo.length > 0 && (
              <div className="pt-2 border-t border-white/10 text-[10.5px] text-[#C5BDA8]">
                <span className="text-[#DFC37E] font-bold">
                  {language === 'ar' ? 'يؤدي إلى: ' : 'Leads to: '}
                </span>
                {leadsTo.map((l) => (language === 'ar' ? l.nameAr : l.nameEn)).join('، ')}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTechTree();
              }}
              className="py-2.5 px-3 rounded border border-[#C5A25C]/55 bg-[#203036] hover:bg-[#2A4048] text-[#F5DC93] text-xs font-bold transition-colors"
            >
              {language === 'ar' ? 'شجرة التقنيات' : 'Tech Tree'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="vic-btn-gold py-2.5 px-3 rounded text-xs font-bold"
            >
              {language === 'ar' ? 'موافق' : 'OK'} ({nation.unlockedTechs.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Journal Entry Drawer (matching "The Age of Caudillos" left drawer)      */
/* -------------------------------------------------------------------------- */
export const JournalEntryDrawer: React.FC<{
  language: Language;
  entry: JournalEntry;
  nation: NationData;
  onClose: () => void;
  onOpenOverview: () => void;
}> = ({ language, entry, nation, onClose, onOpenOverview }) => {
  const nationName = language === 'ar' ? nation.nameAr.split('(')[0].trim() : nation.nameEn;

  return (
    <div className="vic-side-drawer fixed inset-x-2 top-[72px] max-h-[75dvh] lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:bottom-auto lg:w-[370px] z-40 rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#141A1D] flex flex-col">
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ScrollText className="w-4 h-4 text-[#E5C785] shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93] whitespace-normal break-normal">
              {language === 'ar' ? entry.titleAr : entry.titleEn}
            </h3>
            <div className="text-[10px] text-[#B8C4C6]">
              {language === 'ar' ? 'مدخل يوميات الدولة' : 'Domestic Affairs Journal Entry'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close journal entry"
          className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2A3C3F] flex items-center justify-center text-[#F2EBDC] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-3.5 overflow-y-auto space-y-3 text-xs">
        {/* Progress Emblem Banner */}
        <div className="rounded border border-[#C5A25C]/35 bg-gradient-to-b from-[#2B2023] to-[#1B1718] p-3 flex flex-col items-center gap-2 text-center">
          <div className="w-12 h-12 rounded-full vic-medallion-active flex items-center justify-center text-[#F5DC93]">
            {entry.completed ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <Swords className="w-6 h-6" />}
          </div>
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-mono-nums">
              <span className="text-[#C5BDA8]">{language === 'ar' ? 'التقدم' : 'Progress'}</span>
              <span className={entry.completed ? 'text-emerald-400 font-bold' : 'text-[#F5DC93] font-bold'}>
                {entry.progress}% / 100%
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#0F1417] rounded-full border border-[#C5A25C]/35 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  entry.completed
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                    : 'bg-gradient-to-r from-[#8E2929] via-[#C85A3D] to-[#E5C785]'
                }`}
                style={{ width: `${Math.max(4, entry.progress)}%` }}
              />
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[#E4DEC9] leading-relaxed font-map">
          {language === 'ar' ? entry.descAr : entry.descEn}
        </p>

        <div className="vic-card rounded p-3 space-y-1.5">
          <div className="text-[10.5px] font-bold text-[#DFC37E]">
            {language === 'ar' ? 'شروط الإنجاز والتأثير في' : 'Conditions & Effects for'} {nationName}
          </div>
          <div className="text-[11px] text-emerald-300 font-semibold">
            ✓ {language === 'ar' ? entry.rewardTextAr : entry.rewardTextEn}
          </div>
          <div className="text-[10.5px] text-[#B8B09C]">
            {entry.completed
              ? language === 'ar'
                ? 'تم تحقيق هذا الهدف التاريخي بنجاح.'
                : 'This historical objective has been fulfilled.'
              : language === 'ar'
              ? 'استمر في تطوير الاقتصاد والقوانين والجيش لإتمام المدخل.'
              : 'Continue strengthening your economy, laws, and armed forces to finish.'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenOverview();
          }}
          className="vic-btn-gold w-full py-2 rounded text-xs font-bold"
        >
          {language === 'ar' ? 'عرض كل اليوميات والإنجازات' : 'View All Journal & Goals'}
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Character / General Inspector (matching "Brigadier General Menéndez")   */
/* -------------------------------------------------------------------------- */
export interface CharacterProfile {
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  nationId: string;
  igId?: string;
  ideologyAr: string;
  ideologyEn: string;
  popularity: number; // -100 to +100
  age: number;
  traitsAr: string[];
  traitsEn: string[];
  isCommander?: boolean;
  battalions?: number;
}

const PortraitSVG: React.FC<{ roleKind: 'monarch' | 'commander' | 'politician'; accent: string }> = ({
  roleKind,
  accent,
}) => (
  <svg viewBox="0 0 180 240" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="charBg" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#46595F" />
        <stop offset="65%" stopColor="#263135" />
        <stop offset="100%" stopColor="#141A1C" />
      </radialGradient>
    </defs>
    <rect width="180" height="240" fill="url(#charBg)" />
    {/* Uniform shoulders */}
    <path d="M22,240 C26,178 52,148 90,148 C128,148 154,178 158,240 Z" fill={roleKind === 'commander' ? '#3E3328' : roleKind === 'monarch' ? '#561E2B' : '#26323B'} stroke="#C5A25C" strokeWidth="2" />
    {/* Sash & epaulettes */}
    <path d="M62,155 L118,240" stroke={accent} strokeWidth="14" opacity="0.82" />
    <ellipse cx="48" cy="160" rx="16" ry="8" fill="#D4AF37" />
    <ellipse cx="132" cy="160" rx="16" ry="8" fill="#D4AF37" />
    {/* Gold buttons */}
    {[172, 190, 208, 226].map((y) => (
      <g key={y}>
        <circle cx="80" cy={y} r="3" fill="#F2D488" />
        <circle cx="100" cy={y} r="3" fill="#F2D488" />
      </g>
    ))}
    {/* Neck & head */}
    <rect x="78" y="126" width="24" height="28" rx="6" fill="#C9A280" />
    <ellipse cx="90" cy="98" rx="28" ry="34" fill="#D9B491" />
    {/* Hair / Mustache */}
    <path d="M63,92 C63,62 117,62 117,92 C110,74 70,74 63,92 Z" fill="#3B2E26" />
    <path d="M74,111 Q90,119 106,111 Q98,105 90,108 Q82,105 74,111 Z" fill="#3B2E26" />
    {/* Eyes */}
    <circle cx="79" cy="95" r="2.2" fill="#231B16" />
    <circle cx="101" cy="95" r="2.2" fill="#231B16" />
    {/* Hat / Crown */}
    {roleKind === 'monarch' && (
      <path d="M62,72 L68,46 L82,60 L90,40 L98,60 L112,46 L118,72 Z" fill="#E5C15E" stroke="#6B5118" strokeWidth="1.5" />
    )}
    {roleKind === 'commander' && (
      <>
        <rect x="61" y="54" width="58" height="22" rx="4" fill="#2B3236" stroke="#C5A25C" strokeWidth="1.5" />
        <rect x="55" y="72" width="70" height="6" rx="2" fill="#181C1E" />
        <circle cx="90" cy="64" r="4" fill="#F0D075" />
      </>
    )}
    {/* Brass vignette */}
    <rect width="180" height="240" fill="none" stroke="#B99852" strokeWidth="4" opacity="0.55" />
  </svg>
);

export const CharacterInspectorDrawer: React.FC<{
  language: Language;
  character: CharacterProfile;
  nation: NationData;
  onClose: () => void;
}> = ({ language, character, nation, onClose }) => {
  const [tab, setTab] = useState<'overview' | 'stances'>('overview');
  const copy = t(language);
  const igLabel = character.igId ? copy.igNames[character.igId as InterestGroupId] : null;
  const nationMeta = PLAYABLE_NATION_META[character.nationId];
  const roleKind = character.isCommander ? 'commander' : character.roleEn.toLowerCase().includes('ruler') || character.roleEn.toLowerCase().includes('king') || character.roleEn.toLowerCase().includes('sultan') || character.roleEn.toLowerCase().includes('emperor') || character.roleEn.toLowerCase().includes('pasha') || character.roleEn.toLowerCase().includes('president') || character.roleEn.toLowerCase().includes('queen')
    ? 'monarch'
    : 'politician';

  return (
    <div className="vic-side-drawer fixed inset-x-2 top-[72px] max-h-[80dvh] lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:w-[400px] z-40 rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_60px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#141A1D] flex flex-col">
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93] whitespace-normal break-normal">
            {language === 'ar' ? character.nameAr : character.nameEn}
          </h3>
          <div className="text-[10.5px] text-[#B8C4C6] flex items-center gap-1.5">
            <span>{language === 'ar' ? character.roleAr : character.roleEn}</span>
            <span>·</span>
            <HistoricalFlag nationId={nation.id} className="w-4 h-2.5 inline-block" />
            <span className="whitespace-normal break-normal">{language === 'ar' ? nation.nameAr.split('(')[0].trim() : nation.nameEn}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close character"
          className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2A3C3F] flex items-center justify-center text-[#F2EBDC] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-2 bg-[#141C1F] border-b border-[#C5A25C]/30 text-[11px] font-bold shrink-0">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`py-2 border-b-2 transition-colors ${
            tab === 'overview' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213036]' : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          {language === 'ar' ? 'نظرة عامة' : 'Overview'}
        </button>
        <button
          type="button"
          onClick={() => setTab('stances')}
          className={`py-2 border-b-2 transition-colors ${
            tab === 'stances' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213036]' : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          {language === 'ar' ? 'المواقف والأيديولوجيا' : 'Ideology & Stances'}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {tab === 'overview' ? (
          <>
            {/* Portrait + Attributes Table */}
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-5 rounded overflow-hidden border border-[#C5A25C]/55 shadow-lg aspect-[3/4] bg-[#161E21]">
                {roleKind === 'monarch' && nationMeta?.rulerPortrait ? (
                  <RulerPortrait
                    nationId={character.nationId}
                    rounded="sm"
                    alt={language === 'ar' ? character.nameAr : character.nameEn}
                    className="w-full h-full border-0"
                  />
                ) : (
                  <PortraitSVG roleKind={roleKind} accent={nationMeta?.border || '#C8A45D'} />
                )}
              </div>

              <div className="col-span-7 flex flex-col justify-between divide-y divide-[#C5A25C]/15 text-[11px]">
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'الدور' : 'Role'}</span>
                  <span className="font-bold text-[#F5EBD4] whitespace-normal break-normal">{language === 'ar' ? character.roleAr : character.roleEn}</span>
                </div>
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'الفصيل' : 'Group'}</span>
                  <span className="font-bold text-[#DFC37E] whitespace-normal break-normal">
                    {igLabel || (language === 'ar' ? 'الديوان الملكي' : 'Royal Court')}
                  </span>
                </div>
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'التوجه' : 'Ideology'}</span>
                  <span className="font-bold text-sky-300 whitespace-normal break-normal">{language === 'ar' ? character.ideologyAr : character.ideologyEn}</span>
                </div>
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'الشعبية' : 'Popularity'}</span>
                  <span className={`font-mono-nums font-bold ${character.popularity >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {character.popularity >= 0 ? `+${character.popularity}` : character.popularity}
                  </span>
                </div>
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'العمر' : 'Age'}</span>
                  <span className="font-mono-nums text-[#F5EBD4]">{character.age}</span>
                </div>
                <div className="py-1 flex items-center justify-between gap-1">
                  <span className="text-[#9FA9A9]">{language === 'ar' ? 'الشرعية' : 'Clout'}</span>
                  <span className="font-mono-nums text-[#E5C785]">{nation.legitimacy}%</span>
                </div>
              </div>
            </div>

            {/* Character Traits */}
            <div className="vic-card rounded p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold text-[#DFC37E] text-center">
                {language === 'ar' ? 'سمات الشخصية' : 'Character Traits'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {(language === 'ar' ? character.traitsAr : character.traitsEn).map((trait, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C2C32] border border-[#C5A25C]/50 text-[10.5px] font-bold text-[#F5EBD4]"
                  >
                    <User className="w-3 h-3 text-[#E5C785]" />
                    <span>{trait}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Assigned Army / Office Card */}
            <div className="rounded border border-[#C5A25C]/45 bg-gradient-to-r from-[#2D2224] to-[#1D2527] p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full vic-medallion flex items-center justify-center text-[#F5DC93] shrink-0">
                  {character.isCommander ? <Swords className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F5EBD4] whitespace-normal break-normal">
                    {character.isCommander
                      ? language === 'ar'
                        ? `الجيش الأول - ${nation.nameAr.split('(')[0].trim()}`
                        : `1st ${nation.nameEn} Army`
                      : language === 'ar'
                      ? nationMeta?.govTypeAr || 'الحكومة المركزية'
                      : nationMeta?.govTypeEn || 'Central Government'}
                  </div>
                  <div className="text-[10px] text-[#C5BDA8] font-mono-nums">
                    {character.isCommander
                      ? `${character.battalions ?? nation.battalions} ${language === 'ar' ? 'كتيبة تحت القيادة' : 'Battalions Under Command'}`
                      : `${language === 'ar' ? 'القوة العسكرية' : 'Army Power'}: ${nation.armyPower}`}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="vic-card rounded p-3 space-y-2">
              <div className="text-xs font-bold text-[#F5DC93]">
                {language === 'ar' ? `أيديولوجيا: ${character.ideologyAr}` : `Ideology: ${character.ideologyEn}`}
              </div>
              <div className="space-y-2 text-[11px] pt-1">
                <div>
                  <div className="flex items-center gap-1 font-bold text-emerald-400">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'يؤيد بقوة' : 'Strongly Endorses'}</span>
                  </div>
                  <p className="text-[#D4CCB8] mt-0.5 ps-5">
                    {character.isCommander
                      ? language === 'ar'
                        ? 'الجيش النظامي، توسيع الثكنات، تعزيز ميزانية الدفاع.'
                        : 'Professional Army, Expanded Barracks, Higher Defense Spending.'
                      : language === 'ar'
                      ? 'استقرار الحكم، الضرائب المتوازنة، ودعم المؤسسات الوطنية.'
                      : 'Stable Governance, Balanced Taxation, and National Institutions.'}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1 font-bold text-red-400">
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'يعارض' : 'Opposes'}</span>
                  </div>
                  <p className="text-[#D4CCB8] mt-0.5 ps-5">
                    {character.isCommander
                      ? language === 'ar'
                        ? 'خفض أجور الجيش، التراجع الدبلوماسي السريع، ونقص الذخائر.'
                        : 'Military Wage Cuts, Diplomatic Capitulation, Arms Shortages.'
                      : language === 'ar'
                      ? 'الفوضى السياسية، الإفلاس، والتمردات الشعبية.'
                      : 'Political Turmoil, State Bankruptcy, and Radical Unrest.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
