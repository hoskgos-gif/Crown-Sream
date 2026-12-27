import React, { useState } from 'react';
import { Swords, Shield, Handshake, Flag, Scale, Crown, Crosshair, ScrollText } from 'lucide-react';
import { pickText, t } from '../data/i18n';
import { trNation, trState } from '../data/translations';
import { getDifficultyProfile } from '../data/victoriaSystems';
import { computeFleetStrength, computePeaceAcceptance, formatNumber, formatTruceRemaining } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';
import { PowerBlocSubPanel } from './VictoriaDiplomacyModals';
import { DiplomaticPlay, FrontOrder, Language, NationData, StateData } from '../types/game';
import { soundFX } from '../utils/audio';

interface DiplomacyMilitaryPanelProps {
  language: Language;
  playerNation: NationData;
  allNations: Record<string, NationData>;
  states: Record<string, StateData>;
  diplomaticPlays: DiplomaticPlay[];
  currentWeek?: number;
  onImproveRelations: (targetId: string) => void;
  onDamageRelations: (targetId: string) => void;
  onSignPact: (targetId: string, pact: 'trade_agreement' | 'defensive_pact') => void;
  onLaunchPlay: (targetId: string, wargoal: 'conquer_state' | 'open_market' | 'humiliate', stateId?: string) => void;
  onMobilizePlay: (playId: string) => void;
  onOpenBattle?: (playId: string) => void;
  onEscalateWar?: (playId: string) => void;
  onSetFrontOrder?: (playId: string, order: FrontOrder) => void;
  onSwayPlay?: (playId: string) => void;
  onBackDown?: (playId: string) => void;
  onProposePeace?: (playId: string, mode?: 'white' | 'enforce') => void;
  onCapitulate?: (playId: string) => void;
  onOpenTreatyDraft?: (targetId: string) => void;
  onInspectCountry?: (targetId: string) => void;
  onOpenStrategicObjectives?: () => void;
  activeObjectiveStateId?: string | null;
  onSetRivalry?: (targetId: string) => void;
  onToggleEmbargo?: (targetId: string) => void;
  onDeclareIndependence?: () => void;
  onAddSecondaryDemand?: (playId: string, wargoal: 'conquer_state' | 'open_market' | 'humiliate', stateId?: string) => void;
  onSupportPlaySide?: (playId: string, side: 'initiator' | 'target', supporterId: string) => void;
}

