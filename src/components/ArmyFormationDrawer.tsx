import React, { useState } from 'react';
import { Anchor, Crosshair, Plus, Shield, Swords, Users, X } from 'lucide-react';
import { formatMoney, formatNumber, MOBILIZATION_DEFS } from '../engine/simulation';
import { Language, NationData, StateData } from '../types/game';
import { HistoricalFlag } from './HistoricalFlag';

export interface ArmyFormationDrawerProps {
  language: Language;
  nation: NationData;
  states: StateData[];
  onClose: () => void;
  onInspectCommander?: () => void;
  onOpenObjectives?: () => void;
  onToggleMobilization?: (optionId: string) => void;
  onRecruitUnit?: (kind: 'battalion' | 'flotilla') => void;
  onRecruitCommander?: (role: 'general' | 'admiral') => void;
}

const pickLang = (lang: Language, ar: string, en: string, es?: string, zh?: string) =>
  lang === 'ar' ? ar : lang === 'es' ? es || en : lang === 'zh' ? zh || en : en;

export const ArmyFormationDrawer: React.FC<ArmyFormationDrawerProps> = ({
  language,
  nation,
  states,
  onClose,
  onInspectCommander,
  onOpenObjectives,
  onToggleMobilization,
  onRecruitUnit,
  onRecruitCommander,
}) => {
  const [tab, setTab] = useState<'info' | 'mob' | 'commanders' | 'buildings'>('info');

  const enabledMob = nation.mobilizationOptions || [];
  const totalBat = Math.max(0, nation.battalions);
  const flotillas = Math.max(0, nation.flotillas ?? 0);
  const inf = Math.round(totalBat * 0.56);
  const art = Math.round(totalBat * 0.22);
  const cav = totalBat > 0 ? Math.max(1, Math.round(totalBat * 0.14)) : 0;
  const mar = Math.max(0, totalBat - inf - art - cav);
  const offense = nation.armyOffense ?? 20;
  const defense = nation.armyDefense ?? 22;
  const supplyPct = nation.armySupplyPct ?? 100;
  const fleetPower = nation.fleetPower ?? flotillas;
  const commanders = nation.commanders || [];
  const milStates = states.filter(
    (s) => s.ownerId === nation.id && s.buildings.some((b) => b.typeId === 'barracks' || b.typeId === 'arms_factory')
  );

  return (
    <div className="vic-side-drawer fixed inset-x-2 top-[70px] max-h-[84dvh] lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:w-[420px] z-40 rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_60px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#13191B] flex flex-col">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full vic-medallion-active flex items-center justify-center text-[#F5DC93] shrink-0">
            <Swords className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93] leading-snug whitespace-normal break-normal">
              {language === 'ar' ? `الجيش والأسطول - ${nation.nameAr}` : `${nation.nameEn} Armed Forces`}
            </h3>
            <div className="text-[10.5px] text-[#C4CED0] flex flex-wrap items-center gap-1.5">
              <HistoricalFlag nationId={nation.id} className="w-4 h-2.5 inline-block shrink-0" />
              <span className="whitespace-normal break-normal">
                {pickLang(
                  language,
                  `القوة القتالية: ${nation.armyPower} · قوة الأسطول: ${fleetPower}`,
                  `Army Power: ${nation.armyPower} · Fleet Power: ${fleetPower}`,
                  `Poder Militar: ${nation.armyPower} · Flota: ${fleetPower}`,
                  `陆军战力: ${nation.armyPower} · 舰队战力: ${fleetPower}`
                )}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close army drawer"
          className="w-7 h-7 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2C3E40] flex items-center justify-center text-[#F2EBDC] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Formation Telemetry Strip */}
      <div className="px-3 py-2 bg-[#161F23] border-b border-[#C5A25C]/25 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar text-center font-mono-nums text-[10.5px] shrink-0">
        <div className="shrink-0 min-w-[52px]">
          <div className="text-[9.5px] text-[#9FA9A9] font-sans whitespace-nowrap">{pickLang(language, 'الكتائب', 'Battalions', 'Batallones', '营')}</div>
          <div className="font-bold text-[#F5DC93]">{totalBat}</div>
        </div>
        <div className="shrink-0 min-w-[52px]">
          <div className="text-[9.5px] text-[#9FA9A9] font-sans whitespace-nowrap">{pickLang(language, 'الأساطيل', 'Flotillas', 'Flotillas', '舰队')}</div>
          <div className="font-bold text-cyan-300">{flotillas}</div>
        </div>
        <div className="shrink-0 min-w-[48px]">
          <div className="text-[9.5px] text-[#9FA9A9] font-sans whitespace-nowrap">{pickLang(language, 'الهجوم', 'Offense', 'Ataque', '进攻')}</div>
          <div className="font-bold text-amber-300">{offense}</div>
        </div>
        <div className="shrink-0 min-w-[48px]">
          <div className="text-[9.5px] text-[#9FA9A9] font-sans whitespace-nowrap">{pickLang(language, 'الدفاع', 'Defense', 'Defensa', '防御')}</div>
          <div className="font-bold text-sky-300">{defense}</div>
        </div>
        <div className="shrink-0 min-w-[48px]">
          <div className="text-[9.5px] text-[#9FA9A9] font-sans whitespace-nowrap">{pickLang(language, 'الإمداد', 'Supply', 'Suministro', '补给')}</div>
          <div className={`font-bold ${supplyPct >= 85 ? 'text-emerald-400' : supplyPct >= 65 ? 'text-amber-300' : 'text-red-400'}`}>
            {supplyPct}%
          </div>
        </div>
      </div>

      {/* Quick Actions Row */}
      <div className="px-3 py-2 bg-[#1A2428] border-b border-white/10 flex flex-wrap items-center gap-1.5 shrink-0">
        {onInspectCommander && (
          <button
            type="button"
            onClick={onInspectCommander}
            className="flex-1 min-w-[120px] py-1.5 px-2 rounded bg-[#24343B] hover:bg-[#314650] border border-[#C5A25C]/40 text-[10.5px] font-bold text-[#F5DC93] flex items-center justify-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLang(language, 'القائد الأعلى', 'Commander', 'Comandante', '统帅')}</span>
          </button>
        )}
        {onOpenObjectives && (
          <button
            type="button"
            onClick={onOpenObjectives}
            className="flex-1 min-w-[120px] py-1.5 px-2 rounded bg-[#2E2125] hover:bg-[#402B31] border border-[#E5C785]/45 text-[10.5px] font-bold text-[#FFE8A3] flex items-center justify-center gap-1.5"
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>{pickLang(language, 'هدف استراتيجي', 'Objective', 'Objetivo', '战略目标')}</span>
          </button>
        )}
      </div>

      {/* Scrollable Sub-Tabs (no truncation!) */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar bg-[#141D20] border-b border-[#C5A25C]/30 text-[11px] font-bold shrink-0">
        {(
          [
            { id: 'info', ar: 'الوحدات والتجنيد', en: 'Forces & Recruit', es: 'Fuerzas', zh: '兵力与招募' },
            { id: 'mob', ar: 'خيارات التعبئة', en: 'Mobilization', es: 'Movilización', zh: '动员选项' },
            { id: 'commanders', ar: `القادة (${commanders.length})`, en: `Commanders (${commanders.length})`, es: `Mandos (${commanders.length})`, zh: `将领 (${commanders.length})` },
            { id: 'buildings', ar: 'الثكنات والمصانع', en: 'Barracks', es: 'Cuarteles', zh: '兵营' },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`py-2 px-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              tab === tb.id
                ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
                : 'border-transparent text-[#9FA9A9] hover:text-white'
            }`}
          >
            {pickLang(language, tb.ar, tb.en, tb.es, tb.zh)}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {tab === 'info' && (
          <>
            {onRecruitUnit && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={nation.treasury < 18000}
                  onClick={() => onRecruitUnit('battalion')}
                  className="vic-btn-gold py-2 px-2.5 rounded text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-45"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{pickLang(language, '+4 كتائب (-£18K)', '+4 Battalions (-£18K)', '+4 Batallones (-£18K)', '+4 营 (-£18K)')}</span>
                </button>
                <button
                  type="button"
                  disabled={nation.treasury < 22000}
                  onClick={() => onRecruitUnit('flotilla')}
                  className="py-2 px-2.5 rounded text-[11px] font-bold flex items-center justify-center gap-1 bg-[#1B3A4A] hover:bg-[#234C61] border border-cyan-400/50 text-cyan-100 disabled:opacity-45"
                >
                  <Anchor className="w-3.5 h-3.5 shrink-0" />
                  <span>{pickLang(language, '+4 أساطيل (-£22K)', '+4 Flotillas (-£22K)', '+4 Flotillas (-£22K)', '+4 舰队 (-£22K)')}</span>
                </button>
              </div>
            )}

            {[
              { id: 'inf', icon: Swords, ar: 'مشاة خط أمامي', en: 'Line Infantry', count: inf, subAr: 'قوة التثبيت والاقتحام', subEn: 'Frontline Holding & Assault', cls: 'text-[#F5DC93]' },
              { id: 'art', icon: Crosshair, ar: 'المدفعية الميدانية', en: 'Field Artillery', count: art, subAr: 'قصف وتفوق هجومي', subEn: 'Bombardment & Breakthrough', cls: 'text-amber-300' },
              { id: 'cav', icon: Shield, ar: 'الفرسان والاستطلاع', en: 'Cavalry & Scouts', count: cav, subAr: 'مناورة واحتلال سريع', subEn: 'Maneuver & Pursuit', cls: 'text-sky-300' },
              { id: 'mar', icon: Anchor, ar: 'مشاة البحرية', en: 'Marines', count: mar, subAr: 'إنزال ساحلي', subEn: 'Coastal Landings', cls: 'text-teal-300' },
              { id: 'flt', icon: Anchor, ar: 'الأسطول البحري الحربي', en: 'Naval Flotillas', count: flotillas, subAr: `قوة بحرية: ${fleetPower}`, subEn: `Fleet Power: ${fleetPower}`, cls: 'text-cyan-300' },
            ].map((u) => {
              const Icon = u.icon;
              return (
                <div key={u.id} className="vic-card rounded p-3 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded bg-[#152024] border border-[#C5A25C]/45 flex items-center justify-center shrink-0">
                      <Icon className={`w-4 h-4 ${u.cls}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {language === 'ar' ? u.ar : u.en}
                      </div>
                      <div className="text-[10.5px] text-[#9FA9A9] whitespace-normal break-normal">
                        {language === 'ar' ? u.subAr : u.subEn}
                      </div>
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <div className={`font-mono-nums text-base font-bold ${u.cls}`}>{u.count}</div>
                    <div className="text-[9.5px] text-[#A8A08D]">{pickLang(language, 'جاهز', 'Ready', 'Listo', '就绪')}</div>
                  </div>
                </div>
              );
            })}

            <div className="vic-card rounded p-2.5 flex items-center justify-between text-[11px]">
              <span className="text-[#CFC6B2]">
                {pickLang(language, 'الصيانة العسكرية الأسبوعية (رواتب + تعبئة + أسطول)', 'Weekly Military Upkeep (Wages + Mobilization + Fleet)')}
              </span>
              <span className="font-mono-nums font-bold text-red-300 shrink-0 ms-2">
                {formatMoney(nation.milWagesExpense, true)}
              </span>
            </div>
          </>
        )}

        {tab === 'mob' && (
          <div className="space-y-2">
            <p className="text-[10.5px] text-[#C5BDA8]">
              {pickLang(
                language,
                'تؤثر خيارات التعبئة فوراً على التكلفة الأسبوعية والإمداد والهجوم والدفاع في المعارك.',
                'Mobilization options immediately affect weekly upkeep, supply fulfillment, offense, and defense.'
              )}
            </p>
            {MOBILIZATION_DEFS.map((opt) => {
              const on = enabledMob.includes(opt.id);
              const weeklyCost = opt.weeklyCostPerBat * Math.max(1, totalBat);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onToggleMobilization?.(opt.id)}
                  className={`w-full text-start p-2.5 rounded border transition-colors flex items-center justify-between gap-2 ${
                    on
                      ? 'bg-[#213B34] border-emerald-400/65 text-[#E8FFF2]'
                      : 'bg-[#151E22] border-[#C5A25C]/25 text-[#CFC6B2] hover:border-[#C5A25C]/65'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[12px] whitespace-normal break-normal">
                      {pickLang(language, opt.ar, opt.en, opt.es, opt.zh)}
                    </div>
                    <div className="text-[10.5px] text-emerald-300 mt-0.5 whitespace-normal">
                      {`${opt.offenseBonus >= 0 ? '+' : ''}${opt.offenseBonus} Off · ${opt.defenseBonus >= 0 ? '+' : ''}${opt.defenseBonus} Def · +${opt.supplyBonus}% Supply`}
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <div className="font-mono-nums text-[10px] text-[#DFC37E]">
                      {formatMoney(weeklyCost, true)}/{language === 'ar' ? 'أ' : 'wk'}
                    </div>
                    <div className="text-xs font-bold">{on ? '✓' : '+'}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'commanders' && (
          <div className="space-y-2">
            {onRecruitCommander && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={nation.treasury < 12000}
                  onClick={() => onRecruitCommander('general')}
                  className="vic-btn-gold py-2 px-2 rounded text-[11px] font-bold disabled:opacity-45"
                >
                  {pickLang(language, '+ جنرال (-£12K)', '+ General (-£12K)', '+ General (-£12K)', '+ 将军 (-£12K)')}
                </button>
                <button
                  type="button"
                  disabled={nation.treasury < 12000}
                  onClick={() => onRecruitCommander('admiral')}
                  className="py-2 px-2 rounded text-[11px] font-bold bg-[#1B3A4A] hover:bg-[#234C61] border border-cyan-400/50 text-cyan-100 disabled:opacity-45"
                >
                  {pickLang(language, '+ أميرال (-£12K)', '+ Admiral (-£12K)', '+ Almirante (-£12K)', '+ 海军上将 (-£12K)')}
                </button>
              </div>
            )}
            {commanders.map((cmd) => (
              <div key={cmd.id} className="vic-card p-3 rounded flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                    {language === 'ar' ? cmd.nameAr : cmd.nameEn}
                  </div>
                  <div className="text-[10.5px] text-[#C5BDA8] whitespace-normal">
                    {cmd.role === 'general'
                      ? pickLang(language, 'جنرال بري', 'Army General')
                      : pickLang(language, 'أميرال بحري', 'Fleet Admiral')}{' '}
                    · {language === 'ar' ? cmd.traitAr : cmd.traitEn}
                  </div>
                </div>
                <span className="font-mono-nums font-bold text-emerald-300 text-xs shrink-0">
                  +{cmd.bonusPct}%
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'buildings' && (
          <div className="space-y-1.5">
            {milStates.length === 0 ? (
              <div className="vic-card p-3 rounded text-center text-[#9FA9A9]">
                {pickLang(language, 'لا توجد ثكنات أو مصانع أسلحة مسجلة.', 'No Barracks or Arms Factories found.')}
              </div>
            ) : (
              milStates.map((st) => (
                <div key={st.id} className="vic-card p-2.5 rounded flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                    {language === 'ar' ? st.nameAr : st.nameEn}
                  </span>
                  <span className="font-mono-nums text-[#E5C785] shrink-0">
                    {st.buildings
                      .filter((b) => b.typeId === 'barracks' || b.typeId === 'arms_factory')
                      .map((b) => `${b.typeId === 'barracks' ? '⚔' : '🔫'} Lv.${b.level}`)
                      .join(' · ')}
                  </span>
                </div>
              ))
            )}
            <div className="text-[10.5px] text-[#A8A08D] pt-1">
              {pickLang(
                language,
                `إجمالي القوى البشرية المعبأة: ${formatNumber(totalBat * 1000, true)} جندي`,
                `Total Mobilized Manpower: ${formatNumber(totalBat * 1000, true)} troops`
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
