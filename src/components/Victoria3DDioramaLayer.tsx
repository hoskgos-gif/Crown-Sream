import React, { useMemo } from 'react';
import { GeoProjection } from 'd3-geo';
import { STATE_GEO_COORDS } from '../data/atlasConfig';
import { StateData } from '../types/game';

interface Victoria3DDioramaLayerProps {
  states: Record<string, StateData>;
  projection: GeoProjection;
  playerNationId: string;
  selectedStateId: string | null;
  detailOpacity: number; // 0 = hidden (world flat atlas), 1 = full Victoria 3 3D diorama
  is3DEnabled: boolean;
  enableSmoke: boolean;
  enableTrains: boolean;
  onSelectState: (stateId: string) => void;
}

/** Major historic rivers rendered on the world map as you zoom in */
const WORLD_RIVERS: Array<Array<[number, number]>> = [
  // Nile (Sudan -> Luxor -> Cairo -> Delta)
  [[32.5, 19.0], [32.8, 24.0], [31.2, 29.8], [30.2, 31.3]],
  // Tigris & Euphrates
  [[39.0, 38.0], [42.0, 35.5], [44.4, 33.3], [48.2, 30.2]],
  // Danube (Germany -> Vienna -> Budapest -> Black Sea)
  [[8.5, 48.0], [16.3, 48.2], [19.0, 47.5], [24.0, 44.0], [29.6, 45.2]],
  // Rhine
  [[8.5, 47.6], [7.8, 49.5], [6.9, 51.1], [4.5, 51.9]],
  // Seine
  [[4.2, 47.5], [2.35, 48.85], [0.1, 49.48]],
  // Thames
  [[-1.3, 51.7], [-0.12, 51.5], [0.8, 51.5]],
  // Volga
  [[35.5, 57.0], [44.0, 56.3], [49.0, 54.0], [44.5, 48.7], [48.0, 46.2]],
  // Mississippi
  [[-93.2, 44.9], [-90.2, 38.6], [-91.1, 32.3], [-89.2, 29.1]],
];

/** Biome styling per state so terrain around buildings feels authentic to Victoria 3 */
const STATE_BIOME: Record<string, 'temperate' | 'desert' | 'highland' | 'steppe' | 'coastal'> = {
  home_counties: 'temperate',
  lancashire: 'coastal',
  scotland: 'highland',
  ile_de_france: 'temperate',
  normandy_north: 'coastal',
  rhone_south: 'highland',
  brandenburg: 'temperate',
  rhineland: 'temperate',
  silesia: 'highland',
  austria_proper: 'highland',
  bohemia: 'highland',
  hungary: 'steppe',
  ingria_petersburg: 'coastal',
  moscow: 'steppe',
  ukraine: 'steppe',
  rumelia_istanbul: 'coastal',
  anatolia: 'highland',
  iraq: 'desert',
  lower_egypt: 'desert',
  upper_egypt: 'desert',
  levant_syria: 'desert',
  new_york: 'coastal',
  pennsylvania: 'highland',
  virginia_south: 'temperate',
  kanto_edo: 'coastal',
  kansai_kyoto: 'highland',
  kyushu: 'highland',
};

/** Intra-empire road & railway network connecting neighboring states */
const ROAD_LINKS: Array<[string, string]> = [
  // Great Britain
  ['home_counties', 'lancashire'],
  ['lancashire', 'scotland'],
  // France
  ['ile_de_france', 'normandy_north'],
  ['ile_de_france', 'rhone_south'],
  // Prussia
  ['rhineland', 'brandenburg'],
  ['brandenburg', 'silesia'],
  // Austria
  ['bohemia', 'austria_proper'],
  ['austria_proper', 'hungary'],
  // Russia
  ['ingria_petersburg', 'moscow'],
  ['moscow', 'ukraine'],
  // Ottoman Empire
  ['rumelia_istanbul', 'anatolia'],
  ['anatolia', 'iraq'],
  // Egypt (Nile Valley + Levant trade corridor)
  ['upper_egypt', 'lower_egypt'],
  ['lower_egypt', 'levant_syria'],
  // Cross-border continental trunk highways
  ['ile_de_france', 'rhineland'],
  ['silesia', 'bohemia'],
  ['hungary', 'rumelia_istanbul'],
  ['levant_syria', 'iraq'],
  // USA East Coast
  ['new_york', 'pennsylvania'],
  ['pennsylvania', 'virginia_south'],
  // Japan Tokaido
  ['kanto_edo', 'kansai_kyoto'],
  ['kansai_kyoto', 'kyushu'],
];

