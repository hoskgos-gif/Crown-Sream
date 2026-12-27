import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crown,
  Flame,
  Gavel,
  Globe2,
  Landmark,
  Lock,
  Scale,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import { LAWS, TECH_TREE } from '../data/world1836';
import {
  DECREE_DEFS,
  DEFAULT_INSTITUTIONS,
  getDifficultyProfile,
  IG_STANCE_AUTHORITY_COST,
  INSTITUTION_DEFS,
} from '../data/victoriaSystems';
import {
  computeLawEnactmentOdds,
  formatMoney,
  getLegitimacyInfo,
  IG_IDEOLOGIES,
  IG_PROFESSION_LINKS,
  predictLawEffects,
} from '../engine/simulation';
import { pickText, t } from '../data/i18n';
import {
  trDecree,
  trInstitution,
  trLaw,
  trLawCategory,
  trLawDesc,
  trProfession,
  trState,
  trTech,
} from '../data/translations';
import { soundFX } from '../utils/audio';
import { InfoTooltip } from './InfoTooltip';
import {
  DecreeId,
  InstitutionId,
  InterestGroupId,
  Language,
  LawCategoryId,
  LawId,
  NationData,
  StateData,
} from '../types/game';

interface PoliticsPanelProps {
  language: Language;
  nation: NationData;
  states?: StateData[];
  onToggleIGGov: (igId: InterestGroupId) => void;
  onEnactLaw: (lawId: LawId) => void;
  onCancelEnactment: () => void;
  onAdjustInstitution?: (instId: InstitutionId, delta: 1 | -1) => void;
  onSetIGStance?: (igId: InterestGroupId, stance: 'bolster' | 'suppress') => void;
  onToggleDecree?: (stateId: string, decreeId: DecreeId) => void;
  onSuppressMovement?: (movementId: string) => void;
}

type InnerTab = 'overview' | 'government' | 'laws' | 'institutions' | 'decrees';

const LAW_COLUMNS: Array<{
  titleAr: string;
  titleEn: string;
  titleEs: string;
  titleZh: string;
  cats: LawCategoryId[];
}> = [
  { titleAr: 'بنية السلطة', titleEn: 'Power Structure', titleEs: 'Estructura de Poder', titleZh: '权力结构', cats: ['governance', 'trade'] },
  { titleAr: 'الاقتصاد والمالية', titleEn: 'Economy', titleEs: 'Economía', titleZh: '经济与财政', cats: ['economy', 'taxation'] },
  { titleAr: 'الحقوق والتعليم', titleEn: 'Human Rights', titleEs: 'Derechos y Educación', titleZh: '人权与教育', cats: ['labor', 'education'] },
];

const CAT_ICONS: Record<LawCategoryId, React.FC<{ className?: string }>> = {
  governance: Crown,
  economy: Landmark,
  trade: Globe2,
  taxation: Coins,
  labor: Scale,
  education: BookOpen,
};

const IG_SHORT_ICON: Record<InterestGroupId, string> = {
  landowners: '🏛',
  industrialists: '🏭',
  intelligentsia: '📚',
  devout: '✦',
  armed_forces: '⚔',
  rural_folk: '🌾',
  trade_unions: '⚒',
  petite_bourgeoisie: '⚖',
};