export const DiplomacyMilitaryPanel: React.FC<DiplomacyMilitaryPanelProps> = ({
  language,
  playerNation,
  allNations,
  states,
  diplomaticPlays,
  currentWeek = 0,
  onImproveRelations,
  onDamageRelations,
  onSignPact,
  onLaunchPlay,
  onMobilizePlay,
  onOpenBattle,
  onEscalateWar,
  onSetFrontOrder,
  onSwayPlay,
  onBackDown,
  onProposePeace,
  onCapitulate,
  onOpenTreatyDraft,
  onInspectCountry,
  onOpenStrategicObjectives,
  activeObjectiveStateId,
  onSetRivalry,
  onToggleEmbargo,
  onDeclareIndependence,
  onAddSecondaryDemand,
  onSupportPlaySide,
}) => {
  const copy = t(language);
  const [subTab, setSubTab] = useState<'plays' | 'powers' | 'bloc'>('plays');
  const rankedNations = Object.values(allNations).sort((a, b) => b.prestige - a.prestige);
  const objState = activeObjectiveStateId ? states[activeObjectiveStateId] : null;

  return (
    <div className="space-y-4">
      {/* Victoria 3 Diplomacy Sub-Navigation Tabs */}
      <div className="grid grid-cols-3 bg-[#141D20] border-b border-[#C5A25C]/35 rounded-t text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab('plays')}
          className={`py-2 border-b-2 transition-colors ${subTab === 'plays' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]' : 'border-transparent text-[#9FA9A9] hover:text-white'}`}
        >
          {pickText(language, {
            en: `Plays (${diplomaticPlays.length})`,
            ar: `الأزمات (${diplomaticPlays.length})`,
            es: `Crisis (${diplomaticPlays.length})`,
            zh: `外交博弈 (${diplomaticPlays.length})`,
          })}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('powers')}
          className={`py-2 border-b-2 transition-colors ${subTab === 'powers' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]' : 'border-transparent text-[#9FA9A9] hover:text-white'}`}
        >
          {pickText(language, { en: 'Great Powers', ar: 'القوى الكبرى', es: 'Grandes Potencias', zh: '列强' })}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bloc')}
          className={`py-2 border-b-2 transition-colors ${subTab === 'bloc' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]' : 'border-transparent text-[#9FA9A9] hover:text-white'}`}
        >
          {pickText(language, { en: 'Power Bloc', ar: 'كتلة القوة', es: 'Bloque de Poder', zh: '强权集团' })}
        </button>
      </div>

      {/* Military Readiness Summary + Strategic Objective Button */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="vic-card p-2.5 rounded-md">
          <div className="text-[#B8B09C] text-[10.5px]">{copy.army}</div>
          <div className="text-base sm:text-lg font-bold font-mono-nums text-[#F3EDE0] mt-1">
            {playerNation.armyPower}
          </div>
        </div>
        <div className="vic-card p-3 rounded-md">
          <div className="text-[#B8B09C] text-[11px]">{pickText(language, { en: 'Battalions', ar: 'الكتائب', es: 'Batallones', zh: '步兵营' })}</div>
          <div className="text-base sm:text-lg font-bold font-mono-nums text-[#E5C785] mt-1 ltr-num">
            {playerNation.battalions}
          </div>
        </div>
        <div className="vic-card p-3 rounded-md">
          <div className="text-[#B8B09C] text-[11px]">{copy.infamy}</div>
          <div className="text-base sm:text-lg font-bold font-mono-nums text-amber-400 mt-1 ltr-num">
            {playerNation.infamy}
          </div>
        </div>
      </div>

      {onOpenStrategicObjectives && (
        <button
          type="button"
          onClick={onOpenStrategicObjectives}
          className="w-full py-2 px-3 rounded border border-[#6E9BB3]/55 bg-gradient-to-r from-[#1A2932] to-[#243944] hover:border-[#E5C785] text-[11px] font-bold text-[#F5DC93] flex items-center justify-between gap-2 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-[#E5C785]" />
            {pickText(language, {
              en: 'Designate Strategic Objectives',
              ar: 'تحديد الهدف الاستراتيجي للجيش',
              es: 'Objetivos Estratégicos',
              zh: '设定战略目标',
            })}
          </span>
          <span className="text-[10px] text-sky-300 whitespace-normal text-end">
            {objState
              ? trState(objState.id, language, objState.nameEn)
              : pickText(language, { en: 'None', ar: 'غير محدد', es: 'Ninguno', zh: '未设定' })}
          </span>
        </button>
      )}

      {/* Overlord & Subject Liberty Desire Card */}
      {playerNation.overlordId && allNations[playerNation.overlordId] && (
        <div className="rounded-md border border-amber-400/50 bg-gradient-to-r from-[#2B2418] to-[#1D1B17] p-3 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HistoricalFlag nationId={playerNation.overlordId} className="w-6 h-4 shrink-0" />
              <span className="font-bold text-[#FFE8A3] whitespace-normal">
                {language === 'ar'
                  ? `تابع للدولة العليا: ${allNations[playerNation.overlordId].nameAr}`
                  : `Overlord: ${allNations[playerNation.overlordId].nameEn}`}
              </span>
            </div>
            <span className="font-mono-nums font-bold text-amber-300">
              {language === 'ar' ? 'رغبة الحرية' : 'Liberty Desire'}: {Math.round(playerNation.libertyDesire ?? 0)}%
            </span>
          </div>
          <div className="w-full h-2 bg-black/45 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
              style={{ width: `${Math.max(4, Math.min(100, playerNation.libertyDesire ?? 0))}%` }}
            />
          </div>
          {onDeclareIndependence && (
            <button
              type="button"
              onClick={onDeclareIndependence}
              className="px-3 py-1.5 rounded bg-gradient-to-b from-[#9E2A25] to-[#631714] border border-[#E5C785]/60 text-[#FFF2CC] text-[11px] font-bold"
            >
              {language === 'ar' ? 'إعلان الاستقلال الكامل' : 'Declare Independence'}
            </button>
          )}
        </div>
      )}

      {/* Power Bloc Tab (Image 5) */}
      {subTab === 'bloc' && (
        <PowerBlocSubPanel
          language={language}
          playerNation={playerNation}
          allNations={allNations}
          onOpenTreatyDraft={(id) => onOpenTreatyDraft?.(id)}
        />
      )}

      {/* Active Diplomatic Plays & Wars (Image 2 layout) */}
      {subTab === 'plays' && (
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#C8A45D] flex items-center gap-1.5">
          <Swords className="w-4 h-4" />
          <span>{copy.activePlays}</span>
        </h3>
        {diplomaticPlays.length === 0 ? (
          <div className="text-xs text-[#C5BDA8] vic-card p-3.5 rounded">
            {copy.noActivePlay}
          </div>
        ) : (
          <div className="space-y-3">
            {diplomaticPlays.map((dp) => {
              const initN = allNations[dp.initiatorId];
              const targN = allNations[dp.targetId];
              const isPlayerInvolved = dp.initiatorId === playerNation.id || dp.targetId === playerNation.id;
              const isMobilized =
                (dp.initiatorId === playerNation.id && dp.mobilizedInitiator) ||
                (dp.targetId === playerNation.id && dp.mobilizedTarget);

              return (
                <div key={dp.id} className="bg-[#23191D] border border-red-500/45 rounded-md p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#F6EFE0]">
                      <HistoricalFlag nationId={dp.initiatorId} className="w-7 h-5 shrink-0" />
                      <span className="whitespace-normal break-normal">{initN ? trNation(initN.id, language, initN.nameEn) : dp.initiatorId}</span>
                      <span className="text-[#C5A25C] text-xs">vs</span>
                      <HistoricalFlag nationId={dp.targetId} className="w-7 h-5 shrink-0" />
                      <span className="whitespace-normal break-normal">{targN ? trNation(targN.id, language, targN.nameEn) : dp.targetId}</span>
                    </div>
                    <span className="text-xs font-bold text-red-400">
                      {dp.phase === 'war'
                        ? pickText(language, { en: 'ACTIVE WAR', ar: 'حرب مفتوحة', es: 'GUERRA ACTIVA', zh: '全面战争' })
                        : `${copy.escalation}: ${dp.escalation}%`}
                    </span>
                  </div>

                  {/* Sides / Supporters & Secondary Demands */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] bg-[#161114] border border-[#C5A25C]/25 rounded px-2.5 py-1.5">
                    <span className="text-[#DFC37E] whitespace-normal">
                      {language === 'ar' ? 'الهدف الأساسي:' : 'Primary Goal:'}{' '}
                      <strong>
                        {dp.wargoal === 'conquer_state'
                          ? language === 'ar' ? 'ضم إقليم' : 'Conquer State'
                          : dp.wargoal === 'open_market'
                          ? language === 'ar' ? 'فتح السوق' : 'Open Market'
                          : language === 'ar' ? 'إذلال' : 'Humiliate'}
                      </strong>
                      {(dp.secondaryDemands || []).length > 0 &&
                        ` (+${(dp.secondaryDemands || []).length} ${language === 'ar' ? 'مطلب إضافي' : 'secondary'})`}
                    </span>
                    <span className="text-sky-300 font-mono-nums">
                      {language === 'ar' ? 'الداعمون' : 'Supporters'}: {(dp.initiatorSupporters || []).length} vs {(dp.targetSupporters || []).length}
                    </span>
                  </div>

                  {dp.phase === 'war' ? (
                    <div className="space-y-2.5 text-xs">
                      {/* Dual Victoria 3 War Support Bars (+100 to -100) */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <div className="flex justify-between gap-1 font-mono-nums text-[10.5px]">
                            <span className="text-[#E5C785] whitespace-normal break-normal">{initN ? trNation(initN.id, language, initN.nameEn) : ''}</span>
                            <span className={`ltr-num font-bold shrink-0 ${dp.initiatorWarSupport >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {dp.initiatorWarSupport > 0 ? `+${Math.round(dp.initiatorWarSupport)}` : Math.round(dp.initiatorWarSupport)}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#0F141B] rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${dp.initiatorWarSupport >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.max(4, (dp.initiatorWarSupport + 100) / 2)}%` }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between gap-1 font-mono-nums text-[10.5px]">
                            <span className="text-[#E5C785] whitespace-normal break-normal">{targN ? trNation(targN.id, language, targN.nameEn) : ''}</span>
                            <span className={`ltr-num font-bold shrink-0 ${dp.targetWarSupport >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {dp.targetWarSupport > 0 ? `+${Math.round(dp.targetWarSupport)}` : Math.round(dp.targetWarSupport)}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#0F141B] rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${dp.targetWarSupport >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.max(4, (dp.targetWarSupport + 100) / 2)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Occupation & War Goal Status */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-nums bg-[#150E11] border border-[#C5A25C]/25 rounded px-2.5 py-1.5">
                        <span className="text-[#DFC37E]">
                          {copy.frontline}: {Math.round(dp.frontProgress)}%
                        </span>
                        <span className="text-sky-300">
                          {language === 'ar' ? 'المعارك:' : 'Battles:'} {dp.battlesWonInitiator || 0} - {dp.battlesWonTarget || 0}
                        </span>
                        <span
                          className={`font-bold ${
                            dp.warGoalControlledBy === 'initiator'
                              ? 'text-emerald-400'
                              : dp.warGoalControlledBy === 'target'
                              ? 'text-amber-300'
                              : 'text-[#C5BDA8]'
                          }`}
                        >
                          {language === 'ar'
                            ? dp.warGoalControlledBy === 'initiator'
                              ? 'هدف الحرب تحت السيطرة'
                              : dp.warGoalControlledBy === 'target'
                              ? 'الهدف بيد المدافع'
                              : 'هدف متنازع عليه'
                            : dp.warGoalControlledBy === 'initiator'
                            ? 'War Goal Controlled'
                            : dp.warGoalControlledBy === 'target'
                            ? 'Goal Held by Defender'
                            : 'Contested Goal'}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#0F141B] rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all"
                          style={{ width: `${50 + dp.frontProgress / 2}%` }}
                        />
                      </div>

                      {/* Naval Warfare & Blockade Bar */}
                      <div className="bg-[#111D24] border border-[#5B9BD5]/35 rounded px-2.5 py-1.5 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-nums">
                          <span className="text-sky-300 font-bold">
                            ⚓ {language === 'ar' ? 'الأسطول البحري:' : 'Naval Control:'}{' '}
                            {initN ? computeFleetStrength(initN) : 0} vs {targN ? computeFleetStrength(targN) : 0}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                              dp.navalBlockadeActive === 'initiator'
                                ? 'bg-sky-950/70 border-sky-400/50 text-sky-200'
                                : dp.navalBlockadeActive === 'target'
                                ? 'bg-red-950/70 border-red-400/50 text-red-200'
                                : 'bg-[#182328] border-white/15 text-[#B8C4C6]'
                            }`}
                          >
                            {dp.navalBlockadeActive === 'initiator'
                              ? language === 'ar' ? `حصار بحري على ${targN?.nameAr}` : `Blockading ${targN?.nameEn}`
                              : dp.navalBlockadeActive === 'target'
                              ? language === 'ar' ? `حصار بحري على ${initN?.nameAr}` : `Blockading ${initN?.nameEn}`
                              : language === 'ar' ? 'معارك بحرية متنازع عليها' : 'Contested Waters'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#0A1115] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all"
                            style={{ width: `${Math.max(4, Math.min(96, 50 + (dp.navalControl ?? 0) / 2))}%` }}
                          />
                        </div>
                      </div>

                      {/* Peace Acceptance Readout */}
                      {isPlayerInvolved && (() => {
                        const accEnforce = computePeaceAcceptance(dp, playerNation.id, allNations, 'enforce');
                        const accWhite = computePeaceAcceptance(dp, playerNation.id, allNations, 'white');
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#CFC6B2]">
                            <span className="inline-flex items-center gap-1">
                              <Scale className="w-3.5 h-3.5 text-[#E5C785]" />
                              {language === 'ar' ? 'قبول السلام:' : 'Peace Odds:'}
                            </span>
                            <div className="flex items-center gap-2 font-mono-nums font-bold">
                              <span className={accWhite >= 50 ? 'text-emerald-400' : 'text-amber-300'}>
                                {language === 'ar' ? 'أبيض' : 'White'}: {accWhite}%
                              </span>
                              <span className={accEnforce >= 55 ? 'text-emerald-400' : accEnforce >= 35 ? 'text-amber-300' : 'text-red-400'}>
                                {language === 'ar' ? 'هدف الحرب' : 'Goal'}: {accEnforce}%
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="w-full h-2 bg-[#0F141B] rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-600 to-red-500 transition-all" style={{ width: `${dp.escalation}%` }} />
                      </div>
                      <div className="text-[10.5px] text-[#C5BDA8] flex justify-between">
                        <span>{language === 'ar' ? 'مرحلة المناورة الدبلوماسية' : 'Diplomatic Maneuvering'}</span>
                        <span className="font-mono-nums text-[#E5C785]">{dp.escalation}/100</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {isPlayerInvolved && !isMobilized && (
                      <button
                        type="button"
                        onClick={() => onMobilizePlay(dp.id)}
                        className="min-h-[34px] px-3 py-1.5 rounded bg-red-700 hover:bg-red-600 text-white border border-[#E5C785]/45 text-xs font-bold transition-colors"
                      >
                        {copy.mobilize}
                      </button>
                    )}
                    {isPlayerInvolved && onSwayPlay && !(dp.initiatorId === playerNation.id ? dp.swayedInitiator : dp.swayedTarget) && (
                      <button
                        type="button"
                        onClick={() => onSwayPlay(dp.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#273947] hover:bg-[#32495A] border border-sky-400/50 text-sky-200 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'استمالة دعم (-£20K)' : 'Sway Backer (-£20K)'}</span>
                      </button>
                    )}
                    {isPlayerInvolved && onAddSecondaryDemand && (
                      <button
                        type="button"
                        onClick={() => onAddSecondaryDemand(dp.id, 'humiliate')}
                        className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#362819] hover:bg-[#493622] border border-amber-400/45 text-amber-200 text-[11px] font-bold"
                      >
                        {language === 'ar' ? '+ مطلب إذلال' : '+ Add Demand'}
                      </button>
                    )}
                    {!isPlayerInvolved && onSupportPlaySide && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSupportPlaySide(dp.id, 'initiator', playerNation.id)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#1D352B] border border-emerald-400/45 text-emerald-200 text-[11px] font-bold"
                        >
                          {language === 'ar' ? `دعم ${initN?.nameAr}` : `Back ${initN?.nameEn}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSupportPlaySide(dp.id, 'target', playerNation.id)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#273947] border border-sky-400/45 text-sky-200 text-[11px] font-bold"
                        >
                          {language === 'ar' ? `دعم ${targN?.nameAr}` : `Back ${targN?.nameEn}`}
                        </button>
                      </>
                    )}
                    {dp.phase !== 'war' && isPlayerInvolved && onEscalateWar && (
                      <button
                        type="button"
                        onClick={() => onEscalateWar(dp.id)}
                        className="min-h-[34px] px-3 py-1.5 rounded bg-gradient-to-b from-[#9E2A25] to-[#631714] border border-[#E5C785]/70 text-[#FFF2CC] text-xs font-bold"
                      >
                        ⚔ {language === 'ar' ? 'إعلان الحرب الآن!' : 'Start War Now'}
                      </button>
                    )}
                    {dp.phase !== 'war' && isPlayerInvolved && onBackDown && (
                      <button
                        type="button"
                        onClick={() => onBackDown(dp.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#2E2A22] hover:bg-[#3E392E] border border-[#C5A25C]/40 text-[#DFC37E] text-[11px] font-bold"
                      >
                        {language === 'ar' ? 'تراجع دبلوماسي' : 'Back Down'}
                      </button>
                    )}
                    {dp.phase === 'war' && onOpenBattle && (
                      <button
                        type="button"
                        onClick={() => onOpenBattle(dp.id)}
                        className="vic-btn-gold min-h-[34px] px-3.5 py-1.5 rounded text-xs font-bold flex items-center gap-1"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'فتح شاشة المعركة' : 'Open Battle View'}</span>
                      </button>
                    )}
                    {dp.phase === 'war' && isPlayerInvolved && onSetFrontOrder && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSetFrontOrder(dp.id, 'advance')}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#1B3142] border border-[#5B9BD5]/50 text-[#C8E4FA] text-[11px] font-bold"
                        >
                          {language === 'ar' ? 'هجوم' : 'Advance'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetFrontOrder(dp.id, 'defend')}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#1E332B] border border-emerald-500/45 text-emerald-200 text-[11px] font-bold"
                        >
                          {language === 'ar' ? 'دفاع' : 'Defend'}
                        </button>
                      </>
                    )}
                    {dp.phase === 'war' && isPlayerInvolved && onProposePeace && (
                      <>
                        <button
                          type="button"
                          onClick={() => onProposePeace(dp.id, 'white')}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#1E3138] hover:bg-[#29434D] border border-sky-400/50 text-sky-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Handshake className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'سلام أبيض (3س)' : 'White Peace (3y)'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onProposePeace(dp.id, 'enforce')}
                          className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#233834] hover:bg-[#2F4A45] border border-emerald-400/50 text-emerald-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Handshake className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'فرض الهدف (5س)' : 'Enforce Goal (5y)'}</span>
                        </button>
                      </>
                    )}
                    {dp.phase === 'war' && isPlayerInvolved && onCapitulate && (
                      <button
                        type="button"
                        onClick={() => onCapitulate(dp.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded bg-[#381B1E] hover:bg-[#4B2327] border border-red-400/45 text-red-200 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Flag className="w-3 h-3" />
                        <span>{language === 'ar' ? 'استسلام' : 'Capitulate'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* World Powers Table (clicking opens Image 4 Foreign Country Sheet) */}
      {subTab === 'powers' && (
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#C8A45D]">{copy.greatPowers}</h3>
        <div className="space-y-2.5">
          {rankedNations.map((n, index) => {
            const isSelf = n.id === playerNation.id;
            const rel = playerNation.relations[n.id];
            const firstForeignState = Object.values(states).find((s) => s.ownerId === n.id);
            const diff = getDifficultyProfile(n.id);
            const hasTruce = rel && rel.truceUntilWeek > currentWeek;
            const truceLabel = hasTruce ? formatTruceRemaining(rel.truceUntilWeek - currentWeek, language) : '';

            return (
              <div
                key={n.id}
                className={`p-3.5 rounded-md border ${
                  isSelf
                    ? 'bg-gradient-to-b from-[#293B3E] to-[#1D2A2D] border-[#C5A25C]/70'
                    : 'vic-card'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-nums text-xs font-bold text-[#E5C785] shrink-0">#{index + 1}</span>
                    <div className="relative shrink-0">
                      <RulerPortrait
                        nationId={n.id}
                        className="w-9 h-9 border border-[#C5A25C]/80"
                      />
                      <HistoricalFlag
                        nationId={n.id}
                        title={trNation(n.id, language, n.nameEn)}
                        className="w-4 h-2.5 absolute -bottom-0.5 -end-1 border border-[#E5C785]/80"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-[#F3EDE0] whitespace-normal break-normal">
                          {trNation(n.id, language, n.nameEn)}
                        </span>
                        <span className={`text-[9.5px] px-1.5 py-0.5 rounded border font-bold ${diff.badgeClass}`}>
                          {'★'.repeat(diff.stars)}
                        </span>
                        {hasTruce && (
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded border border-sky-400/45 bg-sky-950/60 text-sky-200 font-bold">
                            {pickText(language, {
                              en: `Truce: ${truceLabel}`,
                              ar: `هدنة: ${truceLabel}`,
                              es: `Tregua: ${truceLabel}`,
                              zh: `停战：${truceLabel}`,
                            })}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#C5BDA8] font-mono-nums">
                        {copy.gdp}: <span className="ltr-num">£{formatNumber(n.gdp, true)}</span> · {copy.army}: <span className="ltr-num">{n.armyPower}</span> · {copy.prestige}: <span className="ltr-num">{n.prestige}</span>
                      </div>
                    </div>
                  </div>

                  {!isSelf && rel && (
                    <div className="text-xs font-mono-nums font-bold">
                      <span className={rel.score >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {copy.relations}: <span className="ltr-num">{rel.score > 0 ? `+${rel.score}` : rel.score}</span>
                      </span>
                    </div>
                  )}
                </div>

                {!isSelf && rel && (
                  <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-[#C5A25C]/15">
                    {onInspectCountry && (
                      <button
                        type="button"
                        onClick={() => onInspectCountry(n.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#21333B] hover:bg-[#2B434E] text-[#F5DC93] border border-[#E5C785]/50 flex items-center gap-1 transition-colors"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'بطاقة الدولة' : 'Diplomacy'}</span>
                      </button>
                    )}
                    {onOpenTreatyDraft && (
                      <button
                        type="button"
                        onClick={() => onOpenTreatyDraft(n.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#2A424F] hover:bg-[#365466] text-[#FFE8A3] border border-[#6E9BB3]/55 flex items-center gap-1 transition-colors"
                      >
                        <ScrollText className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'صياغة معاهدة' : 'Draft Treaty'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onImproveRelations(n.id)}
                      className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#1E3335] hover:bg-[#2A4649] text-emerald-300 border border-[#C5A25C]/30 transition-colors"
                    >
                      {copy.improveRelations}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDamageRelations(n.id)}
                      className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#2B261E] hover:bg-[#3B3328] text-amber-300 border border-[#C5A25C]/30 transition-colors"
                    >
                      {copy.damageRelations}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSignPact(n.id, 'trade_agreement')}
                      disabled={rel.score < 15 || rel.pact === 'trade_agreement'}
                      className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#1B2C38] hover:bg-[#253D4D] disabled:opacity-40 text-sky-300 border border-[#C5A25C]/30 flex items-center gap-1 transition-colors"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      {copy.tradeAgreement}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSignPact(n.id, 'defensive_pact')}
                      disabled={rel.score < 35 || rel.pact === 'defensive_pact'}
                      className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#25263B] hover:bg-[#323450] disabled:opacity-40 text-indigo-300 border border-[#C5A25C]/30 flex items-center gap-1 transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      {copy.defensivePact}
                    </button>
                    {firstForeignState && (
                      <button
                        type="button"
                        onClick={() => onLaunchPlay(n.id, 'conquer_state', firstForeignState.id)}
                        className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#7F2323] hover:bg-[#9B2C2C] text-white border border-[#C5A25C]/45 transition-colors"
                      >
                        {copy.wargoalConquer}
                      </button>
                    )}
                    {onSetRivalry && (
                      <button
                        type="button"
                        onClick={() => onSetRivalry(n.id)}
                        className={`min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold border transition-colors ${
                          rel.pact === 'rivalry'
                            ? 'bg-red-900/75 border-red-400/60 text-red-100'
                            : 'bg-[#2C1F22] hover:bg-[#3D2B2F] border-red-400/35 text-red-200'
                        }`}
                      >
                        {rel.pact === 'rivalry'
                          ? language === 'ar' ? 'إنهاء الخصومة' : 'End Rivalry'
                          : language === 'ar' ? 'إعلان خصومة' : 'Rivalry'}
                      </button>
                    )}
                    {onToggleEmbargo && (
                      <button
                        type="button"
                        onClick={() => onToggleEmbargo(n.id)}
                        className={`min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold border transition-colors ${
                          rel.embargo
                            ? 'bg-amber-900/75 border-amber-400/60 text-amber-100'
                            : 'bg-[#24211D] hover:bg-[#332E28] border-amber-400/35 text-amber-200'
                        }`}
                      >
                        {rel.embargo
                          ? language === 'ar' ? 'رفع الحظر' : 'Lift Embargo'
                          : language === 'ar' ? 'حظر تجاري' : 'Embargo'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onLaunchPlay(n.id, 'open_market')}
                      className="min-h-[34px] px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#5C3A1E] hover:bg-[#7A4D28] text-amber-100 border border-[#C5A25C]/45 transition-colors"
                    >
                      {copy.wargoalOpenMarket}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
};