/** 3D extruded isometric Capital / Urban Palace */
const CapitalPalace3D: React.FC<{ x: number; y: number; scale: number }> = ({ x, y, scale }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Ground shadow */}
    <ellipse cx="2.2" cy="1.6" rx="5.5" ry="2.2" fill="#1B1610" opacity="0.34" />
    {/* Left shaded wall */}
    <polygon points="-4,0 -4,-3.8 0,-1.8 0,2" fill="#D5C8A8" stroke="#3D3122" strokeWidth="0.35" />
    {/* Right sunlit wall */}
    <polygon points="0,2 0,-1.8 4,-3.8 4,0" fill="#F4ECDA" stroke="#3D3122" strokeWidth="0.35" />
    {/* Roof terrace */}
    <polygon points="-4,-3.8 0,-5.8 4,-3.8 0,-1.8" fill="#B54B3E" stroke="#3D3122" strokeWidth="0.35" />
    {/* Neoclassical Dome */}
    <path d="M -2.2,-3.8 A 2.2,2.4 0 0 1 2.2,-3.8 Z" fill="#EFE8D4" stroke="#4F402B" strokeWidth="0.35" />
    <line x1="0" y1="-6.2" x2="0" y2="-8.2" stroke="#D4AE52" strokeWidth="0.55" />
    <circle cx="0" cy="-8.4" r="0.65" fill="#F6D778" />
  </g>
);

/** 3D red-brick Victoria 3 factory with smokestack & animated smoke */
const Factory3D: React.FC<{ x: number; y: number; scale: number; smokeDelay: number; enableSmoke: boolean }> = ({
  x,
  y,
  scale,
  smokeDelay,
  enableSmoke,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Cast shadow */}
    <ellipse cx="1.8" cy="1.3" rx="4.2" ry="1.8" fill="#1B1610" opacity="0.32" />
    {/* Brick hall */}
    <polygon points="-3.4,0 -3.4,-3 0,-1.4 0,1.6" fill="#8C3F2F" stroke="#2D1D18" strokeWidth="0.32" />
    <polygon points="0,1.6 0,-1.4 3.4,-3 3.4,0" fill="#B35542" stroke="#2D1D18" strokeWidth="0.32" />
    {/* Sawtooth slate roof */}
    <polygon points="-3.4,-3 0,-4.6 3.4,-3 0,-1.4" fill="#465056" stroke="#262B2E" strokeWidth="0.3" />
    {/* Warm glowing workshop windows */}
    <rect x="-2.4" y="-1.8" width="0.8" height="0.9" fill="#F5CB70" opacity="0.85" />
    <rect x="1.2" y="-1.8" width="0.9" height="0.9" fill="#F5CB70" opacity="0.85" />
    {/* Tall brick smokestack */}
    <rect x="1.4" y="-7.6" width="1.25" height="5.2" fill="#6F372A" stroke="#2D1D18" strokeWidth="0.28" />
    <rect x="1.25" y="-7.85" width="1.55" height="0.55" fill="#32383B" />
    {/* Animated steam/smoke puffs */}
    {enableSmoke && (
      <>
        <circle
          cx="2.1"
          cy="-8.3"
          r="1.05"
          fill="#EAE6DE"
          className="vic-smoke-puff"
          style={{ animationDelay: `${smokeDelay}s` }}
        />
        <circle
          cx="2.4"
          cy="-8.6"
          r="0.85"
          fill="#DCD7CE"
          className="vic-smoke-puff"
          style={{ animationDelay: `${smokeDelay + 1.3}s` }}
        />
      </>
    )}
  </g>
);

