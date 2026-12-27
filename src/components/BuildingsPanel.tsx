import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Coins,
  Droplets,
  Factory,
  Filter,
  Flame,
  Gem,
  GraduationCap,
  Hammer,
  Landmark,
  Mountain,
  Pickaxe,
  Plus,
  Search,
  Swords,
  TrainFront,
  Trees,
  Wheat,
} from 'lucide-react';
import {
  BUILDINGS,
  getStateDepositCap,
  GOODS,
  MINE_BUILDING_IDS,
  MineralResourceKind,
  summarizeNationDeposits,
} from '../data/world1836';
import { pickText, t } from '../data/i18n';
import { trBuilding, trGood, trPM, trState, trUI } from '../data/translations';
import { formatMoney, formatNumber } from '../engine/simulation';
import { soundFX } from '../utils/audio';
import { BuildingTypeId, GoodId, Language, NationData, StateData } from '../types/game';
import { InfoTooltip } from './InfoTooltip';
import { BuildingIllustration } from './VictorianIcons';

interface BuildingsPanelProps {
  language: Language;
  nation: NationData;
  states: StateData[];
  onQueueBuilding: (stateId: string, buildingTypeId: BuildingTypeId) => void;
  onChangeMethod: (stateId: string, buildingTypeId: BuildingTypeId, methodIndex: number) => void;
  onToggleSubsidy: (stateId: string, buildingTypeId: BuildingTypeId) => void;
}

type CategoryFilter = 'all' | 'manufacturing' | 'resource' | 'agriculture' | 'government' | 'military';

