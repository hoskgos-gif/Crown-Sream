import React from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import { GOODS } from '../data/world1836';
import { TARIFF_STANCE_DEFS } from '../data/victoriaSystems';
import { pickText, t } from '../data/i18n';
import { trGood, trNation, trTariff } from '../data/translations';
import { GoodId, Language, NationData, TariffStance } from '../types/game';
import { soundFX } from '../utils/audio';
import { InfoTooltip } from './InfoTooltip';

type MarketCatFilter = 'all' | 'staple' | 'industrial' | 'resource' | 'luxury' | 'military';
const RESOURCE_GOODS = new Set<GoodId>(['wood', 'coal', 'iron', 'sulfur', 'lead', 'gold', 'oil']);
const LUXURY_GOODS = new Set<GoodId>(['furniture', 'gold', 'paper']);
const MILITARY_GOODS = new Set<GoodId>(['arms', 'artillery']);

interface EconomyMarketPanelProps {
  language: Language;
  nation: NationData;
  allNations: Record<string, NationData>;
  onCreateTradeRoute: (goodId: GoodId, partnerId: string, direction: 'import' | 'export') => void;
  onRemoveTradeRoute: (routeId: string) => void;
  onSetTariffStance?: (stance: TariffStance) => void;
}

export const EconomyMarketPanel: React.FC<EconomyMarketPanelProps> = ({
  language,
  nation,
  allNations,
  onCreateTradeRoute,
  onRemoveTradeRoute,
  onSetTariffStance,
}) => {
  const copy = t(language);
  const currentTariff = nation.tariffStance || 'balanced';
  const [newGood, setNewGood] = React.useState<GoodId>('coal');
  const [newPartner, setNewPartner] = React.useState<string>(
    Object.keys(allNations).find((id) => id !== nation.id) || 'gbr'
  );
  React.useEffect(() => {
    if (newPartner === nation.id || !allNations[newPartner]) {
      const nextPartner = Object.keys(allNations).find((id) => id !== nation.id);
      if (nextPartner) setNewPartner(nextPartner);
    }
  }, [nation.id, newPartner, allNations]);
  const [newDirection, setNewDirection] = React.useState<'import' | 'export'>('import');

  const [subTab, setSubTab] = React.useState<'goods' | 'routes'>('goods');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [catFilter, setCatFilter] = React.useState<MarketCatFilter>('all');
  const q = searchQuery.trim().toLowerCase();
  const goodsList = Object.values(nation.market)
    .filter((mg) => {
      const g = GOODS[mg.goodId];
      if (!g) return false;
      if (catFilter === 'staple' && g.category !== 'staple') return false;
      if (catFilter === 'industrial' && g.category !== 'industrial') return false;
      if (catFilter === 'resource' && !RESOURCE_GOODS.has(mg.goodId)) return false;
      if (catFilter === 'luxury' && !LUXURY_GOODS.has(mg.goodId)) return false;
      if (catFilter === 'military' && !MILITARY_GOODS.has(mg.goodId)) return false;
      if (!q) return true;
      return (
        g.nameAr.toLowerCase().includes(q) ||
        g.nameEn.toLowerCase().includes(q) ||
        trGood(mg.goodId, language, g.nameEn).toLowerCase().includes(q)
      );
    })
    .sort((a, b) => Number(Boolean(b.shortage)) - Number(Boolean(a.shortage)) || Math.abs(b.priceDeltaPct) - Math.abs(a.priceDeltaPct));
  const shortageCount = Object.values(nation.market).filter((m) => m.shortage).length;
  const partners = Object.values(allNations).filter((n) => n.id !== nation.id);

  return (
    <div className="space-y-4">
      {/* Victoria 3 Market Sub-Tabs */}
      <div className="grid grid-cols-2 bg-[#141D20] border-b border-[#C5A25C]/35 rounded-t text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubTab('goods')}
          className={`py-2 border-b-2 transition-colors ${
            subTab === 'goods' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]' : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          {pickText(language, { en: 'Market Goods', ar: 'سلع السوق', es: 'Bienes del Mercado', zh: '市场商品' })}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('routes')}
          className={`py-2 border-b-2 transition-colors ${
            subTab === 'routes' ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]' : 'border-transparent text-[#9FA9A9] hover:text-white'
          }`}
        >
          {pickText(language, {
            en: `Trade Routes (${nation.tradeRoutes.length})`,
            ar: `التجارة والجمارك (${nation.tradeRoutes.length})`,
            es: `Rutas y Aranceles (${nation.tradeRoutes.length})`,
            zh: `贸易与关税 (${nation.tradeRoutes.length})`,
          })}
        </button>
      </div>

      {/* Advanced Market Price Index Strip */}
      {nation.econMetrics && (
        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <div className="vic-card p-2.5 rounded">
            <div className="text-[#B8B09C] flex items-center gap-1">
              <span>{pickText(language, { en: 'Price Index', ar: 'مؤشر الأسعار', es: 'Índice de Precios', zh: '价格指数' })}</span>
              <InfoTooltip
                title={pickText(language, { en: 'Market Price Index', ar: 'مؤشر الأسعار', es: 'Índice de Precios', zh: '市场价格指数' })}
                text={pickText(language, {
                  en: 'Average ratio of current prices to 1836 base prices (100.0 = baseline).',
                  ar: 'متوسط أسعار السوق مقارنة بأسعار الأساس (100.0).',
                  es: 'Promedio de precios actuales frente a la base de 1836 (100.0).',
                  zh: '当前价格相对 1836 年基准价的平均值（100.0 = 基准）。',
                })}
              />
            </div>
            <div className={`font-mono-nums font-bold text-sm mt-0.5 ltr-num ${nation.econMetrics.inflationIndex > 110 ? 'text-amber-300' : 'text-emerald-400'}`}>
              {nation.econMetrics.inflationIndex.toFixed(1)}
            </div>
          </div>
          <div className="vic-card p-2.5 rounded">
            <div className="text-[#B8B09C] flex items-center gap-1">
              <span>{pickText(language, { en: 'Shortages', ar: 'نقص سلع', es: 'Escasez', zh: '短缺商品' })}</span>
              <InfoTooltip
                title={pickText(language, { en: 'Market Shortages', ar: 'نقص السلع', es: 'Escasez de Mercado', zh: '市场短缺' })}
                text={pickText(language, {
                  en: 'When supply falls below 65% of demand, shortages raise prices and cut output in dependent buildings and pop living standards.',
                  ar: 'السلع التي يقل عرضها عن 65% من الطلب تسبب نقصاً يخفض إنتاج المصانع ويزيد معاناة السكان.',
                  es: 'Si la oferta cae bajo el 65% de la demanda, suben precios y baja la producción.',
                  zh: '当供给低于需求的 65% 时，会出现短缺并推高价格、降低产出和生活水平。',
                })}
              />
            </div>
            <div className={`font-mono-nums font-bold text-sm mt-0.5 ltr-num ${shortageCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {shortageCount}
            </div>
          </div>
          <div className="vic-card p-2.5 rounded">
            <div className="text-[#B8B09C] flex items-center gap-1">
              <span>{pickText(language, { en: 'Occupancy', ar: 'إشغال المصانع', es: 'Ocupación', zh: '雇佣率' })}</span>
              <InfoTooltip
                title={pickText(language, { en: 'Average Building Occupancy', ar: 'متوسط الإشغال', es: 'Ocupación Media', zh: '平均建筑雇佣率' })}
                text={pickText(language, {
                  en: 'Profitable buildings hire up to 100%; losing or shortage-hit buildings gradually shed workers back to the peasant pool.',
                  ar: 'ينخفض الإشغال تدريجياً عند الخسارة أو نقص المدخلات وينتقل العمال نحو المزارع والمهن الأخرى.',
                  es: 'Los edificios rentables contratan hasta 100%; los que pierden dinero reducen personal.',
                  zh: '盈利建筑可招满员工；亏损或短缺建筑将逐步裁员回到农村。',
                })}
              />
            </div>
            <div className="font-mono-nums font-bold text-sm text-[#7FC4DA] mt-0.5 ltr-num">
              {nation.econMetrics.avgOccupancyPct}%
            </div>
          </div>
        </div>
      )}

      {/* Victoria 3 Market-Wide Tariff Policy Stance */}
      {onSetTariffStance && (
        <div className="vic-card p-3 rounded-md space-y-2">
          <div className="text-[11px] font-bold text-[#E5C785]">
            {pickText(language, { en: 'Market Tariff Policy', ar: 'سياسة الرسوم الجمركية', es: 'Política Arancelaria', zh: '市场关税政策' })}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {TARIFF_STANCE_DEFS.map((td) => (
              <button
                key={td.id}
                type="button"
                onClick={() => {
                  soundFX.playWaxSeal();
                  onSetTariffStance(td.id);
                }}
                title={trTariff(td.id, language, 'desc', td.descEn)}
                className={`py-2 px-1.5 rounded text-[10.5px] font-bold border transition-colors ${
                  currentTariff === td.id
                    ? 'vic-btn-gold'
                    : 'bg-[#131D1F] border-[#C5A25C]/25 text-[#CFC6B2] hover:border-[#C5A25C]/70'
                }`}
              >
                {trTariff(td.id, language, 'name', td.nameEn)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* National Market Ledger */}
      {subTab === 'goods' && (
      <div className="space-y-2.5">
        <div className="space-y-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={pickText(language, { en: 'Search goods...', ar: 'ابحث عن سلعة...', es: 'Buscar bienes...', zh: '搜索商品...' })}
            className="w-full bg-[#131C1E] border border-[#C5A25C]/30 rounded px-2.5 py-1.5 text-xs text-[#F5EBD4] placeholder:text-[#7E8C8C] focus:border-[#E5C785] focus:outline-none"
          />
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', en: 'All', ar: 'الكل', es: 'Todo', zh: '全部' },
                { id: 'staple', en: 'Staple', ar: 'أساسية', es: 'Básico', zh: '民生' },
                { id: 'industrial', en: 'Industrial', ar: 'صناعية', es: 'Ind.', zh: '工业' },
                { id: 'resource', en: 'Resource', ar: 'موارد', es: 'Recursos', zh: '资源' },
                { id: 'luxury', en: 'Luxury', ar: 'فاخرة', es: 'Lujo', zh: '奢侈' },
                { id: 'military', en: 'Military', ar: 'عسكرية', es: 'Militar', zh: '军用' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setCatFilter(c.id);
                }}
                className={`min-h-[28px] px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                  catFilter === c.id
                    ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] text-[#F5DC93] border-[#E5C785]'
                    : 'vic-card text-[#CFC6B2] border-[#C5A25C]/25'
                }`}
              >
                {pickText(language, c)}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto bg-[#151F21] border border-[#C5A25C]/35 rounded-md shadow-inner">
          <table className="w-full min-w-[600px] text-[11px] text-start">
            <thead className="bg-[#233235] text-[#DFC37E] border-b border-[#C5A25C]/30">
              <tr>
                <th className="py-2 px-2.5 text-start font-display font-bold whitespace-nowrap">{copy.goodsName}</th>
                <th className="py-2 px-1.5 text-end font-semibold whitespace-nowrap">{copy.marketPrice}</th>
                <th className="py-2 px-1.5 text-center font-semibold whitespace-nowrap">{pickText(language, { en: 'Trend', ar: 'الاتجاه', es: 'Tend.', zh: '趋势' })}</th>
                <th className="py-2 px-1.5 text-end font-semibold whitespace-nowrap">% Δ</th>
                <th className="py-2 px-1.5 text-end font-semibold whitespace-nowrap">{pickText(language, { en: 'Supply', ar: 'عرض', es: 'Oferta', zh: '供给' })}</th>
                <th className="py-2 px-1.5 text-end font-semibold whitespace-nowrap">{pickText(language, { en: 'Demand', ar: 'طلب', es: 'Demanda', zh: '需求' })}</th>
                <th className="py-2 px-1.5 text-end font-semibold whitespace-nowrap">{pickText(language, { en: 'Imports', ar: 'استيراد', es: 'Imp.', zh: '进口' })}</th>
                <th className="py-2 px-2 text-end font-semibold whitespace-nowrap">{pickText(language, { en: 'Exports', ar: 'تصدير', es: 'Exp.', zh: '出口' })}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A25C]/10">
              {goodsList.map((mg) => {
                const def = GOODS[mg.goodId];
                const barPct = Math.min(100, Math.abs(mg.priceDeltaPct) * 1.4);
                const imports = mg.imports ?? 0;
                const exports = mg.exports ?? 0;
                const hist = mg.priceHistory && mg.priceHistory.length > 1 ? mg.priceHistory : [mg.basePrice, mg.currentPrice];
                const prevP = mg.prevPrice ?? hist[hist.length - 2] ?? mg.currentPrice;
                const stepDiff = Number((mg.currentPrice - prevP).toFixed(1));
                const hMin = Math.min(...hist, mg.basePrice * 0.9);
                const hMax = Math.max(...hist, mg.basePrice * 1.1);
                const hSpan = Math.max(0.5, hMax - hMin);
                const sparkPts = hist
                  .map((v, i) => {
                    const x = hist.length <= 1 ? 26 : (i / (hist.length - 1)) * 52;
                    const y = 18 - ((v - hMin) / hSpan) * 16;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                const baseLineY = (18 - ((mg.basePrice - hMin) / hSpan) * 16).toFixed(1);
                const strokeColor =
                  mg.currentPrice > prevP + 0.04
                    ? '#FBBF24'
                    : mg.currentPrice < prevP - 0.04
                    ? '#38BDF8'
                    : '#94A3B8';

                const demandTooltipLines = [
                  { label: pickText(language, { en: 'Base Price', ar: 'السعر الأساسي', es: 'Precio base', zh: '基准价' }), value: `£${mg.basePrice}` },
                  { label: pickText(language, { en: 'Min / Max', ar: 'الحد الأدنى/الأعلى', es: 'Mín / Máx', zh: '下限/上限' }), value: `£${(mg.basePrice * 0.25).toFixed(1)} – £${(mg.basePrice * 1.75).toFixed(1)}` },
                  { label: pickText(language, { en: 'Pop Demand', ar: 'طلب السكان', es: 'Población', zh: '人口需求' }), value: `${mg.popDemand ?? 0}` },
                  { label: pickText(language, { en: 'Buildings', ar: 'طلب المصانع', es: 'Edificios', zh: '建筑需求' }), value: `${mg.buildingDemand ?? 0}` },
                  { label: pickText(language, { en: 'Construction', ar: 'طلب البناء', es: 'Construcción', zh: '建造需求' }), value: `${mg.constructionDemand ?? 0}` },
                  { label: pickText(language, { en: 'Army Upkeep', ar: 'إمداد الجيش', es: 'Ejército', zh: '军队补给' }), value: `${mg.armyDemand ?? 0}` },
                  { label: pickText(language, { en: 'Weekly Move', ar: 'التغير الأسبوعي', es: 'Cambio sem.', zh: '周变动' }), value: `${stepDiff >= 0 ? '+' : ''}£${stepDiff}` },
                ];

                return (
                  <tr key={mg.goodId} className={mg.shortage ? 'bg-red-950/25 hover:bg-red-950/35' : 'hover:bg-white/[0.04]'}>
                    <td className="py-2 px-2.5 font-semibold text-[#EAE4D6] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <span>{def.symbol}</span>
                        <span>{trGood(mg.goodId, language, def.nameEn)}</span>
                        {mg.shortage && (
                          <InfoTooltip
                            iconOnly
                            title={pickText(language, { en: 'Active Shortage', ar: 'نقص حاد في السوق', es: 'Escasez Activa', zh: '严重短缺' })}
                            text={pickText(language, {
                              en: `Supply (${mg.sellOrders}) is below 65% of demand (${mg.buyOrders}). Raises prices and penalizes dependent buildings.`,
                              ar: `العرض (${mg.sellOrders}) أقل من 65% من الطلب (${mg.buyOrders}). يرفع السعر ويقلل كفاءة المصانع المعتمدة عليه.`,
                              es: `Oferta (${mg.sellOrders}) bajo el 65% de demanda (${mg.buyOrders}).`,
                              zh: `供给 (${mg.sellOrders}) 低于需求 (${mg.buyOrders}) 的 65%。`,
                            })}
                            lines={[
                              {
                                label: pickText(language, { en: 'Severity', ar: 'حدة النقص', es: 'Gravedad', zh: '严重程度' }),
                                value: `${Math.round((mg.shortageSeverity || 0) * 100)}%`,
                                tone: 'negative',
                              },
                            ]}
                          >
                            <AlertTriangle className="w-3 h-3 text-red-400" />
                          </InfoTooltip>
                        )}
                      </span>
                    </td>
                    <td className="py-2 px-1.5 text-end font-mono-nums whitespace-nowrap">
                      <InfoTooltip
                        title={trGood(mg.goodId, language, def.nameEn)}
                        text={pickText(language, {
                          en: 'Price moves gradually each week from supply and demand across buildings, pops, construction, army, and trade.',
                          ar: 'يتحرك السعر تدريجياً كل أسبوع بناءً على العرض والطلب من المصانع والسكان والبناء والجيش والتجارة.',
                          es: 'El precio varía gradualmente cada semana según oferta y demanda.',
                          zh: '价格每周根据建筑、人口、建造、军队与贸易供需逐步波动。',
                        })}
                        lines={demandTooltipLines}
                      >
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-bold text-[#EAE4D6] ltr-num">
                            £{mg.currentPrice}
                            {stepDiff > 0.04 ? (
                              <span className="text-[9px] text-amber-400 ms-0.5">▲</span>
                            ) : stepDiff < -0.04 ? (
                              <span className="text-[9px] text-sky-400 ms-0.5">▼</span>
                            ) : null}
                          </span>
                          <div dir="ltr" className="w-12 h-1 bg-[#0E1416] rounded-full overflow-hidden relative border border-white/10">
                            <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
                            <div
                              className={`absolute inset-y-0 ${mg.priceDeltaPct >= 0 ? 'left-1/2 bg-amber-400' : 'right-1/2 bg-sky-400'}`}
                              style={{ width: `${barPct / 2}%` }}
                            />
                          </div>
                        </div>
                      </InfoTooltip>
                    </td>
                    <td className="py-1.5 px-1.5 text-center">
                      <svg width="54" height="20" viewBox="0 0 54 20" className="inline-block overflow-visible" aria-hidden="true">
                        <line x1="0" y1={baseLineY} x2="52" y2={baseLineY} stroke="#64748B" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.55" />
                        <polyline fill="none" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" points={sparkPts} />
                        <circle
                          cx={hist.length <= 1 ? 26 : 52}
                          cy={Number((18 - ((mg.currentPrice - hMin) / hSpan) * 16).toFixed(1))}
                          r="2"
                          fill={strokeColor}
                        />
                      </svg>
                    </td>
                    <td
                      className={`py-2 px-1.5 text-end font-mono-nums font-bold whitespace-nowrap ${
                        mg.priceDeltaPct > 15
                          ? 'text-amber-400'
                          : mg.priceDeltaPct < -15
                          ? 'text-sky-400'
                          : 'text-[#8E9AA9]'
                      }`}
                    >
                      <span className="ltr-num">
                        {mg.priceDeltaPct >= 0 ? `+${mg.priceDeltaPct}%` : `${mg.priceDeltaPct}%`}
                      </span>
                    </td>
                    <td className="py-2 px-1.5 text-end font-mono-nums text-[#C9C1AD]">
                      <span className="ltr-num">{mg.sellOrders}</span>
                    </td>
                    <td className="py-2 px-1.5 text-end font-mono-nums text-[#C9C1AD]">
                      <span className="ltr-num">{mg.buyOrders}</span>
                    </td>
                    <td className={`py-2 px-1.5 text-end font-mono-nums ${imports > 0 ? 'text-sky-300 font-bold' : 'text-[#6E7D7F]'}`}>
                      <span className="ltr-num">{imports}</span>
                    </td>
                    <td className={`py-2 px-2 text-end font-mono-nums ${exports > 0 ? 'text-emerald-300 font-bold' : 'text-[#6E7D7F]'}`}>
                      <span className="ltr-num">{exports}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Create Trade Route */}
      {subTab === 'routes' && (
      <>
      <div className="vic-card p-4 rounded-md border-[#C5A25C]/40 space-y-3">
        <h3 className="font-display text-xs font-bold text-[#E5C785]">{copy.createTradeRoute}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={newGood}
            onChange={(e) => setNewGood(e.target.value as GoodId)}
            className="min-h-[38px] bg-[#131C1E] border border-[#C5A25C]/35 rounded px-2.5 py-2 text-xs text-[#F2EBDC] focus:border-[#E5C785] focus:outline-none"
          >
            {(Object.keys(GOODS) as GoodId[]).map((g) => (
              <option key={g} value={g}>
                {trGood(g, language, GOODS[g].nameEn)} (£{nation.market[g]?.currentPrice ?? GOODS[g].basePrice})
              </option>
            ))}
          </select>

          <select
            value={newPartner}
            onChange={(e) => setNewPartner(e.target.value)}
            className="min-h-[38px] bg-[#131C1E] border border-[#C5A25C]/35 rounded px-2.5 py-2 text-xs text-[#F2EBDC] focus:border-[#E5C785] focus:outline-none"
          >
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {trNation(p.id, language, p.nameEn)}
              </option>
            ))}
          </select>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setNewDirection('import')}
              className={`flex-1 min-h-[38px] py-2 rounded text-xs font-bold border transition-colors ${
                newDirection === 'import'
                  ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] text-[#F5DC93] border-[#E5C785]'
                  : 'bg-[#131C1E] text-[#CFC6B2] border-[#C5A25C]/25 hover:border-[#C5A25C]/60'
              }`}
            >
              {copy.importGood}
            </button>
            <button
              type="button"
              onClick={() => setNewDirection('export')}
              className={`flex-1 min-h-[38px] py-2 rounded text-xs font-bold border transition-colors ${
                newDirection === 'export'
                  ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] text-[#F5DC93] border-[#E5C785]'
                  : 'bg-[#131C1E] text-[#CFC6B2] border-[#C5A25C]/25 hover:border-[#C5A25C]/60'
              }`}
            >
              {copy.exportGood}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onCreateTradeRoute(newGood, newPartner, newDirection)}
          className="vic-btn-gold w-full min-h-[40px] py-2.5 rounded font-display font-bold text-xs transition-colors"
        >
          {copy.createTradeRoute}
        </button>
      </div>

      {/* Active Trade Routes */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#C8A45D]">{copy.tradeRoutes}</h3>
        {nation.tradeRoutes.length === 0 ? (
          <div className="text-xs text-[#8E9AA9]">
            {pickText(language, {
              en: 'No active trade routes.',
              ar: 'لا توجد طرق تجارية نشطة.',
              es: 'No hay rutas comerciales activas.',
              zh: '暂无活跃贸易路线。',
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {nation.tradeRoutes.map((tr) => {
              const gDef = GOODS[tr.goodId];
              const partner = allNations[tr.partnerId];
              return (
                <div
                  key={tr.id}
                  className="vic-card flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {tr.direction === 'import' ? (
                      <ArrowDownLeft className="w-4 h-4 text-[#7FC4DA] shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                        {tr.direction === 'import' ? copy.importGood : copy.exportGood}:{' '}
                        {trGood(tr.goodId, language, gDef.nameEn)} (<span className="ltr-num">{tr.volume}</span>)
                      </div>
                      <div className="text-[11px] text-[#B8B09C] whitespace-normal break-normal">
                        {copy.partnerNation}: {partner ? trNation(partner.id, language, partner.nameEn) : tr.partnerId}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono-nums font-bold text-emerald-400 ltr-num">
                      +£{tr.weeklyProfit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveTradeRoute(tr.id)}
                      aria-label="Remove route"
                      className="w-8 h-8 rounded flex items-center justify-center text-[#B8B09C] hover:text-red-300 hover:bg-red-950/50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
};