/** 3D golden farmland patch with barn & silo */
const Farm3D: React.FC<{ x: number; y: number; scale: number }> = ({ x, y, scale }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Furrowed wheat field */}
    <polygon points="-5.2,0.4 0,-2.1 5.2,0.4 0,2.9" fill="#D5B254" stroke="#8C6E29" strokeWidth="0.35" />
    <line x1="-3.3" y1="-0.3" x2="1.7" y2="2.1" stroke="#A78532" strokeWidth="0.32" />
    <line x1="-1.7" y1="-1.1" x2="3.3" y2="1.3" stroke="#A78532" strokeWidth="0.32" />
    {/* Tiny red barn */}
    <polygon points="-2.2,0.2 -2.2,-1.6 0,-0.6 0,1.2" fill="#9A3B31" stroke="#2F1C18" strokeWidth="0.25" />
    <polygon points="0,1.2 0,-0.6 2,-1.6 2,0.2" fill="#BE4C40" stroke="#2F1C18" strokeWidth="0.25" />
    <polygon points="-2.3,-1.6 0,-2.7 2.1,-1.6 0,-0.6" fill="#6F4C33" stroke="#2F1C18" strokeWidth="0.25" />
  </g>
);

/** 3D coal/iron mine headframe */
const Mine3D: React.FC<{ x: number; y: number; scale: number }> = ({ x, y, scale }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <ellipse cx="0" cy="0.8" rx="3.8" ry="1.6" fill="#464A4B" opacity="0.72" />
    <ellipse cx="-1.3" cy="0.4" rx="1.6" ry="0.9" fill="#2A2E30" />
    {/* Timber A-frame headframe */}
    <path d="M -1.4,0 L 0,-4.4 L 1.4,0 M -0.8,-2.1 L 0.8,-2.1" fill="none" stroke="#6E4E2E" strokeWidth="0.6" />
    <circle cx="0" cy="-4.3" r="0.85" fill="#2E3235" stroke="#B89B5C" strokeWidth="0.35" />
  </g>
);