export const PoliticsPanel: React.FC<PoliticsPanelProps> = ({
  language,
  nation,
  states = [],
  onToggleIGGov,
  onEnactLaw,
  onCancelEnactment,
  onAdjustInstitution,
  onSetIGStance,
  onToggleDecree,
  onSuppressMovement,
}) => {
  const copy = t(language);
  const [innerTab, setInnerTab] = useState<InnerTab>('laws');
  const [focusedCat, setFocusedCat] = useState<LawCategoryId | null>(null);
  const [previewLawId, setPreviewLawId] = useState<LawId | null>(null);
  const ownedStates = states.filter((s) => s.ownerId === nation.id);
  const [selectedDecreeStateId, setSelectedDecreeStateId] = useState<string>(ownedStates[0]?.id || '');
  const activeDecreeState = ownedStates.find((s) => s.id === selectedDecreeStateId) || ownedStates[0] || null;

  const activeLawDef = nation.activeEnactment ? LAWS[nation.activeEnactment.lawId] : null;
  const institutions = { ...DEFAULT_INSTITUTIONS, ...(nation.institutions || {}) };
  const radicalRatioPct = Math.min(100, Number(((nation.radicals / Math.max(1, nation.population)) * 100).toFixed(1)));
  const revoltProgress = nation.revolutionRisk ?? Math.min(100, Math.round(radicalRatioPct * 2.8));
  const legInfo = getLegitimacyInfo(nation.legitimacy);
  const legLabel = pickText(language, {
    en: legInfo.labelEn,
    ar: legInfo.labelAr,
    es: legInfo.labelEs,
    zh: legInfo.labelZh,
  });
  const movements = nation.politicalMovements || [];
  const diff = getDifficultyProfile(nation.id);

  // Helper: compute IG approval percentages for a law
  const getLawBreakdown = (lawId: LawId) => {
    const def = LAWS[lawId];
    const approve: typeof nation.interestGroups = [];
    const neutral: typeof nation.interestGroups = [];
    const disapprove: typeof nation.interestGroups = [];
    let appPct = 0;
    let neuPct = 0;
    let disPct = 0;
    nation.interestGroups.forEach((ig) => {
      const stance = def.igApproval[ig.id] || 0;
      if (stance > 0) {
        approve.push(ig);
        appPct += ig.clout;
      } else if (stance < 0) {
        disapprove.push(ig);
        disPct += ig.clout;
      } else {
        neutral.push(ig);
        neuPct += ig.clout;
      }
    });
    const total = Math.max(1, appPct + neuPct + disPct);
    return {
      approve,
      neutral,
      disapprove,
      appPct: Math.round((appPct / total) * 100),
      neuPct: Math.round((neuPct / total) * 100),
      disPct: Math.round((disPct / total) * 100),
    };
  };

  /* ------------------------------------------------------------------ */
  /* IMAGE 5: 3-Pane Focused Law Enactment View (e.g. POLICING)         */
  /* ------------------------------------------------------------------ */
  if (innerTab === 'laws' && focusedCat) {
    const catLaws = (Object.values(LAWS) as (typeof LAWS)[LawId][]).filter((l) => l.category === focusedCat);
    const activeCatLawId = nation.laws[focusedCat];
    const activeCatLaw = LAWS[activeCatLawId];
    const enactingHere = nation.activeEnactment && LAWS[nation.activeEnactment.lawId].category === focusedCat;
    const rightLawId: LawId =
      previewLawId && LAWS[previewLawId].category === focusedCat
        ? previewLawId
        : enactingHere && nation.activeEnactment
        ? nation.activeEnactment.lawId
        : catLaws.find((l) => l.id !== activeCatLawId)?.id || activeCatLawId;
    const rightLaw = LAWS[rightLawId];
    const leftBreakdown = getLawBreakdown(activeCatLawId);
    const rightBreakdown = getLawBreakdown(rightLawId);
    const odds = computeLawEnactmentOdds(nation, rightLawId);
    const debatePct = odds.debateChance;
    const predicted = predictLawEffects(nation, rightLawId);
    const reqTech = rightLaw.requiredTech ? TECH_TREE.find((tNode) => tNode.id === rightLaw.requiredTech) : null;
    const missingTech = Boolean(rightLaw.requiredTech && !nation.unlockedTechs.includes(rightLaw.requiredTech));
    const isEnactingThis = nation.activeEnactment?.lawId === rightLawId;
    const isCurrentRight = rightLawId === activeCatLawId;
    const CatIcon = CAT_ICONS[focusedCat];

    return (
      <div className="space-y-3">
        {/* Sub-header ribbon matching Victoria 3 Law Detail view */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#C5A25C]/35">
          <button
            type="button"
            onClick={() => {
              soundFX.playTab();
              setFocusedCat(null);
              setPreviewLawId(null);
            }}
            className="vic-brass-bar px-2.5 py-1.5 rounded text-xs font-bold text-[#F5DC93] flex items-center gap-1.5 hover:border-[#FFE69D]"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${language === 'ar' ? 'rotate-180' : ''}`} />
            <span>{pickText(language, { en: 'All Laws', ar: 'كل القوانين', es: 'Todas las leyes', zh: '全部法律' })}</span>
          </button>
          <div className={`flex items-center gap-2 font-display text-sm sm:text-base font-bold text-[#F5DC93] ${language === 'ar' ? '' : 'uppercase tracking-wider'}`}>
            <CatIcon className="w-4 h-4 text-[#E5C785]" />
            <span>{trLawCategory(focusedCat, language, copy.lawCategories[focusedCat])}</span>
          </div>
          <span className="text-[10.5px] font-mono-nums text-[#CFC6B2] hidden sm:inline">
            {pickText(language, { en: 'Nation Mod:', ar: 'تأثير الدولة:', es: 'Mod. nación:', zh: '国家修正：' })}{' '}
            <strong className={`ltr-num ${diff.enactmentFriction >= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
              {diff.enactmentFriction >= 0 ? '+' : ''}
              {diff.enactmentFriction}%
            </strong>
          </span>
        </div>

        {/* 3-Pane Classic Layout (Image 5!) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* LEFT PANE: Active Law Card + Endorsing IG Badges */}
          <div className="md:col-span-3 vic-card rounded p-3 flex flex-col gap-3 border-[#C5A25C]/40">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-full vic-medallion-active flex items-center justify-center shrink-0">
                <CatIcon className="w-5 h-5 text-[#FFE69D]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#B8B09C]">
                  {pickText(language, { en: 'Active Law', ar: 'القانون الحالي', es: 'Ley vigente', zh: '现行法律' })}
                </div>
                <div className="font-display text-sm font-bold text-[#F5EBD4] leading-tight">
                  {trLaw(activeCatLaw.id, language, activeCatLaw.nameEn)}
                </div>
              </div>
            </div>

            {/* Approve / Neutral / Disapprove IG Rows */}
            <div className="space-y-2 border-t border-[#C5A25C]/20 pt-2.5 text-[11px]">
              <div className="flex items-center gap-2">
                <ThumbsUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-mono-nums font-bold text-emerald-400 w-9">{leftBreakdown.appPct}%</span>
                <div className="flex flex-wrap gap-1">
                  {leftBreakdown.approve.map((ig) => (
                    <span
                      key={ig.id}
                      title={`${copy.igNames[ig.id]} (${ig.clout}%)`}
                      className="w-6 h-6 rounded-full bg-emerald-950/80 border border-emerald-400/50 flex items-center justify-center text-[11px]"
                    >
                      {IG_SHORT_ICON[ig.id]}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 text-center text-amber-300 font-bold shrink-0">•</span>
                <span className="font-mono-nums font-bold text-amber-300 w-9">{leftBreakdown.neuPct}%</span>
                <div className="flex flex-wrap gap-1">
                  {leftBreakdown.neutral.map((ig) => (
                    <span
                      key={ig.id}
                      title={`${copy.igNames[ig.id]} (${ig.clout}%)`}
                      className="w-6 h-6 rounded-full bg-[#242D2E] border border-[#C5A25C]/30 flex items-center justify-center text-[11px]"
                    >
                      {IG_SHORT_ICON[ig.id]}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsDown className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span className="font-mono-nums font-bold text-red-400 w-9">{leftBreakdown.disPct}%</span>
                <div className="flex flex-wrap gap-1">
                  {leftBreakdown.disapprove.map((ig) => (
                    <span
                      key={ig.id}
                      title={`${copy.igNames[ig.id]} (${ig.clout}%)`}
                      className="w-6 h-6 rounded-full bg-red-950/80 border border-red-400/50 flex items-center justify-center text-[11px]"
                    >
                      {IG_SHORT_ICON[ig.id]}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#CFC6B2] leading-relaxed border-t border-[#C5A25C]/15 pt-2">
              {trLawDesc(activeCatLaw.id, language, activeCatLaw.descEn)}
            </p>
          </div>

          {/* CENTER PANE: All Laws in Category with Stacked Approval Bars */}
          <div className="md:col-span-5 space-y-2">
            {catLaws.map((law) => {
              const isCurrent = law.id === activeCatLawId;
              const isEnacting = nation.activeEnactment?.lawId === law.id;
              const isSelected = rightLawId === law.id;
              const bd = getLawBreakdown(law.id);
              const lawMissingTech = Boolean(law.requiredTech && !nation.unlockedTechs.includes(law.requiredTech));

              return (
                <button
                  key={law.id}
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setPreviewLawId(law.id);
                  }}
                  className={`w-full text-start p-2.5 rounded border transition-all flex items-center justify-between gap-2.5 ${
                    isEnacting
                      ? 'bg-gradient-to-r from-[#453118] to-[#262018] border-[#F0CD72] shadow-md'
                      : isSelected
                      ? 'bg-gradient-to-r from-[#2D4347] to-[#1D2D30] border-[#E5C785]'
                      : isCurrent
                      ? 'bg-gradient-to-r from-[#2A393B] to-[#1C282A] border-[#C5A25C]/65'
                      : 'vic-card hover:border-[#C5A25C]/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                        isEnacting
                          ? 'bg-[#634419] border-[#FFE69D]'
                          : isCurrent
                          ? 'bg-[#344A4D] border-[#C5A25C]'
                          : 'bg-[#192224] border-[#C5A25C]/30'
                      }`}
                    >
                      {lawMissingTech ? (
                        <Lock className="w-4 h-4 text-[#9AA3A5]" />
                      ) : (
                        <CatIcon className="w-4 h-4 text-[#F5DC93]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xs sm:text-[13px] font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {trLaw(law.id, language, law.nameEn)}
                      </div>
                      <div className="text-[10px] font-semibold">
                        {isCurrent ? (
                          <span className="text-[#E5C785]">{pickText(language, { en: 'Active Law', ar: 'القانون الحالي', es: 'Ley vigente', zh: '现行法律' })}</span>
                        ) : isEnacting ? (
                          <span className="text-[#FFE69D]">{pickText(language, { en: 'Being enacted', ar: 'قيد التشريع...', es: 'En trámite...', zh: '审议中...' })}</span>
                        ) : lawMissingTech ? (
                          <span className="text-red-300">{pickText(language, { en: 'Requires Tech', ar: 'يتطلب تقنية', es: 'Requiere tecnología', zh: '需要科技' })}</span>
                        ) : (
                          <span className="text-[#9CB0B3]">{pickText(language, { en: 'Available', ar: 'متاح للتشريع', es: 'Disponible', zh: '可颁布' })}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Color-coded mini IG Approval Bars (matching Image 5!) */}
                  <div className="w-24 shrink-0 space-y-1 text-[9.5px] font-mono-nums">
                    <div className="flex items-center gap-1">
                      <span className="text-emerald-400 w-7 text-end">{bd.appPct}%</span>
                      <div className="flex-1 h-1.5 bg-[#101617] rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${bd.appPct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-amber-300 w-7 text-end">{bd.neuPct}%</span>
                      <div className="flex-1 h-1.5 bg-[#101617] rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400" style={{ width: `${bd.neuPct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-red-400 w-7 text-end">{bd.disPct}%</span>
                      <div className="flex-1 h-1.5 bg-[#101617] rounded-full overflow-hidden">
                        <div className="h-full bg-red-500" style={{ width: `${bd.disPct}%` }} />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT PANE: Enacting / Proposed Law Action Panel */}
          <div className="md:col-span-4 vic-card rounded p-3 flex flex-col gap-2.5 border-[#C5A25C]/55">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-full vic-medallion flex items-center justify-center shrink-0">
                <Gavel className="w-5 h-5 text-[#FFE69D]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#E5C785] font-bold">
                  {isEnactingThis
                    ? `${copy.enacting} (${nation.activeEnactment?.phase}/3)`
                    : isCurrentRight
                    ? pickText(language, { en: 'Current Law', ar: 'القانون الساري', es: 'Ley actual', zh: '当前法律' })
                    : pickText(language, { en: 'Proposed Law', ar: 'تشريع مقترح', es: 'Ley propuesta', zh: '拟议法律' })}
                </div>
                <div className="font-display text-sm font-bold text-[#FFF3D1] whitespace-normal break-normal">
                  {trLaw(rightLaw.id, language, rightLaw.nameEn)}
                </div>
              </div>
            </div>

            {/* Phase Progress & Setbacks Diamonds */}
            {isEnactingThis && nation.activeEnactment && (
              <div className="space-y-1.5 bg-[#151E20] p-2 rounded border border-[#C5A25C]/30">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#E5C785] font-bold">
                    {copy.phase} {nation.activeEnactment.phase}/3
                  </span>
                  <span className="font-mono-nums text-[#FFF3D1] font-bold">
                    {nation.activeEnactment.progress}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#0D1314] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#A58139] to-[#F5DC93] transition-all"
                    style={{ width: `${nation.activeEnactment.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9.5px] text-[#B8B09C] pt-0.5">
                  <span>{pickText(language, { en: 'Setbacks:', ar: 'النكسات:', es: 'Reveses:', zh: '受挫：' })}</span>
                  <div className="flex gap-1">
                    {[1, 2, 3].map((p) => (
                      <span
                        key={p}
                        className={`w-2.5 h-2.5 rotate-45 border ${
                          p < (nation.activeEnactment?.phase ?? 1)
                            ? 'bg-emerald-500 border-emerald-200'
                            : 'bg-[#111819] border-[#C5A25C]/40'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Primary Action Button */}
            {isEnactingThis ? (
              <button
                type="button"
                onClick={onCancelEnactment}
                className="w-full min-h-[38px] rounded text-xs font-bold border border-red-400/60 bg-gradient-to-b from-[#5B1E24] to-[#3B1317] text-red-100 hover:brightness-110"
              >
                {copy.cancelEnactment}
              </button>
            ) : !isCurrentRight ? (
              <button
                type="button"
                disabled={missingTech || Boolean(nation.activeEnactment)}
                onClick={() => onEnactLaw(rightLawId)}
                className="vic-btn-gold w-full min-h-[38px] rounded text-xs font-bold disabled:opacity-40"
              >
                {missingTech
                  ? `${pickText(language, { en: 'Needs', ar: 'يتطلب', es: 'Requiere', zh: '需要' })}: ${reqTech ? trTech(reqTech.id, language, reqTech.nameEn) : ''}`
                  : nation.activeEnactment
                  ? pickText(language, { en: 'Another Law in Progress', ar: 'يوجد تشريع جارٍ بالفعل', es: 'Otra ley en trámite', zh: '另有法律正在审议' })
                  : `${copy.enactLaw} (${odds.successChance}%)`}
              </button>
            ) : null}

            {/* Stance Summary */}
            <div className="space-y-1.5 border-y border-[#C5A25C]/20 py-2 text-[10.5px]">
              <div className="flex items-center justify-between">
                <span className="text-emerald-400 font-bold">👍 {rightBreakdown.appPct}%</span>
                <span className="text-amber-300 font-bold">• {rightBreakdown.neuPct}%</span>
                <span className="text-red-400 font-bold">👎 {rightBreakdown.disPct}%</span>
              </div>
            </div>

            {/* Success / Debate / Stall Odds Strip */}
            {!isCurrentRight && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono-nums text-[10.5px]">
                  <div className="bg-emerald-950/55 border border-emerald-500/40 rounded py-1.5">
                    <div className="text-[9px] text-emerald-200">{pickText(language, { en: 'Success', ar: 'نجاح', es: 'Éxito', zh: '成功' })}</div>
                    <div className="font-bold text-emerald-400">{odds.successChance}%</div>
                  </div>
                  <div className="bg-sky-950/55 border border-sky-500/40 rounded py-1.5">
                    <div className="text-[9px] text-sky-200">{pickText(language, { en: 'Debate', ar: 'نقاش', es: 'Debate', zh: '辩论' })}</div>
                    <div className="font-bold text-sky-300">{debatePct}%</div>
                  </div>
                  <div className="bg-red-950/55 border border-red-500/40 rounded py-1.5">
                    <div className="text-[9px] text-red-200">{pickText(language, { en: 'Stall', ar: 'تعثر', es: 'Estanc.', zh: '受阻' })}</div>
                    <div className="font-bold text-red-400">{odds.stallChance}%</div>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-[#0D1314]">
                  <div className="h-full bg-emerald-500" style={{ width: `${odds.successChance}%` }} />
                  <div className="h-full bg-sky-400" style={{ width: `${debatePct}%` }} />
                  <div className="h-full bg-red-500" style={{ width: `${odds.stallChance}%` }} />
                </div>
                {isEnactingThis && nation.activeEnactment?.lastOutcome && (
                  <div className="text-[10px] text-[#E5C785] text-center font-semibold">
                    {pickText(language, { en: 'Last checkpoint:', ar: 'آخر جولة:', es: 'Último paso:', zh: '上轮结果：' })}{' '}
                    <span className="uppercase">{nation.activeEnactment.lastOutcome}</span>
                  </div>
                )}
              </div>
            )}

            {/* Predicted Effects Before Enacting */}
            <div className="bg-[#141D1F] rounded p-2.5 border border-[#C5A25C]/25 space-y-1.5 text-[10.5px] text-[#DED6C4]">
              <div className="font-bold text-[#E5C785]">
                {isCurrentRight
                  ? pickText(language, { en: 'Active Law Effects', ar: 'تأثيرات القانون الحالي', es: 'Efectos actuales', zh: '当前法律效果' })
                  : pickText(language, { en: 'Predicted Effects', ar: 'التأثيرات المتوقعة قبل الإقرار', es: 'Efectos previstos', zh: '预计颁布效果' })}
              </div>
              <p className="leading-snug text-[#CFC6B2]">
                {trLawDesc(rightLaw.id, language, rightLaw.descEn)}
              </p>
              {!isCurrentRight && (
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#C5A25C]/15 font-mono-nums text-[10px]">
                  <div className="bg-[#10181A] px-2 py-1 rounded flex justify-between gap-1">
                    <span className="text-[#9CB0B3]">{pickText(language, { en: 'Tax/wk', ar: 'الضرائب', es: 'Imp./sem', zh: '周税收' })}</span>
                    <span className={`ltr-num font-bold ${predicted.taxDeltaWeekly >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {predicted.taxDeltaWeekly >= 0 ? `+${formatMoney(predicted.taxDeltaWeekly)}` : formatMoney(predicted.taxDeltaWeekly)}
                    </span>
                  </div>
                  <div className="bg-[#10181A] px-2 py-1 rounded flex justify-between gap-1">
                    <span className="text-[#9CB0B3]">{copy.legitimacy}</span>
                    <span className={`ltr-num font-bold ${predicted.legitimacyDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {predicted.legitimacyDelta >= 0 ? `+${predicted.legitimacyDelta}` : predicted.legitimacyDelta}
                    </span>
                  </div>
                  <div className="bg-[#10181A] px-2 py-1 rounded flex justify-between gap-1">
                    <span className="text-[#9CB0B3]">{copy.authority}</span>
                    <span className={`ltr-num font-bold ${predicted.authorityDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {predicted.authorityDelta >= 0 ? `+${predicted.authorityDelta}` : predicted.authorityDelta}
                    </span>
                  </div>
                  <div className="bg-[#10181A] px-2 py-1 rounded flex justify-between gap-1">
                    <span className="text-[#9CB0B3]">{copy.bureaucracy}</span>
                    <span className={`ltr-num font-bold ${predicted.bureaucracyDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {predicted.bureaucracyDelta >= 0 ? `+${predicted.bureaucracyDelta}` : predicted.bureaucracyDelta}
                    </span>
                  </div>
                </div>
              )}
              {!isCurrentRight && predicted.igShifts.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1 text-[9.5px]">
                  {predicted.igShifts.slice(0, 4).map((s) => (
                    <span
                      key={s.igId}
                      className={`px-1.5 py-0.5 rounded font-mono-nums border ${
                        s.delta > 0
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                          : 'bg-red-950/60 border-red-500/40 text-red-300'
                      }`}
                    >
                      {IG_SHORT_ICON[s.igId]} {copy.igNames[s.igId]} <span className="ltr-num">{s.delta > 0 ? `+${s.delta}` : s.delta}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="pt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono-nums text-[10px] border-t border-[#C5A25C]/15">
                <span>{copy.authority}: <span className="ltr-num">{rightLaw.authorityMod >= 0 ? `+${rightLaw.authorityMod}` : rightLaw.authorityMod}</span></span>
                <span className="text-emerald-300">{pickText(language, { en: 'Tax', ar: 'ضرائب', es: 'Imp.', zh: '税率' })}: <span className="ltr-num">{Math.round(rightLaw.taxEfficiency * 100)}%</span></span>
                <span className="text-[#E5C785]">{pickText(language, { en: 'Inv.', ar: 'استثمار', es: 'Inv.', zh: '投资' })}: <span className="ltr-num">{Math.round(rightLaw.investmentPoolRatio * 100)}%</span></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Classic Victoria 3 Politics Sub-Navigation Tabs (5 scrollable tabs — zero truncation) */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar border-b border-[#C5A25C]/35 text-[11px] font-bold">
        {(
          [
            { id: 'overview', ar: 'نظرة عامة', en: 'Overview', es: 'Resumen', zh: '总览' },
            { id: 'government', ar: 'الحكومة', en: 'Government', es: 'Gobierno', zh: '政府' },
            { id: 'laws', ar: 'القوانين', en: 'Laws', es: 'Leyes', zh: '法律' },
            { id: 'institutions', ar: 'المؤسسات', en: 'Institutions', es: 'Instituciones', zh: '机构' },
            { id: 'decrees', ar: 'المراسيم', en: 'Decrees', es: 'Decretos', zh: '法令' },
          ] as Array<{ id: InnerTab; ar: string; en: string; es: string; zh: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              soundFX.playTab();
              setInnerTab(tab.id);
              setFocusedCat(null);
            }}
            className={`min-h-[38px] py-2 px-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              innerTab === tab.id
                ? 'border-[#E5C785] text-[#F5DC93] bg-[#243438]/80'
                : 'border-transparent text-[#B8B09C] hover:text-white'
            }`}
          >
            {pickText(language, tab)}
          </button>
        ))}
      </div>

      {/* Active Enactment Top Ribbon if running */}
      {nation.activeEnactment && activeLawDef && (
        <button
          type="button"
          onClick={() => {
            setInnerTab('laws');
            setFocusedCat(activeLawDef.category);
          }}
          className="w-full text-start bg-gradient-to-r from-[#451925] to-[#261016] p-3 rounded-md border border-[#E5C785]/70 space-y-1.5 shadow hover:brightness-110 transition-all"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#FFE69D] font-bold">
              {copy.enacting}: {trLaw(activeLawDef.id, language, activeLawDef.nameEn)} ({copy.phase}{' '}
              {nation.activeEnactment.phase}/3)
            </span>
            <span className="font-mono-nums text-emerald-300 font-bold">
              {nation.activeEnactment.successChance}% ✓
            </span>
          </div>
          <div className="w-full h-2 bg-[#111819] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#A58139] to-[#F5DC93]"
              style={{ width: `${nation.activeEnactment.progress}%` }}
            />
          </div>
        </button>
      )}

      {/* IMAGE 4: 3-Column Victoria 3 Laws Matrix (Power Structure | Economy | Human Rights) */}
      {innerTab === 'laws' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {LAW_COLUMNS.map((col) => (
            <div key={col.titleEn} className="space-y-2">
              <div className="px-2.5 py-1.5 text-center font-display text-xs font-bold text-[#F5DC93] bg-gradient-to-b from-[#2A3B40] to-[#1D2A2E] border-b-2 border-[#C5A25C]/55 rounded-t">
                {pickText(language, { en: col.titleEn, ar: col.titleAr, es: col.titleEs, zh: col.titleZh })}
              </div>
              <div className="space-y-2">
                {col.cats.map((cat) => {
                  const Icon = CAT_ICONS[cat];
                  const activeLaw = LAWS[nation.laws[cat]];
                  const enactingCat = nation.activeEnactment && LAWS[nation.activeEnactment.lawId].category === cat;
                  const altCount = (Object.values(LAWS) as (typeof LAWS)[LawId][]).filter(
                    (l) => l.category === cat && l.id !== activeLaw.id
                  ).length;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        soundFX.playTab();
                        setFocusedCat(cat);
                        setPreviewLawId(null);
                      }}
                      className={`w-full text-start p-3 rounded border flex items-center justify-between gap-2.5 transition-all hover:scale-[1.01] ${
                        enactingCat
                          ? 'bg-gradient-to-r from-[#453118] to-[#262018] border-[#F0CD72]'
                          : 'bg-gradient-to-r from-[#213034] to-[#182326] border-[#C5A25C]/30 hover:border-[#E5C785]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full vic-medallion flex items-center justify-center shrink-0">
                          <Icon className="w-4.5 h-4.5 text-[#F5DC93]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#9FB0B3] whitespace-normal break-normal">
                            {trLawCategory(cat, language, copy.lawCategories[cat])}
                          </div>
                          <div className="font-display text-sm font-bold text-[#F7F1E2] whitespace-normal break-normal">
                            {trLaw(activeLaw.id, language, activeLaw.nameEn)}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-center shrink-0 min-w-[68px] px-2 py-1 rounded bg-[#121A1C] border border-[#C5A25C]/25 whitespace-nowrap">
                        <span className="font-mono-nums text-xs font-bold text-[#F5DC93]">{altCount}</span>
                        <span className="text-[9px] text-[#9FB0B3] leading-tight">
                          {language === 'ar'
                            ? altCount === 1
                              ? 'بديل'
                              : 'بدائل'
                            : language === 'es'
                            ? altCount === 1
                              ? 'alternativa'
                              : 'alternativas'
                            : language === 'zh'
                            ? '项备选'
                            : altCount === 1
                            ? 'alternative'
                            : 'alternatives'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Overview Tab */}
      {innerTab === 'overview' && (
        <div className="space-y-3">
          <div className="vic-card p-4 rounded-md border-[#C5A25C]/45 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#C5BDA8]">{copy.legitimacy}</div>
                <div className="flex items-baseline gap-2.5">
                  <div className={`text-3xl font-display font-bold font-mono-nums ${legInfo.colorClass}`}>
                    {nation.legitimacy}
                  </div>
                  <span className={`text-xs font-bold ${legInfo.colorClass}`}>{legLabel}</span>
                </div>
                <div className="text-[10.5px] text-[#B8B09C] mt-0.5 font-mono-nums">
                  {pickText(language, { en: 'Law Speed', ar: 'سرعة التشريع', es: 'Vel. leyes', zh: '立法速度' })}:{' '}
                  <strong className={legInfo.speedMult >= 1 ? 'text-emerald-400' : 'text-red-400'}>
                    {Math.round(legInfo.speedMult * 100)}%
                  </strong>
                  {' • '}
                  {legInfo.loyalistDrift > 0
                    ? pickText(language, { en: '+Loyalists/wk', ar: '+موالون/أسبوع', es: '+Leales/sem', zh: '+效忠者/周' })
                    : legInfo.radicalDrift > 0
                    ? pickText(language, { en: '+Radicals/wk', ar: '+متشددون/أسبوع', es: '+Radicales/sem', zh: '+激进派/周' })
                    : pickText(language, { en: 'Stable drift', ar: 'استقرار', es: 'Estable', zh: '稳定' })}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono-nums">
                <div className="text-center px-3 py-1.5 rounded bg-[#141E20] border border-[#C5A25C]/30">
                  <div className="text-[10px] text-[#B8B09C]">{copy.authority}</div>
                  <div className={`font-bold ltr-num ${nation.authority >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {nation.authority >= 0 ? `+${nation.authority}` : nation.authority}
                  </div>
                </div>
                <div className="text-center px-3 py-1.5 rounded bg-[#141E20] border border-[#C5A25C]/30">
                  <div className="text-[10px] text-[#B8B09C]">{copy.bureaucracy}</div>
                  <div className={`font-bold ltr-num ${nation.bureaucracy >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {nation.bureaucracy >= 0 ? `+${nation.bureaucracy}` : nation.bureaucracy}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#C5A25C]/15 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 font-bold text-[#E5C785]">
                  <Flame className={`w-3.5 h-3.5 ${revoltProgress >= 50 ? 'text-red-400' : 'text-amber-400'}`} />
                  {pickText(language, { en: 'Revolution & Turmoil Risk', ar: 'خطر الثورة والاضطرابات', es: 'Riesgo de Revolución', zh: '革命与动荡风险' })}
                </span>
                <span className={`font-mono-nums font-bold ${revoltProgress >= 50 ? 'text-red-400' : 'text-[#CFC6B2]'}`}>
                  {revoltProgress}% ({radicalRatioPct}% {pickText(language, { en: 'Radicals', ar: 'متشددون', es: 'Radicales', zh: '激进派' })})
                </span>
              </div>
              <div className="w-full h-2 bg-[#111819] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    revoltProgress >= 65 ? 'bg-red-500' : revoltProgress >= 35 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, revoltProgress)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10.5px] font-mono-nums pt-0.5">
                <span className="text-red-300">{pickText(language, { en: 'Radicals', ar: 'متشددون', es: 'Radicales', zh: '激进派' })}: {(nation.radicals / 1000).toFixed(0)}K</span>
                <span className="text-emerald-300">{pickText(language, { en: 'Loyalists', ar: 'موالون', es: 'Leales', zh: '效忠派' })}: {(nation.loyalists / 1000).toFixed(0)}K</span>
              </div>
            </div>
          </div>

          {/* Political Movements */}
          <div className="vic-card p-3 rounded-md border-[#C5A25C]/35 space-y-2">
            <div className="text-xs font-bold text-[#F5DC93]">
              {pickText(language, { en: 'Active Political Movements', ar: 'الحركات السياسية النشطة', es: 'Movimientos Políticos', zh: '活跃政治运动' })}
            </div>
            {movements.length === 0 ? (
              <div className="text-xs text-[#9FB0B3]">
                {pickText(language, { en: 'No organized movements challenging the state.', ar: 'لا توجد حركات سياسية معارضة حالياً.', es: 'Sin movimientos activos.', zh: '当前无活跃政治运动。' })}
              </div>
            ) : (
              <div className="space-y-2">
                {movements.map((mov) => (
                  <div key={mov.id} className="bg-[#141E20] border border-[#C5A25C]/25 rounded p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F5EBD4] whitespace-normal break-normal">
                          {language === 'ar' ? mov.titleAr : mov.titleEn}
                        </div>
                        <div className="text-[10px] font-mono-nums text-[#B8B09C]">
                          {pickText(language, { en: 'Support', ar: 'الدعم', es: 'Apoyo', zh: '支持' })}: {mov.supportPct}% •{' '}
                          <span className={mov.radicalism >= 55 ? 'text-red-400 font-bold' : 'text-amber-300'}>
                            {pickText(language, { en: 'Radicalism', ar: 'التطرف', es: 'Radicalismo', zh: '激进度' })}: {mov.radicalism}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {mov.direction === 'enact' && !nation.activeEnactment && (
                          <button
                            type="button"
                            onClick={() => onEnactLaw(mov.lawId)}
                            className="vic-btn-gold px-2 py-1 rounded text-[10px] font-bold"
                          >
                            {pickText(language, { en: 'Enact', ar: 'إقرار', es: 'Promulgar', zh: '颁布' })}
                          </button>
                        )}
                        {onSuppressMovement && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.playGavel();
                              onSuppressMovement(mov.id);
                            }}
                            className="px-2 py-1 rounded text-[10px] font-bold bg-[#5B1E24] border border-red-400/50 text-red-100 hover:brightness-110"
                          >
                            {pickText(language, { en: 'Suppress', ar: 'قمع', es: 'Reprimir', zh: '镇压' })}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#0D1314] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${mov.radicalism >= 60 ? 'bg-red-500' : 'bg-amber-400'}`}
                        style={{ width: `${Math.max(5, mov.radicalism)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(['governance', 'economy', 'trade', 'taxation', 'labor', 'education'] as LawCategoryId[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setInnerTab('laws');
                  setFocusedCat(cat);
                }}
                className="p-2 rounded bg-[#162124] border border-[#C5A25C]/25 hover:border-[#E5C785] text-start"
              >
                <div className="text-[9.5px] text-[#9FB0B3]">{trLawCategory(cat, language, copy.lawCategories[cat])}</div>
                <div className="text-xs font-bold text-[#F5EBD4] whitespace-normal break-normal">
                  {trLaw(nation.laws[cat], language, LAWS[nation.laws[cat]].nameEn)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Government & Interest Groups Tab */}
      {innerTab === 'government' && (
        <div className="space-y-3">
          {/* Legitimacy Reform Banner */}
          <div className="vic-card p-3 rounded-md border-[#C5A25C]/45 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="text-[10.5px] text-[#C5BDA8]">{pickText(language, { en: 'Current Cabinet Legitimacy', ar: 'شرعية الحكومة الحالية', es: 'Legitimidad del Gabinete', zh: '当前内阁合法性' })}</div>
              <div className="flex items-baseline gap-2">
                <span className={`font-display text-xl font-bold font-mono-nums ${legInfo.colorClass}`}>{nation.legitimacy}</span>
                <span className={`font-bold ${legInfo.colorClass}`}>{legLabel}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[10.5px] font-mono-nums">
              <span className="px-2 py-1 rounded bg-[#121A1C] border border-[#C5A25C]/25 text-[#F5EBD4]">
                {pickText(language, { en: 'Gov Clout', ar: 'نفوذ الحكومة', es: 'Poder Gob.', zh: '内阁势力' })}:{' '}
                {nation.interestGroups.filter((g) => g.inGovernment).reduce((s, g) => s + g.clout, 0).toFixed(1)}%
              </span>
              <span className="px-2 py-1 rounded bg-[#121A1C] border border-[#C5A25C]/25 text-[#7FC4DA]">
                {pickText(language, { en: 'Law Speed', ar: 'سرعة التشريع', es: 'Vel. Ley', zh: '立法速度' })}: {Math.round(legInfo.speedMult * 100)}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {nation.interestGroups
              .slice()
              .sort((a, b) => Number(b.inGovernment) - Number(a.inGovernment) || b.clout - a.clout)
              .map((ig) => {
                const ideo = IG_IDEOLOGIES[ig.id];
                const links = IG_PROFESSION_LINKS[ig.id];
                return (
                  <div
                    key={ig.id}
                    className={`p-3 rounded-md border transition-colors ${
                      ig.inGovernment
                        ? 'bg-gradient-to-b from-[#2A3B3E] to-[#1B282A] border-[#C5A25C]/65'
                        : 'vic-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[#151F21] border border-[#C5A25C]/40 flex items-center justify-center text-sm shrink-0">
                          {IG_SHORT_ICON[ig.id]}
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-xs sm:text-sm font-bold text-[#F5EBD4] whitespace-normal break-normal flex items-center gap-1">
                            <span>{copy.igNames[ig.id]}</span>
                            <InfoTooltip
                              iconOnly
                              title={copy.igNames[ig.id]}
                              text={language === 'ar' ? ideo.traitsAr : ideo.traitsEn}
                              lines={links.map((l) => ({
                                label: trProfession(l.profession, language, l.profession.charAt(0).toUpperCase() + l.profession.slice(1)),
                                value: `×${l.weight}`,
                              }))}
                            />
                          </div>
                          <div className="text-[10px] text-[#E5C785] whitespace-normal break-normal">
                            {pickText(language, ideo)}
                          </div>
                          <div className="text-[10px] text-[#C5BDA8] whitespace-normal break-normal">
                            {language === 'ar' ? ig.leaderAr : ig.leaderEn}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-nums text-xs font-bold text-[#E5C785] shrink-0 ltr-num">
                        {ig.clout}%
                      </span>
                    </div>

                    <div className="w-full h-1 bg-[#0E1416] rounded-full overflow-hidden mt-2">
                      <div
                        className={ig.inGovernment ? 'h-full bg-[#E5C785]' : 'h-full bg-[#5B7075]'}
                        style={{ width: `${Math.min(100, ig.clout * 2)}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2 pt-2 border-t border-[#C5A25C]/15 text-[11px]">
                      <span className={`font-mono-nums font-bold ${ig.approval >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {copy.approval}: <span className="ltr-num">{ig.approval > 0 ? `+${ig.approval}` : ig.approval}</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {onSetIGStance && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playWaxSeal();
                                onSetIGStance(ig.id, 'bolster');
                              }}
                              title={`${pickText(language, { en: 'Bolster', ar: 'دعم', es: 'Impulsar', zh: '扶植' })} (-${IG_STANCE_AUTHORITY_COST})`}
                              className={`w-7 h-7 rounded flex items-center justify-center border ${
                                ig.stance === 'bolster'
                                  ? 'bg-emerald-700 border-emerald-300 text-white'
                                  : 'bg-[#172224] border-[#C5A25C]/25 text-emerald-300'
                              }`}
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.playGavel();
                                onSetIGStance(ig.id, 'suppress');
                              }}
                              title={`${pickText(language, { en: 'Suppress', ar: 'قمع', es: 'Reprimir', zh: '压制' })} (-${IG_STANCE_AUTHORITY_COST})`}
                              className={`w-7 h-7 rounded flex items-center justify-center border ${
                                ig.stance === 'suppress'
                                  ? 'bg-[#7A232D] border-red-300 text-white'
                                  : 'bg-[#172224] border-[#C5A25C]/25 text-red-300'
                              }`}
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleIGGov(ig.id)}
                          className={`min-h-[28px] px-2 py-1 rounded text-[10px] font-bold ${
                            ig.inGovernment
                              ? 'vic-btn-gold'
                              : 'bg-[#172224] border border-[#C5A25C]/30 text-[#EAE4D6]'
                          }`}
                        >
                          {ig.inGovernment ? copy.inGovernment : copy.inOpposition}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Institutions Tab */}
      {innerTab === 'institutions' && onAdjustInstitution && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {INSTITUTION_DEFS.map((def) => {
            const lv = institutions[def.id] || 1;
            return (
              <div key={def.id} className="vic-card p-3 rounded-md flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{def.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EBD4] whitespace-normal break-normal">
                      {trInstitution(def.id, language, 'name', def.nameEn)}
                    </div>
                    <div className="text-[10px] text-[#C5BDA8] whitespace-normal break-normal">
                      {trInstitution(def.id, language, 'effect', def.effectPerLevelEn)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={lv <= 1}
                    onClick={() => {
                      soundFX.playClick();
                      onAdjustInstitution(def.id, -1);
                    }}
                    className="w-7 h-7 rounded bg-[#1A2426] border border-[#C5A25C]/40 text-[#F5EBD4] font-bold disabled:opacity-35"
                  >
                    −
                  </button>
                  <div className="w-12 text-center">
                    <div className="text-xs font-mono-nums font-bold text-[#F5DC93]">Lv.{lv}</div>
                    <div className="flex justify-center gap-0.5 mt-0.5">
                      {[1, 2, 3, 4, 5].map((p) => (
                        <span
                          key={p}
                          className={`w-1.5 h-1 rounded-full ${p <= lv ? 'bg-[#E5C785]' : 'bg-[#2C3638]'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={lv >= 5}
                    onClick={() => {
                      soundFX.playQuill();
                      onAdjustInstitution(def.id, 1);
                    }}
                    className="w-7 h-7 rounded vic-btn-gold font-bold disabled:opacity-35"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* State Decrees Tab */}
      {innerTab === 'decrees' && (
        <div className="space-y-3">
          <div className="vic-card p-3 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#C5BDA8] shrink-0">
                {pickText(language, { en: 'State:', ar: 'الولاية:', es: 'Estado:', zh: '州：' })}
              </span>
              <select
                value={activeDecreeState?.id || ''}
                onChange={(e) => setSelectedDecreeStateId(e.target.value)}
                className="bg-[#131C1E] border border-[#C5A25C]/35 rounded px-2.5 py-1.5 text-xs text-[#F2EBDC] focus:border-[#E5C785] focus:outline-none"
              >
                {ownedStates.map((st) => (
                  <option key={st.id} value={st.id}>
                    {trState(st.id, language, st.nameEn)} ({(st.decrees || []).length})
                  </option>
                ))}
              </select>
            </div>
            <div className="font-mono-nums text-[#E5C785]">
              {copy.authority}:{' '}
              <strong className={`ltr-num ${nation.authority >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {nation.authority >= 0 ? `+${nation.authority}` : nation.authority}
              </strong>
            </div>
          </div>

          {activeDecreeState && onToggleDecree && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DECREE_DEFS.map((dec) => {
                const isActive = (activeDecreeState.decrees || []).includes(dec.id);
                return (
                  <div
                    key={dec.id}
                    className={`p-3 rounded-md border flex items-center justify-between gap-2.5 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#2D4044] to-[#1C2A2D] border-[#E5C785]'
                        : 'vic-card border-[#C5A25C]/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F5EBD4] flex items-center gap-1.5">
                        <span>{dec.icon}</span>
                        <span className="whitespace-normal break-normal">{trDecree(dec.id, language, 'name', dec.nameEn)}</span>
                      </div>
                      <div className="text-[10.5px] text-[#C5BDA8] mt-0.5 leading-snug">
                        {trDecree(dec.id, language, 'effect', dec.effectEn)}
                      </div>
                      <div className="text-[10px] font-mono-nums text-amber-300 mt-0.5">
                        {pickText(language, { en: 'Cost:', ar: 'التكلفة:', es: 'Costo:', zh: '消耗：' })} <span className="ltr-num">{dec.authorityCost}</span> {copy.authority}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playWaxSeal();
                        onToggleDecree(activeDecreeState.id, dec.id);
                      }}
                      className={`shrink-0 px-2.5 py-1.5 rounded text-[10.5px] font-bold ${
                        isActive ? 'bg-[#5B1E24] border border-red-400/50 text-red-100' : 'vic-btn-gold'
                      }`}
                    >
                      {isActive
                        ? pickText(language, { en: 'Revoke', ar: 'إلغاء', es: 'Revocar', zh: '废除' })
                        : pickText(language, { en: 'Issue', ar: 'إصدار', es: 'Emitir', zh: '颁布' })}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
