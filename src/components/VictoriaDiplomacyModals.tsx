import React, { useState } from 'react';
import {
  Check,
  Crown,
  Crosshair,
  Globe2,
  Handshake,
  Scale,
  ScrollText,
  Shield,
  Swords,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import { formatNumber } from '../engine/simulation';
import { DiplomaticPlay, Language, NationData, StateData } from '../types/game';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';

/* -------------------------------------------------------------------------- */
/* Helper: Stylized Standing Diplomat Portrait (offline SVG, zero broken imgs) */
/* -------------------------------------------------------------------------- */
const StandingDiplomatSVG: React.FC<{ sashColor: string; facing?: 'left' | 'right' }> = ({
  sashColor,
  facing = 'right',
}) => (
  <svg
    viewBox="0 0 120 260"
    className={`w-full h-full drop-shadow-[0_10px_22px_rgba(0,0,0,0.7)] ${facing === 'left' ? '-scale-x-100' : ''}`}
  >
    {/* Dark frock coat */}
    <path d="M18,260 L26,112 C32,88 46,80 60,80 C74,80 88,88 94,112 L102,260 Z" fill="#232B30" stroke="#C5A25C" strokeWidth="1.2" />
    {/* Waistcoat & shirt */}
    <path d="M46,86 L60,152 L74,86 Z" fill="#E8E1CF" />
    <path d="M52,96 L60,155 L68,96 Z" fill="#B89B5A" opacity="0.4" />
    {/* Diplomatic sash */}
    <path d="M36,88 L88,200 L76,208 L28,100 Z" fill={sashColor} opacity="0.92" stroke="#E5C785" strokeWidth="0.8" />
    {/* Gold buttons & medal */}
    <circle cx="48" cy="142" r="4.5" fill="#E5C15E" />
    <circle cx="48" cy="158" r="2.2" fill="#E5C15E" />
    <circle cx="72" cy="158" r="2.2" fill="#E5C15E" />
    {/* Head & neck */}
    <rect x="52" y="64" width="16" height="20" rx="5" fill="#C9A280" />
    <ellipse cx="60" cy="48" rx="18" ry="22" fill="#DAB592" />
    {/* Hair & beard */}
    <path d="M42,46 C42,24 78,24 78,46 C72,34 48,34 42,46 Z" fill="#3B2D24" />
    <path d="M48,57 Q60,64 72,57 Q66,52 60,55 Q54,52 48,57 Z" fill="#3B2D24" />
    <circle cx="53" cy="46" r="1.6" fill="#221914" />
    <circle cx="67" cy="46" r="1.6" fill="#221914" />
    {/* Epaulettes */}
    <ellipse cx="32" cy="92" rx="11" ry="5" fill="#D4AF37" />
    <ellipse cx="88" cy="92" rx="11" ry="5" fill="#D4AF37" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* 1. Victoria 3 Treaty Drafting Screen (matching Image 1)                    */
/* -------------------------------------------------------------------------- */
interface TreatyArticle {
  id: string;
  side: 'mutual' | 'give' | 'take';
  labelAr: string;
  labelEn: string;
  scoreImpact: number; // positive helps target accept, negative makes target refuse
  pactMap?: 'trade_agreement' | 'defensive_pact' | 'alliance';
  moneyDelta?: number; // positive = player receives, negative = player pays
}

const TREATY_ARTICLES: TreatyArticle[] = [
  { id: 'full_alliance', side: 'mutual', labelAr: 'التحالف العسكري الكامل', labelEn: 'Full Alliance', scoreImpact: -18, pactMap: 'alliance' },
  { id: 'def_pact', side: 'mutual', labelAr: 'ميثاق دفاع مشترك', labelEn: 'Defensive Pact', scoreImpact: -10, pactMap: 'defensive_pact' },
  { id: 'trade_agr', side: 'mutual', labelAr: 'اتفاقية تجارة متبادلة', labelEn: 'Trade Agreement', scoreImpact: 12, pactMap: 'trade_agreement' },
  { id: 'non_agg', side: 'mutual', labelAr: 'معاهدة عدم اعتداء (5 سنوات)', labelEn: 'Non-Aggression (5 yrs)', scoreImpact: 15 },
  { id: 'give_gold', side: 'give', labelAr: 'تحويل مالي (-£25,000)', labelEn: 'Money Transfer (-£25K)', scoreImpact: 24, moneyDelta: -25000 },
  { id: 'give_inv', side: 'give', labelAr: 'منح حقوق استثمار', labelEn: 'Grant Investment Rights', scoreImpact: 16 },
  { id: 'give_mil', side: 'give', labelAr: 'سماح بالعبور العسكري', labelEn: 'Grant Military Access', scoreImpact: 10 },
  { id: 'give_debt', side: 'give', labelAr: 'المساعدة في أعباء الدين', labelEn: 'Assume Debt Share', scoreImpact: 28, moneyDelta: -35000 },
  { id: 'take_gold', side: 'take', labelAr: 'طلب تعويض مالي (+£25,000)', labelEn: 'Demand Money (+£25K)', scoreImpact: -26, moneyDelta: 25000 },
  { id: 'take_trade', side: 'take', labelAr: 'امتياز تجاري وتخفيض جمارك', labelEn: 'Trade Privilege', scoreImpact: -14 },
  { id: 'take_guar', side: 'take', labelAr: 'ضمان الاستقلال والحماية', labelEn: 'Guarantee Independence', scoreImpact: -18 },
  { id: 'take_mil', side: 'take', labelAr: 'طلب عبور عسكري للجيوش', labelEn: 'Military Access', scoreImpact: -12 },
];

export const TreatyDraftModal: React.FC<{
  language: Language;
  playerNation: NationData;
  targetNation: NationData;
  onClose: () => void;
  onSubmitTreaty: (
    targetId: string,
    payload: { pact?: 'trade_agreement' | 'defensive_pact' | 'alliance'; moneyDelta: number; relationBonus: number; titleAr: string; titleEn: string }
  ) => void;
}> = ({ language, playerNation, targetNation, onClose, onSubmitTreaty }) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(['trade_agr']);
  const relScore = playerNation.relations[targetNation.id]?.score ?? 0;

  const toggleArticle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const chosen = TREATY_ARTICLES.filter((a) => selectedIds.includes(a.id));
  const powerDiff = Math.round((playerNation.armyPower - targetNation.armyPower) / 18);
  const acceptanceScore = Math.round(
    18 + relScore * 0.45 + Math.max(-18, Math.min(22, powerDiff)) + chosen.reduce((acc, a) => acc + a.scoreImpact, 0)
  );
  const willAccept = chosen.length > 0 && acceptanceScore >= 0;
  const pMeta = PLAYABLE_NATION_META[playerNation.id];
  const tMeta = PLAYABLE_NATION_META[targetNation.id];
  const pName = language === 'ar' ? playerNation.nameAr.split('(')[0].trim() : playerNation.nameEn;
  const tName = language === 'ar' ? targetNation.nameAr.split('(')[0].trim() : targetNation.nameEn;

  const handleSend = () => {
    if (!willAccept) return;
    const pact = chosen.find((a) => a.pactMap)?.pactMap;
    const moneyDelta = chosen.reduce((acc, a) => acc + (a.moneyDelta || 0), 0);
    onSubmitTreaty(targetNation.id, {
      pact,
      moneyDelta,
      relationBonus: pact === 'alliance' ? 30 : pact === 'defensive_pact' ? 22 : pact === 'trade_agreement' ? 14 : 10,
      titleAr: `معاهدة ${pName} - ${tName}`,
      titleEn: `Treaty of ${pName} & ${tName}`,
    });
    onClose();
  };

  return (
    <div className="vic-treaty-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
      <div className="relative max-w-5xl w-full flex items-end justify-center gap-0 lg:gap-2">
        {/* Left Standing Leader Portrait (Desktop) */}
        <div className="hidden lg:flex flex-col items-center gap-1.5 w-36 shrink-0 pointer-events-none select-none pb-2">
          <RulerPortrait
            nationId={playerNation.id}
            rounded="md"
            alt={language === 'ar' ? pMeta?.rulerAr : pMeta?.rulerEn}
            className="w-32 h-44 border-2 border-[#C5A25C] shadow-[0_14px_32px_rgba(0,0,0,0.85)]"
          />
          <div className="bg-[#182226]/95 border border-[#C5A25C]/65 rounded px-2 py-1 text-center w-full">
            <div className="text-[10px] font-bold text-[#F5DC93] whitespace-normal break-normal">
              {language === 'ar' ? pMeta?.rulerAr : pMeta?.rulerEn}
            </div>
          </div>
        </div>

        {/* Main 3-Column Treaty Draft Interface */}
        <div className="vic-treaty-modal flex-1 max-w-3xl max-h-[90dvh] rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_64px_rgba(0,0,0,0.88)] bg-[#1A2529] flex flex-col">
          {/* Header */}
          <div className="px-4 py-2.5 bg-gradient-to-r from-[#17262E] via-[#263C49] to-[#17262E] border-b border-[#B99852] flex items-center justify-between gap-2 shrink-0">
            <div className="w-7 shrink-0" />
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#F5DC93] whitespace-normal break-normal text-center">
              {language === 'ar' ? `صياغة معاهدة مع ${tName}` : `Declaration of ${tName}`}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close treaty screen"
              className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2B3E42] flex items-center justify-center text-[#F2EBDC] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3-Column Body */}
          <div className="vic-treaty-columns flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
            {/* Left Column: Your Articles */}
            <div className="md:col-span-4 bg-[#182328] border-b md:border-b-0 md:border-e border-[#C5A25C]/30 p-3 space-y-2.5">
              <div className="text-[11px] font-display font-bold text-[#F5DC93] text-center border-b border-[#C5A25C]/25 pb-1">
                {language === 'ar' ? 'بنود دولتك' : 'Your Articles'}
              </div>
              <div className="space-y-1">
                <div className="text-[9.5px] uppercase tracking-wider text-[#95A6AB] font-bold">
                  {language === 'ar' ? 'اتفاقيات متبادلة' : 'Mutual Agreements'}
                </div>
                {TREATY_ARTICLES.filter((a) => a.side === 'mutual').map((a) => {
                  const active = selectedIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleArticle(a.id)}
                      className={`w-full text-start px-2.5 py-1.5 rounded border text-[10.5px] font-bold flex items-center justify-between gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#2B4E62] border-[#E5C785] text-[#FFF3D1]'
                          : 'bg-[#1D2D34] border-[#5D879E]/35 text-[#D0DCE0] hover:border-[#C5A25C]/70'
                      }`}
                    >
                      <span className="whitespace-normal break-normal">{language === 'ar' ? a.labelAr : a.labelEn}</span>
                      <span className={`font-mono-nums text-[9.5px] shrink-0 ${a.scoreImpact >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {a.scoreImpact >= 0 ? `+${a.scoreImpact}` : a.scoreImpact}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1">
                <div className="text-[9.5px] uppercase tracking-wider text-[#95A6AB] font-bold">
                  {language === 'ar' ? 'تنازلات تقدمها' : 'Directional Offers'}
                </div>
                {TREATY_ARTICLES.filter((a) => a.side === 'give').map((a) => {
                  const active = selectedIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleArticle(a.id)}
                      className={`w-full text-start px-2.5 py-1.5 rounded border text-[10.5px] font-bold flex items-center justify-between gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#234B3D] border-[#7DD89B] text-[#E6FFF0]'
                          : 'bg-[#1D2D34] border-[#5D879E]/35 text-[#D0DCE0] hover:border-[#C5A25C]/70'
                      }`}
                    >
                      <span className="whitespace-normal break-normal">{language === 'ar' ? a.labelAr : a.labelEn}</span>
                      <span className="font-mono-nums text-[9.5px] text-emerald-300 shrink-0">+{a.scoreImpact}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Center Column: Antique Parchment Treaty Scroll */}
            <div className="md:col-span-4 bg-gradient-to-b from-[#DDD1B8] via-[#D2C3A3] to-[#C2B18E] text-[#2A2016] p-3.5 flex flex-col justify-between gap-3 border-b md:border-b-0 md:border-e border-[#8F7648]">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#8F7648]/50">
                  <HistoricalFlag nationId={playerNation.id} className="w-8 h-5 border border-[#6E562E]" />
                  <span className="px-2 py-0.5 rounded bg-[#2B2219] text-[#F5DC93] text-[9.5px] font-bold">
                    {language === 'ar' ? 'ملزمة لمدة 5 سنوات' : 'Binding for 5 years'}
                  </span>
                  <HistoricalFlag nationId={targetNation.id} className="w-8 h-5 border border-[#6E562E]" />
                </div>

                <div className="min-h-[120px] space-y-1.5">
                  {chosen.length === 0 ? (
                    <div className="text-[11px] text-[#5B4935] text-center italic py-8">
                      {language === 'ar' ? 'اختر بنوداً من اليمين أو اليسار لصياغة المعاهدة' : 'Select articles from either side to draft the treaty'}
                    </div>
                  ) : (
                    chosen.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#EFE7D5]/85 border border-[#8F7648]/45 text-[10.5px] font-bold"
                      >
                        <span className="whitespace-normal break-normal">• {language === 'ar' ? item.labelAr : item.labelEn}</span>
                        <button
                          type="button"
                          onClick={() => toggleArticle(item.id)}
                          className="text-[#7A232D] hover:text-red-700 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Wax Seal + Acceptance Readout + Send Proposal */}
              <div className="space-y-2.5 pt-2 border-t border-[#8F7648]/50">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#8E1E24] border border-[#F0D58C] inline-flex items-center justify-center text-[9px] text-[#F5DC93]">
                      ✦
                    </span>
                    {language === 'ar' ? 'قبول الخصم:' : 'Acceptance:'}
                  </span>
                  <span className={`font-mono-nums inline-flex items-center gap-1 ${willAccept ? 'text-emerald-800' : 'text-red-800'}`}>
                    {willAccept ? <ThumbsUp className="w-3.5 h-3.5" /> : <ThumbsDown className="w-3.5 h-3.5" />}
                    {acceptanceScore >= 0 ? `+${acceptanceScore}` : acceptanceScore}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!willAccept}
                  onClick={handleSend}
                  className="vic-btn-gold w-full py-2.5 rounded text-xs font-display font-bold shadow-md"
                >
                  {language === 'ar' ? 'إرسال المقترح' : 'Send Proposal'}
                </button>
              </div>
            </div>

            {/* Right Column: Target Country Articles */}
            <div className="md:col-span-4 bg-[#182328] p-3 space-y-2.5">
              <div className="text-[11px] font-display font-bold text-[#F5DC93] text-center border-b border-[#C5A25C]/25 pb-1 whitespace-normal break-normal">
                {language === 'ar' ? `مطالب من ${tName}` : `${tName} Articles`}
              </div>
              <div className="space-y-1">
                <div className="text-[9.5px] uppercase tracking-wider text-[#95A6AB] font-bold">
                  {language === 'ar' ? 'بنود يلتزم بها الطرف الآخر' : 'Directional Demands'}
                </div>
                {TREATY_ARTICLES.filter((a) => a.side === 'take').map((a) => {
                  const active = selectedIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleArticle(a.id)}
                      className={`w-full text-start px-2.5 py-1.5 rounded border text-[10.5px] font-bold flex items-center justify-between gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#5A2429] border-[#E5C785] text-[#FFE8E8]'
                          : 'bg-[#1D2D34] border-[#5D879E]/35 text-[#D0DCE0] hover:border-[#C5A25C]/70'
                      }`}
                    >
                      <span className="whitespace-normal break-normal">{language === 'ar' ? a.labelAr : a.labelEn}</span>
                      <span className="font-mono-nums text-[9.5px] text-red-300 shrink-0">{a.scoreImpact}</span>
                    </button>
                  );
                })}
              </div>
              <div className="vic-card p-2.5 rounded text-[10.5px] text-[#C5BDA8] space-y-1">
                <div className="flex justify-between font-mono-nums">
                  <span>{language === 'ar' ? 'العلاقات:' : 'Relations:'}</span>
                  <span className={relScore >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                    {relScore > 0 ? `+${relScore}` : relScore}
                  </span>
                </div>
                <div className="flex justify-between font-mono-nums">
                  <span>{language === 'ar' ? 'فارق القوة:' : 'Power Diff:'}</span>
                  <span className="text-[#E5C785] font-bold">{powerDiff >= 0 ? `+${powerDiff}` : powerDiff}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Standing Leader Portrait (Desktop) */}
        <div className="hidden lg:flex flex-col items-center gap-1.5 w-36 shrink-0 pointer-events-none select-none pb-2">
          <RulerPortrait
            nationId={targetNation.id}
            rounded="md"
            alt={language === 'ar' ? tMeta?.rulerAr : tMeta?.rulerEn}
            className="w-32 h-44 border-2 border-[#C5A25C] shadow-[0_14px_32px_rgba(0,0,0,0.85)]"
          />
          <div className="bg-[#182226]/95 border border-[#C5A25C]/65 rounded px-2 py-1 text-center w-full">
            <div className="text-[10px] font-bold text-[#F5DC93] whitespace-normal break-normal">
              {language === 'ar' ? tMeta?.rulerAr : tMeta?.rulerEn}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Foreign Country Diplomacy Sheet (matching Image 4)                      */
/* -------------------------------------------------------------------------- */
export const ForeignCountryDossierModal: React.FC<{
  language: Language;
  playerNation: NationData;
  targetNation: NationData;
  allNations: Record<string, NationData>;
  diplomaticPlays: DiplomaticPlay[];
  onClose: () => void;
  onImproveRelations: (id: string) => void;
  onDamageRelations: (id: string) => void;
  onToggleRivalry?: (id: string) => void;
  onOpenTreatyDraft: (id: string) => void;
  onLaunchWarPlay: (id: string) => void;
}> = ({
  language,
  playerNation,
  targetNation,
  allNations,
  diplomaticPlays,
  onClose,
  onImproveRelations,
  onDamageRelations,
  onToggleRivalry,
  onOpenTreatyDraft,
  onLaunchWarPlay,
}) => {
  const [tab, setTab] = useState<'info' | 'diplomacy' | 'interactions'>('diplomacy');
  const rel = playerNation.relations[targetNation.id];
  const score = rel?.score ?? 0;
  const attitude =
    score >= 40
      ? { ar: 'وديّ / حليف', en: 'Genial', cls: 'text-emerald-400' }
      : score >= 10
      ? { ar: 'حذر وإيجابي', en: 'Cordial', cls: 'text-sky-300' }
      : score <= -25
      ? { ar: 'عدائي / متوتر', en: 'Belligerent', cls: 'text-red-400' }
      : { ar: 'حذر ومحايد', en: 'Cautious', cls: 'text-amber-300' };
  const targetPlays = diplomaticPlays.filter(
    (dp) => dp.initiatorId === targetNation.id || dp.targetId === targetNation.id
  );
  const meta = PLAYABLE_NATION_META[targetNation.id];

  return (
    <div className="vic-side-drawer fixed inset-x-2 top-[70px] max-h-[82dvh] lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:w-[410px] z-40 rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_60px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#13191B] flex flex-col">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <RulerPortrait
              nationId={targetNation.id}
              alt={language === 'ar' ? meta?.rulerAr : meta?.rulerEn}
              className="w-11 h-11 border-2 border-[#C5A25C]"
            />
            <HistoricalFlag
              nationId={targetNation.id}
              className="w-5 h-3.5 absolute -bottom-1 -end-1 border border-[#E5C785]/80"
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93] whitespace-normal break-normal">
              {language === 'ar' ? targetNation.nameAr.split('(')[0].trim() : targetNation.nameEn}
            </h3>
            <div className="text-[10px] text-[#C4CED0] whitespace-normal break-normal">
              {meta ? (language === 'ar' ? meta.rulerAr : meta.rulerEn) : ''} · {language === 'ar' ? targetNation.rankTitleAr : targetNation.rankTitleEn}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close country dossier"
          className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2C3E40] flex items-center justify-center text-[#F2EBDC] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 bg-[#141D20] border-b border-[#C5A25C]/30 text-[11px] font-bold shrink-0">
        {(
          [
            { id: 'info', ar: 'معلومات', en: 'Information' },
            { id: 'diplomacy', ar: 'دبلوماسية', en: 'Diplomacy' },
            { id: 'interactions', ar: 'تفاعلات', en: 'Interactions' },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`py-2 border-b-2 transition-colors ${
              tab === tb.id
                ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
                : 'border-transparent text-[#9FA9A9] hover:text-white'
            }`}
          >
            {language === 'ar' ? tb.ar : tb.en}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {tab === 'diplomacy' && (
          <>
            {/* Attitude / Relations / Infamy Trio */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="vic-card p-2 rounded">
                <div className="text-[9.5px] text-[#9FA9A9]">{language === 'ar' ? 'الموقف' : 'Attitude'}</div>
                <div className={`text-[11px] font-bold mt-1 ${attitude.cls}`}>
                  {language === 'ar' ? attitude.ar : attitude.en}
                </div>
              </div>
              <div className="vic-card p-2 rounded">
                <div className="text-[9.5px] text-[#9FA9A9]">{language === 'ar' ? 'العلاقات' : 'Relations'}</div>
                <div className={`font-mono-nums text-[12px] font-bold mt-1 ${score >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {score > 0 ? `+${score}` : score}
                </div>
              </div>
              <div className="vic-card p-2 rounded">
                <div className="text-[9.5px] text-[#9FA9A9]">{language === 'ar' ? 'السمعة' : 'Infamy'}</div>
                <div className="font-mono-nums text-[11px] font-bold text-[#F5DC93] mt-1">
                  {targetNation.infamy}
                </div>
              </div>
            </div>

            {/* Active Wars & Plays */}
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold text-[#DFC37E] border-b border-[#C5A25C]/20 pb-1">
                {language === 'ar' ? 'الحروب والمناورات الدبلوماسية' : 'Wars & Diplomatic Plays'}
              </div>
              {targetPlays.length === 0 ? (
                <div className="text-[11px] text-[#9FA9A9] text-center py-2">
                  {language === 'ar' ? 'لا توجد حروب نشطة حالياً' : 'No active wars or crises'}
                </div>
              ) : (
                targetPlays.map((dp) => (
                  <div key={dp.id} className="vic-card px-2.5 py-2 rounded flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <HistoricalFlag nationId={dp.initiatorId} className="w-5 h-3.5" />
                      <span className="font-mono-nums text-[#E5C785]">
                        {allNations[dp.initiatorId]?.battalions ?? 0}
                      </span>
                    </div>
                    <span className="text-red-400 font-bold">⚔</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-nums text-[#E5C785]">
                        {allNations[dp.targetId]?.battalions ?? 0}
                      </span>
                      <HistoricalFlag nationId={dp.targetId} className="w-5 h-3.5" />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Treaties */}
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold text-[#DFC37E] border-b border-[#C5A25C]/20 pb-1">
                {language === 'ar' ? 'المعاهدات والروابط النشطة' : 'Active Treaties & Ties'}
              </div>
              <div className="vic-card px-3 py-2 rounded text-[11px] text-center text-[#CFC6B2]">
                {rel?.pact === 'alliance'
                  ? language === 'ar' ? '★ تحالف عسكري كامل' : '★ Full Alliance'
                  : rel?.pact === 'defensive_pact'
                  ? language === 'ar' ? '🛡 ميثاق دفاع مشترك' : '🛡 Defensive Pact'
                  : rel?.pact === 'trade_agreement'
                  ? language === 'ar' ? '🤝 اتفاقية تجارة متبادلة' : '🤝 Trade Agreement'
                  : rel?.pact === 'rivalry'
                  ? language === 'ar' ? '✕ خصومة دبلوماسية معلنة' : '✕ Declared Rivalry'
                  : language === 'ar' ? 'لا توجد معاهدات موقعة' : 'No Active Treaties'}
              </div>
            </div>

            {/* Quick Diplomatic Status Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onImproveRelations(targetNation.id)}
                className="py-2 rounded bg-[#1E3A36] hover:bg-[#274B46] border border-emerald-500/40 text-emerald-300 text-[11px] font-bold"
              >
                {language === 'ar' ? 'تحسين العلاقات +' : 'Improve Relations'}
              </button>
              <button
                type="button"
                onClick={() => onDamageRelations(targetNation.id)}
                className="py-2 rounded bg-[#3A2220] hover:bg-[#4C2C2A] border border-red-400/40 text-red-300 text-[11px] font-bold"
              >
                {language === 'ar' ? 'توتر العلاقات −' : 'Damage Relations'}
              </button>
            </div>
            {onToggleRivalry && (
              <button
                type="button"
                onClick={() => onToggleRivalry(targetNation.id)}
                className={`w-full py-1.5 rounded border text-[11px] font-bold transition-colors ${
                  rel?.pact === 'rivalry'
                    ? 'bg-[#2C2F30] border-[#C5A25C]/45 text-[#E5D8B5] hover:bg-[#3A3E40]'
                    : 'bg-[#451A1E] border-red-400/50 text-red-200 hover:bg-[#5B2227]'
                }`}
              >
                {rel?.pact === 'rivalry'
                  ? language === 'ar' ? 'إنهاء الخصومة' : 'End Rivalry'
                  : language === 'ar' ? '✕ إعلان خصومة رسمية' : '✕ Declare Rivalry'}
              </button>
            )}

            {/* Prominent "Draft a Treaty" button (matching Image 4!) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTreatyDraft(targetNation.id);
              }}
              className="w-full py-2.5 px-3 rounded border border-[#E5C785] bg-gradient-to-b from-[#2B4352] to-[#1A2932] hover:from-[#365466] hover:to-[#223642] text-[#F5DC93] font-display font-bold text-xs flex items-center justify-center gap-2 shadow-md"
            >
              <ScrollText className="w-4 h-4" />
              <span>{language === 'ar' ? 'صياغة معاهدة جديدة' : 'Draft a Treaty'}</span>
            </button>
          </>
        )}

        {tab === 'info' && (
          <div className="vic-card rounded p-3 space-y-2 text-[11.5px]">
            <div className="flex justify-between">
              <span className="text-[#9FA9A9]">{language === 'ar' ? 'الحاكم' : 'Ruler'}</span>
              <span className="font-bold text-[#F5EBD4]">{meta ? (language === 'ar' ? meta.rulerAr : meta.rulerEn) : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9FA9A9]">{language === 'ar' ? 'نظام الحكم' : 'Government'}</span>
              <span className="text-[#E5C785]">{meta ? (language === 'ar' ? meta.govTypeAr : meta.govTypeEn) : '—'}</span>
            </div>
            <div className="flex justify-between font-mono-nums">
              <span className="text-[#9FA9A9]">{language === 'ar' ? 'الناتج المحلي' : 'GDP'}</span>
              <span className="text-[#F5DC93] font-bold">£{formatNumber(targetNation.gdp, true)}</span>
            </div>
            <div className="flex justify-between font-mono-nums">
              <span className="text-[#9FA9A9]">{language === 'ar' ? 'عدد السكان' : 'Population'}</span>
              <span>{formatNumber(targetNation.population, true)}</span>
            </div>
            <div className="flex justify-between font-mono-nums">
              <span className="text-[#9FA9A9]">{language === 'ar' ? 'الجيش / الأساطيل' : 'Army / Navy'}</span>
              <span>{targetNation.battalions} / {targetNation.flotillas ?? meta?.flotillas ?? 0}</span>
            </div>
          </div>
        )}

        {tab === 'interactions' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTreatyDraft(targetNation.id);
              }}
              className="vic-card w-full text-start p-3 rounded hover:border-[#E5C785] flex items-center gap-2.5"
            >
              <Handshake className="w-4 h-4 text-[#E5C785]" />
              <div>
                <div className="font-bold text-[#F5EBD4]">{language === 'ar' ? 'صياغة معاهدة' : 'Draft Treaty'}</div>
                <div className="text-[10px] text-[#9FA9A9]">{language === 'ar' ? 'تفاوض على التجارة أو الدفاع المشترك' : 'Negotiate trade or defense pact'}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchWarPlay(targetNation.id);
              }}
              className="w-full text-start p-3 rounded bg-[#3B191E] border border-red-500/45 hover:border-red-300 flex items-center gap-2.5"
            >
              <Swords className="w-4 h-4 text-red-300" />
              <div>
                <div className="font-bold text-red-100">{language === 'ar' ? 'إطلاق مناورة حرب' : 'Launch Diplomatic Play'}</div>
                <div className="text-[10px] text-red-200/75">{language === 'ar' ? 'المطالبة بولاية أو فتح الأسواق بالقوة' : 'Demand territory or open market by force'}</div>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Designate Strategic Objectives Drawer (matching Image 3)                */
/* -------------------------------------------------------------------------- */
export const StrategicObjectivesDrawer: React.FC<{
  language: Language;
  playerNation: NationData;
  states: Record<string, StateData>;
  allNations: Record<string, NationData>;
  activeObjectiveStateId: string | null;
  onSelectObjective: (stateId: string | null) => void;
  onClose: () => void;
}> = ({
  language,
  playerNation,
  states,
  allNations,
  activeObjectiveStateId,
  onSelectObjective,
  onClose,
}) => {
  const candidates = Object.values(states)
    .filter((s) => s.ownerId !== playerNation.id)
    .sort((a, b) => b.gdp - a.gdp);

  return (
    <div className="vic-side-drawer fixed inset-x-2 top-[70px] max-h-[78dvh] lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:w-[340px] z-40 rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_60px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#13191B] flex flex-col">
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Crosshair className="w-4 h-4 text-[#E5C785] shrink-0" />
          <h3 className="font-display text-xs sm:text-sm font-bold text-[#F5DC93] whitespace-normal break-normal">
            {language === 'ar' ? 'تحديد الأهداف الاستراتيجية' : 'Designate Strategic Objectives'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close objectives"
          className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] flex items-center justify-center text-[#F2EBDC] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="px-3 py-2 text-[10.5px] text-[#C5BDA8] text-center border-b border-white/10 bg-[#141C1F]">
        {language === 'ar'
          ? 'اختر الولاية التي سيستهدفها الجيش الأول أثناء الحملات العسكرية.'
          : 'Select a State to assign as Strategic Objective for the 1st Army.'}
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {candidates.map((st) => {
          const isTarget = activeObjectiveStateId === st.id;
          return (
            <div
              key={st.id}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-xs transition-colors ${
                isTarget
                  ? 'bg-[#253A50] border-[#E5C785] text-[#FFE8A3]'
                  : 'bg-[#192427]/85 border-white/10 text-[#EAE4D6] hover:border-[#C5A25C]/55'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <HistoricalFlag nationId={st.ownerId} className="w-6 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold whitespace-normal break-normal">{language === 'ar' ? st.nameAr : st.nameEn}</div>
                  <div className="text-[9.5px] text-[#9FA9A9] whitespace-normal break-normal">
                    {language === 'ar' ? allNations[st.ownerId]?.nameAr.split('(')[0].trim() : allNations[st.ownerId]?.nameEn}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectObjective(isTarget ? null : st.id)}
                className={`w-7 h-7 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  isTarget
                    ? 'bg-[#C8A45D] border-[#FFE8A3] text-[#1A130B]'
                    : 'bg-[#21333B] border-[#6E9BB3]/55 text-[#CFE4EE] hover:border-[#E5C785]'
                }`}
              >
                {isTarget ? <Check className="w-4 h-4" /> : '+'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Power Blocs Panel (matching Image 5 "Free Commerce Committee")          */
/* -------------------------------------------------------------------------- */
export const PowerBlocSubPanel: React.FC<{
  language: Language;
  playerNation: NationData;
  allNations: Record<string, NationData>;
  onOpenTreatyDraft: (targetId: string) => void;
}> = ({ language, playerNation, allNations, onOpenTreatyDraft }) => {
  const [subTab, setSubTab] = useState<'overview' | 'members'>('overview');
  const allies = Object.values(allNations).filter((n) => {
    if (n.id === playerNation.id) return false;
    const rel = playerNation.relations[n.id];
    return rel && (rel.score >= 15 || rel.pact === 'trade_agreement' || rel.pact === 'defensive_pact' || rel.pact === 'alliance');
  });
  const blocMembers = [playerNation, ...allies.slice(0, 4)];
  const cohesion = Math.min(100, Math.max(42, Math.round(62 + allies.length * 8 + playerNation.legitimacy * 0.25)));

  return (
    <div className="space-y-3">
      {/* Bloc Name Header */}
      <div className="rounded-md border border-[#C5A25C]/55 bg-gradient-to-b from-[#2A3740] to-[#1A2328] overflow-hidden">
        <div className="px-3.5 py-2.5 text-center border-b border-[#C5A25C]/30 bg-gradient-to-r from-[#1A2932] via-[#2B404E] to-[#1A2932]">
          <div className="font-display text-sm font-bold text-[#F5DC93] flex items-center justify-center gap-1.5">
            <Crown className="w-4 h-4 text-[#E5C785]" />
            <span>
              {language === 'ar'
                ? `اتحاد ${playerNation.nameAr.split('(')[0].trim()} التجاري`
                : `${playerNation.nameEn} Trade League`}
            </span>
          </div>
          <div className="text-[10px] text-[#9EB0B8]">{language === 'ar' ? 'كتلة القوة والنفوذ' : 'Power Bloc'}</div>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-2 bg-[#141D20] border-b border-[#C5A25C]/25 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setSubTab('overview')}
            className={`py-1.5 border-b-2 ${subTab === 'overview' ? 'border-[#E5C785] text-[#F5DC93]' : 'border-transparent text-[#9FA9A9]'}`}
          >
            {language === 'ar' ? 'نظرة عامة' : 'Overview'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('members')}
            className={`py-1.5 border-b-2 flex items-center justify-center gap-1 ${subTab === 'members' ? 'border-[#E5C785] text-[#F5DC93]' : 'border-transparent text-[#9FA9A9]'}`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? `الأعضاء (${blocMembers.length})` : `Members (${blocMembers.length})`}</span>
          </button>
        </div>

        {subTab === 'overview' ? (
          <div className="p-3 space-y-3">
            {/* Standing Member Leaders Lineup */}
            <div className="relative h-28 rounded border border-[#C5A25C]/35 bg-gradient-to-b from-[#3E4C52] via-[#262E32] to-[#171C1F] flex items-end justify-center gap-2 px-3 pt-2 overflow-hidden">
              {blocMembers.map((m) => (
                <div key={m.id} className="flex flex-col items-center gap-1 w-14 h-24">
                  <div className="flex-1 w-12">
                    <StandingDiplomatSVG sashColor={PLAYABLE_NATION_META[m.id]?.border || '#C5A25C'} />
                  </div>
                  <HistoricalFlag nationId={m.id} className="w-6 h-4 border border-[#C5A25C]/80 shrink-0 mb-1" />
                </div>
              ))}
            </div>

            {/* Cohesion Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#CFC6B2]">{language === 'ar' ? 'التماسك الداخلي' : 'Cohesion'}</span>
                <span className="font-mono-nums text-[#F5DC93]">{cohesion} / 100</span>
              </div>
              <div className="w-full h-2 bg-[#101619] rounded-full border border-[#C5A25C]/35 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#589C6D] to-[#E5C785]"
                  style={{ width: `${cohesion}%` }}
                />
              </div>
            </div>

            {/* Central Identity Pillar */}
            <div className="vic-card rounded p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full vic-medallion-active flex items-center justify-center text-[#F5DC93] shrink-0">
                <Globe2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F5DC93]">
                  {language === 'ar' ? 'الرابطة التجارية' : 'Trade League'}
                </div>
                <div className="text-[10.5px] text-[#C5BDA8] leading-snug">
                  {language === 'ar'
                    ? 'يركز هذا الاتحاد على توحيد السوق الداخلية وتنمية التجارة الخارجية بين أعضائه.'
                    : 'This identity focuses on nations uniting to boost internal and external trade.'}
                </div>
              </div>
            </div>

            {/* 2x2 Principles Grid */}
            <div className="grid grid-cols-2 gap-2 text-[10.5px]">
              {[
                { icon: Scale, ar: 'تجارة داخلية II', en: 'Internal Trade II', active: true },
                { icon: Shield, ar: 'دفاع مشترك I', en: 'Joint Defense I', active: blocMembers.length >= 2 },
                { icon: Handshake, ar: 'استثمار حر', en: 'Free Investment', active: false },
                { icon: Crown, ar: 'نفوذ دبلوماسي', en: 'Diplomatic Mandate', active: false },
              ].map((p) => {
                const Icon = p.icon;
                return (
                  <div
                    key={p.en}
                    className={`rounded p-2 border flex items-center gap-2 ${
                      p.active
                        ? 'bg-[#22353E] border-[#C5A25C]/55 text-[#F5EBD4]'
                        : 'bg-[#141B1E] border-white/10 text-[#7E8C8C]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[#E5C785]" />
                    <span className="font-bold whitespace-normal break-normal">{language === 'ar' ? p.ar : p.en}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-3 space-y-1.5">
            {blocMembers.map((m) => (
              <div key={m.id} className="vic-card px-3 py-2 rounded flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <HistoricalFlag nationId={m.id} className="w-7 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                      {language === 'ar' ? m.nameAr.split('(')[0].trim() : m.nameEn}
                    </div>
                    <div className="text-[10px] text-[#B8B09C] font-mono-nums">
                      GDP £{formatNumber(m.gdp, true)}
                    </div>
                  </div>
                </div>
                {m.id === playerNation.id ? (
                  <span className="text-[10px] font-bold text-[#E5C785]">
                    {language === 'ar' ? 'القائد' : 'Leader'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenTreatyDraft(m.id)}
                    className="vic-btn-gold px-2 py-1 rounded text-[10px] font-bold"
                  >
                    {language === 'ar' ? 'معاهدة' : 'Treaty'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