export const BuildingsPanel: React.FC<BuildingsPanelProps> = ({
  language,
  nation,
  states,
  onQueueBuilding,
  onChangeMethod,
  onToggleSubsidy,
}) => {
  const copy = t(language);
  const [selectedStateId, setSelectedStateId] = useState<string>('__all__');
  const [categoryTab, setCategoryTab] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  const canSubsidize = nation.laws.economy !== 'laissez_faire';
  const totalUnderConstruction = nation.constructionQueue.length;
  const activeState = states.find((s) => s.id === selectedStateId) || states[0];

  // Collect visible rows (either across all states like Image 3, or filtered to one state)
  const targetStates = selectedStateId === '__all__' ? states : activeState ? [activeState] : [];
  const q = searchQuery.trim().toLowerCase();

  const rows = targetStates.flatMap((st) =>
    st.buildings
      .map((b) => ({ state: st, building: b, def: BUILDINGS[b.typeId] }))
      .filter((entry): entry is { state: StateData; building: StateData['buildings'][number]; def: typeof BUILDINGS[BuildingTypeId] } => Boolean(entry.def))
      .filter(({ state: stItem, def }) => {
        if (categoryTab === 'manufacturing' && def.category !== 'manufacturing') return false;
        if (categoryTab === 'agriculture' && def.id !== 'farm') return false;
        if (categoryTab === 'resource' && (def.category !== 'resource' || def.id === 'farm')) return false;
        if (categoryTab === 'government' && def.category !== 'government' && def.category !== 'infrastructure') {
          return false;
        }
        if (categoryTab === 'military' && !['barracks', 'arms_factory', 'artillery_foundry'].includes(def.id)) {
          return false;
        }
        if (q) {
          const hay = `${def.nameAr} ${def.nameEn} ${trBuilding(def.id, language, def.nameEn)} ${stItem.nameAr} ${stItem.nameEn} ${trState(stItem.id, language, stItem.nameEn)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
  );

  return (
    <div className="space-y-3">
      {/* Top Summary Banner (matching Image 3: "X Buildings Under Construction") */}
      <div className="vic-card px-3 py-2 rounded flex items-center justify-between gap-2 border-[#C5A25C]/45">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F5DC93]">
          <Hammer className="w-4 h-4 text-[#E5C785]" />
          <span>
            <span className="ltr-num">{totalUnderConstruction}</span>{' '}
            {pickText(language, {
              en: 'Buildings Under Construction',
              ar: 'مبانٍ قيد الإنشاء',
              es: 'Edificios en construcción',
              zh: '建造中建筑',
            })}
          </span>
        </div>
        <span className="text-[10.5px] font-mono-nums text-[#9FB8BC]">
          <span className="ltr-num">{rows.length}</span>{' '}
          {pickText(language, { en: 'entries', ar: 'مبنى', es: 'registros', zh: '项' })}
        </span>
      </div>

      {/* Search + State Dropdown Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-7 relative">
          <Search className="w-3.5 h-3.5 text-[#9BB0B3] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={pickText(language, {
              en: 'Search buildings or states...',
              ar: 'ابحث عن مبنى أو ولاية...',
              es: 'Buscar edificios o estados...',
              zh: '搜索建筑或州...',
            })}
            className="w-full h-9 ps-8 pe-3 rounded bg-[#121A1C] border border-[#C5A25C]/35 text-xs text-[#F5EBD4] placeholder:text-[#7F9496] focus:outline-none focus:border-[#E5C785]"
          />
        </div>
        <div className="sm:col-span-5">
          <select
            value={selectedStateId}
            onChange={(e) => {
              soundFX.playClick();
              setSelectedStateId(e.target.value);
            }}
            className="w-full h-9 px-2.5 rounded bg-[#121A1C] border border-[#C5A25C]/35 text-xs font-bold text-[#F5DC93] focus:outline-none focus:border-[#E5C785]"
          >
            <option value="__all__">
              {pickText(language, {
                en: `All States (${states.length})`,
                ar: `كل الولايات (${states.length})`,
                es: `Todos los estados (${states.length})`,
                zh: `全部州 (${states.length})`,
              })}
            </option>
            {states.map((st) => (
              <option key={st.id} value={st.id}>
                {trState(st.id, language, st.nameEn)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Collapsible Filter Icon Strip (matching Image 3!) */}
      <div className="bg-[#141D20] border border-[#C5A25C]/30 rounded p-2 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#9FB0B3]">
          <Filter className="w-3 h-3 text-[#C5A25C]" />
          <span>
            {pickText(language, {
              en: 'Category Filters',
              ar: 'تصفية حسب الفئة',
              es: 'Filtros de categoría',
              zh: '分类筛选',
            })}
          </span>
        </div>
        <div className="flex items-stretch gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', ar: 'الكل', en: 'All', es: 'Todo', zh: '全部', icon: Landmark },
              { id: 'manufacturing', ar: 'حضري', en: 'Urban', es: 'Urbano', zh: '城镇', icon: Factory },
              { id: 'resource', ar: 'موارد', en: 'Resources', es: 'Recursos', zh: '资源', icon: Pickaxe },
              { id: 'agriculture', ar: 'زراعة', en: 'Agriculture', es: 'Agro', zh: '农业', icon: Wheat },
              { id: 'government', ar: 'تطوير', en: 'Development', es: 'Desarrollo', zh: '发展', icon: GraduationCap },
              { id: 'military', ar: 'عسكري', en: 'Military', es: 'Militar', zh: '军事', icon: Swords },
            ] as Array<{ id: CategoryFilter; ar: string; en: string; es: string; zh: string; icon: React.FC<{ className?: string }> }>
          ).map(({ id, ar, en, es, zh, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundFX.playTab();
                setCategoryTab(id);
              }}
              className={`min-h-[38px] min-w-[62px] flex-1 shrink-0 px-2 rounded border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold whitespace-nowrap transition-colors ${
                categoryTab === id
                  ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] border-[#E5C785] text-[#FFE69D]'
                  : 'bg-[#192427] border-[#C5A25C]/20 text-[#B8C4C6] hover:border-[#C5A25C]/55'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">
                {language === 'ar' ? ar : language === 'es' ? es : language === 'zh' ? zh : en}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Victoria 3 Geological Mineral Deposits & Mines Strip */}
      {(() => {
        const depositMeta: Array<{
          kind: MineralResourceKind;
          barClass: string;
          accentClass: string;
          icon: React.FC<{ className?: string }>;
        }> = [
          { kind: 'coal', barClass: 'bg-slate-400', accentClass: 'text-slate-200', icon: Mountain },
          { kind: 'iron', barClass: 'bg-zinc-300', accentClass: 'text-zinc-200', icon: Pickaxe },
          { kind: 'sulfur', barClass: 'bg-yellow-400', accentClass: 'text-yellow-300', icon: Flame },
          { kind: 'lead', barClass: 'bg-sky-400', accentClass: 'text-sky-200', icon: Mountain },
          { kind: 'gold', barClass: 'bg-amber-400', accentClass: 'text-amber-300', icon: Gem },
          { kind: 'oil', barClass: 'bg-emerald-400', accentClass: 'text-emerald-300', icon: Droplets },
        ];
        const nationStatesMap = Object.fromEntries(states.map((s) => [s.id, s]));
        const isAll = selectedStateId === '__all__';
        const caps = isAll
          ? summarizeNationDeposits(nation.id, nationStatesMap)
          : {
              coal: activeState ? getStateDepositCap(activeState, 'coal') : 0,
              iron: activeState ? getStateDepositCap(activeState, 'iron') : 0,
              sulfur: activeState ? getStateDepositCap(activeState, 'sulfur') : 0,
              lead: activeState ? getStateDepositCap(activeState, 'lead') : 0,
              gold: activeState ? getStateDepositCap(activeState, 'gold') : 0,
              oil: activeState ? getStateDepositCap(activeState, 'oil') : 0,
            };

        return (
          <div className="bg-[#121B1E] border border-[#C5A25C]/35 rounded p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-display font-bold text-[#F5DC93] flex items-center gap-1.5">
                <Pickaxe className="w-3.5 h-3.5 text-[#E5C785]" />
                {pickText(language, {
                  en: `Mineral Deposits & Mines (${isAll ? 'All States' : trState(activeState?.id || '', language, activeState?.nameEn)})`,
                  ar: `المناجم والموارد الجيولوجية (${isAll ? 'كل الدولة' : trState(activeState?.id || '', language, activeState?.nameAr)})`,
                  es: `Yacimientos y Minas (${isAll ? 'Todos' : trState(activeState?.id || '', language, activeState?.nameEn)})`,
                  zh: `矿藏与矿井 (${isAll ? '全国' : trState(activeState?.id || '', language, activeState?.nameEn)})`,
                })}
              </span>
              <span className="text-[10px] text-[#9BB2B5]">
                {pickText(language, { en: 'Click to build', ar: 'انقر للبناء', es: 'Clic para construir', zh: '点击建造' })}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {depositMeta.map(({ kind, barClass, accentClass, icon: DIcon }) => {
                const bId = MINE_BUILDING_IDS[kind];
                const cap = caps[kind];
                const built = targetStates.reduce(
                  (sum, s) => sum + (s.buildings.find((b) => b.typeId === bId)?.level || 0),
                  0
                );
                const queued = targetStates.reduce(
                  (sum, s) =>
                    sum + nation.constructionQueue.filter((c) => c.stateId === s.id && c.buildingTypeId === bId).length,
                  0
                );
                // Pick the best state with available deposit capacity when viewing All States
                const buildTargetState = isAll
                  ? states.find((s) => {
                      const sc = getStateDepositCap(s, kind);
                      const lv = s.buildings.find((b) => b.typeId === bId)?.level || 0;
                      return lv < sc;
                    })
                  : activeState && (activeState.buildings.find((b) => b.typeId === bId)?.level || 0) < cap
                  ? activeState
                  : undefined;
                const canBuild = cap > 0 && Boolean(buildTargetState);
                const pct = cap > 0 ? Math.min(100, Math.round((built / cap) * 100)) : 0;
                const goodDef = GOODS[kind];
                const marketInfo = nation.market[kind];

                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={!canBuild}
                    onClick={() => {
                      if (buildTargetState) {
                        onQueueBuilding(buildTargetState.id, bId);
                      } else {
                        soundFX.playError();
                      }
                    }}
                    className={`text-start p-2 rounded border transition-all space-y-1 ${
                      canBuild
                        ? 'bg-[#192528] border-[#C5A25C]/30 hover:border-[#E5C785] hover:bg-[#1F2E32]'
                        : 'bg-[#0F1618] border-white/10 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${accentClass}`}>
                        <DIcon className="w-3 h-3" />
                        <span>{trGood(kind, language, goodDef.nameEn)}</span>
                      </span>
                      <span className="font-mono-nums text-[10px] font-bold text-[#F5DC93] ltr-num">
                        {built}/{cap}
                        {queued > 0 && <span className="text-emerald-300 ms-0.5">+{queued}</span>}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                      <div className={`h-full ${barClass} transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] font-mono-nums text-[#9FB4B8]">
                      <span className="ltr-num">£{marketInfo?.currentPrice ?? goodDef.basePrice}</span>
                      {canBuild ? (
                        <span className="text-[#E5C785] font-bold">
                          + {trUI('construct', language)}
                        </span>
                      ) : (
                        <span>
                          {cap === 0
                            ? pickText(language, { en: 'None', ar: 'غير متوفر', es: 'Ninguno', zh: '无矿藏' })
                            : pickText(language, { en: 'Full', ar: 'مكتمل', es: 'Lleno', zh: '已满' })}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Building Registry Rows (Image 3 style!) */}
      <div className="space-y-1.5">
        {rows.length === 0 ? (
          <div className="vic-card p-4 rounded text-center text-xs text-[#9FB0B3]">
            {pickText(language, {
              en: 'No buildings match your filter.',
              ar: 'لا توجد مبانٍ مطابقة للبحث.',
              es: 'Ningún edificio coincide con el filtro.',
              zh: '没有符合筛选条件的建筑。',
            })}
          </div>
        ) : (
          rows.slice(0, 120).map(({ state: st, building: b, def }) => {
            const key = `${st.id}:${b.typeId}`;
            const isExpanded = expandedRowKey === key;
            const queuedCount = nation.constructionQueue.filter(
              (c) => c.stateId === st.id && c.buildingTypeId === b.typeId
            ).length;
            const activePm = def.methods[b.activeMethodIndex] || def.methods[0];
            const resCap = def.requiresResourceCap ? getStateDepositCap(st, def.requiresResourceCap) : Infinity;
            const isAtCap = Number.isFinite(resCap) && b.level + queuedCount >= resCap;

            return (
              <div
                key={key}
                className="vic-ledger-card rounded overflow-hidden"
              >
                <div className="flex items-center gap-2.5 px-2.5 py-2">
                  {/* Framed Victorian Engraved Building Illustration */}
                  <button
                    type="button"
                    onClick={() => setExpandedRowKey(isExpanded ? null : key)}
                    className="rounded overflow-hidden border border-[#C8A358]/70 shadow-[inset_0_1px_4px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.45)] shrink-0 hover:border-[#F5DC93] transition-colors"
                  >
                    <BuildingIllustration typeId={b.typeId} className="w-[58px] h-[44px] block" />
                  </button>

                  {/* Building Name + State + Level */}
                  <button
                    type="button"
                    onClick={() => setExpandedRowKey(isExpanded ? null : key)}
                    className="flex-1 min-w-0 text-start"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-xs sm:text-[13px] font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {trBuilding(def.id, language, def.nameEn)}
                      </span>
                      <span className="font-mono-nums text-[10.5px] font-bold text-[#F5DC93] shrink-0 ltr-num">
                        Lv.{b.level}
                      </span>
                      {queuedCount > 0 && (
                        <span className="text-[9.5px] px-1 rounded bg-emerald-950/80 border border-emerald-400/50 text-emerald-300 font-mono-nums shrink-0 ltr-num">
                          +{queuedCount}
                        </span>
                      )}
                      {(b.inputShortages?.length || 0) > 0 && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[9px] px-1 rounded bg-red-950/85 border border-red-500/50 text-red-300 font-mono-nums shrink-0 ltr-num"
                          title={pickText(language, {
                            en: 'Input shortage reducing output',
                            ar: 'نقص مدخلات يقلل الإنتاج',
                            es: 'Escasez de insumos reduce la producción',
                            zh: '原料短缺导致产出下降',
                          })}
                        >
                          <AlertTriangle className="w-2.5 h-2.5" />
                          -{Math.round((b.shortagePenalty || 0) * 100)}%
                        </span>
                      )}
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 text-[10px] text-[#9FB2B5] font-mono-nums">
                      <span className="whitespace-normal break-normal">{trState(st.id, language, st.nameEn)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <span className={`ltr-num font-bold ${b.weeklyProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatMoney(b.weeklyProfit, false, true)}
                        </span>
                        <InfoTooltip
                          title={pickText(language, { en: 'Profit Breakdown', ar: 'تفصيل الربح', es: 'Desglose de beneficios', zh: '利润明细' })}
                          text={pickText(language, {
                            en: 'Output value at local prices minus inputs and wages.',
                            ar: 'المخرجات بالأسعار المحلية مطروحاً منها المدخلات والأجور.',
                            es: 'Valor de producción a precios locales menos insumos y salarios.',
                            zh: '按本地价格计算的产值减去原料与工资成本。',
                          })}
                          lines={[
                            {
                              label: pickText(language, { en: 'Outputs', ar: 'مخرجات', es: 'Producción', zh: '产出' }),
                              value: formatMoney(b.weeklyOutputValue ?? 0, false, true),
                              tone: 'positive',
                              detail: {
                                title: pickText(language, { en: 'Market Access Impact', ar: 'تأثير الوصول للسوق', es: 'Acceso al mercado', zh: '市场准入影响' }),
                                text: pickText(language, {
                                  en: 'State market access scales how closely local prices match your national market.',
                                  ar: 'الوصول للسوق يحدد نسبة السعر الوطني التي يحصل عليها المبنى محلياً.',
                                  es: 'El acceso al mercado determina qué tanto coinciden los precios locales con el mercado nacional.',
                                  zh: '省市场准入决定本地价格与国家市场的接近程度。',
                                }),
                                lines: [
                                  {
                                    label: trUI('access', language),
                                    value: `${Math.round(st.marketAccess * 100)}%`,
                                    tone: st.marketAccess >= 0.9 ? 'positive' : 'neutral',
                                  },
                                  {
                                    label: pickText(language, { en: 'Occupancy', ar: 'الإشغال', es: 'Ocupación', zh: '雇佣率' }),
                                    value: `${Math.round(b.occupancy * 100)}%`,
                                    tone: 'accent',
                                  },
                                ],
                              },
                            },
                            {
                              label: pickText(language, { en: 'Inputs', ar: 'مدخلات', es: 'Insumos', zh: '原料' }),
                              value: formatMoney(-(b.weeklyInputCost ?? 0), false),
                              tone: 'negative',
                              detail:
                                (b.shortagePenalty || 0) > 0
                                  ? {
                                      title: pickText(language, { en: 'Input Shortage', ar: 'نقص المدخلات', es: 'Escasez de insumos', zh: '原料短缺' }),
                                      text: pickText(language, {
                                        en: 'Scarce input goods reduce this building’s effective output.',
                                        ar: 'قلة توفر بعض السلع تخفض الإنتاج الفعلي لهذا المبنى.',
                                        es: 'La escasez de insumos reduce la producción efectiva.',
                                        zh: '紧缺原料会降低该建筑的实际产出。',
                                      }),
                                      lines: [
                                        {
                                          label: pickText(language, { en: 'Output Penalty', ar: 'عقوبة الإنتاج', es: 'Penalización', zh: '产出惩罚' }),
                                          value: `-${Math.round((b.shortagePenalty || 0) * 100)}%`,
                                          tone: 'negative',
                                        },
                                      ],
                                    }
                                  : undefined,
                            },
                            { label: trUI('wages', language), value: formatMoney(-(b.weeklyWages ?? 0), false), tone: 'negative' },
                          ]}
                        />
                      </span>
                      <span className="hidden min-[440px]:inline ltr-num">
                        · {formatNumber(b.jobsFilled ?? 0, true)}/{formatNumber(b.jobsTotal ?? 0, true)} ({Math.round(b.occupancy * 100)}%)
                      </span>
                    </div>
                  </button>

                  {/* Quick Subsidy + Expand + Accordion chevron */}
                  <div className="flex items-center gap-1 shrink-0">
                    {!def.isGovernmentFunded && canSubsidize && (
                      <button
                        type="button"
                        onClick={() => onToggleSubsidy(st.id, b.typeId)}
                        title={copy.subsidize}
                        className={`w-7 h-7 rounded border flex items-center justify-center transition-colors ${
                          b.subsidized
                            ? 'bg-[#6B4A1E] border-[#E5C785] text-[#FFF1C2]'
                            : 'bg-[#141E20] border-[#C5A25C]/25 text-[#9FB0B3] hover:text-white'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isAtCap}
                      onClick={() => onQueueBuilding(st.id, b.typeId)}
                      title={
                        isAtCap
                          ? pickText(language, { en: 'At deposit cap', ar: 'بلغ الحد الأقصى للموارد', es: 'Límite del yacimiento', zh: '已达矿藏上限' })
                          : copy.expand
                      }
                      className={`w-8 h-7 rounded flex items-center justify-center ${
                        isAtCap
                          ? 'bg-[#12191B] border border-white/15 text-[#5D6B6D] cursor-not-allowed'
                          : 'vic-btn-gold'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedRowKey(isExpanded ? null : key)}
                      className="w-6 h-7 flex items-center justify-center text-[#CFC6B2] hover:text-white"
                      aria-label="Toggle methods"
                    >
                      {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expandable Production Methods Drawer */}
                {isExpanded && (
                  <div className="px-3 pb-2.5 pt-2 border-t border-[#C5A25C]/20 bg-[#121A1D] space-y-1.5">
                    <div className="text-[10px] text-[#C5BDA8]">{copy.productionMethod}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {def.methods.map((pm, idx) => {
                        const locked = pm.requiredTech && !nation.unlockedTechs.includes(pm.requiredTech);
                        const isSelected = b.activeMethodIndex === idx;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            disabled={Boolean(locked)}
                            onClick={() => onChangeMethod(st.id, b.typeId, idx)}
                            className={`px-2.5 py-1 rounded text-[10.5px] font-semibold border transition-colors ${
                              isSelected
                                ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] border-[#E5C785] text-[#F7E5B2]'
                                : locked
                                ? 'bg-[#0F1517] border-white/5 text-[#5D6B6D] cursor-not-allowed'
                                : 'bg-[#192427] border-[#C5A25C]/25 text-[#CFC6B2] hover:border-[#C5A25C]'
                            }`}
                          >
                            {trPM(pm.id, language, pm.nameEn)}
                            {locked ? ' 🔒' : ''}
                          </button>
                        );
                      })}
                    </div>
                    <div className="text-[10px] text-[#9FB2B5] flex flex-wrap items-center gap-1.5 pt-0.5 font-mono-nums">
                      {(Object.entries(activePm.inputs) as Array<[GoodId, number]>).map(([g, v]) => {
                        const isLow = b.inputShortages?.includes(g);
                        const gDef = GOODS[g];
                        return (
                          <span
                            key={`in-${g}`}
                            className={`px-1.5 py-0.5 rounded border ${
                              isLow
                                ? 'bg-red-950/75 border-red-500/60 text-red-200'
                                : 'bg-[#172124] border-white/10 text-[#CFC6B2]'
                            }`}
                          >
                            <span className="ltr-num">-{gDef?.symbol || ''}{Math.round(v * b.level * b.occupancy)}</span>
                          </span>
                        );
                      })}
                      {Object.keys(activePm.outputs).length > 0 && <span className="text-[#7E8E90]">→</span>}
                      {(Object.entries(activePm.outputs) as Array<[GoodId, number]>).map(([g, v]) => {
                        const gDef = GOODS[g];
                        return (
                          <span
                            key={`out-${g}`}
                            className="px-1.5 py-0.5 rounded border bg-emerald-950/45 border-emerald-500/30 text-emerald-200 ltr-num"
                          >
                            +{gDef?.symbol || ''}{Math.round(v * b.level * b.occupancy * (1 - (b.shortagePenalty || 0)))}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
        {rows.length > 120 && (
          <div className="text-center text-[10.5px] text-[#9FB4B8] py-1">
            {pickText(language, {
              en: `Showing first 120 of ${rows.length} buildings — filter by state or search to narrow down.`,
              ar: `يتم عرض أول 120 مبنى من أصل ${rows.length} — استخدم البحث أو اختيار الولاية للتصفية.`,
              es: `Mostrando los primeros 120 de ${rows.length} edificios — filtra por estado o busca.`,
              zh: `显示前 120 个建筑（共 ${rows.length} 个）— 请按州或搜索筛选。`,
            })}
          </div>
        )}
      </div>

      {/* Bottom Building Registry Quick-Construct Tray (matching Image 3!) */}
      {activeState && (
        <div className="vic-card p-3 rounded space-y-2 border-[#C5A25C]/45">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#F5DC93]">
              {copy.buildHere} ({trState(activeState.id, language, activeState.nameEn)})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(BUILDINGS) as BuildingTypeId[]).map((bt) => {
              if (bt === 'railway' && !nation.unlockedTechs.includes('railways')) return null;
              const def = BUILDINGS[bt];
              const cap = def.requiresResourceCap ? getStateDepositCap(activeState, def.requiresResourceCap) : Infinity;
              const lv = activeState.buildings.find((b) => b.typeId === bt)?.level || 0;
              const qCount = nation.constructionQueue.filter(
                (c) => c.stateId === activeState.id && c.buildingTypeId === bt
              ).length;
              const blocked = Number.isFinite(cap) && (cap <= 0 || lv + qCount >= cap);
              return (
                <button
                  key={bt}
                  type="button"
                  disabled={blocked}
                  onClick={() => onQueueBuilding(activeState.id, bt)}
                  title={
                    blocked
                      ? cap <= 0
                        ? pickText(language, {
                            en: 'Deposit unavailable in this state',
                            ar: 'المورد غير متوفر في هذه الولاية',
                            es: 'Yacimiento no disponible en este estado',
                            zh: '该州无此矿藏',
                          })
                        : pickText(language, {
                            en: 'At deposit cap',
                            ar: 'بلغ الحد الأقصى',
                            es: 'Límite alcanzado',
                            zh: '已达上限',
                          })
                      : undefined
                  }
                  className={`px-2.5 py-1.5 rounded text-[10.5px] font-bold border transition-colors whitespace-nowrap ${
                    blocked
                      ? 'bg-[#0F1517] border-white/10 text-[#5C6A6D] cursor-not-allowed opacity-60'
                      : 'bg-[#162124] border-[#C5A25C]/30 hover:border-[#E5C785] text-[#F2EBDC]'
                  }`}
                >
                  + {trBuilding(bt, language, def.nameEn)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
