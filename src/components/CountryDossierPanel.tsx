import React, { useState } from 'react';
import { Crown, CheckCircle2, Clock, X, Trophy, Sparkles } from 'lucide-react';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import { BUILDINGS, LAWS, TECH_TREE } from '../data/world1836';
import { formatModifierEffectChips } from '../data/modifiersAndAchievements';
import { pickText, t } from '../data/i18n';
import { trBuilding, trLaw, trNation, trTech } from '../data/translations';
import { formatNumber } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';
import { RulerPortrait } from './RulerPortrait';
import { Achievement, JournalEntry, Language, NationData, NotificationLog } from '../types/game';

interface CountryDossierPanelProps {
  language: Language;
  nation: NationData;
  allNations?: Record<string, NationData>;
  rankPosition: number;
  journalEntries: JournalEntry[];
  achievements: Achievement[];
  notifications: NotificationLog[];
  onCancelConstruction?: (itemId: string) => void;
  onInspectRuler?: () => void;
  onInspectJournal?: (je: JournalEntry) => void;
}

export const CountryDossierPanel: React.FC<CountryDossierPanelProps> = ({
  language,
  nation,
  allNations,
  rankPosition,
  journalEntries,
  achievements,
  notifications,
  onCancelConstruction,
  onInspectRuler,
  onInspectJournal,
}) => {
  const copy = t(language);
  const [subTab, setSubTab] = useState<'dossier' | 'modifiers' | 'achievements'>('dossier');
  const [achFilter, setAchFilter] = useState<'all' | 'pending' | 'done'>('all');

  const meta = PLAYABLE_NATION_META[nation.id];
  const activeTech = TECH_TREE.find((tech) => tech.id === nation.activeTechId);
  const activeLaw = nation.activeEnactment ? LAWS[nation.activeEnactment.lawId] : null;
  const modifiers = nation.modifiers || [];
  const completedCount = achievements.filter((a) => a.completed).length;

  const solLabel =
    nation.sol < 8
      ? copy.solTiers.struggling
      : nation.sol < 10
      ? copy.solTiers.impoverished
      : nation.sol < 12.5
      ? copy.solTiers.middling
      : copy.solTiers.secure;

  const filteredAchievements = achievements.filter((a) =>
    achFilter === 'all' ? true : achFilter === 'done' ? a.completed : !a.completed
  );

  return (
    <div className="space-y-3.5">
      {/* Sub-navigation Tabs (Authentic Victoria 3 Underlined Slate-Blue) */}
      <div className="grid grid-cols-3 bg-[#141D20] border-b border-[#C5A25C]/35 rounded-t text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab('dossier')}
          className={`min-h-[38px] py-2 border-b-2 transition-colors ${
            subTab === 'dossier'
              ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
              : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          {pickText(language, { en: 'Overview', ar: 'ملف الدولة', es: 'Resumen', zh: '国家概览' })}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('modifiers')}
          className={`min-h-[38px] py-2 border-b-2 transition-colors flex items-center justify-center gap-1 ${
            subTab === 'modifiers'
              ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
              : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {pickText(language, {
              en: `Effects (${modifiers.length})`,
              ar: `التأثيرات (${modifiers.length})`,
              es: `Efectos (${modifiers.length})`,
              zh: `修正 (${modifiers.length})`,
            })}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('achievements')}
          className={`min-h-[38px] py-2 border-b-2 transition-colors flex items-center justify-center gap-1 ${
            subTab === 'achievements'
              ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
              : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span className="ltr-num">{completedCount}/{achievements.length}</span>
        </button>
      </div>

      {/* TAB 1: National Modifiers (Sick Man of Europe, Workshop of the World, etc.) */}
      {subTab === 'modifiers' && (
        <div className="space-y-2.5">
          {modifiers.map((mod) => {
            const chips = formatModifierEffectChips(mod.effects, language);
            const tone =
              mod.category === 'negative'
                ? 'border-red-500/50 bg-gradient-to-b from-[#331B1E] to-[#211214]'
                : mod.category === 'positive'
                ? 'border-emerald-500/45 bg-gradient-to-b from-[#1A2F2B] to-[#132220]'
                : 'border-amber-500/45 bg-gradient-to-b from-[#2E271A] to-[#201B12]';

            return (
              <div key={mod.id} className={`rounded-md border p-3.5 space-y-2 ${tone}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{mod.icon}</span>
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {language === 'ar' ? mod.nameAr : mod.nameEn}
                      </h4>
                      <span
                        className={`text-[10px] font-bold ${
                          mod.category === 'negative'
                            ? 'text-red-400'
                            : mod.category === 'positive'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {mod.category === 'negative'
                          ? language === 'ar'
                            ? 'تأثير سلبي (قابل للإزالة بالإنجازات)'
                            : 'Negative Modifier (Curable)'
                          : mod.category === 'positive'
                          ? language === 'ar'
                            ? 'تأثير وطني إيجابي'
                            : 'Positive National Effect'
                          : language === 'ar'
                          ? 'تأثير مختلط'
                          : 'Mixed Modifier'}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-[#DED6C4] leading-relaxed">
                  {language === 'ar' ? mod.descAr : mod.descEn}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {chips.map((c, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-nums font-bold ${
                        c.positive
                          ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/35'
                          : 'bg-red-950/90 text-red-300 border border-red-500/35'
                      }`}
                    >
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Achievements & Historic Goals */}
      {subTab === 'achievements' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex gap-1">
              {(['all', 'pending', 'done'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAchFilter(f)}
                  className={`min-h-[34px] px-3 py-1 rounded font-bold transition-colors ${
                    achFilter === f ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] text-[#F5DC93] border border-[#E5C785]/70' : 'vic-card text-[#CFC6B2]'
                  }`}
                >
                  {f === 'all'
                    ? language === 'ar' ? 'الكل' : 'All'
                    : f === 'pending'
                    ? language === 'ar' ? 'قيد التنفيذ' : 'Active'
                    : language === 'ar' ? 'مكتملة' : 'Done'}
                </button>
              ))}
            </div>
            <span className="font-mono-nums font-bold text-[#E5C785]">
              {completedCount} / {achievements.length}
            </span>
          </div>

          <div className="space-y-2">
            {filteredAchievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-md p-3 border space-y-1.5 ${
                  ach.completed
                    ? 'bg-gradient-to-b from-[#1C332C] to-[#14241F] border-emerald-500/50'
                    : ach.category === 'nation'
                    ? 'bg-gradient-to-b from-[#24384C] to-[#162330] border-[#C5A25C]/55'
                    : 'vic-card'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg shrink-0">{ach.icon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {language === 'ar' ? ach.titleAr : ach.titleEn}
                      </div>
                      {ach.category === 'nation' && (
                        <span className="text-[9.5px] font-bold text-[#E5C785]">
                          {language === 'ar' ? '★ إنجاز تاريخي خاص بدولتك' : '★ Nation-Specific Goal'}
                        </span>
                      )}
                    </div>
                  </div>
                  {ach.completed ? (
                    <span className="flex items-center gap-1 text-[10.5px] text-emerald-400 font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {copy.completed}
                    </span>
                  ) : (
                    <span className="font-mono-nums text-[11px] font-bold text-[#DFC37E] shrink-0">
                      {ach.progress}%
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-[#C5BDA8] leading-snug">
                  {language === 'ar' ? ach.descAr : ach.descEn}
                </p>

                <div className="w-full h-1.5 bg-[#111819] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${ach.completed ? 'bg-emerald-400' : 'bg-[#C5A25C]'}`}
                    style={{ width: `${ach.progress}%` }}
                  />
                </div>

                <div className="text-[10px] text-[#DFC37E] font-semibold">
                  {language === 'ar' ? `المكافأة: ${ach.rewardTextAr}` : `Reward: ${ach.rewardTextEn}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Main Country Dossier */}
      {subTab === 'dossier' && (
        <>
          <div className="vic-ledger-card rounded-md p-3.5 flex flex-col sm:flex-row gap-3.5 items-stretch">
            <div className="w-full sm:w-[116px] shrink-0 flex flex-row sm:flex-col items-center justify-center gap-3 sm:gap-2.5">
              <HistoricalFlag
                nationId={nation.id}
                title={trNation(nation.id, language, nation.nameEn)}
                className="w-[104px] h-[68px] sm:w-full sm:h-[68px] border-2 border-[#C5A25C] shadow-md"
              />
              <button
                type="button"
                onClick={onInspectRuler}
                title={language === 'ar' ? 'معاينة القائد والحاكم' : 'Inspect Ruler Profile'}
                className="group flex flex-col items-center gap-1 focus:outline-none"
              >
                <div className="relative">
                  <RulerPortrait
                    nationId={nation.id}
                    alt={meta ? (language === 'ar' ? meta.rulerAr : meta.rulerEn) : nation.nameEn}
                    ornateFrame
                    className="w-[86px] h-[86px] group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute -bottom-0.5 -end-0.5 w-5 h-5 rounded-full bg-[#24374B] border border-[#E5C785] flex items-center justify-center shadow">
                    <Crown className="w-3 h-3 text-[#F5DC93]" />
                  </span>
                </div>
                <span className="text-[10px] font-bold text-[#F5EBD4] leading-tight whitespace-normal break-normal text-center">
                  {meta ? (language === 'ar' ? meta.rulerAr : meta.rulerEn) : nation.nameEn}
                </span>
              </button>
              <div className="hidden sm:block text-[10px] text-center text-[#CFC6B2] leading-tight">
                {meta ? (language === 'ar' ? meta.govTypeAr : meta.govTypeEn) : ''}
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between text-xs divide-y divide-[#C5A25C]/15">
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{pickText(language, { en: 'Rank', ar: 'المرتبة', es: 'Rango', zh: '排名' })}</span>
                <span className="font-bold text-[#F3E6C6] font-mono-nums">
                  <span className="ltr-num">#{rankPosition}</span> · {language === 'ar' ? nation.rankTitleAr : nation.rankTitleEn}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{pickText(language, { en: 'Army / Navy', ar: 'الكتائب / الأساطيل', es: 'Ejército / Armada', zh: '陆军 / 海军' })}</span>
                <span className="font-mono-nums font-bold text-[#F5EBD4] ltr-num">
                  {nation.battalions} / {nation.flotillas ?? meta?.flotillas ?? 0}
                </span>
              </div>
              {nation.overlordId && allNations?.[nation.overlordId] && (
                <div className="flex items-center justify-between py-1 gap-2">
                  <span className="text-[#B8B09C]">{pickText(language, { en: 'Overlord / Liberty', ar: 'تابع لـ / رغبة الحرية', es: 'Señor / Libertad', zh: '宗主 / 独立倾向' })}</span>
                  <span className="font-bold text-amber-300 text-end whitespace-normal">
                    {trNation(allNations[nation.overlordId].id, language, allNations[nation.overlordId].nameEn)} (<span className="ltr-num">{Math.round(nation.libertyDesire ?? 0)}%</span>)
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{copy.gdp}</span>
                <span className="font-mono-nums font-bold text-[#E5C785] ltr-num">£{formatNumber(nation.gdp, true)}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{copy.population}</span>
                <span className="font-mono-nums font-bold text-[#F5EBD4] ltr-num">{formatNumber(nation.population, true)}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{copy.literacy}</span>
                <span className="font-mono-nums font-bold text-[#F5EBD4] ltr-num">{nation.literacy}%</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#B8B09C]">{copy.sol}</span>
                <span className="font-bold text-[#DFC37E] font-mono-nums">
                  {solLabel} (<span className="ltr-num">{nation.sol}</span>)
                </span>
              </div>
            </div>
          </div>

          {/* Quick Active Modifiers Preview Row */}
          {modifiers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {modifiers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSubTab('modifiers')}
                  className={`px-2.5 py-1 rounded text-[10.5px] font-bold flex items-center gap-1 border ${
                    m.category === 'negative'
                      ? 'bg-[#3B191E] border-red-400/60 text-red-200'
                      : m.category === 'positive'
                      ? 'bg-[#18332E] border-emerald-400/50 text-emerald-200'
                      : 'bg-[#332A18] border-amber-400/50 text-amber-200'
                  }`}
                >
                  <span>{m.icon}</span>
                  <span>{language === 'ar' ? m.nameAr : m.nameEn}</span>
                </button>
              ))}
            </div>
          )}

          {/* Active Diplomatic Ties & Rivalries Strip */}
          {(() => {
            const ties = Object.values(nation.relations).filter((r) => r.pact !== 'none');
            if (ties.length === 0) return null;
            return (
              <div className="vic-card p-2.5 rounded space-y-1.5">
                <div className="text-[10.5px] font-bold text-[#DFC37E]">
                  {language === 'ar' ? 'العلاقات والمعاهدات الخارجية' : 'Foreign Treaties & Ties'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ties.map((rel) => {
                    const cls =
                      rel.pact === 'alliance'
                        ? 'border-[#FFE082]/70 bg-[#3B3018] text-[#FFE8A3]'
                        : rel.pact === 'defensive_pact'
                        ? 'border-indigo-400/60 bg-[#1E263D] text-indigo-200'
                        : rel.pact === 'rivalry'
                        ? 'border-red-400/60 bg-[#3B191E] text-red-200'
                        : 'border-sky-400/60 bg-[#172B36] text-sky-200';
                    const sym =
                      rel.pact === 'alliance' ? '★' : rel.pact === 'defensive_pact' ? '🛡' : rel.pact === 'rivalry' ? '✕' : '◆';
                    return (
                      <div key={rel.targetNationId} className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[10px] font-bold ${cls}`}>
                        <HistoricalFlag nationId={rel.targetNationId} className="w-4 h-2.5 shrink-0" />
                        <span>{sym}</span>
                        <span>
                          {allNations?.[rel.targetNationId]
                            ? language === 'ar'
                              ? allNations[rel.targetNationId].nameAr
                              : allNations[rel.targetNationId].nameEn
                            : rel.targetNationId.toUpperCase()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Active Initiatives */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="vic-card p-3 rounded">
              <div className="text-[11px] text-[#B8B09C]">{copy.tabs.technology}</div>
              {activeTech ? (
                <div className="mt-1">
                  <div className="text-xs font-bold text-[#F5EBD4]">
                    {trTech(activeTech.id, language, activeTech.nameEn)}
                  </div>
                  <div className="w-full h-1.5 bg-[#111819] rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#C5A25C]"
                      style={{ width: `${Math.min(100, (nation.techProgress / activeTech.cost) * 100)}%` }}
                    />
                  </div>
                  <div className="text-[10px] font-mono-nums text-[#DFC37E] mt-1 ltr-num">
                    {Math.round(nation.techProgress)} / {activeTech.cost}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-[#8E9689] mt-1">—</div>
              )}
            </div>

            <div className="vic-card p-3 rounded">
              <div className="text-[11px] text-[#B8B09C]">{copy.enacting}</div>
              {activeLaw && nation.activeEnactment ? (
                <div className="mt-1">
                  <div className="text-xs font-bold text-[#F5EBD4]">
                    {trLaw(activeLaw.id, language, activeLaw.nameEn)}
                  </div>
                  <div className="text-[10px] text-[#DFC37E]">
                    {copy.phase} <span className="ltr-num">{nation.activeEnactment.phase}/3 · {nation.activeEnactment.successChance}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#111819] rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${nation.activeEnactment.progress}%` }} />
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-[#8E9689] mt-1">—</div>
              )}
            </div>
          </div>

          {/* Construction Queue */}
          {nation.constructionQueue.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#DFC37E]">{copy.constructionQueue}</div>
              {nation.constructionQueue.slice(0, 5).map((item) => {
                const bDef = BUILDINGS[item.buildingTypeId];
                const pct = Math.min(100, Math.round((item.progress / item.totalCost) * 100));
                return (
                  <div key={item.id} className="vic-card p-2.5 rounded text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {trBuilding(item.buildingTypeId, language, bDef.nameEn)}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-nums text-[#DFC37E] ltr-num">{pct}%</span>
                        {onCancelConstruction && (
                          <button
                            type="button"
                            onClick={() => onCancelConstruction(item.id)}
                            aria-label="Cancel construction"
                            className="w-6 h-6 rounded-full bg-[#2A1C19] hover:bg-[#5E2020] border border-[#C5A25C]/40 flex items-center justify-center text-[#F2EBDC]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#111819] rounded-full mt-1.5 overflow-hidden">
                      <div className="h-full bg-[#C5A25C]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Journal Entries */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#DFC37E]">{copy.journalEntries}</div>
            {journalEntries.map((je) => (
              <button
                key={je.id}
                type="button"
                onClick={() => onInspectJournal?.(je)}
                className="vic-card w-full text-start p-3 rounded hover:border-[#E5C785] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F5EBD4]">
                    {language === 'ar' ? je.titleAr : je.titleEn}
                  </span>
                  {je.completed ? (
                    <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {copy.completed}
                    </span>
                  ) : (
                    <span className="font-mono-nums text-[11px] text-[#DFC37E]">{je.progress}%</span>
                  )}
                </div>
                <p className="text-[11px] text-[#C5BDA8] mt-1">
                  {language === 'ar' ? je.descAr : je.descEn}
                </p>
              </button>
            ))}
          </div>

          {/* Global Great Power Rankings Leaderboard */}
          {allNations && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#DFC37E]">
                {pickText(language, {
                  en: 'Global Great Power Rankings',
                  ar: 'ترتيب القوى العظمى عالمياً',
                  es: 'Clasificación Mundial de Potencias',
                  zh: '全球列强排名',
                })}
              </div>
              <div className="vic-card rounded-md divide-y divide-[#C5A25C]/15 overflow-hidden">
                {Object.values(allNations)
                  .sort((a, b) => b.prestige - a.prestige)
                  .map((n, idx) => {
                    const isSelf = n.id === nation.id;
                    return (
                      <div
                        key={n.id}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] ${
                          isSelf ? 'bg-[#253A50] text-[#FFE8A3]' : 'text-[#EAE2CF]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-nums font-bold w-4 text-[#DFC37E] ltr-num">#{idx + 1}</span>
                          <HistoricalFlag nationId={n.id} className="w-6 h-4 shrink-0" />
                          <span className="font-bold whitespace-normal break-normal">
                            {trNation(n.id, language, n.nameEn)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 font-mono-nums shrink-0 text-[10.5px]">
                          <span className="text-[#E5C785] ltr-num">{n.prestige}</span>
                          <span className="text-[#B8B09C] hidden sm:inline ltr-num">£{formatNumber(n.gdp, true)}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Recent Chronicle */}
          {notifications.length > 0 && (
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#DFC37E]">{copy.recentEvents}</div>
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="flex items-start gap-2 text-[11px] py-1 border-b border-white/5">
                  <Clock className="w-3 h-3 text-[#C5A25C] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[#B8A06A] font-mono-nums me-1.5">{n.dateLabel}</span>
                    <span className="text-[#EAE2CF]">{language === 'ar' ? n.textAr : n.textEn}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
