import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { t } from '../data/i18n';
import { formatNumber } from '../engine/simulation';
import { JournalEntry, Language, NationData, NotificationLog } from '../types/game';
import { BUILDINGS, LAWS, TECH_TREE } from '../data/world1836';

interface OverviewPanelProps {
  language: Language;
  nation: NationData;
  journalEntries: JournalEntry[];
  notifications: NotificationLog[];
}

export const OverviewPanel: React.FC<OverviewPanelProps> = ({
  language,
  nation,
  journalEntries,
  notifications,
}) => {
  const copy = t(language);
  const activeTech = TECH_TREE.find((tech) => tech.id === nation.activeTechId);
  const activeLaw = nation.activeEnactment ? LAWS[nation.activeEnactment.lawId] : null;

  return (
    <div className="space-y-6">
      {/* Macro KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.gdp}</div>
          <div className="text-lg font-bold font-mono-nums text-[#E5C785] mt-1">
            £{formatNumber(nation.gdp, true)}
          </div>
        </div>
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.sol}</div>
          <div className="text-lg font-bold font-mono-nums text-[#EAE4D6] mt-1">
            {nation.sol}
          </div>
        </div>
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.investmentPool}</div>
          <div className="text-lg font-bold font-mono-nums text-emerald-400 mt-1">
            £{formatNumber(nation.investmentPool, true)}
          </div>
        </div>
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.radicals}</div>
          <div className="text-base font-bold font-mono-nums text-red-400 mt-1">
            {formatNumber(nation.radicals, true)}
          </div>
        </div>
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.loyalists}</div>
          <div className="text-base font-bold font-mono-nums text-emerald-400 mt-1">
            {formatNumber(nation.loyalists, true)}
          </div>
        </div>
        <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
          <div className="text-xs text-[#8E9AA9]">{copy.army}</div>
          <div className="text-base font-bold font-mono-nums text-[#EAE4D6] mt-1">
            {nation.armyPower} ({nation.battalions})
          </div>
        </div>
      </div>

      {/* Active National Initiatives */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#C8A45D]">
          {language === 'ar' ? 'الأعمال الجارية' : 'Active National Initiatives'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
            <div className="text-xs text-[#8E9AA9]">{copy.tabs.technology}</div>
            {activeTech ? (
              <div className="mt-1">
                <div className="text-sm font-bold text-[#F3EDE0]">
                  {language === 'ar' ? activeTech.nameAr : activeTech.nameEn}
                </div>
                <div className="w-full h-1.5 bg-[#0F141B] rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#C8A45D]"
                    style={{ width: `${Math.min(100, (nation.techProgress / activeTech.cost) * 100)}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono-nums text-[#9AA5B4] mt-1">
                  {Math.round(nation.techProgress)} / {activeTech.cost}
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#9AA5B4] mt-1">
                {language === 'ar' ? 'اختر تقنية للبحث من تبويب التكنولوجيا' : 'Select a technology in the Tech tab'}
              </div>
            )}
          </div>

          <div className="bg-[#18202B] p-3.5 rounded-md border border-white/10">
            <div className="text-xs text-[#8E9AA9]">{copy.enacting}</div>
            {activeLaw && nation.activeEnactment ? (
              <div className="mt-1">
                <div className="text-sm font-bold text-[#F3EDE0]">
                  {language === 'ar' ? activeLaw.nameAr : activeLaw.nameEn}
                </div>
                <div className="text-xs text-[#C8A45D] mt-0.5">
                  {copy.phase} {nation.activeEnactment.phase}/3 · {nation.activeEnactment.successChance}%
                </div>
                <div className="w-full h-1.5 bg-[#0F141B] rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${nation.activeEnactment.progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#9AA5B4] mt-1">
                {language === 'ar' ? 'لا يوجد قانون قيد التصويت حالياً' : 'No active legislative bill'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Construction Queue Snapshot */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#C8A45D]">{copy.constructionQueue}</h3>
        {nation.constructionQueue.length === 0 ? (
          <div className="text-xs text-[#8E9AA9] bg-[#18202B] p-3 rounded border border-white/5">
            {copy.noConstruction}
          </div>
        ) : (
          <div className="space-y-2">
            {nation.constructionQueue.slice(0, 4).map((item) => {
              const bDef = BUILDINGS[item.buildingTypeId];
              const pct = Math.min(100, Math.round((item.progress / item.totalCost) * 100));
              return (
                <div key={item.id} className="bg-[#18202B] p-3 rounded border border-white/10 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#EAE4D6]">
                      {language === 'ar' ? bDef.nameAr : bDef.nameEn}
                    </span>
                    <span className="text-[#9AA5B4]">
                      {item.isPrivate ? copy.privateBuild : copy.stateOwned} · {pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#0F141B] rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-[#C8A45D]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Journal Entries */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#C8A45D]">{copy.journalEntries}</h3>
        <div className="space-y-2.5">
          {journalEntries.map((je) => (
            <div key={je.id} className="bg-[#18202B] p-3.5 rounded-md border border-[#C8A45D]/20">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#F3EDE0]">
                  {language === 'ar' ? je.titleAr : je.titleEn}
                </span>
                {je.completed ? (
                  <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {copy.completed}
                  </span>
                ) : (
                  <span className="font-mono-nums text-xs text-[#C8A45D] shrink-0">{je.progress}%</span>
                )}
              </div>
              <p className="text-xs text-[#B8B0A0] mt-1">
                {language === 'ar' ? je.descAr : je.descEn}
              </p>
              <div className="text-[11px] text-[#8E9AA9] mt-2">
                {language === 'ar' ? 'المكافأة:' : 'Reward:'} {language === 'ar' ? je.rewardTextAr : je.rewardTextEn}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notifications Log */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#C8A45D]">{copy.recentEvents}</h3>
        {notifications.length === 0 ? (
          <div className="text-xs text-[#8E9AA9]">
            {language === 'ar' ? 'ابدأ بتسريع الزمن أو إصدار القرارات لمتابعة السجل.' : 'Unpause time or issue decrees to record national events.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {notifications.slice(0, 8).map((n) => (
              <div key={n.id} className="flex items-start gap-2 text-xs py-1.5 border-b border-white/5">
                <Clock className="w-3.5 h-3.5 text-[#8E9AA9] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[#8E9AA9] font-mono-nums me-2">{n.dateLabel}</span>
                  <span className="text-[#EAE4D6]">{language === 'ar' ? n.textAr : n.textEn}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
