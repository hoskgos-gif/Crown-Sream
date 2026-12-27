import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, Landmark, Lightbulb, Lock, Search, ShieldAlert } from 'lucide-react';
import { GOODS, TECH_TREE } from '../data/world1836';
import { CONSUMPTION_TAX_GOODS } from '../data/victoriaSystems';
import { pickText, t } from '../data/i18n';
import { trGood, trProfession, trState, trTech, trTechDesc } from '../data/translations';
import { computeCreditInfo, computeNationPops, formatMoney, formatNumber } from '../engine/simulation';
import { soundFX } from '../utils/audio';
import { GoodId, Language, NationData, StateData, TaxLevel, TechBranch } from '../types/game';
import { InfoTooltip } from './InfoTooltip';

const MiniSparkline: React.FC<{
  data: number[];
  color: string;
  label: string;
  valueLabel: string;
}> = ({ data, color, label, valueLabel }) => {
  const safe = data.length >= 2 ? data : [data[0] ?? 0, data[0] ?? 1];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(0.001, max - min);
  const pts = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * 120;
      const y = 32 - ((v - min) / range) * 26 - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const fillPts = `0,35 ${pts} 120,35`;

  return (
    <div className="vic-card p-3 rounded-md flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="text-[#C5BDA8] whitespace-normal break-normal">{label}</span>
        <span className="font-mono-nums font-bold" style={{ color }}>
          {valueLabel}
        </span>
      </div>
      <svg viewBox="0 0 120 36" className="w-full h-9 overflow-visible">
        <polygon points={fillPts} fill={color} opacity="0.16" />
        <polyline
          points={pts}
          fill="none"
          stroke={color}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

interface BudgetPanelProps {
  language: Language;
  nation: NationData;
  states?: StateData[];
  onSetTaxLevel: (level: TaxLevel) => void;
  onSetGovWages: (level: TaxLevel) => void;
  onSetMilWages: (level: TaxLevel) => void;
  onToggleConsumptionTax?: (goodId: GoodId) => void;
  onTakeLoan?: (amount: number) => void;
  onRepayLoan?: (amount: number | 'all') => void;
  onDeclareBankruptcy?: () => void;
}

export const BudgetPanel: React.FC<BudgetPanelProps> = ({
  language,
  nation,
  states = [],
  onSetTaxLevel,
  onSetGovWages,
  onSetMilWages,
  onToggleConsumptionTax,
  onTakeLoan,
  onRepayLoan,
  onDeclareBankruptcy,
}) => {
  const copy = t(language);
  const [subTab, setSubTab] = React.useState<'overview' | 'states' | 'assets'>('overview');
  const [confirmBankrupt, setConfirmBankrupt] = React.useState(false);
  const net = nation.weeklyIncome - nation.weeklyExpenses;
  const levels: TaxLevel[] = [1, 2, 3, 4, 5];
  const activeTaxes = nation.consumptionTaxes || [];
  const goldMax = Math.max(200_000, nation.maxDebt * 0.6);
  const goldPct = Math.max(0, Math.min(100, (Math.max(0, nation.treasury) / goldMax) * 100));
  const invMax = Math.max(100_000, nation.maxDebt * 0.35);
  const invPct = Math.max(0, Math.min(100, (nation.investmentPool / invMax) * 100));

  const credit = computeCreditInfo(nation, net);
  const loanBalance = credit.loanBalance;
  const overdraft = credit.overdraft;
  const totalDebt = credit.totalDebt;
  const remainingCredit = credit.remainingCredit;
  const usedCreditPct = credit.usedCreditPct;
  const remainingCreditPct = Math.max(0, 100 - usedCreditPct);
  const hasCentralBank = credit.hasCentralBank;
  const interestRate = `${credit.annualRatePct.toFixed(1)}%`;
  const weeklyInterest = nation.weeklyInterestExpense ?? nation.econMetrics?.weeklyInterest ?? Math.round(totalDebt * credit.weeklyRate);
  const availableCash = Math.max(0, Math.floor(nation.treasury));
  const maxSafeBorrow = Math.floor(remainingCredit);
  const loanPresets = [25_000, 50_000, 100_000, 250_000];
  const creditRating = { grade: credit.grade, color: credit.color };

  return (
    <div className="space-y-4">
      {/* Centered Weekly Net Balance Header */}
      <div className="rounded-md border border-[#C5A25C]/45 bg-gradient-to-b from-[#2A3740] to-[#172024] py-3 px-4 text-center shadow-inner">
        <div className="text-[10.5px] uppercase tracking-wider text-[#B8C4C6]">{copy.weeklyBalance}</div>
        <div
          className={`text-2xl font-bold font-mono-nums mt-0.5 ${
            net >= 0 ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {formatMoney(net, true, true)}
        </div>
      </div>

      {/* Authentic 3 Sub-Tabs: Overview | States | Assets */}
      <div className="grid grid-cols-3 bg-[#141D20] border-b border-[#C5A25C]/35 rounded-t text-xs font-bold">
        {(
          [
            { id: 'overview', ar: 'نظرة عامة', en: 'Overview', es: 'Resumen', zh: '概览' },
            { id: 'states', ar: 'الولايات', en: 'States', es: 'Estados', zh: '省份' },
            { id: 'assets', ar: 'القروض والديون', en: 'Loans & Debt', es: 'Préstamos y Deuda', zh: '贷款与债务' },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setSubTab(tb.id)}
            className={`py-2 border-b-2 transition-colors ${
              subTab === tb.id
                ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
                : 'border-transparent text-[#9FA9A9] hover:text-white'
            }`}
          >
            {pickText(language, tb)}
          </button>
        ))}
      </div>

      {/* TAB: STATES */}
      {subTab === 'states' && (
        <div className="bg-[#151F21] border border-[#C5A25C]/35 rounded-md overflow-x-auto">
          <table className="w-full min-w-[380px] text-xs text-start">
            <thead className="bg-[#233235] text-[#DFC37E] border-b border-[#C5A25C]/30">
              <tr>
                <th className="py-2 px-3 text-start font-display whitespace-nowrap">{pickText(language, { en: 'State', ar: 'الولاية', es: 'Estado', zh: '州' })}</th>
                <th className="py-2 px-2.5 text-end whitespace-nowrap">{copy.gdp}</th>
                <th className="py-2 px-2.5 text-end whitespace-nowrap">{copy.marketAccess}</th>
                <th className="py-2 px-3 text-end whitespace-nowrap">{pickText(language, { en: 'Tax/wk', ar: 'ضرائب/أسبوع', es: 'Imp./sem', zh: '周税收' })}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A25C]/10">
              {states
                .filter((s) => s.ownerId === nation.id)
                .sort((a, b) => b.gdp - a.gdp)
                .map((s) => {
                  const share = s.gdp / Math.max(1, nation.gdp);
                  const estTax = Math.round(nation.taxIncome * share);
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.04]">
                      <td className="py-2 px-3 font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {trState(s.id, language, s.nameEn)}
                      </td>
                      <td className="py-2 px-2.5 text-end font-mono-nums text-[#E5C785]">
                        <span className="ltr-num">£{formatNumber(s.gdp, true)}</span>
                      </td>
                      <td className="py-2 px-2.5 text-end font-mono-nums text-emerald-400">
                        <span className="ltr-num">{Math.round(s.marketAccess * 100)}%</span>
                      </td>
                      <td className="py-2 px-3 text-end font-mono-nums text-[#7DD89B]">
                        <span className="ltr-num">+£{formatNumber(estTax, true)}</span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: ASSETS (matching Image 2 exactly!) */}
      {subTab === 'assets' && (
        <div className="space-y-3">
          {/* Gold Reserves */}
          <div className="vic-card rounded-md p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-[#DFC37E] text-center border-b border-[#C5A25C]/20 pb-1">
              {copy.goldReserves}
            </div>
            <div className="flex items-center justify-between text-xs font-mono-nums">
              <span className="text-[#C5BDA8]">{pickText(language, { en: 'Reserves', ar: 'الاحتياطي', es: 'Reservas', zh: '储备金' })}</span>
              <span className={`ltr-num font-bold ${nation.treasury >= 0 ? 'text-[#F5DC93]' : 'text-red-400'}`}>
                {formatMoney(nation.treasury, true)}{' '}
                <span className={net >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  ({formatMoney(net, true, true)})
                </span>
              </span>
            </div>
            <div className="w-full h-3.5 rounded bg-[#0E1417] border border-[#C5A25C]/40 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#9C7830] via-[#D4AF4F] to-[#F5DC93] transition-all"
                style={{ width: `${goldPct}%` }}
              />
            </div>
          </div>

          {/* Investment Pool */}
          <div className="vic-card rounded-md p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-[#DFC37E] text-center border-b border-[#C5A25C]/20 pb-1">
              {pickText(language, { en: 'Investment Pool', ar: 'صندوق الاستثمار الخاص', es: 'Fondo de Inversión', zh: '私人投资池' })}
            </div>
            <div className="flex items-center justify-between text-xs font-mono-nums">
              <span className="text-[#C5BDA8]">{pickText(language, { en: 'Pool Balance', ar: 'الرصيد المتاح', es: 'Saldo disponible', zh: '可用余额' })}</span>
              <span className="text-[#E5C785] font-bold ltr-num">
                £{formatNumber(nation.investmentPool, true)}{' '}
                <span className="text-emerald-400">
                  (+{formatNumber(nation.econMetrics?.investmentPoolWeekly ?? 0, true)})
                </span>
              </span>
            </div>
            <div className="w-full h-3.5 rounded bg-[#0E1417] border border-[#C5A25C]/40 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5C4A22] to-[#C8A45D] transition-all"
                style={{ width: `${invPct}%` }}
              />
            </div>
          </div>

          {/* Interactive Sovereign Loans, Bonds & Debt Management */}
          <div className="vic-card rounded-md p-3.5 space-y-3 border border-[#C5A25C]/45">
            <div className="flex items-center justify-between border-b border-[#C5A25C]/20 pb-2">
              <div className="flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#E5C785]" />
                <span className="text-[11.5px] font-bold text-[#F5DC93]">
                  {pickText(language, {
                    en: 'Sovereign Loans & Debt',
                    ar: 'القروض والسندات والديون الوطنية',
                    es: 'Préstamos y Deuda Soberana',
                    zh: '国家贷款与主权债务',
                  })}
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded border text-[10px] font-mono-nums font-bold ${creditRating.color}`}>
                {creditRating.grade}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-nums">
              <div className="bg-[#121A1D] rounded p-2 border border-[#C5A25C]/20">
                <div className="text-[9.5px] text-[#B8B09C]">
                  {pickText(language, { en: 'Active Loans', ar: 'أصل القروض', es: 'Préstamos Activos', zh: '贷款本金' })}
                </div>
                <div className={`text-sm font-bold mt-0.5 ${loanBalance > 0 ? 'text-amber-300' : 'text-[#F5EBD4]'}`}>
                  £{formatNumber(loanBalance, true)}
                </div>
              </div>
              <div className="bg-[#121A1D] rounded p-2 border border-[#C5A25C]/20">
                <div className="text-[9.5px] text-[#B8B09C]">
                  {pickText(language, { en: 'Overdraft', ar: 'عجز الخزينة', es: 'Sobregiro', zh: '国库透支' })}
                </div>
                <div className={`text-sm font-bold mt-0.5 ${overdraft > 0 ? 'text-red-400' : 'text-emerald-300'}`}>
                  £{formatNumber(overdraft, true)}
                </div>
              </div>
              <div className="bg-[#121A1D] rounded p-2 border border-[#C5A25C]/20">
                <div className="text-[9.5px] text-[#B8B09C]">
                  {pickText(language, { en: 'Interest / Week', ar: 'الفائدة الأسبوعية', es: 'Interés / Sem.', zh: '每周利息' })}
                </div>
                <div className={`text-sm font-bold mt-0.5 ${weeklyInterest > 0 ? 'text-red-400' : 'text-[#F5EBD4]'}`}>
                  -£{formatNumber(weeklyInterest, true)}{' '}
                  <span className="text-[9.5px] text-[#DFC37E]">({interestRate})</span>
                </div>
              </div>
              <div className="bg-[#121A1D] rounded p-2 border border-[#C5A25C]/20">
                <div className="text-[9.5px] text-[#B8B09C]">
                  {pickText(language, { en: 'Remaining Credit', ar: 'الائتمان المتبقي', es: 'Crédito Libre', zh: '剩余信用' })}
                </div>
                <div className="text-sm font-bold text-emerald-300 mt-0.5">
                  £{formatNumber(remainingCredit, true)}
                </div>
              </div>
            </div>

            {/* Credit Utilization Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono-nums text-[#C5BDA8]">
                <span>
                  {pickText(language, { en: 'Total Debt', ar: 'إجمالي الدين', es: 'Deuda Total', zh: '总债务' })}: £{formatNumber(totalDebt, true)}
                </span>
                <span>{usedCreditPct.toFixed(1)}% / £{formatNumber(nation.maxDebt, true)}</span>
              </div>
              <div className="w-full h-2.5 rounded bg-[#0E1417] border border-[#C5A25C]/35 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    usedCreditPct >= 75
                      ? 'bg-gradient-to-r from-red-600 to-red-400'
                      : usedCreditPct >= 45
                      ? 'bg-gradient-to-r from-amber-600 to-amber-400'
                      : 'bg-gradient-to-r from-sky-600 to-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, remainingCreditPct === 100 ? 0 : usedCreditPct))}%` }}
                />
              </div>
            </div>

            {/* Issue Bonds / Take Loan */}
            {onTakeLoan && (
              <div className="space-y-1.5 pt-1 border-t border-[#C5A25C]/20">
                <div className="flex items-center justify-between text-[10.5px] font-bold text-[#E5C785]">
                  <span className="flex items-center gap-1">
                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                    {pickText(language, {
                      en: 'Take Loan / Issue Bonds',
                      ar: 'اقتراض وإصدار سندات',
                      es: 'Pedir Préstamo / Emitir Bonos',
                      zh: '举借贷款 / 发行国债',
                    })}
                  </span>
                  <span className="text-[9.5px] font-mono-nums text-[#B8B09C]">
                    {hasCentralBank
                      ? pickText(language, { en: 'Central Bank Rate', ar: 'فائدة البنك المركزي', es: 'Tasa Banco Central', zh: '央行优惠利率' })
                      : pickText(language, { en: 'Base Rate', ar: 'السعر الأساسي', es: 'Tasa Base', zh: '基准利率' })}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {loanPresets.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={maxSafeBorrow < amt}
                      onClick={() => onTakeLoan(amt)}
                      className="py-1.5 rounded bg-[#1B2B2D] hover:bg-[#274042] disabled:opacity-35 border border-[#C5A25C]/40 text-[10.5px] font-mono-nums font-bold text-[#F5DC93] transition-colors"
                    >
                      +£{formatNumber(amt, true)}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={maxSafeBorrow < 10_000}
                    onClick={() => onTakeLoan(Math.floor(maxSafeBorrow * 0.5))}
                    className="py-1.5 rounded vic-btn-gold disabled:opacity-35 text-[10px] font-bold transition-colors"
                  >
                    {pickText(language, { en: '50% Max', ar: '50% سقف', es: '50% Máx', zh: '50%额度' })}
                  </button>
                </div>
              </div>
            )}

            {/* Repay Debt Controls */}
            {onRepayLoan && (
              <div className="space-y-1.5 pt-1 border-t border-[#C5A25C]/20">
                <div className="flex items-center justify-between text-[10.5px] font-bold text-[#E5C785]">
                  <span className="flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5 text-amber-300" />
                    {pickText(language, {
                      en: 'Repay Loan Principal',
                      ar: 'سداد أصل القروض',
                      es: 'Amortizar Deuda',
                      zh: '偿还贷款本金',
                    })}
                  </span>
                  <span className="text-[9.5px] font-mono-nums text-[#B8B09C]">
                    {pickText(language, { en: 'Cash:', ar: 'نقد متاح:', es: 'Efectivo:', zh: '可用现金:' })} £{formatNumber(availableCash, true)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[25_000, 50_000, 100_000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={loanBalance <= 0 || availableCash <= 0}
                      onClick={() => onRepayLoan(amt)}
                      className="py-1.5 rounded bg-[#232018] hover:bg-[#383121] disabled:opacity-35 border border-[#C5A25C]/40 text-[10.5px] font-mono-nums font-bold text-emerald-300 transition-colors"
                    >
                      -£{formatNumber(amt, true)}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={loanBalance <= 0 || availableCash <= 0}
                    onClick={() => onRepayLoan('all')}
                    className="py-1.5 rounded bg-emerald-800/75 hover:bg-emerald-700 disabled:opacity-35 border border-emerald-400/50 text-[10px] font-bold text-emerald-50 transition-colors"
                  >
                    {pickText(language, { en: 'Pay All', ar: 'سداد الكل', es: 'Todo', zh: '全部还清' })}
                  </button>
                </div>
              </div>
            )}

            {onDeclareBankruptcy && (
              confirmBankrupt ? (
                <div className="p-2.5 rounded bg-[#3B191E] border border-red-400/50 space-y-2 text-center">
                  <div className="text-[10.5px] text-red-200 flex items-center justify-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {pickText(language, {
                        en: 'Confirm bankruptcy restructuring? Clears all debt but costs 60 Prestige.',
                        ar: 'تأكيد إعادة جدولة الديون وإعلان الإفلاس؟ (يمسح الدين ويخصم 60 هيبة)',
                        es: '¿Confirmar bancarrota? Liquida la deuda pero cuesta 60 de Prestigio.',
                        zh: '确认宣布破产重组？将清零全部债务但扣除 60 点威望。',
                      })}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeclareBankruptcy();
                        setConfirmBankrupt(false);
                      }}
                      className="py-1.5 rounded bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold"
                    >
                      {pickText(language, { en: 'Confirm', ar: 'تأكيد', es: 'Confirmar', zh: '确认' })}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBankrupt(false)}
                      className="py-1.5 rounded bg-[#1E2A2D] text-[#CFC6B2] text-[11px] font-bold"
                    >
                      {pickText(language, { en: 'Cancel', ar: 'إلغاء', es: 'Cancelar', zh: '取消' })}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={totalDebt <= 0}
                  onClick={() => setConfirmBankrupt(true)}
                  className="w-full py-2 rounded border border-[#C5A25C]/35 bg-[#20292C] hover:bg-[#3A2225] disabled:opacity-40 text-[11px] font-bold text-[#E5D7C0] transition-colors"
                >
                  {pickText(language, {
                    en: 'Declare Bankruptcy & Reset Debt',
                    ar: 'إعلان الإفلاس وإعادة جدولة الدين',
                    es: 'Declarar Bancarrota y Resetear Deuda',
                    zh: '宣布破产并重组债务',
                  })}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {subTab === 'overview' && (
      <div className="space-y-4">
      {/* Net Balance & Gold Reserves */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="vic-card p-4 rounded-md border-[#C5A25C]/45">
          <div className="text-xs text-[#C5BDA8]">{copy.weeklyBalance}</div>
          <div
            className={`text-xl font-bold font-mono-nums mt-1 ${
              net >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatMoney(net, false, true)}
          </div>
        </div>
        <div className="vic-card p-4 rounded-md">
          <div className="text-xs text-[#C5BDA8]">{copy.goldReserves}</div>
          <div className={`text-xl font-bold font-mono-nums mt-1 ${nation.treasury >= 0 ? 'text-[#E5C785]' : 'text-red-400'}`}>
            {formatMoney(nation.treasury)}
          </div>
        </div>
        <div className="vic-card p-4 rounded-md">
          <div className="flex items-center justify-between gap-1 text-xs text-[#C5BDA8]">
            <span>{pickText(language, { en: 'Total Debt', ar: 'إجمالي الدين', es: 'Deuda Total', zh: '总债务' })}</span>
            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-nums font-bold ${creditRating.color}`}>
              {creditRating.grade}
            </span>
          </div>
          <div className={`text-xl font-bold font-mono-nums mt-1 ${totalDebt > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
            £{formatNumber(totalDebt, true)}
          </div>
        </div>
      </div>

      {/* Quick Sovereign Loans Shortcut Bar */}
      {(onTakeLoan || onRepayLoan) && (
        <div className="vic-card rounded-md p-3 flex flex-wrap items-center justify-between gap-2 border-[#C5A25C]/35">
          <div className="text-[11px] font-mono-nums text-[#C5BDA8]">
            <span>
              {pickText(language, { en: 'Credit:', ar: 'الائتمان:', es: 'Crédito:', zh: '信用:' })}{' '}
              <strong className="text-emerald-300">£{formatNumber(remainingCredit, true)}</strong>
            </span>
            <span className="mx-1.5 opacity-40">|</span>
            <span>
              {pickText(language, { en: 'APR:', ar: 'فائدة:', es: 'Tasa:', zh: '利率:' })}{' '}
              <strong className="text-[#F5DC93]">{interestRate}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {onTakeLoan && (
              <button
                type="button"
                disabled={maxSafeBorrow < 50_000}
                onClick={() => onTakeLoan(50_000)}
                className="px-2.5 py-1 rounded bg-[#1B2B2D] hover:bg-[#274042] disabled:opacity-35 border border-[#C5A25C]/45 text-[10.5px] font-mono-nums font-bold text-[#F5DC93]"
              >
                +£50K
              </button>
            )}
            {onRepayLoan && (
              <button
                type="button"
                disabled={loanBalance <= 0 || availableCash <= 0}
                onClick={() => onRepayLoan(50_000)}
                className="px-2.5 py-1 rounded bg-[#1E2B22] hover:bg-[#2A3F30] disabled:opacity-35 border border-emerald-500/40 text-[10.5px] font-mono-nums font-bold text-emerald-300"
              >
                -£50K
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubTab('assets')}
              className="px-2.5 py-1 rounded vic-btn-gold text-[10.5px] font-bold"
            >
              {pickText(language, { en: 'Manage Loans', ar: 'إدارة القروض', es: 'Préstamos', zh: '管理贷款' })}
            </button>
          </div>
        </div>
      )}

      {/* Fiscal Sliders */}
      <div className="vic-card rounded-md p-4 space-y-4">
        {[
          { label: copy.taxationLevel, value: nation.taxLevel, setter: onSetTaxLevel },
          { label: copy.govWages, value: nation.govWagesLevel, setter: onSetGovWages },
          { label: copy.milWages, value: nation.milWagesLevel, setter: onSetMilWages },
        ].map((row) => (
          <div key={row.label} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-xs font-bold text-[#F5EBD4]">{row.label}</span>
            <div className="flex items-center gap-1.5">
              {levels.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => row.setter(lv)}
                  className={`min-w-[40px] min-h-[36px] py-1.5 rounded text-xs font-mono-nums font-bold border transition-colors ${
                    row.value === lv
                      ? 'vic-btn-gold'
                      : 'bg-[#131C1E] text-[#CFC6B2] border-[#C5A25C]/25 hover:border-[#C5A25C] hover:text-white'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Authentic Victoria 3 Consumption Taxes (Authority vs Weekly £ Revenue) */}
      {onToggleConsumptionTax && (
        <div className="vic-card rounded-md p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#C5A25C]/20 pb-2">
            <h4 className="font-display text-xs font-bold text-[#E5C785]">
              {pickText(language, { en: 'Consumption Taxes', ar: 'ضرائب الاستهلاك على السلع', es: 'Impuestos al Consumo', zh: '消费税' })}
            </h4>
            <span className={`text-[10.5px] font-mono-nums font-bold ${nation.authority >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {copy.authority}: <span className="ltr-num">{nation.authority >= 0 ? `+${nation.authority}` : nation.authority}</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CONSUMPTION_TAX_GOODS.map((def) => {
              const g = GOODS[def.goodId];
              const isActive = activeTaxes.includes(def.goodId);
              const estRevenue = Math.round(nation.gdp * def.revenueFactor);
              return (
                <button
                  key={def.goodId}
                  type="button"
                  onClick={() => {
                    soundFX.playCoin();
                    onToggleConsumptionTax(def.goodId);
                  }}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded border text-start transition-colors ${
                    isActive
                      ? 'bg-[#3C241E] border-[#E5C785] text-[#F5EBD4]'
                      : 'bg-[#141D1F] border-[#C5A25C]/25 text-[#CFC6B2] hover:border-[#C5A25C]/65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">{g.symbol}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold whitespace-normal break-normal">
                        {trGood(def.goodId, language, g.nameEn)}
                      </div>
                      <div className="text-[10px] font-mono-nums text-[#B8B09C]">
                        <span className="ltr-num">-{def.authorityCost}</span> {copy.authority}
                      </div>
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <div className="text-xs font-mono-nums font-bold text-emerald-400 ltr-num">
                      +£{formatNumber(estRevenue, true)}
                    </div>
                    <div className="text-[9.5px] font-bold text-[#DFC37E]">
                      {isActive
                        ? pickText(language, { en: 'Taxed ✓', ar: 'مفعّلة ✓', es: 'Gravado ✓', zh: '已征税 ✓' })
                        : pickText(language, { en: 'Tax', ar: 'فرض', es: 'Gravar', zh: '征税' })}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Revenue vs Expense Breakdown with explanatory tooltips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="vic-card rounded-md p-4 space-y-2 text-xs">
          <h4 className="font-display font-bold text-emerald-400 pb-2 border-b border-[#C5A25C]/20 flex items-center justify-between">
            <span>{copy.incomeBreakdown}</span>
            <span className="font-mono-nums ltr-num">+£{formatNumber(nation.weeklyIncome)}</span>
          </h4>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {pickText(language, { en: 'Direct Taxes', ar: 'الضرائب المباشرة', es: 'Impuestos Directos', zh: '直接税' })}
              <InfoTooltip
                title={pickText(language, { en: 'Direct Taxes', ar: 'الضرائب المباشرة', es: 'Impuestos Directos', zh: '直接税' })}
                text={pickText(language, {
                  en: 'Calculated from GDP and population × tax law efficiency × tax level multiplier.',
                  ar: 'تحسب من الناتج المحلي وعدد السكان × كفاءة قانون الضرائب × مستوى الضرائب.',
                  es: 'Calculado desde PIB y población × eficiencia fiscal × nivel.',
                  zh: '由 GDP 与人口 × 税法效率 × 税率等级计算得出。',
                })}
                lines={[
                  {
                    label: pickText(language, { en: 'Tax Efficiency', ar: 'كفاءة الضرائب', es: 'Eficiencia Fiscal', zh: '税收效率' }),
                    value: `${nation.econMetrics?.taxEfficiencyPct ?? 100}%`,
                    tone: 'accent',
                  },
                ]}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">+£{formatNumber(nation.baseTaxIncome ?? nation.taxIncome)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {pickText(language, { en: 'Consumption Taxes', ar: 'ضرائب الاستهلاك', es: 'Impuestos al Consumo', zh: '消费税' })}
              <InfoTooltip
                title={pickText(language, { en: 'Consumption Taxes', ar: 'ضرائب الاستهلاك', es: 'Impuestos al Consumo', zh: '消费税' })}
                text={pickText(language, {
                  en: 'Revenue from active excise taxes toggled above (costs Authority and lowers SoL slightly).',
                  ar: 'إيرادات الضرائب الإضافية المفروضة على السلع مقابل استهلاك السلطة.',
                  es: 'Ingresos de impuestos especiales activos sobre bienes.',
                  zh: '对选定商品征收消费税的收入（消耗权威）。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">+£{formatNumber(nation.consumptionTaxIncome ?? 0)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {copy.tariffIncome}
              <InfoTooltip
                title={copy.tariffIncome}
                text={pickText(language, {
                  en: 'Customs duties collected on active import and export trade routes based on trade law and tariff stance.',
                  ar: 'رسوم الجمارك على طرق الاستيراد والتصدير النشطة حسب سياسة التجارة.',
                  es: 'Derechos aduaneros sobre importaciones y exportaciones.',
                  zh: '根据贸易法与关税政策征收的进出口关税。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">+£{formatNumber(nation.tariffIncome)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {pickText(language, { en: 'Base Minting', ar: 'سك العملة الأساسي', es: 'Acuñación Base', zh: '基础铸币收入' })}
              <InfoTooltip
                title={pickText(language, { en: 'Base Minting', ar: 'سك العملة', es: 'Acuñación Base', zh: '基础铸币收入' })}
                text={pickText(language, {
                  en: 'Steady sovereign coinage income scaling with national GDP.',
                  ar: 'إيراد نقدي مستقر يتناسب مع حجم الناتج المحلي.',
                  es: 'Ingreso monetario estable proporcional al PIB.',
                  zh: '随国家 GDP 增长的稳定铸币收入。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">+£{formatNumber(nation.baseMintingIncome ?? nation.mintingIncome)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {pickText(language, { en: 'Gold Mine Minting', ar: 'مكاسب مناجم الذهب', es: 'Minas de Oro', zh: '金矿铸币收入' })}
              <InfoTooltip
                title={pickText(language, { en: 'Gold Mine Minting', ar: 'الذهب والعملة', es: 'Minas de Oro', zh: '金矿铸币收入' })}
                text={pickText(language, {
                  en: 'Each unit of gold mined in your states directly adds to national minting revenue.',
                  ar: 'كل وحدة ذهب منتجة في مناجم الدولة تضيف مباشرة إلى إيراد سك العملة.',
                  es: 'Cada unidad de oro extraída suma directamente a los ingresos.',
                  zh: '每开采一单位黄金都将直接增加铸币收入。',
                })}
              />
            </span>
            <span className="font-mono-nums text-amber-300 ltr-num">+£{formatNumber(nation.goldMintingIncome ?? 0)}</span>
          </div>
        </div>

        <div className="vic-card rounded-md p-4 space-y-2 text-xs">
          <h4 className="font-display font-bold text-red-400 pb-2 border-b border-[#C5A25C]/20 flex items-center justify-between">
            <span>{copy.expenseBreakdown}</span>
            <span className="font-mono-nums ltr-num">-£{formatNumber(nation.weeklyExpenses)}</span>
          </h4>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {copy.govWagesExp}
              <InfoTooltip
                title={copy.govWagesExp}
                text={pickText(language, {
                  en: 'Wages and supplies for government buildings (e.g. Universities), scaled by Government Wages level.',
                  ar: 'أجور وورق المباني الحكومية مثل الجامعات، تتأثر بمستوى أجور الحكومة.',
                  es: 'Salarios y suministros de edificios públicos.',
                  zh: '政府建筑（如大学）的工资与物资开支。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">-£{formatNumber(nation.govWagesExpense)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {copy.milWagesExp}
              <InfoTooltip
                title={copy.milWagesExp}
                text={pickText(language, {
                  en: 'Barracks wages plus small arms and artillery upkeep, reacting to market prices and Military Wages level.',
                  ar: 'رواتب الثكنات وتكلفة الأسلحة والمدفعية، تتأثر بأسعار السوق ومستوى أجور الجيش.',
                  es: 'Salarios de cuarteles y suministro de armas y artillería.',
                  zh: '兵营工资与轻武器、火炮维护费用。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">-£{formatNumber(nation.milWagesExpense)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {copy.constructionExp}
              <InfoTooltip
                title={copy.constructionExp}
                text={pickText(language, {
                  en: 'Material goods and labor consumed by Construction Sectors while items are active in your queue.',
                  ar: 'مواد وأجور قطاعات البناء عند وجود مشاريع في طابور التشييد.',
                  es: 'Materiales y mano de obra usados en construcción.',
                  zh: '建造队列运行时的建材与人力成本。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">-£{formatNumber(nation.constructionExpense)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#C5BDA8] inline-flex items-center gap-1">
              {copy.subsidiesExp}
              <InfoTooltip
                title={copy.subsidiesExp}
                text={pickText(language, {
                  en: 'State payments covering 60% of losses in subsidized buildings so they keep workers employed.',
                  ar: 'الدعم الحكومي للمباني الخاسرة للحفاظ على عمالتها.',
                  es: 'Pagos estatales que cubren el 60% de pérdidas en edificios subsidiados.',
                  zh: '国家承担补贴建筑 60% 亏损以维持就业。',
                })}
              />
            </span>
            <span className="font-mono-nums text-[#F5EBD4] ltr-num">-£{formatNumber(nation.subsidiesExpense)}</span>
          </div>
          <div className="flex justify-between items-center pt-1.5 border-t border-[#C5A25C]/15">
            <span className="text-amber-200 inline-flex items-center gap-1">
              {pickText(language, {
                en: 'Debt Interest',
                ar: 'فوائد القروض والديون',
                es: 'Intereses de Deuda',
                zh: '债务利息',
              })}
              <InfoTooltip
                title={pickText(language, { en: 'Debt Interest', ar: 'فوائد الديون', es: 'Intereses de Deuda', zh: '债务利息' })}
                text={pickText(language, {
                  en: `Charged on total debt (loans + overdraft) at ${interestRate} APR based on your ${creditRating.grade} credit rating.`,
                  ar: `يُحسب من إجمالي القروض والسحب على المكشوف بسعر فائدة سنوي ${interestRate} بناءً على التصنيف الائتماني (${creditRating.grade}).`,
                  es: `Cobrado sobre la deuda total al ${interestRate} anual (${creditRating.grade}).`,
                  zh: `按 ${interestRate} 年利率计收（信用评级 ${creditRating.grade}）。`,
                })}
                lines={[
                  {
                    label: pickText(language, { en: 'Total Debt', ar: 'إجمالي الدين', es: 'Deuda Total', zh: '总债务' }),
                    value: `£${formatNumber(totalDebt, true)}`,
                    tone: totalDebt > 0 ? 'negative' : 'positive',
                  },
                  {
                    label: pickText(language, { en: 'Credit Grade', ar: 'التصنيف', es: 'Calificación', zh: '信用评级' }),
                    value: creditRating.grade,
                    tone: 'accent',
                  },
                ]}
              />
            </span>
            <span className={`font-mono-nums font-bold ltr-num ${weeklyInterest > 0 ? 'text-red-400' : 'text-[#F5EBD4]'}`}>
              -£{formatNumber(weeklyInterest)}
            </span>
          </div>
        </div>
      </div>

      {/* Advanced Economic Indicators & Sparkline Trends */}
      {nation.econMetrics && (
        <div className="space-y-3 pt-2 border-t border-[#C5A25C]/25">
          <h3 className="font-display text-xs font-bold text-[#E5C785]">
            {language === 'ar' ? 'المؤشرات الاقتصادية المتقدمة' : 'Advanced Economic Indicators'}
          </h3>

          {/* 4 Live SVG Trend Sparklines */}
          <div className="grid grid-cols-2 gap-2.5">
            <MiniSparkline
              data={nation.econHistory?.gdp || [nation.gdp]}
              color="#E5C785"
              label={language === 'ar' ? 'منحنى الناتج (GDP)' : 'GDP Trend'}
              valueLabel={`£${formatNumber(nation.gdp, true)}`}
            />
            <MiniSparkline
              data={nation.econHistory?.treasury || [nation.treasury]}
              color={nation.treasury >= 0 ? '#5CD68D' : '#F87171'}
              label={language === 'ar' ? 'الخزينة والديون' : 'Treasury Trend'}
              valueLabel={formatMoney(nation.treasury, true)}
            />
            <MiniSparkline
              data={nation.econHistory?.sol || [nation.sol]}
              color="#7FC4DA"
              label={language === 'ar' ? 'مستوى المعيشة (SoL)' : 'Standard of Living'}
              valueLabel={String(nation.sol)}
            />
            <MiniSparkline
              data={nation.econHistory?.inflation || [nation.econMetrics.inflationIndex]}
              color={nation.econMetrics.inflationIndex > 112 ? '#F59E0B' : '#A7F3D0'}
              label={language === 'ar' ? 'مؤشر الأسعار والتضخم' : 'Price Index'}
              valueLabel={nation.econMetrics.inflationIndex.toFixed(1)}
            />
          </div>

          {/* Detailed Macro KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'نمو الناتج' : 'GDP Growth'}</div>
              <div className={`font-mono-nums font-bold text-sm mt-0.5 ${nation.econMetrics.gdpGrowthPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {nation.econMetrics.gdpGrowthPct >= 0 ? '+' : ''}{nation.econMetrics.gdpGrowthPct}%
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'نصيب الفرد' : 'GDP / Capita'}</div>
              <div className="font-mono-nums font-bold text-sm text-[#F5DC93] mt-0.5">
                £{nation.econMetrics.gdpPerCapita.toFixed(2)}
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'الميزان التجاري' : 'Trade Balance'}</div>
              <div className={`font-mono-nums font-bold text-sm mt-0.5 ${nation.econMetrics.tradeBalance >= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                {formatMoney(nation.econMetrics.tradeBalance, false, true)}
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'كفاءة الضرائب' : 'Tax Efficiency'}</div>
              <div className="font-mono-nums font-bold text-sm text-[#F5EBD4] mt-0.5">
                {nation.econMetrics.taxEfficiencyPct}%
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'نسبة الدين للحد' : 'Debt Ratio'}</div>
              <div className={`font-mono-nums font-bold text-sm mt-0.5 ${nation.econMetrics.debtToGdpPct > 40 ? 'text-red-400' : 'text-[#F5EBD4]'}`}>
                {nation.econMetrics.debtToGdpPct}%
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'نسبة التصنيع' : 'Industrial Share'}</div>
              <div className="font-mono-nums font-bold text-sm text-[#7FC4DA] mt-0.5">
                {nation.econMetrics.industrialSharePct}%
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'نفاذ السوق' : 'Market Access'}</div>
              <div className={`font-mono-nums font-bold text-sm mt-0.5 ${nation.econMetrics.avgMarketAccessPct >= 90 ? 'text-emerald-400' : 'text-amber-300'}`}>
                {nation.econMetrics.avgMarketAccessPct}%
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'صندوق الاستثمار' : 'Private Pool/wk'}</div>
              <div className="font-mono-nums font-bold text-sm text-[#E5C785] mt-0.5">
                +£{formatNumber(nation.econMetrics.investmentPoolWeekly)}
              </div>
            </div>
            <div className="vic-card p-2.5 rounded">
              <div className="text-[#B8B09C]">{language === 'ar' ? 'فجوة الثروة' : 'Wealth Gap'}</div>
              <div className="font-mono-nums font-bold text-sm text-[#DED6C4] mt-0.5">
                {nation.econMetrics.wealthGapIndex}×
              </div>
            </div>
          </div>

          {nation.econMetrics.weeklyInterest > 0 && (
            <div className="bg-[#331B1B] border border-red-500/40 rounded px-3 py-2 text-[11px] text-red-200 font-mono-nums">
              {language === 'ar'
                ? `فوائد الدين الأسبوعية: -£${formatNumber(nation.econMetrics.weeklyInterest)}`
                : `Weekly Debt Interest: -£${formatNumber(nation.econMetrics.weeklyInterest)}`}
            </div>
          )}
        </div>
      )}
      </div>
      )}
    </div>
  );
};

interface PopsPanelProps {
  language: Language;
  nation: NationData;
  states: Record<string, StateData>;
}

export const PopsPanel: React.FC<PopsPanelProps> = ({ language, nation, states }) => {
  const copy = t(language);
  const pops = computeNationPops(nation.id, states, nation, undefined, language === 'ar' ? 'ar' : 'en');
  const totalPop = Math.max(1, pops.reduce((s, p) => s + p.count, 0));

  const getSolTierLabel = (sol: number) => {
    if (sol < 6) return copy.solTiers.starving;
    if (sol < 8) return copy.solTiers.struggling;
    if (sol < 10) return copy.solTiers.impoverished;
    if (sol < 12.5) return copy.solTiers.middling;
    if (sol < 15) return copy.solTiers.secure;
    if (sol < 18.5) return copy.solTiers.prosperous;
    return copy.solTiers.affluent;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 text-xs">
        <div className="vic-card p-3.5 rounded-md">
          <div className="text-[#C5BDA8] flex items-center gap-1">
            <span>{copy.population}</span>
            <InfoTooltip
              title={copy.population}
              text={
                language === 'ar'
                  ? 'مجموع جميع الفئات الاجتماعية في الولايات المملوكة (دقيق بدون أي فروقات).'
                  : 'Exact sum of all professions across owned states. Pops shift between peasants and jobs as buildings hire or downsize.'
              }
            />
          </div>
          <div className="text-lg font-bold font-mono-nums text-[#F5EBD4] mt-1">
            {formatNumber(nation.population, true)}
          </div>
        </div>
        <div className="vic-card p-3.5 rounded-md">
          <div className="text-[#C5BDA8] flex items-center gap-1">
            <span>{copy.sol}</span>
            <InfoTooltip
              title={copy.sol}
              text={
                language === 'ar'
                  ? 'متوسط مرجّح بعدد السكان؛ يتأثر بأسعار القمح والملابس والأثاث ونقص السلع ومستوى الضرائب.'
                  : 'Population-weighted average across every profession. Staple price spikes and shortages lower household well-being.'
              }
            />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono-nums text-[#E5C785] mt-1">
            {nation.sol} · {getSolTierLabel(nation.sol)}
          </div>
        </div>
        <div className="vic-card p-3.5 rounded-md">
          <div className="text-[#C5BDA8] flex items-center gap-1">
            <span>{copy.literacy}</span>
            <InfoTooltip
              title={copy.literacy}
              text={
                language === 'ar'
                  ? 'متوسط مرجّح بالضبط لعدد السكان في كل فئة اجتماعية.'
                  : 'Exact population-weighted average computed directly from the literacy and size of each profession below.'
              }
            />
          </div>
          <div className="text-lg font-bold font-mono-nums text-emerald-400 mt-1">
            {nation.literacy}%
          </div>
        </div>
      </div>

      {/* Culture & Religion Overview Strip */}
      {pops[0] && (
        <div className="vic-card px-3 py-2 rounded-md flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#CFC6B2]">
            {language === 'ar' ? 'الثقافات السائدة:' : 'Primary Cultures:'}{' '}
            <strong className="text-[#F5EBD4]">{pops[0].culture}</strong>
          </span>
          <span className="text-[#CFC6B2]">
            {language === 'ar' ? 'الدين:' : 'State Religion:'}{' '}
            <strong className="text-[#E5C785]">{pops[0].religion}</strong>
          </span>
        </div>
      )}

      <div className="bg-[#151F21] border border-[#C5A25C]/35 rounded-md overflow-x-auto">
        <table className="w-full min-w-[540px] text-[11px] text-start">
          <thead className="bg-[#233235] text-[#DFC37E] border-b border-[#C5A25C]/30">
            <tr>
              <th className="py-2 px-2.5 text-start font-display whitespace-nowrap">{pickText(language, { en: 'Profession', ar: 'الفئة الاجتماعية', es: 'Profesión', zh: '职业阶层' })}</th>
              <th className="py-2 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Size', ar: 'العدد', es: 'Tamaño', zh: '人数' })}</th>
              <th className="py-2 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Wage', ar: 'الأجر', es: 'Salario', zh: '工资' })}</th>
              <th className="py-2 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Needs', ar: 'الحاجة', es: 'Neces.', zh: '需求' })}</th>
              <th className="py-2 px-1.5 text-end whitespace-nowrap">{copy.sol}</th>
              <th className="py-2 px-1.5 text-end whitespace-nowrap">{copy.literacy}</th>
              <th className="py-2 px-2 text-end whitespace-nowrap">{pickText(language, { en: 'Shift', ar: 'حركة', es: 'Cambio', zh: '变动' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C5A25C]/10">
            {pops.map((p) => {
              const sharePct = ((p.count / totalPop) * 100).toFixed(1);
              const wageOk = (p.avgWage ?? 0) >= (p.weeklyNeeds ?? 0);
              const delta = p.jobDelta ?? 0;
              return (
                <tr key={p.profession} className="hover:bg-white/[0.03]">
                  <td className="py-2 px-2.5">
                    <div className="font-bold text-[#EAE4D6]">{trProfession(p.profession, language, copy.professions[p.profession])}</div>
                    <div className="text-[9.5px] text-[#94A5A8]">
                      {p.culture} · {p.religion}
                    </div>
                  </td>
                  <td className="py-2 px-1.5 text-end font-mono-nums whitespace-nowrap">
                    <div className="text-[#EAE4D6] ltr-num">{formatNumber(p.count, true)}</div>
                    <div className="text-[9.5px] text-[#8E9B9D] ltr-num">{sharePct}%</div>
                  </td>
                  <td className={`py-2 px-1.5 text-end font-mono-nums font-bold ${wageOk ? 'text-emerald-300' : 'text-amber-300'}`}>
                    <span className="ltr-num">£{(p.avgWage ?? 0).toFixed(2)}</span>
                  </td>
                  <td className="py-2 px-1.5 text-end font-mono-nums text-[#C9C1AD]">
                    <span className="ltr-num">£{(p.weeklyNeeds ?? 0).toFixed(2)}</span>
                    {(p.shortageImpact ?? 0) > 0 && (
                      <div className="text-[9px] text-red-300 ltr-num">-{p.shortageImpact?.toFixed(1)}</div>
                    )}
                  </td>
                  <td className="py-2 px-1.5 text-end font-mono-nums text-[#E5C785]"><span className="ltr-num">{p.sol}</span></td>
                  <td className="py-2 px-1.5 text-end font-mono-nums text-emerald-300"><span className="ltr-num">{p.literacy}%</span></td>
                  <td
                    className={`py-2 px-2 text-end font-mono-nums font-bold whitespace-nowrap ${
                      delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-300' : 'text-[#728285]'
                    }`}
                  >
                    <span className="ltr-num">{delta === 0 ? '—' : `${delta > 0 ? '+' : ''}${formatNumber(delta, true)}`}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface TechnologyPanelProps {
  language: Language;
  nation: NationData;
  onSelectTech: (techId: string) => void;
  onQueueTech?: (techId: string) => void;
  onRemoveQueuedTech?: (techId: string) => void;
}

export const TechnologyPanel: React.FC<TechnologyPanelProps> = ({
  language,
  nation,
  onSelectTech,
  onQueueTech,
  onRemoveQueuedTech,
}) => {
  const copy = t(language);
  const [branch, setBranch] = React.useState<TechBranch>('production');
  const [query, setQuery] = React.useState('');
  const nodes = TECH_TREE.filter((node) => node.branch === branch);
  const tiers: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];
  const activeTech = TECH_TREE.find((n) => n.id === nation.activeTechId);
  const queuedIds = nation.queuedTechIds || [];
  // Single source of truth calculated inside simulation.ts
  const weeklyInnov = Math.max(12, Math.round(nation.weeklyInnovation ?? 18));
  const activePct = activeTech ? Math.min(100, Math.round((nation.techProgress / activeTech.cost) * 100)) : 0;
  const weeksLeft = activeTech ? Math.max(1, Math.ceil((activeTech.cost - nation.techProgress) / weeklyInnov)) : 0;
  const monthsLeft = Math.max(1, Math.round(weeksLeft / 4.3));
  const normalizedQuery = query.trim().toLowerCase();

  // Layout constants for connected SVG Tech Tree (tall enough for full unwrapped text!)
  const colW = 216;
  const colGap = 44;
  const nodeW = colW;
  const nodeH = 132;
  const rowGap = 20;
  const padX = 16;
  const padY = 40;

  const nodesByTier = tiers.map((tier) => nodes.filter((n) => n.tier === tier));
  const maxRows = Math.max(1, ...nodesByTier.map((arr) => arr.length));
  const canvasW = padX * 2 + tiers.length * colW + (tiers.length - 1) * colGap;
  const canvasH = padY + maxRows * nodeH + Math.max(0, maxRows - 1) * rowGap + 24;

  const nodePos = React.useMemo(() => {
    const map: Record<string, { x: number; y: number; tier: number }> = {};
    tiers.forEach((tier, tIdx) => {
      const colNodes = nodesByTier[tIdx];
      const totalColH = colNodes.length * nodeH + Math.max(0, colNodes.length - 1) * rowGap;
      const startY = padY + Math.max(0, (maxRows * nodeH + (maxRows - 1) * rowGap - totalColH) / 2);
      const x = padX + tIdx * (colW + colGap);
      colNodes.forEach((n, rIdx) => {
        map[n.id] = { x, y: startY + rIdx * (nodeH + rowGap), tier };
      });
    });
    return map;
  }, [nodes, maxRows]);

  const branchStats = (br: TechBranch) => {
    const all = TECH_TREE.filter((n) => n.branch === br);
    const done = all.filter((n) => nation.unlockedTechs.includes(n.id)).length;
    return `${done}/${all.length}`;
  };

  return (
    <div className="space-y-3.5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <div className="md:col-span-6 rounded-md border border-[#C5A25C]/45 bg-gradient-to-r from-[#1D2D35] to-[#152024] p-3 flex items-center gap-3">
          <div className="w-11 h-11 rounded-full vic-medallion-active flex items-center justify-center text-[#F5DC93] shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          {activeTech ? (
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#F5DC93] whitespace-normal break-normal">
                  {trTech(activeTech.id, language, activeTech.nameEn)}
                </span>
                <span className="text-[11px] font-mono-nums text-[#7FC4DA] shrink-0">
                  {pickText(language, {
                    en: `${monthsLeft} mo left`,
                    ar: `${monthsLeft} شهر متبقي`,
                    es: `${monthsLeft} m. rest.`,
                    zh: `剩余 ${monthsLeft} 月`,
                  })}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#0E1518] rounded-full border border-[#6E9BB3]/40 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#3B7C9E] via-[#6AB2D4] to-[#E5C785] transition-all"
                  style={{ width: `${Math.max(4, activePct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono-nums text-[#C5BDA8]">
                <span className="ltr-num">{Math.round(nation.techProgress)} / {activeTech.cost}</span>
                <span className="text-[#E5C785] font-bold ltr-num">{activePct}%</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#C5BDA8]">
              {pickText(language, {
                en: 'Select a technology below to begin research.',
                ar: 'اختر تقنية من الشجرة أدناه لبدء البحث العلمي.',
                es: 'Selecciona una tecnología abajo para investigar.',
                zh: '请在下方选择一项科技开始研究。',
              })}
            </div>
          )}
        </div>

        <div className="md:col-span-3 rounded-md border border-[#C5A25C]/30 bg-[#151F22] p-3 flex flex-col justify-center items-center text-center">
          <div className="text-[10.5px] text-[#B8B09C]">{pickText(language, { en: 'Weekly Innovation', ar: 'الابتكار الأسبوعي', es: 'Innovación sem.', zh: '每周创新' })}</div>
          <div className="font-mono-nums text-lg font-bold text-[#7FC4DA] mt-0.5 ltr-num">+{weeklyInnov}</div>
        </div>

        <div className="md:col-span-3 rounded-md border border-[#C5A25C]/30 bg-[#151F22] p-3 flex flex-col justify-center items-center text-center">
          <div className="text-[10.5px] text-[#B8B09C]">{pickText(language, { en: 'Unlocked Techs', ar: 'التقنيات المكتشفة', es: 'Tecnologías', zh: '已解锁科技' })}</div>
          <div className="font-mono-nums text-lg font-bold text-[#E5C785] mt-0.5 ltr-num">
            {nation.unlockedTechs.length} / {TECH_TREE.length}
          </div>
        </div>
      </div>

      {/* Research Queue Bar */}
      {queuedIds.length > 0 && (
        <div className="rounded-md border border-[#C5A25C]/35 bg-[#151E22] p-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-[#E5C785] shrink-0">
            {pickText(language, {
              en: `Research Queue (${queuedIds.length}):`,
              ar: `قائمة الانتظار (${queuedIds.length}):`,
              es: `Cola de investigación (${queuedIds.length}):`,
              zh: `研究队列 (${queuedIds.length})：`,
            })}
          </span>
          {queuedIds.map((qid, idx) => {
            const qDef = TECH_TREE.find((tNode) => tNode.id === qid);
            if (!qDef) return null;
            return (
              <span
                key={qid}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#22333B] border border-[#6E9BB3]/45 text-[#F5EBD4]"
              >
                <span className="font-mono-nums text-[#E5C785] ltr-num">#{idx + 1}</span>
                <span className="whitespace-normal">{trTech(qDef.id, language, qDef.nameEn)}</span>
                {onRemoveQueuedTech && (
                  <button
                    type="button"
                    onClick={() => onRemoveQueuedTech(qid)}
                    className="text-red-300 hover:text-red-200 font-bold ms-1"
                    aria-label="Remove from queue"
                  >
                    ×
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {/* Underline Branch Tabs + Search Box */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A25C]/25">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['production', 'military', 'society'] as TechBranch[]).map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setBranch(br)}
              className={`min-h-[38px] px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap border-b-2 flex items-center gap-1.5 ${
                branch === br
                  ? 'border-[#E5C785] text-[#F5DC93] bg-[#24343B]/65'
                  : 'border-transparent text-[#B8C0C0] hover:text-white'
              }`}
            >
              <span>{copy.techBranches[br]}</span>
              <span className="font-mono-nums text-[10px] px-1.5 py-0.5 rounded bg-black/35 text-[#DFC37E]">
                {branchStats(br)}
              </span>
            </button>
          ))}
        </div>

        <div className="relative mb-1.5 w-full sm:w-52">
          <Search className="w-3.5 h-3.5 text-[#9FA9A9] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={pickText(language, {
              en: 'Search tech...',
              ar: 'بحث في التقنيات...',
              es: 'Buscar tecnología...',
              zh: '搜索科技...',
            })}
            className="w-full h-8 ps-8 pe-2.5 rounded bg-[#10181B] border border-[#C5A25C]/35 text-[11px] text-[#F5EBD4] placeholder:text-[#7E8C8C] focus:outline-none focus:border-[#E5C785]"
          />
        </div>
      </div>

      {/* Connected Interactive Tech Tree Canvas */}
      <div className="vic-card rounded-md border border-[#C5A25C]/40 overflow-x-auto bg-[#10181A]/90">
        <div className="relative" style={{ width: canvasW, height: canvasH, direction: 'ltr' }}>
          {tiers.map((tier, tIdx) => (
            <div
              key={tier}
              className="absolute top-2.5 text-center text-[10px] font-bold tracking-wider uppercase text-[#E5C785]/85 font-mono-nums"
              style={{ left: padX + tIdx * (colW + colGap), width: colW }}
            >
              {language === 'ar' ? `المستوى ${tier}` : `Tier ${tier}`}
            </div>
          ))}

          {/* SVG Bezier Prerequisite Connectors */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={canvasW}
            height={canvasH}
          >
            {nodes.map((node) => {
              const target = nodePos[node.id];
              if (!target) return null;
              return node.prerequisites.map((preId) => {
                const src = nodePos[preId];
                if (!src) return null;
                const x1 = src.x + nodeW;
                const y1 = src.y + nodeH / 2;
                const x2 = target.x;
                const y2 = target.y + nodeH / 2;
                const mx = (x1 + x2) / 2;
                const srcDone = nation.unlockedTechs.includes(preId);
                const nodeDone = nation.unlockedTechs.includes(node.id);
                const isActiveEdge = nation.activeTechId === node.id && srcDone;
                return (
                  <path
                    key={`${preId}->${node.id}`}
                    d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={
                      nodeDone
                        ? '#34D399'
                        : isActiveEdge
                        ? '#E5C785'
                        : srcDone
                        ? '#C5A25C'
                        : '#3E4D50'
                    }
                    strokeWidth={nodeDone || isActiveEdge ? 2.4 : 1.7}
                    strokeDasharray={!srcDone ? '4 4' : undefined}
                    opacity={srcDone || nodeDone ? 0.92 : 0.6}
                  />
                );
              });
            })}
          </svg>

          {/* Tech Node Cards (full unwrapped titles & descriptions!) */}
          {nodes.map((node) => {
            const pos = nodePos[node.id];
            if (!pos) return null;
            const isDone = nation.unlockedTechs.includes(node.id);
            const isResearching = nation.activeTechId === node.id;
            const queueIndex = queuedIds.indexOf(node.id);
            const isQueued = queueIndex >= 0;
            const prereqsMet = node.prerequisites.every((p) => nation.unlockedTechs.includes(p));
            const pct = isResearching ? Math.min(100, Math.round((nation.techProgress / node.cost) * 100)) : 0;
            const matchesQuery =
              !normalizedQuery ||
              node.nameAr.toLowerCase().includes(normalizedQuery) ||
              node.nameEn.toLowerCase().includes(normalizedQuery) ||
              trTech(node.id, language, node.nameEn).toLowerCase().includes(normalizedQuery) ||
              node.descAr.toLowerCase().includes(normalizedQuery) ||
              node.descEn.toLowerCase().includes(normalizedQuery) ||
              trTechDesc(node.id, language, node.descEn).toLowerCase().includes(normalizedQuery);

            return (
              <div
                key={node.id}
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                style={{ left: pos.x, top: pos.y, width: nodeW, minHeight: nodeH }}
                className={`absolute p-2.5 rounded-md border flex flex-col justify-between transition-all ${
                  !matchesQuery ? 'opacity-25 saturate-0' : ''
                } ${
                  isDone
                    ? 'bg-gradient-to-b from-[#17332A] to-[#0F211B] border-emerald-400/70'
                    : isResearching
                    ? 'bg-gradient-to-b from-[#3A311C] to-[#231D11] border-[#E5C785] shadow-[0_0_12px_rgba(229,199,133,0.28)]'
                    : isQueued
                    ? 'bg-gradient-to-b from-[#1E3342] to-[#13222B] border-sky-400/75'
                    : prereqsMet
                    ? 'bg-gradient-to-b from-[#1E2B2F] to-[#151F22] border-[#C5A25C]/55 hover:border-[#E5C785]'
                    : 'bg-[#121A1C]/90 border-[#384649]/60 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="font-display text-[11px] leading-snug font-bold text-[#F5EBD4] whitespace-normal break-normal">
                      {trTech(node.id, language, node.nameEn)}
                    </div>
                    {isDone && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />}
                    {!isDone && isQueued && (
                      <span className="text-[9.5px] font-mono-nums font-bold text-sky-300 shrink-0 ltr-num">#{queueIndex + 1}</span>
                    )}
                    {!isDone && !prereqsMet && !isQueued && <Lock className="w-3 h-3 text-[#7E8C8C] shrink-0 mt-0.5" />}
                  </div>
                  <p className="text-[10px] leading-snug text-[#BFC4B8] mt-1 whitespace-normal break-normal">
                    {trTechDesc(node.id, language, node.descEn)}
                  </p>
                </div>

                {isResearching ? (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[9.5px] font-mono-nums font-bold text-[#F5DC93]">
                      <span>{copy.researching || (language === 'ar' ? 'جاري البحث' : 'Active')}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#A58139] to-[#F5DC93]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1 pt-1.5">
                    <span className="text-[9.5px] font-mono-nums text-[#DFC37E] shrink-0">{node.cost} pts</span>
                    <div className="flex items-center gap-1">
                      {isDone ? (
                        <span className="text-[9.5px] font-bold text-emerald-300">{copy.researched}</span>
                      ) : isQueued ? (
                        <button
                          type="button"
                          onClick={() => onRemoveQueuedTech?.(node.id)}
                          className="px-2 py-0.5 rounded bg-red-900/65 hover:bg-red-800 border border-red-400/50 text-[9.5px] font-bold text-red-100 whitespace-nowrap"
                        >
                          {language === 'ar' ? 'إزالة' : 'Unqueue'}
                        </button>
                      ) : (
                        <>
                          {prereqsMet && (
                            <button
                              type="button"
                              onClick={() => onSelectTech(node.id)}
                              className="vic-btn-gold px-2 py-0.5 rounded text-[9.5px] font-bold whitespace-nowrap"
                            >
                              {copy.startResearch}
                            </button>
                          )}
                          {onQueueTech && (
                            <button
                              type="button"
                              onClick={() => onQueueTech(node.id)}
                              className="px-2 py-0.5 rounded bg-[#22333B] hover:bg-[#2F4652] border border-sky-400/45 text-[9.5px] font-bold text-sky-200 whitespace-nowrap"
                            >
                              {language === 'ar' ? '+ صف' : '+ Queue'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#C5BDA8]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400/75" />
          {pickText(language, { en: 'Researched', ar: 'مكتشفة', es: 'Investigada', zh: '已研究' })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#E5C785]" />
          {pickText(language, { en: 'Researching', ar: 'قيد البحث', es: 'Investigando', zh: '研究中' })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400/80" />
          {pickText(language, { en: 'Queued', ar: 'في قائمة الانتظار', es: 'En cola', zh: '队列中' })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#2D454B] border border-[#C5A25C]/60" />
          {pickText(language, { en: 'Available', ar: 'متاحة', es: 'Disponible', zh: '可研究' })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#253033]" />
          {pickText(language, { en: 'Requires Prerequisite', ar: 'تتطلب تقنية سابقة', es: 'Requiere previa', zh: '需前置科技' })}
        </span>
      </div>
    </div>
  );
};


