import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Hammer, Star, X } from 'lucide-react';
import { BUILDINGS } from '../data/world1836';
import { t } from '../data/i18n';
import { formatNumber } from '../engine/simulation';
import {
  BuildingTypeId,
  Language,
  MapMode,
  NationData,
  StateData,
} from '../types/game';

interface StrategicMapProps {
  language: Language;
  mapMode: MapMode;
  playerNationId: string;
  nations: Record<string, NationData>;
  states: Record<string, StateData>;
  selectedStateId: string | null;
  onSelectState: (stateId: string | null) => void;
  onSetMapMode: (mode: MapMode) => void;
  onQueueBuilding: (stateId: string, buildingTypeId: BuildingTypeId) => void;
  onLaunchPlayFromState: (targetNationId: string, targetStateId: string) => void;
}

export const StrategicMap: React.FC<StrategicMapProps> = ({
  language,
  mapMode,
  playerNationId,
  nations,
  states,
  selectedStateId,
  onSelectState,
  onSetMapMode,
  onQueueBuilding,
  onLaunchPlayFromState,
}) => {
  const copy = t(language);
  const [zoom, setZoom] = React.useState(1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const dragStart = React.useRef({ x: 0, y: 0 });
  const [hoveredStateId, setHoveredStateId] = React.useState<string | null>(null);

  const getFillColor = (st: StateData): string => {
    const owner = nations[st.ownerId];
    if (mapMode === 'political') {
      return owner ? owner.mapColor : '#475569';
    }
    if (mapMode === 'gdp') {
      const intensity = Math.min(1, st.gdp / 1_200_000);
      return `rgb(${Math.round(30 + intensity * 45)}, ${Math.round(58 + intensity * 145)}, ${Math.round(62 + intensity * 40)})`;
    }
    if (mapMode === 'sol') {
      const ratio = Math.max(0, Math.min(1, (st.sol - 6) / 10));
      return `rgb(${Math.round(165 - ratio * 115)}, ${Math.round(70 + ratio * 125)}, ${Math.round(58 + ratio * 45)})`;
    }
    if (mapMode === 'population') {
      const ratio = Math.min(1, st.population / 8_500_000);
      return `rgb(${Math.round(48 + ratio * 155)}, ${Math.round(58 + ratio * 95)}, ${Math.round(92 - ratio * 30)})`;
    }
    // diplomatic
    if (st.ownerId === playerNationId) return '#2E7D5B';
    const rel = nations[playerNationId]?.relations[st.ownerId]?.score ?? 0;
    if (rel >= 20) return '#3B82A6';
    if (rel <= -20) return '#A63B3B';
    return '#64748B';
  };

  const selectedState = selectedStateId ? states[selectedStateId] : null;
  const hoveredState = hoveredStateId ? states[hoveredStateId] : null;
  const playerNation = nations[playerNationId];

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('path')) return;
    setDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  };

  const handleMouseUp = () => setDragging(false);

  const buildableTypes: BuildingTypeId[] = [
    'farm', 'logging', 'coal_mine', 'iron_mine',
    'tooling', 'steel_mill', 'motor_works', 'textile',
    'furniture_workshop', 'paper_mill', 'arms_factory', 'artillery_foundry',
    'construction_sector', 'university', 'barracks', 'railway',
  ];

  return (
    <div
      className="relative flex-1 h-full overflow-hidden bg-[#101A26] select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Cartographic Ocean Grid Background */}
      <svg
        viewBox="0 0 960 550"
        className="w-full h-full cursor-grab active:cursor-grabbing transition-transform duration-75"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <defs>
          <pattern id="atlasGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#C8A45D" strokeOpacity="0.06" strokeWidth="0.7" />
          </pattern>
          <radialGradient id="oceanGlow" cx="50%" cy="48%" r="60%">
            <stop offset="0%" stopColor="#1B2C3E" />
            <stop offset="100%" stopColor="#0D1620" />
          </radialGradient>
        </defs>

        <rect x="-200" y="-200" width="1400" height="950" fill="url(#oceanGlow)" />
        <rect x="-200" y="-200" width="1400" height="950" fill="url(#atlasGrid)" />

        {/* Decorative Atlantic & Far East Inset Frames */}
        <rect x="20" y="142" width="106" height="206" rx="4" fill="#0F1925" stroke="#C8A45D" strokeOpacity="0.3" strokeDasharray="4 3" />
        <text x="73" y="155" textAnchor="middle" fill="#C8A45D" fontSize="9" fontWeight="600" opacity="0.85">
          {language === 'ar' ? 'أمريكا الشمالية' : 'NORTH AMERICA'}
        </text>

        <rect x="720" y="200" width="218" height="184" rx="4" fill="#0F1925" stroke="#C8A45D" strokeOpacity="0.3" strokeDasharray="4 3" />
        <text x="829" y="213" textAnchor="middle" fill="#C8A45D" fontSize="9" fontWeight="600" opacity="0.85">
          {language === 'ar' ? 'أرخبيل اليابان' : 'JAPANESE ARCHIPELAGO'}
        </text>

        {/* Sea Labels */}
        <text x="370" y="345" textAnchor="middle" fill="#6F869E" fontSize="11" fontStyle="italic" opacity="0.65">
          {language === 'ar' ? 'البحر الأبيض المتوسط' : 'Mediterranean Sea'}
        </text>
        <text x="150" y="310" textAnchor="middle" fill="#6F869E" fontSize="10" fontStyle="italic" opacity="0.55">
          {language === 'ar' ? 'المحيط الأطلسي' : 'Atlantic Ocean'}
        </text>
        <text x="565" y="280" textAnchor="middle" fill="#6F869E" fontSize="9" fontStyle="italic" opacity="0.55">
          {language === 'ar' ? 'البحر الأسود' : 'Black Sea'}
        </text>

        {/* States Polygons */}
        {Object.values(states).map((st) => {
          const isSelected = selectedStateId === st.id;
          const isHovered = hoveredStateId === st.id;
          const isPlayer = st.ownerId === playerNationId;
          const isBuildingHere = nations[st.ownerId]?.constructionQueue.some((c) => c.stateId === st.id);

          return (
            <g
              key={st.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectState(st.id);
              }}
              onMouseEnter={() => setHoveredStateId(st.id)}
              onMouseLeave={() => setHoveredStateId((prev) => (prev === st.id ? null : prev))}
              className="cursor-pointer"
            >
              <path
                d={st.svgPath}
                fill={getFillColor(st)}
                fillOpacity={isHovered || isSelected ? 0.96 : 0.82}
                stroke={isSelected ? '#F5D68A' : isPlayer ? '#E5C785' : '#0E151E'}
                strokeWidth={isSelected ? 2.4 : isPlayer ? 1.4 : 1.0}
                className="transition-opacity duration-150"
              />
              {/* Capital Star */}
              {st.isCapital && (
                <circle
                  cx={st.labelX}
                  cy={st.labelY - 12}
                  r={3.2}
                  fill="#F5D68A"
                  stroke="#11161E"
                  strokeWidth="0.8"
                />
              )}
              {/* State Name Label */}
              <text
                x={st.labelX}
                y={st.labelY + 2}
                textAnchor="middle"
                fill="#F8F5EC"
                fontSize="8.5"
                fontWeight="700"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
                pointerEvents="none"
              >
                {language === 'ar' ? st.nameAr.split('(')[0].trim() : st.nameEn}
              </text>
              {isBuildingHere && (
                <circle cx={st.labelX} cy={st.labelY + 12} r={3} fill="#34D399" stroke="#11161E" strokeWidth="0.7" />
              )}
            </g>
          );
        })}
      </svg>

      {/* Map Mode Switcher (Bottom Center) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-[#131922]/95 border border-[#C8A45D]/30 rounded-lg p-1 shadow-xl">
        {(['political', 'gdp', 'sol', 'population', 'diplomatic'] as MapMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onSetMapMode(mode)}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
              mapMode === mode
                ? 'bg-[#C8A45D] text-[#11161E]'
                : 'text-[#B8B0A0] hover:text-[#EAE4D6] hover:bg-white/5'
            }`}
          >
            {copy.mapModes[mode]}
          </button>
        ))}
      </div>

      {/* Zoom Controls (Bottom Right/Left) */}
      <div className="absolute bottom-4 end-4 z-10 flex flex-col gap-1 bg-[#131922]/90 border border-[#C8A45D]/25 rounded-md p-1">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
          aria-label="Zoom in"
          className="p-2 text-[#EAE4D6] hover:bg-white/10 rounded"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
          aria-label="Zoom out"
          className="p-2 text-[#EAE4D6] hover:bg-white/10 rounded"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          aria-label="Reset map"
          className="p-2 text-[#EAE4D6] hover:bg-white/10 rounded"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoveredState && hoveredState.id !== selectedStateId && (
        <div className="pointer-events-none absolute top-4 start-4 z-10 bg-[#131922]/95 border border-[#C8A45D]/35 rounded-md px-3.5 py-2.5 shadow-lg max-w-xs">
          <div className="text-xs font-bold text-[#F3EDE0]">
            {language === 'ar' ? hoveredState.nameAr : hoveredState.nameEn}
          </div>
          <div className="text-[11px] text-[#C8A45D] mt-0.5">
            {language === 'ar' ? nations[hoveredState.ownerId]?.nameAr : nations[hoveredState.ownerId]?.nameEn}
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#B8B0A0] font-mono-nums">
            <span>{copy.population}: {formatNumber(hoveredState.population, true)}</span>
            <span>·</span>
            <span>{copy.sol}: {hoveredState.sol}</span>
          </div>
        </div>
      )}

      {/* Selected State Inspector Drawer */}
      {selectedState && (
        <div className="absolute top-3 end-3 bottom-16 w-80 lg:w-96 z-20 bg-[#131922]/95 border border-[#C8A45D]/35 rounded-lg shadow-2xl flex flex-col overflow-hidden backdrop-blur-sm">
          <div className="px-4 py-3 border-b border-[#C8A45D]/20 flex items-center justify-between gap-2 bg-[#18202B]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {selectedState.isCapital && <Star className="w-3.5 h-3.5 text-[#E5C785] shrink-0" />}
                <h3 className="text-sm font-bold text-[#F6EFE0] whitespace-normal break-normal">
                  {language === 'ar' ? selectedState.nameAr : selectedState.nameEn}
                </h3>
              </div>
              <div className="text-xs text-[#C8A45D] whitespace-normal break-normal">
                {language === 'ar' ? nations[selectedState.ownerId]?.nameAr : nations[selectedState.ownerId]?.nameEn}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectState(null)}
              aria-label="Close"
              className="p-1.5 rounded text-[#9AA5B4] hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* State Metrics */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#1A222D] p-2.5 rounded border border-white/5">
                <div className="text-[#8E9AA9]">{copy.population}</div>
                <div className="font-mono-nums font-bold text-[#EAE4D6] mt-0.5">
                  {formatNumber(selectedState.population, true)}
                </div>
              </div>
              <div className="bg-[#1A222D] p-2.5 rounded border border-white/5">
                <div className="text-[#8E9AA9]">{copy.gdp}</div>
                <div className="font-mono-nums font-bold text-[#E5C785] mt-0.5">
                  £{formatNumber(selectedState.gdp, true)}
                </div>
              </div>
              <div className="bg-[#1A222D] p-2.5 rounded border border-white/5">
                <div className="text-[#8E9AA9]">{copy.sol}</div>
                <div className="font-mono-nums font-bold text-[#EAE4D6] mt-0.5">
                  {selectedState.sol}
                </div>
              </div>
              <div className="bg-[#1A222D] p-2.5 rounded border border-white/5">
                <div className="text-[#8E9AA9]">{copy.marketAccess}</div>
                <div className="font-mono-nums font-bold text-emerald-400 mt-0.5">
                  {Math.round(selectedState.marketAccess * 100)}%
                </div>
              </div>
            </div>

            {/* Existing Buildings */}
            <div>
              <div className="text-xs font-bold text-[#C8A45D] mb-2">
                {language === 'ar' ? 'المنشآت القائمة' : 'Active Buildings'}
              </div>
              <div className="space-y-1.5">
                {selectedState.buildings.map((b) => {
                  const def = BUILDINGS[b.typeId];
                  if (!def) return null;
                  const pm = def.methods[b.activeMethodIndex] || def.methods[0];
                  return (
                    <div
                      key={b.typeId}
                      className="flex items-center justify-between gap-2 bg-[#19212C] px-3 py-2 rounded border border-white/5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#EAE4D6] whitespace-normal break-normal">
                          {language === 'ar' ? def.nameAr : def.nameEn}
                        </div>
                        <div className="text-[11px] text-[#8E9AA9] whitespace-normal break-normal">
                          {language === 'ar' ? pm.nameAr : pm.nameEn}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-nums font-bold text-[#E5C785]">Lv.{b.level}</span>
                        {selectedState.ownerId === playerNationId && (
                          <button
                            type="button"
                            onClick={() => onQueueBuilding(selectedState.id, b.typeId)}
                            className="px-2 py-1 rounded bg-[#C8A45D]/20 hover:bg-[#C8A45D] hover:text-[#11161E] text-[#E5C785] font-semibold transition-colors whitespace-nowrap"
                          >
                            +1
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Construct New Building or Foreign Action */}
            {selectedState.ownerId === playerNationId ? (
              <div>
                <div className="text-xs font-bold text-[#C8A45D] mb-2 flex items-center gap-1.5">
                  <Hammer className="w-3.5 h-3.5" />
                  <span>{copy.buildHere}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {buildableTypes.map((bt) => {
                    const def = BUILDINGS[bt];
                    const hasRailTech = bt !== 'railway' || playerNation?.unlockedTechs.includes('railways');
                    if (!hasRailTech) return null;
                    return (
                      <button
                        key={bt}
                        type="button"
                        onClick={() => onQueueBuilding(selectedState.id, bt)}
                        className="text-start px-2.5 py-2 rounded border border-white/10 bg-[#18202B] hover:border-[#C8A45D]/60 hover:bg-[#202B3A] text-xs transition-colors"
                      >
                        <div className="font-semibold text-[#EAE4D6] whitespace-normal break-normal">
                          {language === 'ar' ? def.nameAr : def.nameEn}
                        </div>
                        <div className="text-[10px] font-mono-nums text-[#8E9AA9]">
                          {def.cost} CP
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-[#18202B] border border-[#C8A45D]/20 rounded p-3 space-y-2.5">
                <p className="text-xs text-[#B8B0A0] leading-relaxed">{copy.foreignStateNote}</p>
                <button
                  type="button"
                  onClick={() => onLaunchPlayFromState(selectedState.ownerId, selectedState.id)}
                  className="w-full py-2 px-3 rounded bg-[#8C2D2D] hover:bg-[#A63737] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  {copy.startDiplomaticPlay} ({copy.wargoalConquer})
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