/** 3D tiny mountain peak */
const MountainPeak: React.FC<{ x: number; y: number; scale: number; desert?: boolean }> = ({
  x,
  y,
  scale,
  desert,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <polygon
      points="-4.2,1.6 0,-4.2 4.2,1.6"
      fill={desert ? '#B89763' : '#7D7665'}
      stroke={desert ? '#785E37' : '#4E493E'}
      strokeWidth="0.28"
    />
    <polygon
      points="0,-4.2 4.2,1.6 0.4,1.6"
      fill={desert ? '#997B4D' : '#5E594B'}
    />
    {!desert && (
      <polygon points="-1.25,-2.45 0,-4.2 1.25,-2.45 0.3,-1.8 -0.4,-2.1" fill="#F4F1E8" opacity="0.92" />
    )}
  </g>
);

/** 3D pine / palm tree cluster */
const TreeCluster: React.FC<{ x: number; y: number; scale: number; desert?: boolean }> = ({
  x,
  y,
  scale,
  desert,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity="0.9">
    {desert ? (
      <>
        <ellipse cx="0" cy="0.8" rx="1.6" ry="0.7" fill="#5D8753" />
        <line x1="0" y1="0.8" x2="0" y2="-2.2" stroke="#6E4E2E" strokeWidth="0.5" />
        <path d="M 0,-2.2 L -1.8,-1.5 M 0,-2.2 L 1.8,-1.5 M 0,-2.2 L -1.2,-3.2 M 0,-2.2 L 1.2,-3.2" stroke="#4D8042" strokeWidth="0.65" strokeLinecap="round" />
      </>
    ) : (
      <>
        <polygon points="-1.6,0.6 0,-2.8 1.6,0.6" fill="#3D6B40" />
        <polygon points="1.2,1.2 2.4,-1.6 3.6,1.2" fill="#4A7E4B" />
        <polygon points="-3.1,1.3 -1.9,-1.4 -0.7,1.3" fill="#345E37" />
      </>
    )}
  </g>
);

/** 3D active construction crane */
const ConstructionCrane3D: React.FC<{ x: number; y: number; scale: number }> = ({ x, y, scale }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <rect x="-1.8" y="-1.8" width="3.6" height="2.4" fill="none" stroke="#8C6635" strokeWidth="0.45" strokeDasharray="0.9 0.5" />
    <line x1="0" y1="0.6" x2="0" y2="-5.4" stroke="#B88B44" strokeWidth="0.6" />
    <line x1="-2.2" y1="-4.8" x2="3.2" y2="-4.8" stroke="#E0B866" strokeWidth="0.5" />
    <line x1="2.8" y1="-4.8" x2="2.8" y2="-2.6" stroke="#D1C7B1" strokeWidth="0.35" />
  </g>
);

/** Moving steam locomotive along a railway path */
const RailwayTrain: React.FC<{
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  dur: number;
}> = ({ x1, y1, cx, cy, x2, y2, dur }) => {
  const path = `M ${x1},${y1} Q ${cx},${cy} ${x2},${y2}`;
  return (
    <g pointerEvents="none">
      <circle r="1.45" fill="#1F1B17" stroke="#E5C26C" strokeWidth="0.45">
        <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={path} />
      </circle>
      <circle r="0.9" fill="#EAE6DF" opacity="0.7">
        <animateMotion dur={`${dur}s`} repeatCount="indefinite" begin="0.2s" path={path} />
      </circle>
    </g>
  );
};

export const Victoria3DDioramaLayer: React.FC<Victoria3DDioramaLayerProps> = React.memo(
  ({
    states,
    projection,
    playerNationId,
    selectedStateId,
    detailOpacity,
    is3DEnabled,
    enableSmoke,
    enableTrains,
    onSelectState,
  }) => {
    // Pre-project every state coordinate + major world rivers once
    const { projected, riverPaths } = useMemo(() => {
      const out: Record<string, [number, number]> = {};
      for (const [id, coords] of Object.entries(STATE_GEO_COORDS)) {
        const pt = projection(coords);
        if (pt) out[id] = pt;
      }
      const rivers = WORLD_RIVERS.map((pts) => {
        const projPts = pts.map((c) => projection(c)).filter(Boolean) as Array<[number, number]>;
        if (projPts.length < 2) return null;
        return projPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      }).filter(Boolean) as string[];
      return { projected: out, riverPaths: rivers };
    }, [projection]);

    if (detailOpacity <= 0.02) return null;

    // Larger, super crisp miniature scale so buildings, farms & factories read clearly!
    const bScale = is3DEnabled ? 1.18 : 0.96;

    return (
      <g
        style={{ opacity: detailOpacity, transition: 'opacity 260ms ease' }}
        pointerEvents="none"
      >
        {/* 0. Major World Rivers flowing through continents */}
        {riverPaths.map((rd, i) => (
          <path
            key={`river-${i}`}
            d={rd}
            fill="none"
            stroke="#3C82A6"
            strokeOpacity={0.78}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {/* 1. Connected Roads & Iron Railways between states */}
        {ROAD_LINKS.map(([aId, bId], idx) => {
          const p1 = projected[aId];
          const p2 = projected[bId];
          const stA = states[aId];
          const stB = states[bId];
          if (!p1 || !p2 || !stA || !stB) return null;

          const mx = (p1[0] + p2[0]) / 2;
          const my = (p1[1] + p2[1]) / 2;
          const dx = p2[0] - p1[0];
          const dy = p2[1] - p1[1];
          const dist = Math.hypot(dx, dy);
          if (dist < 4 || dist > 260) return null;

          // Subtle natural bend so roads curve organically like Victoria 3 highways
          const bend = idx % 2 === 0 ? 0.14 : -0.14;
          const cx = mx - dy * bend;
          const cy = my + dx * bend;
          const d = `M ${p1[0]},${p1[1]} Q ${cx},${cy} ${p2[0]},${p2[1]}`;

          const hasRailway =
            stA.buildings.some((b) => b.typeId === 'railway' && b.level > 0) ||
            stB.buildings.some((b) => b.typeId === 'railway' && b.level > 0);
          const sameEmpire = stA.ownerId === stB.ownerId;

          return (
            <g key={`road-${aId}-${bId}`}>
              {/* Soft dirt road shoulder */}
              <path
                d={d}
                fill="none"
                stroke="#6E5A3E"
                strokeOpacity={sameEmpire ? 0.65 : 0.35}
                strokeWidth={hasRailway ? 3.2 : 2.3}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* Main road / iron railway sleepers */}
              <path
                d={d}
                fill="none"
                stroke={hasRailway ? '#2E3033' : '#DFC79B'}
                strokeOpacity={sameEmpire ? 0.92 : 0.55}
                strokeWidth={hasRailway ? 1.8 : 1.2}
                strokeDasharray={hasRailway ? '4 3' : undefined}
                vectorEffect="non-scaling-stroke"
              />
              {/* Moving steam train when railway is built */}
              {hasRailway && enableTrains && detailOpacity > 0.4 && (
                <RailwayTrain
                  x1={p1[0]}
                  y1={p1[1]}
                  cx={cx}
                  cy={cy}
                  x2={p2[0]}
                  y2={p2[1]}
                  dur={Math.max(4.5, Math.min(11, dist / 7))}
                />
              )}
            </g>
          );
        })}

        {/* 2. Living 3D Terrain Patches & Miniature City/Factory/Farm Dioramas */}
        {Object.values(states).map((st) => {
          const p = projected[st.id];
          if (!p) return null;
          const biome = STATE_BIOME[st.id] || 'temperate';
          const isDesert = biome === 'desert';
          const isHighland = biome === 'highland';
          const isSelected = selectedStateId === st.id;
          const isPlayer = st.ownerId === playerNationId;

          const hasFactory = st.buildings.some((b) =>
            ['textile', 'steel_mill', 'tooling', 'motor_works', 'furniture_workshop', 'arms_factory', 'artillery_foundry', 'paper_mill'].includes(b.typeId) && b.level > 0
          );
          const hasFarm = st.buildings.some((b) => b.typeId === 'farm' && b.level > 0);
          const hasMine = st.buildings.some(
            (b) =>
              (b.typeId === 'coal_mine' ||
                b.typeId === 'iron_mine' ||
                b.typeId === 'sulfur_mine' ||
                b.typeId === 'lead_mine' ||
                b.typeId === 'gold_mine' ||
                b.typeId === 'oil_rig') &&
              b.level > 0
          );
          const hasConstruction = st.buildings.some((b) => b.typeId === 'construction_sector' && b.level > 0);

          const patchColor =
            biome === 'desert'
              ? '#E3CA8E'
              : biome === 'steppe'
              ? '#9AB86E'
              : biome === 'highland'
              ? '#8B9A6E'
              : '#7CA865';

          // Offset clusters deterministically around city center
          const smokeDelay = (st.id.length * 0.45) % 2.4;

          return (
            <g
              key={`dio-${st.id}`}
              transform={`translate(${p[0]}, ${p[1]})`}
              className="cursor-pointer vic-3d-building"
              pointerEvents="auto"
              onClick={(e) => {
                e.stopPropagation();
                onSelectState(st.id);
              }}
            >
              {/* Soft ground relief biome patch */}
              <ellipse
                cx="0"
                cy="0.8"
                rx={st.isCapital ? 15.5 : 12.5}
                ry={st.isCapital ? 9.5 : 7.8}
                fill={patchColor}
                fillOpacity={0.45}
                stroke={isSelected ? '#F5D68A' : isPlayer ? '#5C4A2C' : 'transparent'}
                strokeOpacity={isSelected ? 0.95 : 0.35}
                strokeWidth={isSelected ? 0.9 : 0.5}
              />

              {/* Subtle topographic hills / mountains */}
              {isHighland && (
                <>
                  <MountainPeak x={-9.5} y={-4.5} scale={bScale * 0.95} desert={false} />
                  <MountainPeak x={9.2} y={-4.8} scale={bScale * 0.78} desert={false} />
                </>
              )}
              {isDesert && (
                <MountainPeak x={9.8} y={-3.5} scale={bScale * 0.7} desert={true} />
              )}

              {/* Lush trees / palms */}
              <TreeCluster x={-10.2} y={2.2} scale={bScale * 0.78} desert={isDesert} />
              <TreeCluster x={10.1} y={2.5} scale={bScale * 0.72} desert={isDesert} />

              {/* Golden farmland patch */}
              {hasFarm && <Farm3D x={-6.4} y={3.8} scale={bScale * 0.72} />}

              {/* Coal / Iron mine headframe */}
              {hasMine && <Mine3D x={7.2} y={-1.8} scale={bScale * 0.78} />}

              {/* Capital Palace OR smaller town hall */}
              {st.isCapital ? (
                <CapitalPalace3D x={0} y={-0.6} scale={bScale * 1.0} />
              ) : (
                <CapitalPalace3D x={0} y={-0.2} scale={bScale * 0.72} />
              )}

              {/* Red-brick factory with animated smokestack! */}
              {hasFactory && (
                <Factory3D x={5.4} y={3.0} scale={bScale * 0.82} smokeDelay={smokeDelay} enableSmoke={enableSmoke} />
              )}

              {/* Active construction scaffolding crane */}
              {hasConstruction && (
                <ConstructionCrane3D x={-5.8} y={-2.6} scale={bScale * 0.72} />
              )}
            </g>
          );
        })}
      </g>
    );
  }
);
Victoria3DDioramaLayer.displayName = 'Victoria3DDioramaLayer';
