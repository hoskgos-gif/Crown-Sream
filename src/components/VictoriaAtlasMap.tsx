import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule } from 'd3-geo';
import { feature as topoFeature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlasRaw from 'world-atlas/countries-110m.json';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Hammer,
  Star,
  X,
  Compass,
  Swords,
  Layers,
  Handshake,
  Ship,
  Lock,
  Unlock,
  Building2,
  AlertTriangle,
} from 'lucide-react';
import { BUILDINGS, getStateDepositCap, GOODS } from '../data/world1836';
import {
  AMBIENT_COUNTRY_STYLE,
  AMBIENT_LABELS,
  ISO_TO_PLAYABLE_NATION,
  OCEAN_LABELS,
  PLAYABLE_NATION_META,
  SEA_LANES,
  STATE_GEO_COORDS,
} from '../data/atlasConfig';
import { pickText, t } from '../data/i18n';
import { trBuilding, trDecree, trGood, trNation, trPM, trState, trUI } from '../data/translations';
import { computeFleetStrength, computeNationPops, formatMoney, formatNumber } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';
import { StateLandscapeBanner, PopFiguresRow } from './StateLandscapeBanner';
import { InfoTooltip } from './InfoTooltip';
import { GRAPHICS_PRESETS } from '../data/graphicsConfig';
import { DECREE_DEFS } from '../data/victoriaSystems';
import { soundFX } from '../utils/audio';
import {
  BuildingTypeId,
  DecreeId,
  DiplomaticPlay,
  GoodId,
  GraphicsQuality,
  Language,
  MapMode,
  NationData,
  StateData,
} from '../types/game';

export type MapTheme = 'paper' | 'terrain';

interface VictoriaAtlasMapProps {
  language: Language;
  mapMode: MapMode;
  mapTheme: MapTheme;
  graphicsQuality: GraphicsQuality;
  isPaused: boolean;
  playerNationId: string;
  nations: Record<string, NationData>;
  states: Record<string, StateData>;
  diplomaticPlays: DiplomaticPlay[];
  selectedStateId: string | null;
  onSelectState: (stateId: string | null) => void;
  onSelectNationCountry: (nationId: string) => void;
  onSetMapMode: (mode: MapMode) => void;
  onToggleMapTheme: () => void;
  onQueueBuilding: (stateId: string, buildingTypeId: BuildingTypeId) => void;
  onLaunchPlayFromState: (targetNationId: string, targetStateId: string) => void;
  onImproveRelations: (targetNationId: string) => void;
  onOpenDiplomacy: () => void;
  onEnterProvince3D: (stateId: string) => void;
  onOpenBattle?: (playId: string) => void;
  onToggleDecree?: (stateId: string, decreeId: DecreeId) => void;
  selectionMode?: boolean;
  onSelectNationForStart?: (nationId: string) => void;
}

const MAP_W = 1400;
const MAP_H = 650;
const MIN_ZOOM = 1.0;

/**
 * Draws gently arced cartographic country lettering for Latin/Spanish/CJK scripts.
 * Never breaks Arabic cursive joining — callers keep Arabic rendered straight.
 */
function drawCurvedMapLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  radius: number,
  tiltRad: number,
  fillStyle: string,
  haloStyle: string
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const tracking = 0.7;
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, chars.length - 1);
  const totalAngle = totalWidth / radius;
  let angle = -Math.PI / 2 - totalAngle / 2 + tiltRad;
  const arcCenterY = centerY + radius;

  // Halo pass first for clean legibility across borders
  ctx.fillStyle = haloStyle;
  let a = angle;
  for (let i = 0; i < chars.length; i++) {
    const step = (widths[i] + tracking) / radius;
    const mid = a + widths[i] / (2 * radius);
    ctx.save();
    ctx.translate(centerX + Math.cos(mid) * radius, arcCenterY + Math.sin(mid) * radius);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0.75);
    ctx.restore();
    a += step;
  }

  // Ink pass
  ctx.fillStyle = fillStyle;
  a = angle;
  for (let i = 0; i < chars.length; i++) {
    const step = (widths[i] + tracking) / radius;
    const mid = a + widths[i] / (2 * radius);
    ctx.save();
    ctx.translate(centerX + Math.cos(mid) * radius, arcCenterY + Math.sin(mid) * radius);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    a += step;
  }
}

const WORLD_RIVERS: Array<Array<[number, number]>> = [
  [[32.5, 19.0], [32.8, 24.0], [31.2, 29.8], [30.2, 31.3]], // Nile
  [[39.0, 38.0], [42.0, 35.5], [44.4, 33.3], [48.2, 30.2]], // Tigris/Euphrates
  [[8.5, 48.0], [16.3, 48.2], [19.0, 47.5], [24.0, 44.0], [29.6, 45.2]], // Danube
  [[8.5, 47.6], [7.8, 49.5], [6.9, 51.1], [4.5, 51.9]], // Rhine
  [[4.2, 47.5], [2.35, 48.85], [0.1, 49.48]], // Seine
  [[-1.3, 51.7], [-0.12, 51.5], [0.8, 51.5]], // Thames
  [[35.5, 57.0], [44.0, 56.3], [49.0, 54.0], [44.5, 48.7], [48.0, 46.2]], // Volga
  [[-93.2, 44.9], [-90.2, 38.6], [-91.1, 32.3], [-89.2, 29.1]], // Mississippi
];

const ROAD_LINKS: Array<[string, string]> = [
  ['home_counties', 'lancashire'],
  ['lancashire', 'scotland'],
  ['ile_de_france', 'normandy_north'],
  ['ile_de_france', 'rhone_south'],
  ['rhineland', 'brandenburg'],
  ['brandenburg', 'silesia'],
  ['bohemia', 'austria_proper'],
  ['austria_proper', 'hungary'],
  ['ingria_petersburg', 'moscow'],
  ['moscow', 'ukraine'],
  ['rumelia_istanbul', 'anatolia'],
  ['anatolia', 'iraq'],
  ['upper_egypt', 'lower_egypt'],
  ['lower_egypt', 'levant_syria'],
  ['ile_de_france', 'rhineland'],
  ['silesia', 'bohemia'],
  ['hungary', 'rumelia_istanbul'],
  ['levant_syria', 'iraq'],
  ['new_york', 'pennsylvania'],
  ['pennsylvania', 'virginia_south'],
  ['kanto_edo', 'kansai_kyoto'],
  ['kansai_kyoto', 'kyushu'],
];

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

interface CachedCountry {
  isoId: string;
  playableId?: string;
  path: Path2D;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Fast, zero-DOM-overhead 1836 mini-flag renderer for Canvas 2D */
function drawMiniFlag(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, scale: number) {
  const w = 13 * scale;
  const h = 8.6 * scale;
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  switch (id) {
    case 'gbr':
      ctx.fillStyle = '#012169';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
      ctx.strokeStyle = '#C8102E';
      ctx.lineWidth = 0.8 * scale;
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + w, y + h / 2);
      ctx.stroke();
      ctx.strokeStyle = '#C8102E';
      ctx.lineWidth = 1.3 * scale;
      ctx.stroke();
      break;
    case 'fra':
      ctx.fillStyle = '#002654';
      ctx.fillRect(x, y, w / 3, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + w / 3, y, w / 3, h);
      ctx.fillStyle = '#CE1126';
      ctx.fillRect(x + (2 * w) / 3, y, w / 3, h);
      break;
    case 'pru':
      ctx.fillStyle = '#F5F3EC';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#171717';
      ctx.fillRect(x, y, w, h * 0.2);
      ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
      ctx.beginPath();
      ctx.arc(cx, cy, 1.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'aus':
      ctx.fillStyle = '#151515';
      ctx.fillRect(x, y, w, h / 2);
      ctx.fillStyle = '#E8B923';
      ctx.fillRect(x, y + h / 2, w, h / 2);
      break;
    case 'rus':
      ctx.fillStyle = '#F5F5F5';
      ctx.fillRect(x, y, w, h / 3);
      ctx.fillStyle = '#0039A6';
      ctx.fillRect(x, y + h / 3, w, h / 3);
      ctx.fillStyle = '#D52B1E';
      ctx.fillRect(x, y + (2 * h) / 3, w, h / 3);
      break;
    case 'tur':
      ctx.fillStyle = '#C41E22';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w * 0.4, cy, 2.1 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C41E22';
      ctx.beginPath();
      ctx.arc(x + w * 0.47, cy, 1.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w * 0.72, cy, 0.85 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'egy':
      ctx.fillStyle = '#9E1B24';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w * 0.37, cy, 2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9E1B24';
      ctx.beginPath();
      ctx.arc(x + w * 0.44, cy, 1.55 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      [0.33, 0.5, 0.67].forEach((ry, i) => {
        ctx.beginPath();
        ctx.arc(x + w * (i === 1 ? 0.79 : 0.68), y + h * ry, 0.62 * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case 'usa':
      ctx.fillStyle = '#B22234';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      for (let s = 1; s < 7; s += 2) {
        ctx.fillRect(x, y + (h / 7) * s, w, h / 7);
      }
      ctx.fillStyle = '#223B72';
      ctx.fillRect(x, y, w * 0.46, h * 0.57);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w * 0.14, y + h * 0.2, 0.55 * scale, 0, Math.PI * 2);
      ctx.arc(x + w * 0.31, y + h * 0.2, 0.55 * scale, 0, Math.PI * 2);
      ctx.arc(x + w * 0.23, y + h * 0.38, 0.55 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'jap':
      ctx.fillStyle = '#F7F4EB';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#BC002D';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = '#DFC37E';
      ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
  ctx.strokeStyle = '#241B10';
  ctx.lineWidth = Math.max(0.45, 0.6 * scale);
  ctx.strokeRect(x, y, w, h);
}

/** Crisp miniature 3D city/factory/farm/mountain cluster drawn right on the Canvas when zoomed in */
function drawStateDiorama(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  st: StateData,
  isSelected: boolean,
  isPlayer: boolean,
  scale: number
) {
  const biome = STATE_BIOME[st.id] || 'temperate';
  const isDesert = biome === 'desert';
  const isHighland = biome === 'highland';
  const patchColor =
    biome === 'desert' ? '#E3CA8E' : biome === 'steppe' ? '#9AB86E' : biome === 'highland' ? '#8B9A6E' : '#7CA865';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Relief biome patch
  ctx.fillStyle = patchColor;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(0, 0.8, st.isCapital ? 13 : 10, st.isCapital ? 8 : 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (isSelected || isPlayer) {
    ctx.strokeStyle = isSelected ? '#F5D68A' : 'rgba(92,74,44,0.45)';
    ctx.lineWidth = isSelected ? 0.9 : 0.45;
    ctx.stroke();
  }

  // Mountains
  if (isHighland || isDesert) {
    const drawPeak = (px: number, py: number, ps: number) => {
      ctx.fillStyle = isDesert ? '#B89763' : '#7D7665';
      ctx.beginPath();
      ctx.moveTo(px - 3.6 * ps, py + 1.4 * ps);
      ctx.lineTo(px, py - 3.8 * ps);
      ctx.lineTo(px + 3.6 * ps, py + 1.4 * ps);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isDesert ? '#997B4D' : '#5E594B';
      ctx.beginPath();
      ctx.moveTo(px, py - 3.8 * ps);
      ctx.lineTo(px + 3.6 * ps, py + 1.4 * ps);
      ctx.lineTo(px + 0.3 * ps, py + 1.4 * ps);
      ctx.closePath();
      ctx.fill();
      if (!isDesert) {
        ctx.fillStyle = '#F4F1E8';
        ctx.beginPath();
        ctx.moveTo(px, py - 3.8 * ps);
        ctx.lineTo(px - 1.1 * ps, py - 2.1 * ps);
        ctx.lineTo(px + 1.1 * ps, py - 2.1 * ps);
        ctx.closePath();
        ctx.fill();
      }
    };
    if (isHighland) {
      drawPeak(-8.2, -3.6, 0.85);
      drawPeak(7.8, -3.8, 0.72);
    } else {
      drawPeak(8.2, -2.8, 0.65);
    }
  }

  // Surrounding biome trees (palms for desert/Middle East, sakura for Japan, evergreens for North/Russia)
  const drawTree = (tx: number, ty: number, ts: number) => {
    if (st.ownerId === 'jap') {
      ctx.fillStyle = '#4E3929';
      ctx.fillRect(tx - 0.18 * ts, ty - 0.2 * ts, 0.36 * ts, 1.1 * ts);
      ctx.fillStyle = '#F7A8BA';
      ctx.beginPath();
      ctx.arc(tx, ty - 0.65 * ts, 1.0 * ts, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD1DC';
      ctx.beginPath();
      ctx.arc(tx - 0.3 * ts, ty - 0.85 * ts, 0.55 * ts, 0, Math.PI * 2);
      ctx.fill();
    } else if (isDesert || st.ownerId === 'egy') {
      ctx.strokeStyle = '#6B4E2E';
      ctx.lineWidth = 0.4 * ts;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 0.8 * ts);
      ctx.quadraticCurveTo(tx + 0.25 * ts, ty - 0.2 * ts, tx + 0.1 * ts, ty - 1.1 * ts);
      ctx.stroke();
      ctx.fillStyle = '#4B7D3E';
      ctx.beginPath();
      ctx.ellipse(tx - 0.65 * ts, ty - 1.05 * ts, 0.9 * ts, 0.32 * ts, -0.35, 0, Math.PI * 2);
      ctx.ellipse(tx + 0.85 * ts, ty - 1.05 * ts, 0.9 * ts, 0.32 * ts, 0.35, 0, Math.PI * 2);
      ctx.ellipse(tx + 0.1 * ts, ty - 1.45 * ts, 0.7 * ts, 0.3 * ts, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.ownerId === 'rus' || isHighland) {
      ctx.fillStyle = st.ownerId === 'rus' ? '#2A4F3E' : '#355D3C';
      ctx.beginPath();
      ctx.moveTo(tx - 0.85 * ts, ty + 0.3 * ts);
      ctx.lineTo(tx, ty - 1.45 * ts);
      ctx.lineTo(tx + 0.85 * ts, ty + 0.3 * ts);
      ctx.closePath();
      ctx.fill();
      if (st.ownerId === 'rus') {
        ctx.fillStyle = '#F2F6FA';
        ctx.beginPath();
        ctx.moveTo(tx - 0.42 * ts, ty - 0.5 * ts);
        ctx.lineTo(tx, ty - 1.45 * ts);
        ctx.lineTo(tx + 0.42 * ts, ty - 0.5 * ts);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#3F6A3B';
      ctx.beginPath();
      ctx.arc(tx, ty - 0.5 * ts, 0.8 * ts, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5B874A';
      ctx.beginPath();
      ctx.arc(tx - 0.25 * ts, ty - 0.7 * ts, 0.48 * ts, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawTree(-8.4, 0.4, 0.85);
  drawTree(-6.8, -2.5, 0.72);
  drawTree(7.4, 1.3, 0.8);

  // Capital stone star-fort bastion plaza & turrets
  if (st.isCapital) {
    ctx.fillStyle = 'rgba(204, 190, 160, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0.4, 6.2, 3.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 114, 86, 0.88)';
    ctx.lineWidth = 0.72;
    ctx.stroke();
    ctx.fillStyle = '#8F7D5E';
    [[-5.9, 0.4], [5.9, 0.4], [0, -3.4], [0, 4.2], [-4.2, -2.4], [4.2, -2.4], [-4.2, 3.2], [4.2, 3.2]].forEach(([bx, by]) => {
      ctx.fillRect(bx - 0.65, by - 0.65, 1.3, 1.3);
    });
  }

  // Coastal harbor pier, striped lighthouse & sailing ship silhouette
  if (biome === 'coastal') {
    ctx.fillStyle = '#6E5032';
    ctx.fillRect(-8.4, 3.5, 4.8, 0.9);
    // Mini red-white striped lighthouse
    ctx.fillStyle = '#F7F4EC';
    ctx.fillRect(-9.2, 1.3, 1.15, 2.7);
    ctx.fillStyle = '#B8342A';
    ctx.fillRect(-9.2, 1.9, 1.15, 0.55);
    ctx.fillRect(-9.2, 3.0, 1.15, 0.55);
    ctx.fillStyle = '#FFE680';
    ctx.beginPath();
    ctx.arc(-8.62, 1.15, 0.48, 0, Math.PI * 2);
    ctx.fill();
    // Sailing hull
    ctx.fillStyle = '#3B281B';
    ctx.beginPath();
    ctx.ellipse(-5.8, 5.2, 1.85, 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7F3E8';
    ctx.beginPath();
    ctx.moveTo(-5.8, 5.0);
    ctx.lineTo(-5.8, 2.8);
    ctx.lineTo(-4.1, 4.1);
    ctx.closePath();
    ctx.fill();
  }

  // Wheat farm patch with subtle furrows
  if (st.buildings.some((b) => b.typeId === 'farm' && b.level > 0)) {
    ctx.fillStyle = '#D5B254';
    ctx.beginPath();
    ctx.moveTo(-9.6, 2.8);
    ctx.lineTo(-5.4, 0.9);
    ctx.lineTo(-1.4, 2.8);
    ctx.lineTo(-5.4, 4.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8C6E29';
    ctx.lineWidth = 0.28;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7.4, 1.9);
    ctx.lineTo(-3.4, 3.7);
    ctx.moveTo(-8.0, 2.7);
    ctx.lineTo(-4.4, 4.2);
    ctx.stroke();
  }

  // Tiny iron railway station depot if railway is built
  if (st.buildings.some((b) => b.typeId === 'railway' && b.level > 0)) {
    ctx.fillStyle = '#4B555D';
    ctx.fillRect(-2.6, 2.7, 3.6, 1.3);
    ctx.fillStyle = '#A84838';
    ctx.fillRect(-2.8, 2.3, 4.0, 0.45);
    ctx.fillStyle = '#F2DCA0';
    ctx.fillRect(-2.0, 3.1, 0.6, 0.6);
    ctx.fillRect(-0.8, 3.1, 0.6, 0.6);
  }

  // Red-brick factory with dual smokestacks & soft smoke wisps
  const hasFactory = st.buildings.some(
    (b) =>
      ['textile', 'steel_mill', 'tooling', 'motor_works', 'furniture_workshop', 'arms_factory', 'artillery_foundry', 'paper_mill'].includes(
        b.typeId
      ) && b.level > 0
  );
  if (hasFactory) {
    ctx.fillStyle = '#8C3F2F';
    ctx.fillRect(2.6, 0.4, 4.1, 2.5);
    ctx.fillStyle = '#465056';
    ctx.beginPath();
    ctx.moveTo(2.4, 0.4);
    ctx.lineTo(4.6, -1.0);
    ctx.lineTo(6.9, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6F372A';
    ctx.fillRect(5.3, -3.9, 1.0, 4.5);
    ctx.fillRect(6.6, -3.1, 0.78, 3.6);
    ctx.fillStyle = 'rgba(225,222,216,0.62)';
    ctx.beginPath();
    ctx.arc(6.1, -4.6, 0.9, 0, Math.PI * 2);
    ctx.arc(7.1, -5.2, 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5CB70';
    ctx.fillRect(3.2, 1.2, 0.72, 0.68);
    ctx.fillRect(4.3, 1.2, 0.72, 0.68);
    ctx.fillRect(5.4, 1.2, 0.65, 0.68);
  }

  // Surrounding townhouses scaling with urban development
  const totalLevels = st.buildings.reduce((s, b) => s + b.level, 0);
  if (totalLevels >= 3 || st.isCapital) {
    ctx.fillStyle = '#C9BBA0';
    ctx.fillRect(-4.9, -1.5, 2.0, 1.9);
    ctx.fillStyle = st.ownerId === 'fra' ? '#495B72' : '#9D4D3C';
    ctx.fillRect(-5.1, -1.9, 2.4, 0.48);
    ctx.fillStyle = '#EAE0C9';
    ctx.fillRect(2.6, -2.0, 1.8, 1.6);
    ctx.fillStyle = st.ownerId === 'pru' || st.ownerId === 'aus' ? '#4E6B63' : '#6B5847';
    ctx.fillRect(2.4, -2.35, 2.2, 0.42);
  }
  if (totalLevels >= 8 || st.isCapital) {
    ctx.fillStyle = '#E1D6BC';
    ctx.fillRect(-3.6, 1.6, 1.6, 1.5);
    ctx.fillStyle = '#8C4E3C';
    ctx.fillRect(-3.8, 1.3, 2.0, 0.38);
    ctx.fillStyle = '#F4D484';
    ctx.fillRect(-3.1, 2.0, 0.45, 0.45);
  }

  // Culturally distinct central landmark silhouette for every Great Power!
  const ps = st.isCapital ? 1.04 : 0.78;
  ctx.fillStyle = 'rgba(27,22,16,0.34)';
  ctx.beginPath();
  ctx.ellipse(1.2, 1.3, 4.4 * ps, 1.8 * ps, 0, 0, Math.PI * 2);
  ctx.fill();

  if (st.ownerId === 'tur' || st.ownerId === 'egy') {
    // Imperial domed mosque + twin slender minarets + warm sandstone base
    ctx.fillStyle = '#DFD1B4';
    ctx.fillRect(-2.7 * ps, -2.3 * ps, 5.4 * ps, 2.7 * ps);
    ctx.fillStyle = st.ownerId === 'egy' ? '#D9BA73' : '#C9D0D4';
    ctx.beginPath();
    ctx.arc(0, -2.3 * ps, 2.15 * ps, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F2EAD9';
    ctx.fillRect(-3.75 * ps, -5.2 * ps, 0.76 * ps, 5.6 * ps);
    ctx.fillRect(2.98 * ps, -5.2 * ps, 0.76 * ps, 5.6 * ps);
    ctx.fillStyle = '#C8A24B';
    ctx.beginPath();
    ctx.moveTo(-3.75 * ps, -5.2 * ps);
    ctx.lineTo(-3.37 * ps, -6.5 * ps);
    ctx.lineTo(-2.99 * ps, -5.2 * ps);
    ctx.moveTo(2.98 * ps, -5.2 * ps);
    ctx.lineTo(3.36 * ps, -6.5 * ps);
    ctx.lineTo(3.74 * ps, -5.2 * ps);
    ctx.fill();
  } else if (st.ownerId === 'jap') {
    // Tiered Japanese castle keep + mini vermilion torii gate
    ctx.fillStyle = '#8F897B';
    ctx.fillRect(-2.9 * ps, -1.2 * ps, 5.8 * ps, 1.6 * ps);
    ctx.fillStyle = '#F5F0E6';
    ctx.fillRect(-2.15 * ps, -2.85 * ps, 4.3 * ps, 1.65 * ps);
    ctx.fillRect(-1.35 * ps, -4.35 * ps, 2.7 * ps, 1.5 * ps);
    ctx.fillStyle = '#2B3640';
    ctx.beginPath();
    ctx.moveTo(-3.3 * ps, -1.2 * ps); ctx.lineTo(3.3 * ps, -1.2 * ps); ctx.lineTo(2.45 * ps, -1.85 * ps); ctx.lineTo(-2.45 * ps, -1.85 * ps); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2.45 * ps, -2.85 * ps); ctx.lineTo(2.45 * ps, -2.85 * ps); ctx.lineTo(1.75 * ps, -3.4 * ps); ctx.lineTo(-1.75 * ps, -3.4 * ps); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1.75 * ps, -4.35 * ps); ctx.lineTo(0, -5.6 * ps); ctx.lineTo(1.75 * ps, -4.35 * ps); ctx.closePath(); ctx.fill();
    // Vermilion Torii gate beside keep
    ctx.fillStyle = '#C6372C';
    ctx.fillRect(3.4 * ps, -1.6 * ps, 0.35 * ps, 2.0 * ps);
    ctx.fillRect(4.5 * ps, -1.6 * ps, 0.35 * ps, 2.0 * ps);
    ctx.fillRect(3.05 * ps, -1.8 * ps, 2.15 * ps, 0.38 * ps);
  } else if (st.ownerId === 'rus') {
    // Orthodox cathedral with colorful gold & emerald onion domes
    ctx.fillStyle = '#EFE9DD';
    ctx.fillRect(-2.9 * ps, -2.5 * ps, 5.8 * ps, 2.9 * ps);
    ctx.fillStyle = '#E6BD5C';
    ctx.beginPath(); ctx.arc(0, -3.3 * ps, 1.35 * ps, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2F7D63';
    ctx.beginPath(); ctx.arc(-2.0 * ps, -2.95 * ps, 0.92 * ps, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3B649B';
    ctx.beginPath(); ctx.arc(2.0 * ps, -2.95 * ps, 0.92 * ps, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E6BD5C';
    ctx.fillRect(-0.18 * ps, -5.4 * ps, 0.36 * ps, 1.2 * ps);
  } else if (st.ownerId === 'fra') {
    // Haussmann slate-roofed hall & Gothic twin spires
    ctx.fillStyle = '#EAE0C8';
    ctx.fillRect(-3.0 * ps, -2.6 * ps, 6.0 * ps, 3.0 * ps);
    ctx.fillStyle = '#405366';
    ctx.fillRect(-3.2 * ps, -3.2 * ps, 6.4 * ps, 0.65 * ps);
    ctx.fillStyle = '#DDD2BA';
    ctx.fillRect(-2.8 * ps, -5.2 * ps, 1.15 * ps, 2.6 * ps);
    ctx.fillRect(1.65 * ps, -5.2 * ps, 1.15 * ps, 2.6 * ps);
    ctx.fillStyle = '#405366';
    ctx.beginPath();
    ctx.moveTo(-2.9 * ps, -5.2 * ps); ctx.lineTo(-2.22 * ps, -6.5 * ps); ctx.lineTo(-1.55 * ps, -5.2 * ps);
    ctx.moveTo(1.55 * ps, -5.2 * ps); ctx.lineTo(2.22 * ps, -6.5 * ps); ctx.lineTo(2.9 * ps, -5.2 * ps);
    ctx.fill();
  } else if (st.ownerId === 'gbr' || st.ownerId === 'usa') {
    // Neoclassical capitol dome + clocktower / parliamentary spire
    ctx.fillStyle = '#E8E0CC';
    ctx.fillRect(-3.2 * ps, -2.5 * ps, 6.4 * ps, 2.9 * ps);
    ctx.fillStyle = st.ownerId === 'gbr' ? '#51636D' : '#F4F1E8';
    ctx.beginPath(); ctx.arc(-0.3 * ps, -2.6 * ps, 1.75 * ps, Math.PI, 0); ctx.closePath(); ctx.fill();
    // Tall clocktower / spire
    ctx.fillStyle = st.ownerId === 'gbr' ? '#CBB994' : '#E5DEC9';
    ctx.fillRect(2.1 * ps, -5.5 * ps, 1.25 * ps, 5.8 * ps);
    ctx.fillStyle = '#F5DC93';
    ctx.beginPath(); ctx.arc(2.72 * ps, -4.6 * ps, 0.42 * ps, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3E4C54';
    ctx.beginPath(); ctx.moveTo(1.95 * ps, -5.5 * ps); ctx.lineTo(2.72 * ps, -6.7 * ps); ctx.lineTo(3.5 * ps, -5.5 * ps); ctx.closePath(); ctx.fill();
  } else {
    // Central European Baroque palace with verdigris copper dome (Prussia / Austria)
    ctx.fillStyle = '#DECFA8';
    ctx.fillRect(-3.1 * ps, -2.7 * ps, 3.1 * ps, 3.1 * ps);
    ctx.fillStyle = '#F4ECDA';
    ctx.fillRect(0, -2.7 * ps, 3.1 * ps, 3.1 * ps);
    ctx.fillStyle = '#4B7B6F';
    ctx.beginPath(); ctx.arc(0, -2.85 * ps, 1.95 * ps, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#DFBC66';
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(0, -4.8 * ps); ctx.lineTo(0, -6.2 * ps); ctx.stroke();
  }

  ctx.restore();
}

export const VictoriaAtlasMap: React.FC<VictoriaAtlasMapProps> = ({
  language,
  mapMode,
  mapTheme,
  graphicsQuality,
  isPaused,
  playerNationId,
  nations,
  states,
  diplomaticPlays,
  selectedStateId,
  onSelectState,
  onSelectNationCountry,
  onSetMapMode,
  onToggleMapTheme,
  onQueueBuilding,
  onLaunchPlayFromState,
  onImproveRelations,
  onOpenDiplomacy,
  onEnterProvince3D,
  onOpenBattle,
  onToggleDecree,
  selectionMode = false,
  onSelectNationForStart,
}) => {
  const copy = t(language);
  const gfx = GRAPHICS_PRESETS[graphicsQuality];
  const maxZoom = gfx.maxZoom;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const camRef = useRef({ cx: MAP_W / 2, cy: MAP_H / 2, zoom: 1.0 });
  const animRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; midMapX: number; midMapY: number } | null>(null);
  const hoverThrottleRef = useRef<number>(0);
  const movedRef = useRef(false);
  const velocityRef = useRef({ vx: 0, vy: 0, lastT: 0 });
  const zoomTargetRef = useRef<{ zoom: number; anchorX: number; anchorY: number } | null>(null);
  const lockRef = useRef(false);
  const battlePillsRef = useRef<Array<{ playId: string; x: number; y: number; w: number; h: number }>>([]);
  const occupationPatternRef = useRef<CanvasPattern | null>(null);

  const [isMapLocked, setIsMapLocked] = useState(false);
  const [selectedAmbientIso, setSelectedAmbientIso] = useState<string | null>(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [isHoveredPlayable, setIsHoveredPlayable] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ stateId: string; x: number; y: number } | null>(null);
  const [hoverNation, setHoverNation] = useState<{ nationId: string; x: number; y: number } | null>(null);
  const [stateTab, setStateTab] = useState<'overview' | 'buildings' | 'pops' | 'prices' | 'decrees'>('overview');

  const rankedNationIds = useMemo(
    () => Object.keys(nations).sort((a, b) => (nations[b]?.prestige ?? 0) - (nations[a]?.prestige ?? 0)),
    [nations]
  );

  useEffect(() => {
    lockRef.current = isMapLocked;
  }, [isMapLocked]);

  // Precompute all Path2D geometries, graticule, rivers, sea lanes, and roads ONCE on mount (~15ms!)
  const atlasData = useMemo(() => {
    const rawAny = worldAtlasRaw as unknown as {
      default?: Topology<{ countries: GeometryCollection<{ name: string }> }>;
    } & Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const topo = rawAny.objects ? rawAny : rawAny.default!;
    const fc = topoFeature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>;
    const proj = geoNaturalEarth1().fitExtent(
      [
        [18, 18],
        [MAP_W - 18, MAP_H - 18],
      ],
      fc
    );
    const pg = geoPath(proj);

    const countries: CachedCountry[] = [];
    fc.features.forEach((feat) => {
      const d = pg(feat);
      if (!d) return;
      const isoId = String(feat.id ?? '').padStart(3, '0');
      const [[minX, minY], [maxX, maxY]] = pg.bounds(feat);
      countries.push({
        isoId,
        playableId: ISO_TO_PLAYABLE_NATION[isoId],
        path: new Path2D(d),
        minX,
        minY,
        maxX,
        maxY,
      });
    });

    const gratStr = pg(geoGraticule().step([20, 20])()) || '';
    const graticulePath = new Path2D(gratStr);

    const seaLanes = SEA_LANES.map((lane) => {
      const p1 = proj(lane.from);
      const p2 = proj(lane.to);
      const pv = lane.via ? proj(lane.via) : null;
      if (!p1 || !p2) return null;
      const d = pv
        ? `M ${p1[0]},${p1[1]} Q ${pv[0]},${pv[1]} ${p2[0]},${p2[1]}`
        : `M ${p1[0]},${p1[1]} L ${p2[0]},${p2[1]}`;
      return { path: new Path2D(d), p1, p2 };
    }).filter(Boolean) as Array<{ path: Path2D; p1: [number, number]; p2: [number, number] }>;

    const rivers = WORLD_RIVERS.map((pts) => {
      const pPts = pts.map((c) => proj(c)).filter(Boolean) as Array<[number, number]>;
      if (pPts.length < 2) return null;
      const d = pPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      return new Path2D(d);
    }).filter(Boolean) as Path2D[];

    const statePoints: Record<string, [number, number]> = {};
    for (const [id, coords] of Object.entries(STATE_GEO_COORDS)) {
      const pt = proj(coords);
      if (pt) statePoints[id] = pt;
    }

    const nationPoints: Record<string, [number, number]> = {};
    for (const [id, meta] of Object.entries(PLAYABLE_NATION_META)) {
      const pt = proj(meta.labelCoords);
      if (pt) nationPoints[id] = pt;
    }

    const oceanLabels = OCEAN_LABELS.map((lbl) => ({ ...lbl, pt: proj(lbl.coords) })).filter((l) => l.pt);
    const ambientLabels = AMBIENT_LABELS.map((lbl) => ({ ...lbl, pt: proj(lbl.coords) })).filter((l) => l.pt);

    return {
      countries,
      graticulePath,
      seaLanes,
      rivers,
      statePoints,
      nationPoints,
      oceanLabels,
      ambientLabels,
      compassPos: proj([74, -27]),
      projection: proj,
    };
  }, []);

  // Nation fill colors memoized per map mode/theme
  const nationFills = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [nationId, meta] of Object.entries(PLAYABLE_NATION_META)) {
      const nation = nations[nationId];
      if (!nation) {
        out[nationId] = meta.fill;
        continue;
      }
      if (mapMode === 'political') {
        out[nationId] = mapTheme === 'paper' ? meta.fill : meta.reliefFill;
      } else if (mapMode === 'gdp') {
        const intensity = Math.min(1, nation.gdp / 3_500_000);
        out[nationId] = `rgb(${Math.round(215 - intensity * 145)}, ${Math.round(218 - intensity * 40)}, ${Math.round(180 - intensity * 95)})`;
      } else if (mapMode === 'sol') {
        const ratio = Math.max(0, Math.min(1, (nation.sol - 7) / 7));
        out[nationId] = `rgb(${Math.round(198 - ratio * 115)}, ${Math.round(108 + ratio * 85)}, ${Math.round(92 + ratio * 38)})`;
      } else if (mapMode === 'population') {
        const ratio = Math.min(1, nation.population / 22_000_000);
        out[nationId] = `rgb(${Math.round(185 + ratio * 30)}, ${Math.round(182 - ratio * 95)}, ${Math.round(135 - ratio * 65)})`;
      } else {
        if (nationId === playerNationId) out[nationId] = '#67A876';
        else {
          const rel = nations[playerNationId]?.relations[nationId]?.score ?? 0;
          out[nationId] = rel >= 20 ? '#63A1CC' : rel <= -20 ? '#CF6C66' : '#C8BFA8';
        }
      }
    }
    return out;
  }, [mapMode, mapTheme, playerNationId, nations]);

  const warSet = useMemo(() => {
    const ids = new Set<string>();
    diplomaticPlays.forEach((dp) => {
      ids.add(dp.initiatorId);
      ids.add(dp.targetId);
    });
    return ids;
  }, [diplomaticPlays]);

  // Compute map transform helper (screen px <-> map coords)
  // Uses cover fit so wide/short landscape phones NEVER show empty side margins.
  const getTransform = useCallback(() => {
    const canvas = canvasRef.current;
    const vw = canvas ? Math.max(1, canvas.clientWidth) : 1200;
    const vh = canvas ? Math.max(1, canvas.clientHeight) : 650;
    const baseScale = Math.max(vw / MAP_W, vh / MAP_H);
    const scale = baseScale * camRef.current.zoom;
    const tx = vw / 2 - camRef.current.cx * scale;
    const ty = vh / 2 - camRef.current.cy * scale;
    return { vw, vh, baseScale, scale, tx, ty };
  }, []);

  const clampCamera = useCallback(
    (cx: number, cy: number, z: number) => {
      const zoom = Math.max(MIN_ZOOM, Math.min(maxZoom, z));
      const canvas = canvasRef.current;
      const vw = canvas ? Math.max(1, canvas.clientWidth) : 1200;
      const vh = canvas ? Math.max(1, canvas.clientHeight) : 650;
      const baseScale = Math.max(vw / MAP_W, vh / MAP_H);
      const scale = baseScale * zoom;
      const vbW = vw / scale;
      const vbH = vh / scale;
      return {
        cx: vbW >= MAP_W ? MAP_W / 2 : Math.max(vbW / 2, Math.min(MAP_W - vbW / 2, cx)),
        cy: vbH >= MAP_H ? MAP_H / 2 : Math.max(vbH / 2, Math.min(MAP_H - vbH / 2, cy)),
        zoom,
      };
    },
    [maxZoom]
  );

  // Ultra-fast locked-60fps Retina Canvas draw routine (~2ms per frame!)
  const renderMap = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, gfx.canvasDprCap);
    const { vw, vh, scale, tx, ty } = getTransform();
    const z = camRef.current.zoom;

    // 1. Fill full viewport seamlessly with ocean parchment / deep ocean (zero empty side margins!)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fullOcean = ctx.createRadialGradient(vw / 2, vh * 0.46, 40, vw / 2, vh * 0.46, Math.max(vw, vh) * 0.65);
    if (mapTheme === 'paper') {
      fullOcean.addColorStop(0, '#EAE2CD');
      fullOcean.addColorStop(0.58, '#D9D3BE');
      fullOcean.addColorStop(1, '#B5AC94');
    } else {
      fullOcean.addColorStop(0, '#265A7D');
      fullOcean.addColorStop(0.55, '#1B4361');
      fullOcean.addColorStop(1, '#10273B');
    }
    ctx.fillStyle = fullOcean;
    ctx.fillRect(0, 0, vw, vh);

    // 2. Apply true Retina vector map transform
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * tx, dpr * ty);

    // Ocean parchment / relief fill inside map bounds
    const oceanGrad = ctx.createRadialGradient(MAP_W / 2, MAP_H * 0.46, 60, MAP_W / 2, MAP_H * 0.46, MAP_W * 0.62);
    if (mapTheme === 'paper') {
      oceanGrad.addColorStop(0, '#EAE2CD');
      oceanGrad.addColorStop(0.58, '#D9D3BE');
      oceanGrad.addColorStop(1, '#B5AC94');
    } else {
      oceanGrad.addColorStop(0, '#265A7D');
      oceanGrad.addColorStop(0.55, '#1B4361');
      oceanGrad.addColorStop(1, '#10273B');
    }
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Graticule grid (constant thin crisp stroke at any zoom!)
    ctx.strokeStyle = mapTheme === 'paper' ? 'rgba(116,96,62,0.22)' : 'rgba(94,162,200,0.16)';
    ctx.lineWidth = 0.7 / z;
    ctx.stroke(atlasData.graticulePath);

    // Ornate 8-point brass compass rose
    if (atlasData.compassPos) {
      const [cx, cy] = atlasData.compassPos;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = mapTheme === 'paper' ? 0.56 : 0.32;
      const ringCol = mapTheme === 'paper' ? '#6D5229' : '#D9BD7E';
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21.5, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 21.5, Math.sin(a) * 21.5);
        ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
        ctx.stroke();
      }
      // Diagonal minor points
      ctx.fillStyle = mapTheme === 'paper' ? '#8C6C3B' : '#9DC2D8';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.18) * 5.2, Math.sin(a - 0.18) * 5.2);
        ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
        ctx.lineTo(Math.cos(a + 0.18) * 5.2, Math.sin(a + 0.18) * 5.2);
      }
      ctx.closePath();
      ctx.fill();
      // Cardinal major points
      ctx.fillStyle = ringCol;
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.lineTo(4.2, -4.2);
      ctx.lineTo(29, 0);
      ctx.lineTo(4.2, 4.2);
      ctx.lineTo(0, 29);
      ctx.lineTo(-4.2, 4.2);
      ctx.lineTo(-29, 0);
      ctx.lineTo(-4.2, -4.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#EFE3C2';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ringCol;
      ctx.font = 'bold 8px Cinzel, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('N', 0, -30.5);
      ctx.restore();
    }

    // Antique maritime sea trade lanes
    ctx.save();
    ctx.strokeStyle = mapTheme === 'paper' ? 'rgba(62,102,140,0.48)' : 'rgba(108,194,235,0.48)';
    ctx.lineWidth = 1.25 / z;
    ctx.setLineDash([4.5 / z, 4.5 / z]);
    atlasData.seaLanes.forEach((lane) => ctx.stroke(lane.path));
    ctx.setLineDash([]);
    ctx.strokeStyle = mapTheme === 'paper' ? 'rgba(122,94,48,0.18)' : 'rgba(160,220,250,0.14)';
    ctx.lineWidth = 2.8 / z;
    atlasData.seaLanes.forEach((lane) => ctx.stroke(lane.path));
    ctx.restore();

    // Lazily create crisp diagonal occupation stripe pattern (zero overhead)
    if (!occupationPatternRef.current) {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 12;
      pCanvas.height = 12;
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        pCtx.strokeStyle = 'rgba(220, 62, 54, 0.42)';
        pCtx.lineWidth = 3.2;
        pCtx.beginPath();
        pCtx.moveTo(-2, 12);
        pCtx.lineTo(12, -2);
        pCtx.moveTo(4, 14);
        pCtx.lineTo(14, 4);
        pCtx.stroke();
        occupationPatternRef.current = ctx.createPattern(pCanvas, 'repeat');
      }
    }

    // 3. All 177 World Countries (cached Path2D fills & razor-sharp strokes!)
    // Pre-index active wars ONCE per frame instead of scanning diplomaticPlays 177 times
    const warByNation = new Map<string, DiplomaticPlay>();
    for (let w = 0; w < diplomaticPlays.length; w++) {
      const dp = diplomaticPlays[w];
      if (dp.phase === 'war') {
        if (!warByNation.has(dp.initiatorId)) warByNation.set(dp.initiatorId, dp);
        if (!warByNation.has(dp.targetId)) warByNation.set(dp.targetId, dp);
      }
    }

    for (let i = 0; i < atlasData.countries.length; i++) {
      const c = atlasData.countries[i];
      if (c.playableId) {
        const isPlayer = c.playableId === playerNationId;
        const activeWar = warByNation.get(c.playableId);
        const isAtWar = warSet.has(c.playableId);
        ctx.fillStyle = nationFills[c.playableId] || '#DDD4BD';
        ctx.fill(c.path);

        // Victoria 3 diagonal occupation stripes on active war target territories (bbox-clipped for speed!)
        if (activeWar && activeWar.targetId === c.playableId && occupationPatternRef.current) {
          ctx.save();
          ctx.clip(c.path);
          ctx.globalAlpha = Math.min(0.85, 0.35 + (activeWar.frontProgress / 100) * 0.5);
          ctx.fillStyle = occupationPatternRef.current;
          ctx.fillRect(c.minX, c.minY, Math.max(1, c.maxX - c.minX), Math.max(1, c.maxY - c.minY));
          ctx.restore();
        }

        const rel = !isPlayer ? nations[playerNationId]?.relations[c.playableId] : undefined;
        const borderTint = activeWar
          ? '#F5C451'
          : isAtWar
            ? '#F59E0B'
            : isPlayer
              ? '#FFE194'
              : rel?.pact === 'alliance' || rel?.pact === 'defensive_pact'
                ? '#F5DC93'
                : rel?.pact === 'rivalry'
                  ? '#F87171'
                  : rel?.pact === 'trade_agreement'
                    ? '#38BDF8'
                    : mapMode !== 'political'
                      ? '#4F493E'
                      : PLAYABLE_NATION_META[c.playableId]?.border || '#6B6251';

        // Soft diplomatic / imperial inner border bevel
        if (isPlayer || activeWar || rel?.pact === 'alliance' || rel?.pact === 'rivalry') {
          ctx.save();
          ctx.clip(c.path);
          ctx.strokeStyle = borderTint;
          ctx.globalAlpha = isPlayer ? 0.34 : 0.28;
          ctx.lineWidth = 7.5 / z;
          ctx.stroke(c.path);
          ctx.restore();
        }

        ctx.strokeStyle = borderTint;
        ctx.lineWidth = (activeWar ? 2.6 : isAtWar ? 2.2 : isPlayer ? 2.1 : rel?.pact && rel.pact !== 'none' ? 1.55 : 1.05) / z;
        ctx.stroke(c.path);
      } else {
        const ambient = AMBIENT_COUNTRY_STYLE[c.isoId];
        const isSel = selectedAmbientIso === c.isoId;
        ctx.fillStyle = mapTheme === 'paper' ? ambient?.fill || '#ECE5D3' : ambient?.fill || '#6E7D5C';
        ctx.fill(c.path);
        ctx.strokeStyle = isSel
          ? '#F5D68A'
          : mapTheme === 'paper'
            ? ambient?.border || '#A09580'
            : '#3C4735';
        ctx.lineWidth = (isSel ? 1.9 : 0.65) / z;
        ctx.stroke(c.path);
      }
    }

    // 4. Rivers (appear crisply past 1.25x zoom!)
    if (z >= 1.25) {
      ctx.save();
      ctx.strokeStyle = '#3A82A8';
      ctx.lineWidth = Math.max(0.8, 1.85 / z);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = Math.min(0.82, (z - 1.2) * 0.9);
      atlasData.rivers.forEach((rp) => ctx.stroke(rp));
      ctx.restore();
    }

    // 5. Intra-empire roads & iron railways (appear crisply past 1.45x zoom!)
    if (z >= 1.45) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (z - 1.4) / 0.8);
      ctx.lineCap = 'round';
      for (let i = 0; i < ROAD_LINKS.length; i++) {
        const [aId, bId] = ROAD_LINKS[i];
        const p1 = atlasData.statePoints[aId];
        const p2 = atlasData.statePoints[bId];
        const stA = states[aId];
        const stB = states[bId];
        if (!p1 || !p2 || !stA || !stB) continue;
        const dist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        if (dist < 4 || dist > 260) continue;

        const bend = i % 2 === 0 ? 0.14 : -0.14;
        const cx = (p1[0] + p2[0]) / 2 - (p2[1] - p1[1]) * bend;
        const cy = (p1[1] + p2[1]) / 2 + (p2[0] - p1[0]) * bend;
        const hasRail =
          stA.buildings.some((b) => b.typeId === 'railway' && b.level > 0) ||
          stB.buildings.some((b) => b.typeId === 'railway' && b.level > 0);

        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(110,90,62,0.68)';
        ctx.lineWidth = (hasRail ? 2.8 : 2.0) / z;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(cx, cy, p2[0], p2[1]);
        ctx.stroke();

        ctx.strokeStyle = hasRail ? '#2B2F33' : '#DFC79B';
        ctx.lineWidth = (hasRail ? 1.5 : 1.0) / z;
        if (hasRail) ctx.setLineDash([4 / z, 3 / z]);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(cx, cy, p2[0], p2[1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Miniature 3D Terrain, Mountains, Farms, Factories & Palaces (viewport-culled for 60fps!)
    if (z >= 1.6) {
      const dScale = Math.min(1.05, 0.78 + (z - 1.6) * 0.05) * (z > 4 ? Math.max(0.55, 4.2 / z) : 1);
      const visMinX = (-tx) / scale - 36;
      const visMinY = (-ty) / scale - 36;
      const visMaxX = (vw - tx) / scale + 36;
      const visMaxY = (vh - ty) / scale + 36;
      Object.values(states).forEach((st) => {
        const pt = atlasData.statePoints[st.id];
        if (!pt || pt[0] < visMinX || pt[0] > visMaxX || pt[1] < visMinY || pt[1] > visMaxY) return;
        drawStateDiorama(ctx, pt[0], pt[1], st, selectedStateId === st.id, st.ownerId === playerNationId, dScale);
      });
    }

    // 6b. Soft Translucent Atmospheric Clouds over Satellite Terrain Map (matching Image 2!)
    if (mapTheme === 'terrain' && gfx.enableClouds && z < 3.6) {
      const cloudAlpha = Math.max(0.06, 0.22 - (z - 1) * 0.05);
      const drift = (Date.now() * 0.004) % MAP_W;
      ctx.save();
      ctx.fillStyle = `rgba(244, 249, 255, ${cloudAlpha})`;
      const cloudSeeds: Array<[number, number, number, number]> = [
        [240, 170, 56, 16],
        [420, 260, 48, 13],
        [630, 140, 62, 17],
        [820, 310, 52, 15],
        [980, 195, 58, 16],
        [1140, 410, 68, 18],
        [320, 430, 60, 16],
        [720, 495, 72, 19],
        [105, 290, 44, 12],
        [520, 380, 50, 13],
      ];
      cloudSeeds.forEach(([bx, by, rx, ry], i) => {
        const cx = (bx + drift * (0.4 + (i % 3) * 0.18)) % (MAP_W + 140) - 70;
        ctx.beginPath();
        ctx.ellipse(cx, by, rx, ry, 0.12, 0, Math.PI * 2);
        ctx.ellipse(cx + rx * 0.42, by - ry * 0.25, rx * 0.58, ry * 0.72, -0.08, 0, Math.PI * 2);
        ctx.ellipse(cx - rx * 0.36, by + ry * 0.15, rx * 0.48, ry * 0.65, 0.06, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // 7. Ocean & Ambient Labels (sharp crisp typography!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelAlpha = z >= 3 ? 0.35 : 0.76;
    ctx.globalAlpha = labelAlpha;
    atlasData.oceanLabels.forEach((lbl) => {
      if (!lbl.pt) return;
      ctx.save();
      ctx.translate(lbl.pt[0], lbl.pt[1]);
      if (lbl.rotate) ctx.rotate((lbl.rotate * Math.PI) / 180);
      ctx.fillStyle = mapTheme === 'paper' ? '#51625F' : '#9DC2D8';
      ctx.font = `italic 600 ${Math.max(4, lbl.size * 1.1)}px Georgia, Amiri, serif`;
      ctx.fillText(language === 'ar' ? lbl.textAr : lbl.textEn, 0, 0);
      ctx.restore();
    });
    atlasData.ambientLabels.forEach((lbl) => {
      if (!lbl.pt) return;
      ctx.save();
      ctx.translate(lbl.pt[0], lbl.pt[1]);
      if (lbl.rotate) ctx.rotate((lbl.rotate * Math.PI) / 180);
      ctx.fillStyle = mapTheme === 'paper' ? '#3B3429' : '#ECE6D8';
      ctx.font = `600 ${Math.max(4, (lbl.size || 7) * 1.05)}px Cairo, Amiri, sans-serif`;
      ctx.fillText(language === 'ar' ? lbl.textAr : lbl.textEn, 0, 0);
      ctx.restore();
    });
    ctx.restore();

    // 7.5 Diplomatic & Trade Connection Links (Curved Quadratic Bezier Arcs)
    const playerN = nations[playerNationId];
    const originPt = atlasData.nationPoints[playerNationId];
    if (playerN && originPt) {
      const linkAlpha = mapMode === 'diplomatic' ? 0.92 : 0.42;
      const drawArc = (
        targetId: string,
        strokeColor: string,
        lineW: number,
        dash: number[],
        curveLift: number,
        symbol: string,
        doubleLine = false
      ) => {
        const dstPt = atlasData.nationPoints[targetId];
        if (!dstPt || targetId === playerNationId) return;
        const mx = (originPt[0] + dstPt[0]) / 2;
        const my = (originPt[1] + dstPt[1]) / 2;
        const dx = dstPt[0] - originPt[0];
        const dy = dstPt[1] - originPt[1];
        const dist = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / dist;
        const ny = dx / dist;
        const lift = Math.min(58, Math.max(16, dist * 0.16)) * curveLift;
        const cx = mx + nx * lift;
        const cy = my + ny * lift;

        ctx.save();
        ctx.globalAlpha = linkAlpha;
        ctx.strokeStyle = strokeColor;
        ctx.lineCap = 'round';
        ctx.setLineDash(dash);

        if (doubleLine) {
          ctx.lineWidth = (lineW * 2.1) / z;
          ctx.globalAlpha = linkAlpha * 0.35;
          ctx.beginPath();
          ctx.moveTo(originPt[0], originPt[1]);
          ctx.quadraticCurveTo(cx, cy, dstPt[0], dstPt[1]);
          ctx.stroke();
          ctx.globalAlpha = linkAlpha;
        }

        ctx.lineWidth = lineW / z;
        ctx.beginPath();
        ctx.moveTo(originPt[0], originPt[1]);
        ctx.quadraticCurveTo(cx, cy, dstPt[0], dstPt[1]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Midpoint link emblem badge (subtle and legible at normal zoom)
        if (mapMode === 'diplomatic' || z >= 1.15) {
          const bx = 0.25 * originPt[0] + 0.5 * cx + 0.25 * dstPt[0];
          const by = 0.25 * originPt[1] + 0.5 * cy + 0.25 * dstPt[1];
          const br = Math.max(3.6, 7.2 / Math.sqrt(z));
          ctx.globalAlpha = mapMode === 'diplomatic' ? 0.96 : 0.78;
          ctx.fillStyle = '#151E21';
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 1.0 / z;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = strokeColor;
          ctx.font = `700 ${Math.max(4, br * 1.15)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(symbol, bx, by + 0.3 / z);
        }
        ctx.restore();
      };

      // Deduplicated active trade routes (emerald dashed arcs)
      const tradedPartners = new Set<string>();
      playerN.tradeRoutes.forEach((tr) => {
        if (tradedPartners.has(tr.partnerId)) return;
        tradedPartners.add(tr.partnerId);
        drawArc(tr.partnerId, '#34D399', 1.65, [5 / z, 4 / z], 0.85, '⇄');
      });

      // Diplomatic pacts, alliances, trade agreements & rivalries
      Object.values(playerN.relations).forEach((rel) => {
        if (rel.pact === 'trade_agreement') {
          drawArc(rel.targetNationId, '#38BDF8', 1.8, [], -0.85, '◆');
        } else if (rel.pact === 'defensive_pact') {
          drawArc(rel.targetNationId, '#F5DC93', 2.0, [], 1.15, '🛡', true);
        } else if (rel.pact === 'alliance') {
          drawArc(rel.targetNationId, '#FFE082', 2.4, [], 1.2, '★', true);
        } else if (rel.pact === 'rivalry') {
          drawArc(rel.targetNationId, '#F87171', 1.75, [4 / z, 3 / z], -1.15, '✕');
        }
      });
    }

    // Screen-space AABB collision culling registry (prevents piled labels, flags & war markers)
    const occupiedBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    const toScreenX = (mx: number) => mx * scale + tx;
    const toScreenY = (my: number) => my * scale + ty;
    const tryPlaceScreenBox = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      pad = 4,
      force = false
    ): boolean => {
      const box = { x: sx - sw / 2 - pad, y: sy - sh / 2 - pad, w: sw + pad * 2, h: sh + pad * 2 };
      if (!force) {
        for (let i = 0; i < occupiedBoxes.length; i++) {
          const o = occupiedBoxes[i];
          if (
            box.x < o.x + o.w &&
            box.x + box.w > o.x &&
            box.y < o.y + o.h &&
            box.y + box.h > o.y
          ) {
            return false;
          }
        }
      }
      occupiedBoxes.push(box);
      return true;
    };

    // 8. Highest-priority: Compact War Frontlines & Battle/Naval Pills (drawn FIRST so they reserve clean space)
    battlePillsRef.current = [];
    diplomaticPlays.forEach((dp) => {
      const p1 = atlasData.nationPoints[dp.initiatorId];
      const p2 =
        (dp.targetStateId && atlasData.statePoints[dp.targetStateId]) ||
        atlasData.nationPoints[dp.targetId];
      if (!p1 || !p2) return;

      const tPos = dp.phase === 'war' ? 0.35 + (dp.frontProgress / 100) * 0.3 : 0.5;
      const mx = p1[0] + (p2[0] - p1[0]) * tPos;
      const my = p1[1] + (p2[1] - p1[1]) * tPos;
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;

      ctx.save();
      if (dp.phase === 'war') {
        // Subtle golden frontline curve perpendicular to attack vector
        const fHalf = Math.min(28, Math.max(14, len * 0.25));
        ctx.strokeStyle = 'rgba(245, 196, 81, 0.32)';
        ctx.lineWidth = 4.8 / z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + nx * fHalf, my + ny * fHalf);
        ctx.quadraticCurveTo(mx - nx * 3, my - ny * 3, mx - nx * fHalf, my - ny * fHalf);
        ctx.stroke();

        ctx.strokeStyle = '#F7C948';
        ctx.lineWidth = 1.6 / z;
        ctx.beginPath();
        ctx.moveTo(mx + nx * fHalf, my + ny * fHalf);
        ctx.quadraticCurveTo(mx - nx * 3, my - ny * 3, mx - nx * fHalf, my - ny * fHalf);
        ctx.stroke();

        // Compact subtle skirmish spark
        const phaseT = (Date.now() * 0.0022) % (Math.PI * 2);
        const pulse = 0.55 + 0.45 * Math.sin(phaseT);
        ctx.fillStyle = `rgba(245, 240, 228, ${(0.18 + pulse * 0.12).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my - (1.8 / z), (2.8 + pulse * 1.6) / z, 0, Math.PI * 2);
        ctx.fill();

        // Curved Naval Blockade Corridor (separated well away from the land pill)
        const navalArcSign = nx * 0.5 >= 0 ? 1 : -1;
        const nOff = Math.min(48, Math.max(28, len * 0.36)) * navalArcSign;
        const nCx = (p1[0] + p2[0]) / 2 + nx * nOff;
        const nCy = (p1[1] + p2[1]) / 2 + ny * nOff;
        const nMidX = 0.25 * p1[0] + 0.5 * nCx + 0.25 * p2[0];
        const nMidY = 0.25 * p1[1] + 0.5 * nCy + 0.25 * p2[1];
        const blockadeSide = dp.navalBlockadeActive;
        ctx.strokeStyle =
          blockadeSide === 'initiator'
            ? 'rgba(56, 189, 248, 0.6)'
            : blockadeSide === 'target'
            ? 'rgba(248, 113, 113, 0.6)'
            : 'rgba(125, 211, 252, 0.36)';
        ctx.lineWidth = (blockadeSide ? 1.5 : 1.0) / z;
        ctx.setLineDash([4 / z, 3 / z]);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(nCx, nCy, p2[0], p2[1]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Compact Naval Marker (numbers only when zoomed in >= 1.65)
        const nBs = Math.max(0.34, 0.72 / Math.sqrt(z));
        const npw = z >= 1.65 ? 44 * nBs : 16 * nBs;
        const nph = z >= 1.65 ? 12 * nBs : 16 * nBs;
        const nScreenClear = tryPlaceScreenBox(
          toScreenX(nMidX),
          toScreenY(nMidY),
          npw * scale,
          nph * scale,
          3
        );
        if (nScreenClear) {
          battlePillsRef.current.push({ playId: dp.id, x: nMidX - npw / 2, y: nMidY - nph / 2, w: npw, h: nph });
          ctx.fillStyle = blockadeSide === 'target' ? 'rgba(82, 24, 30, 0.92)' : 'rgba(15, 42, 62, 0.92)';
          ctx.strokeStyle = blockadeSide ? '#7DD3FC' : '#C5A25C';
          ctx.lineWidth = 0.9 * nBs;
          ctx.beginPath();
          ctx.roundRect(nMidX - npw / 2, nMidY - nph / 2, npw, nph, nph / 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#E0F2FE';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (z >= 1.65) {
            ctx.font = `700 ${6.6 * nBs}px monospace`;
            const initFleetVal = nations[dp.initiatorId] ? computeFleetStrength(nations[dp.initiatorId]) : (dp.navalStrengthInitiator ?? 0);
            const targFleetVal = nations[dp.targetId] ? computeFleetStrength(nations[dp.targetId]) : (dp.navalStrengthTarget ?? 0);
            ctx.fillText(`${initFleetVal} ⚓ ${targFleetVal}`, nMidX, nMidY + 0.3 * nBs);
          } else {
            ctx.font = `700 ${8.2 * nBs}px sans-serif`;
            ctx.fillText('⚓', nMidX, nMidY + 0.4 * nBs);
          }
        }
      } else {
        // Escalating diplomatic tension line
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5 / z;
        ctx.setLineDash([4 / z, 3 / z]);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const bs = Math.max(0.36, 0.8 / Math.sqrt(z));
      if (dp.phase === 'war' && dp.activeBattle) {
        const b = dp.activeBattle;
        const showTroops = z >= 1.65;
        const pw = showTroops ? 60 * bs : 19 * bs;
        const ph = showTroops ? 15 * bs : 19 * bs;
        battlePillsRef.current.push({ playId: dp.id, x: mx - pw / 2, y: my - ph / 2, w: pw, h: ph });
        tryPlaceScreenBox(toScreenX(mx), toScreenY(my), pw * scale, ph * scale, 4, true);

        if (showTroops) {
          ctx.fillStyle = 'rgba(23, 56, 89, 0.96)';
          ctx.beginPath();
          ctx.roundRect(mx - pw / 2, my - ph / 2, pw / 2, ph, [ph / 2, 0, 0, ph / 2]);
          ctx.fill();
          ctx.fillStyle = 'rgba(116, 26, 36, 0.96)';
          ctx.beginPath();
          ctx.roundRect(mx, my - ph / 2, pw / 2, ph, [0, ph / 2, ph / 2, 0]);
          ctx.fill();
          ctx.strokeStyle = '#E8C56E';
          ctx.lineWidth = 1.0 * bs;
          ctx.beginPath();
          ctx.roundRect(mx - pw / 2, my - ph / 2, pw, ph, ph / 2);
          ctx.stroke();

          ctx.fillStyle = '#F7F0DE';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `800 ${7.4 * bs}px monospace`;
          ctx.fillText(String(b.attackerCurrent), mx - 17 * bs, my + 0.4 * bs);
          ctx.fillText(String(b.defenderCurrent), mx + 17 * bs, my + 0.4 * bs);

          ctx.fillStyle = '#2B1F16';
          ctx.strokeStyle = '#F2CE74';
          ctx.lineWidth = 1.1 * bs;
          ctx.beginPath();
          ctx.arc(mx, my, 8 * bs, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFE8A3';
          ctx.font = `700 ${7.8 * bs}px sans-serif`;
          ctx.fillText('⚔', mx, my + 0.6 * bs);
        } else {
          // Compact medallion when zoomed out so battle markers never bury Europe/Levant labels
          ctx.fillStyle = '#6B1C22';
          ctx.strokeStyle = '#F2CE74';
          ctx.lineWidth = 1.3 * bs;
          ctx.beginPath();
          ctx.arc(mx, my, 9.2 * bs, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFE8A3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${9.5 * bs}px sans-serif`;
          ctx.fillText('⚔', mx, my + 0.6 * bs);
        }
      } else {
        const pw = dp.phase === 'war' ? 28 * bs : 26 * bs;
        const ph = 13 * bs;
        if (tryPlaceScreenBox(toScreenX(mx), toScreenY(my), pw * scale, ph * scale, 3)) {
          if (dp.phase === 'war') {
            battlePillsRef.current.push({ playId: dp.id, x: mx - pw / 2, y: my - ph / 2, w: pw, h: ph });
          }
          ctx.fillStyle = '#231618';
          ctx.strokeStyle = dp.phase === 'war' ? '#E86C52' : '#E8B85B';
          ctx.lineWidth = 0.9 * bs;
          ctx.beginPath();
          ctx.roundRect(mx - pw / 2, my - ph / 2, pw, ph, ph / 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F5EBD4';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${6.2 * bs}px Cairo, monospace`;
          ctx.fillText(dp.phase === 'war' ? '⚔' : `${dp.escalation}%`, mx, my);
        }
      }
      ctx.restore();
    });

    // 9. Great Power Names & Crisp 1836 Mini-Flags (collision-culled; fade when zoomed into states)
    const flagScale = z > 2.2 ? Math.max(0.45, 1.0 / Math.pow(z / 1.8, 0.55)) : 1.0;
    const prestigeOrder = Object.values(nations)
      .sort((a, b) => b.prestige - a.prestige)
      .map((n) => n.id);
    const prioritizedNations = Object.keys(PLAYABLE_NATION_META).sort((a, b) => {
      if (a === playerNationId) return -1;
      if (b === playerNationId) return 1;
      return (nations[b]?.prestige ?? 0) - (nations[a]?.prestige ?? 0);
    });
    const curveTilts: Record<string, number> = {
      gbr: -0.06,
      fra: -0.04,
      pru: 0.03,
      aus: -0.05,
      rus: 0.04,
      usa: -0.03,
      tur: 0.05,
      egy: -0.04,
      jap: -0.08,
    };
    const showNationLabelsFull = z < 1.95;
    prioritizedNations.forEach((nId) => {
      const nation = nations[nId];
      const pt = atlasData.nationPoints[nId];
      if (!nation || !pt) return;
      const baseFs = (nId === 'rus' || nId === 'usa' ? 11.2 : 8.4) * flagScale;
      const name = trNation(nId, language, language === 'ar' ? nation.nameAr.split('(')[0].trim() : nation.nameEn);

      ctx.save();
      ctx.font = `700 ${baseFs}px Cinzel, Amiri, Georgia, serif`;
      const estW = Math.max(22 * flagScale, ctx.measureText(name).width + 4);
      const estH = 22 * flagScale;
      const forcePlayer = nId === playerNationId && showNationLabelsFull;
      const placed = tryPlaceScreenBox(
        toScreenX(pt[0]),
        toScreenY(pt[1] - 2 * flagScale),
        estW * scale,
        estH * scale,
        3,
        forcePlayer
      );
      if (!placed) {
        ctx.restore();
        return;
      }

      ctx.globalAlpha = showNationLabelsFull ? 1 : 0.48;
      drawMiniFlag(ctx, nId, pt[0], pt[1] - 9.5 * flagScale, flagScale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const haloColor = mapTheme === 'paper' ? 'rgba(248,239,216,0.92)' : 'rgba(0,0,0,0.82)';
      const inkColor = mapTheme === 'paper' ? '#241B11' : '#FAF6EB';
      if (language !== 'ar') {
        const arcRadius = (nId === 'rus' || nId === 'usa' ? 230 : 145) * flagScale;
        drawCurvedMapLabel(ctx, name, pt[0], pt[1] + 2.8 * flagScale, arcRadius, curveTilts[nId] ?? 0, inkColor, haloColor);
      } else {
        ctx.fillStyle = haloColor;
        ctx.fillText(name, pt[0], pt[1] + 2.8 * flagScale + 0.6 / z);
        ctx.fillStyle = inkColor;
        ctx.fillText(name, pt[0], pt[1] + 2.8 * flagScale);
      }
      // Show rank/GDP sub-line ONLY when zoomed closer AND no collision
      if (z >= 1.95 && z < 2.85) {
        const rank = prestigeOrder.indexOf(nId) + 1;
        const sub = `#${rank} · £${formatNumber(nation.gdp, true)}`;
        ctx.font = `600 ${Math.max(3.2, 6.0 * flagScale)}px Cairo, sans-serif`;
        ctx.fillStyle = mapTheme === 'paper' ? 'rgba(255,250,235,0.85)' : 'rgba(0,0,0,0.78)';
        ctx.fillText(sub, pt[0], pt[1] + 9.8 * flagScale + 0.5 / z);
        ctx.fillStyle = mapTheme === 'paper' ? '#4B3A22' : '#E5C785';
        ctx.fillText(sub, pt[0], pt[1] + 9.8 * flagScale);
      }
      ctx.restore();
    });

    // 10. Interactive State City Dots & Zoom-Tiered Collision-Culled Names
    const dotScale = z > 2 ? Math.max(0.35, 1 / Math.pow(z / 1.5, 0.5)) : 1;
    const prioritizedStates = Object.values(states).sort((a, b) => {
      if (a.id === selectedStateId) return -1;
      if (b.id === selectedStateId) return 1;
      if (a.isCapital !== b.isCapital) return a.isCapital ? -1 : 1;
      if ((a.ownerId === playerNationId) !== (b.ownerId === playerNationId)) {
        return a.ownerId === playerNationId ? -1 : 1;
      }
      return b.population - a.population;
    });
    prioritizedStates.forEach((st) => {
      const pt = atlasData.statePoints[st.id];
      if (!pt) return;
      const isSelected = selectedStateId === st.id;
      const isPlayer = st.ownerId === playerNationId;
      const isBuilding = nations[st.ownerId]?.constructionQueue.some((c) => c.stateId === st.id);

      if (z < 1.95) {
        if (isSelected || isBuilding) {
          ctx.strokeStyle = isSelected ? '#F5D68A' : '#34D399';
          ctx.lineWidth = (isSelected ? 1.8 : 1.3) * dotScale;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], (isSelected ? 8.2 : 6.4) * dotScale, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = st.isCapital ? '#E5C26C' : isPlayer ? '#F5E7BE' : '#2C241B';
        ctx.strokeStyle = '#1D160F';
        ctx.lineWidth = 0.85 * dotScale;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], (st.isCapital ? 3.8 : 2.6) * dotScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (st.isCapital) {
          ctx.fillStyle = '#5A1A26';
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 1.35 * dotScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // State names appear only when zoomed in (>= 1.8) OR explicitly selected
      if (z >= 1.8 || isSelected) {
        ctx.save();
        ctx.textAlign = 'center';
        const fs = Math.max(2.6, 10.2 / z);
        ctx.font = `700 ${fs}px Cairo, sans-serif`;
        const lbl = trState(st.id, language, language === 'ar' ? st.nameAr.split('(')[0].trim() : st.nameEn);
        const yOff = z >= 1.95 ? 11 / Math.sqrt(z) : -7.5 * dotScale;
        const lw = ctx.measureText(lbl).width + 3 / z;
        const lh = fs * 1.3;
        const namePlaced = tryPlaceScreenBox(
          toScreenX(pt[0]),
          toScreenY(pt[1] + yOff),
          lw * scale,
          lh * scale,
          2,
          isSelected
        );
        if (namePlaced) {
          ctx.fillStyle = mapTheme === 'paper' ? 'rgba(255,250,235,0.92)' : 'rgba(0,0,0,0.85)';
          ctx.fillText(lbl, pt[0], pt[1] + yOff + 0.5 / z);
          ctx.fillStyle = mapTheme === 'paper' ? '#1E1810' : '#FFFFFF';
          ctx.fillText(lbl, pt[0], pt[1] + yOff);

          // Micro population/GDP plaque ONLY when very close (z >= 2.75) OR selected
          if (z >= 2.75 || isSelected) {
            const statText = `${formatNumber(st.population, true)} · £${formatNumber(st.gdp, true)}`;
            const pFs = Math.max(2.1, 7.2 / z);
            ctx.font = `600 ${pFs}px monospace`;
            const pw = Math.max(16 / z, statText.length * pFs * 0.56 + 4 / z);
            const ph = pFs * 1.65;
            const py = pt[1] + yOff + pFs * 1.35;
            const plaquePlaced = tryPlaceScreenBox(
              toScreenX(pt[0]),
              toScreenY(py),
              pw * scale,
              ph * scale,
              2,
              isSelected
            );
            if (plaquePlaced) {
              ctx.fillStyle = 'rgba(24, 34, 36, 0.9)';
              ctx.strokeStyle = 'rgba(197, 162, 92, 0.72)';
              ctx.lineWidth = 0.5 / z;
              ctx.beginPath();
              ctx.roundRect(pt[0] - pw / 2, py - ph / 2, pw, ph, ph / 3);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#F2DCA0';
              ctx.textBaseline = 'middle';
              ctx.fillText(statText, pt[0], py + 0.1 / z);
            }
          }
        }
        ctx.restore();
      }
    });

    // 11. Cartographic Brass Double Border Frame with Alternating Lat/Lon Degree Ticks
    if (mapTheme === 'paper') {
      ctx.save();
      const band = 7;
      // Alternating ivory/sepia surveyor bars along all 4 edges
      for (let x = 0; x < MAP_W; x += 40) {
        const dark = (x / 40) % 2 === 0;
        ctx.fillStyle = dark ? 'rgba(92,68,36,0.55)' : 'rgba(244,234,206,0.72)';
        ctx.fillRect(x, 0, Math.min(40, MAP_W - x), band);
        ctx.fillRect(x, MAP_H - band, Math.min(40, MAP_W - x), band);
      }
      for (let y = 0; y < MAP_H; y += 40) {
        const dark = (y / 40) % 2 === 0;
        ctx.fillStyle = dark ? 'rgba(92,68,36,0.55)' : 'rgba(244,234,206,0.72)';
        ctx.fillRect(0, y, band, Math.min(40, MAP_H - y));
        ctx.fillRect(MAP_W - band, y, band, Math.min(40, MAP_H - y));
      }
      ctx.strokeStyle = 'rgba(110,85,48,0.85)';
      ctx.lineWidth = 2.4 / z;
      ctx.strokeRect(0, 0, MAP_W, MAP_H);
      ctx.strokeStyle = 'rgba(200,163,88,0.92)';
      ctx.lineWidth = 1.4 / z;
      ctx.strokeRect(band, band, MAP_W - band * 2, MAP_H - band * 2);
      ctx.restore();
    }
  }, [
    atlasData,
    diplomaticPlays,
    getTransform,
    gfx.canvasDprCap,
    language,
    mapMode,
    mapTheme,
    nationFills,
    nations,
    playerNationId,
    selectedAmbientIso,
    selectedStateId,
    states,
    warSet,
  ]);

  useEffect(() => {
    drawRef.current = renderMap;
  }, [renderMap]);

  // Resize canvas to crisp HiDPI pixels across all devices, orientations, split-screens & foldables
  useEffect(() => {
    const vp = viewportRef.current;
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas || !vp) return;
      const dpr = Math.min(window.devicePixelRatio || 1, gfx.canvasDprCap);
      const w = Math.max(1, vp.clientWidth);
      const h = Math.max(1, vp.clientHeight);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      camRef.current = clampCamera(camRef.current.cx, camRef.current.cy, camRef.current.zoom);
      drawRef.current();
    };
    resize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && vp) {
      ro = new ResizeObserver(resize);
      ro.observe(vp);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
    };
  }, [clampCamera, gfx.canvasDprCap]);

  // Redraw whenever data/mode/selection/language changes
  useEffect(() => {
    renderMap();
  }, [renderMap]);

  // Smooth WASD keyboard camera panning (desktop grand strategy controls)
  useEffect(() => {
    if (selectionMode) return;
    const held = new Set<string>();
    let keyRaf: number | null = null;
    let lastT = performance.now();

    const stepPan = (now: number) => {
      if (held.size === 0 || lockRef.current) {
        keyRaf = null;
        return;
      }
      const dt = Math.min(40, Math.max(8, now - lastT));
      lastT = now;
      const panSpeed = (0.48 * dt) / Math.max(0.85, camRef.current.zoom);
      let dx = 0;
      let dy = 0;
      if (held.has('KeyA')) dx -= panSpeed;
      if (held.has('KeyD')) dx += panSpeed;
      if (held.has('KeyW')) dy -= panSpeed;
      if (held.has('KeyS')) dy += panSpeed;
      if (dx !== 0 || dy !== 0) {
        camRef.current = clampCamera(camRef.current.cx + dx, camRef.current.cy + dy, camRef.current.zoom);
        drawRef.current();
      }
      keyRaf = window.requestAnimationFrame(stepPan);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
        if (lockRef.current) return;
        held.add(e.code);
        if (keyRaf === null) {
          lastT = performance.now();
          keyRaf = window.requestAnimationFrame(stepPan);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.code);
    };

    const onBlur = () => held.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      held.clear();
      if (keyRaf !== null) window.cancelAnimationFrame(keyRaf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [selectionMode, clampCamera]);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      drawRef.current();
      const pct = Math.round(camRef.current.zoom * 100);
      setZoomPct((prev) => (Math.abs(prev - pct) >= 5 ? pct : prev));
    });
  }, []);

  const animateCameraTo = useCallback(
    (targetCx: number, targetCy: number, targetZoom: number) => {
      if (animRef.current !== null) window.cancelAnimationFrame(animRef.current);
      const clamped = clampCamera(targetCx, targetCy, targetZoom);
      const sCx = camRef.current.cx;
      const sCy = camRef.current.cy;
      const sZ = camRef.current.zoom;
      const duration = 240;
      const t0 = performance.now();

      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - p, 3);
        camRef.current.cx = sCx + (clamped.cx - sCx) * ease;
        camRef.current.cy = sCy + (clamped.cy - sCy) * ease;
        camRef.current.zoom = sZ + (clamped.zoom - sZ) * ease;
        drawRef.current();
        if (p < 1) {
          animRef.current = window.requestAnimationFrame(step);
        } else {
          animRef.current = null;
          setZoomPct(Math.round(camRef.current.zoom * 100));
        }
      };
      animRef.current = window.requestAnimationFrame(step);
    },
    [clampCamera]
  );

  // Convert screen client coordinates -> map coordinates (0..1400, 0..650)
  const clientToMap = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const { scale, tx, ty } = getTransform();
      return [(clientX - rect.left - tx) / scale, (clientY - rect.top - ty) / scale];
    },
    [getTransform]
  );

  const hitTest = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const pt = clientToMap(clientX, clientY);
      if (!canvas || !pt) return null;
      const { scale } = getTransform();
      const [mx, my] = pt;

      // 0. Check Victoria 3 battle pills on the frontline first
      const pad = 6 / scale;
      for (let i = battlePillsRef.current.length - 1; i >= 0; i--) {
        const bp = battlePillsRef.current[i];
        if (mx >= bp.x - pad && mx <= bp.x + bp.w + pad && my >= bp.y - pad && my <= bp.y + bp.h + pad) {
          return { type: 'battle' as const, id: bp.playId };
        }
      }

      // 1. Check state city dots first with generous 18px tap radius for phones
      const tapRadiusMap = 18 / scale;
      let bestState: string | null = null;
      let bestDist = tapRadiusMap;
      for (const st of Object.values(states)) {
        const sp = atlasData.statePoints[st.id];
        if (!sp) continue;
        const d = Math.hypot(mx - sp[0], my - sp[1]);
        if (d < bestDist) {
          bestDist = d;
          bestState = st.id;
        }
      }
      if (bestState) return { type: 'state' as const, id: bestState };

      // 2. Check country polygons using bbox pre-filter + native Path2D hit-test (20x faster!)
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = atlasData.countries.length - 1; i >= 0; i--) {
        const c = atlasData.countries[i];
        if (!c.playableId && !AMBIENT_COUNTRY_STYLE[c.isoId]) continue;
        if (mx < c.minX || mx > c.maxX || my < c.minY || my > c.maxY) continue;
        if (ctx.isPointInPath(c.path, mx, my)) {
          ctx.restore();
          return c.playableId
            ? { type: 'playable' as const, id: c.playableId }
            : { type: 'ambient' as const, id: c.isoId };
        }
      }
      ctx.restore();
      return null;
    },
    [atlasData, clientToMap, getTransform, states]
  );

  const stopCameraMotion = useCallback(() => {
    if (animRef.current !== null) {
      window.cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    zoomTargetRef.current = null;
  }, []);

  const startInertia = useCallback(() => {
    const speed = Math.hypot(velocityRef.current.vx, velocityRef.current.vy);
    if (speed < 0.04) return;
    stopCameraMotion();
    let prevT = performance.now();
    const step = (now: number) => {
      const dt = Math.min(40, Math.max(1, now - prevT));
      prevT = now;
      const decay = Math.pow(0.91, dt / 16);
      velocityRef.current.vx *= decay;
      velocityRef.current.vy *= decay;
      if (Math.hypot(velocityRef.current.vx, velocityRef.current.vy) < 0.015) {
        animRef.current = null;
        setZoomPct(Math.round(camRef.current.zoom * 100));
        return;
      }
      camRef.current = clampCamera(
        camRef.current.cx + velocityRef.current.vx * dt,
        camRef.current.cy + velocityRef.current.vy * dt,
        camRef.current.zoom
      );
      drawRef.current();
      animRef.current = window.requestAnimationFrame(step);
    };
    animRef.current = window.requestAnimationFrame(step);
  }, [clampCamera, stopCameraMotion]);

  const handleWheel = (e: React.WheelEvent) => {
    if (lockRef.current) return;
    const cursorMap = clientToMap(e.clientX, e.clientY);
    const baseZoom = zoomTargetRef.current ? zoomTargetRef.current.zoom : camRef.current.zoom;
    const factor = Math.exp(-Math.max(-220, Math.min(220, e.deltaY)) * 0.0022);
    const targetZoom = Math.max(MIN_ZOOM, Math.min(maxZoom, baseZoom * factor));
    const anchorX = cursorMap ? cursorMap[0] : camRef.current.cx;
    const anchorY = cursorMap ? cursorMap[1] : camRef.current.cy;
    velocityRef.current = { vx: 0, vy: 0, lastT: 0 };
    zoomTargetRef.current = { zoom: targetZoom, anchorX, anchorY };

    if (animRef.current !== null) return;
    let prevT = performance.now();
    const step = (now: number) => {
      const target = zoomTargetRef.current;
      if (!target) {
        animRef.current = null;
        return;
      }
      const dt = Math.min(40, Math.max(1, now - prevT));
      prevT = now;
      const alpha = 1 - Math.pow(0.0008, dt / 1000);
      const curZoom = camRef.current.zoom;
      const nextZoom = Math.abs(target.zoom - curZoom) < 0.004
        ? target.zoom
        : curZoom + (target.zoom - curZoom) * alpha;
      const ratio = 1 - curZoom / nextZoom;
      const nextCx = camRef.current.cx + (target.anchorX - camRef.current.cx) * ratio;
      const nextCy = camRef.current.cy + (target.anchorY - camRef.current.cy) * ratio;
      camRef.current = clampCamera(nextCx, nextCy, nextZoom);
      drawRef.current();
      const pct = Math.round(camRef.current.zoom * 100);
      setZoomPct((prev) => (Math.abs(prev - pct) >= 4 ? pct : prev));
      if (Math.abs(target.zoom - nextZoom) < 0.004) {
        zoomTargetRef.current = null;
        animRef.current = null;
        setZoomPct(Math.round(camRef.current.zoom * 100));
        return;
      }
      animRef.current = window.requestAnimationFrame(step);
    };
    animRef.current = window.requestAnimationFrame(step);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    movedRef.current = false;
    velocityRef.current = { vx: 0, vy: 0, lastT: performance.now() };
    if (lockRef.current) return;
    stopCameraMotion();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      // ignore pointer capture unsupported errors
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const midMap = clientToMap(midX, midY) || [camRef.current.cx, camRef.current.cy];
      pinchStartRef.current = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        zoom: camRef.current.zoom,
        midMapX: midMap[0],
        midMapY: midMap[1],
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId) && !lockRef.current) {
      const prev = pointersRef.current.get(e.pointerId)!;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(dx, dy) > 3) movedRef.current = true;

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        setHoverInfo((p) => (p === null ? p : null));
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const sc = dist / Math.max(10, pinchStartRef.current.dist);
        const nextZoom = Math.max(MIN_ZOOM, Math.min(maxZoom, pinchStartRef.current.zoom * sc));
        const ratio = 1 - camRef.current.zoom / nextZoom;
        const nextCx = camRef.current.cx + (pinchStartRef.current.midMapX - camRef.current.cx) * ratio;
        const nextCy = camRef.current.cy + (pinchStartRef.current.midMapY - camRef.current.cy) * ratio;
        camRef.current = clampCamera(nextCx, nextCy, nextZoom);
        velocityRef.current = { vx: 0, vy: 0, lastT: 0 };
        scheduleDraw();
      } else if (pointersRef.current.size === 1 && movedRef.current) {
        setHoverInfo((p) => (p === null ? p : null));
        const { scale } = getTransform();
        const dmx = -dx / scale;
        const dmy = -dy / scale;
        const now = performance.now();
        const dt = Math.max(8, now - (velocityRef.current.lastT || now - 16));
        const instVx = dmx / dt;
        const instVy = dmy / dt;
        velocityRef.current.vx = velocityRef.current.vx * 0.45 + instVx * 0.55;
        velocityRef.current.vy = velocityRef.current.vy * 0.45 + instVy * 0.55;
        velocityRef.current.lastT = now;
        camRef.current = clampCamera(camRef.current.cx + dmx, camRef.current.cy + dmy, camRef.current.zoom);
        scheduleDraw();
      }
      return;
    }

    // Throttled lightweight hover cursor & state tooltip on desktop mouse pointer (never during drag)
    if (e.pointerType === 'mouse' && pointersRef.current.size === 0) {
      const now = performance.now();
      if (now - hoverThrottleRef.current < 32) return;
      hoverThrottleRef.current = now;
      const hit = hitTest(e.clientX, e.clientY);
      setIsHoveredPlayable((prev) => {
        const next = Boolean(hit);
        return prev === next ? prev : next;
      });
      const rect = viewportRef.current?.getBoundingClientRect();
      if (selectionMode) {
        const hoveredNationId =
          hit?.type === 'playable'
            ? hit.id
            : hit?.type === 'state'
            ? states[hit.id]?.ownerId
            : undefined;
        if (hoveredNationId && nations[hoveredNationId] && rect) {
          setHoverNation({ nationId: hoveredNationId, x: e.clientX - rect.left, y: e.clientY - rect.top });
        } else {
          setHoverNation((prev) => (prev === null ? prev : null));
        }
        setHoverInfo((prev) => (prev === null ? prev : null));
      } else if (hit?.type === 'state' && rect) {
        setHoverNation((prev) => (prev === null ? prev : null));
        setHoverInfo({ stateId: hit.id, x: e.clientX - rect.left, y: e.clientY - rect.top });
      } else {
        setHoverInfo((prev) => (prev === null ? prev : null));
        setHoverNation((prev) => (prev === null ? prev : null));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const wasDragging = movedRef.current;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore release errors
    }
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (wasDragging && pointersRef.current.size === 0) {
      const age = performance.now() - velocityRef.current.lastT;
      if (age < 120) startInertia();
      return;
    }
    if (!wasDragging && !(e.target as HTMLElement).closest('button')) {
      const hit = hitTest(e.clientX, e.clientY);
      if (selectionMode) {
        const targetNationId =
          hit?.type === 'playable'
            ? hit.id
            : hit?.type === 'state'
            ? states[hit.id]?.ownerId
            : undefined;
        if (targetNationId && nations[targetNationId]) {
          soundFX.playTab();
          onSelectNationForStart?.(targetNationId);
        }
        return;
      }
      if (hit?.type === 'battle') {
        soundFX.playBattleClash();
        onOpenBattle?.(hit.id);
      } else if (hit?.type === 'state') {
        setSelectedAmbientIso(null);
        onSelectState(hit.id);
      } else if (hit?.type === 'playable') {
        setSelectedAmbientIso(null);
        onSelectNationCountry(hit.id);
      } else if (hit?.type === 'ambient') {
        onSelectState(null);
        setSelectedAmbientIso(hit.id);
      } else {
        setSelectedAmbientIso(null);
        onSelectState(null);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (lockRef.current || (e.target as HTMLElement).closest('button')) return;
    const pt = clientToMap(e.clientX, e.clientY);
    if (!pt) return;
    soundFX.playCameraZoom();
    animateCameraTo(pt[0], pt[1], Math.min(maxZoom, camRef.current.zoom * 1.9));
  };

  const handleToggle3DView = () => {
    const capState =
      Object.values(states).find((s) => s.ownerId === playerNationId && s.isCapital) ||
      Object.values(states).find((s) => s.ownerId === playerNationId);
    const targetId = selectedStateId || capState?.id;
    if (targetId) {
      soundFX.playCityGate();
      onEnterProvince3D(targetId);
    }
  };

  const focusEurope = () => {
    if (isMapLocked) return;
    soundFX.playCameraZoom();
    const pt = atlasData.projection([16, 46]);
    if (pt) animateCameraTo(pt[0], pt[1], 3.4);
  };

  const resetWorld = () => {
    soundFX.playCameraZoom();
    animateCameraTo(MAP_W / 2, MAP_H / 2, 1.0);
  };

  const selectedState = selectedStateId ? states[selectedStateId] : null;
  const playerNation = nations[playerNationId];
  const selectedAmbient = selectedAmbientIso ? AMBIENT_COUNTRY_STYLE[selectedAmbientIso] : null;

  const buildableTypes: BuildingTypeId[] = [
    'farm', 'logging', 'coal_mine', 'iron_mine', 'sulfur_mine', 'lead_mine', 'gold_mine', 'oil_rig',
    'tooling', 'steel_mill', 'motor_works', 'textile',
    'furniture_workshop', 'paper_mill', 'arms_factory', 'artillery_foundry',
    'construction_sector', 'university', 'barracks', 'railway',
  ];

  const getAmbientCountryName = (isoId: string) => {
    const style = AMBIENT_COUNTRY_STYLE[isoId];
    if (style) return language === 'ar' ? style.nameAr || style.nameEn || isoId : style.nameEn || isoId;
    return isoId;
  };

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full overflow-hidden select-none touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={(e) => {
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
        } catch {
          // ignore release errors
        }
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size < 2) pinchStartRef.current = null;
      }}
      onDoubleClick={handleDoubleClick}
    >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full will-change-transform ${
          isMapLocked ? 'cursor-default' : isHoveredPlayable ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Floating Paused Ribbon & Zoom Badge */}
      {!selectionMode && (
      <div className="vic-paused-ribbon pointer-events-none absolute top-[90px] lg:top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
        {isPaused && (
          <div className="px-4 py-1 lg:px-6 rounded-full bg-[#1C1814]/92 border border-[#C5A25C]/75 shadow-lg">
            <span className="font-display text-xs lg:text-sm font-bold tracking-wider text-[#F5E7C4]">
              {copy.paused}
            </span>
          </div>
        )}
        {zoomPct > 105 && (
          <div className="hidden sm:flex items-center px-2.5 py-0.5 rounded-full bg-[#182325]/92 border border-[#C5A25C]/55 text-[10px] font-mono-nums font-bold text-[#E5C785]">
            {zoomPct}%
          </div>
        )}
      </div>
      )}

      {/* Comfortable Responsive Camera & 3D Toolbar */}
      <div className={`vic-map-toolbar absolute ${selectionMode ? 'bottom-[max(12px,var(--sa-bottom))] start-3' : 'bottom-[calc(max(4px,var(--sa-bottom))+60px)] lg:bottom-20 start-2.5 lg:start-4'} z-10 flex flex-col gap-1.5 vic-brass-bar rounded-md p-1.5`}>
        <button
          type="button"
          onClick={() => {
            if (isMapLocked) setIsMapLocked(false);
            soundFX.playCameraZoom();
            animateCameraTo(camRef.current.cx, camRef.current.cy, camRef.current.zoom * 1.45);
          }}
          aria-label="Zoom in"
          title={language === 'ar' ? 'تكبير' : 'Zoom In'}
          className="w-9 h-9 flex items-center justify-center text-[#F0D99B] hover:bg-white/10 rounded transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (isMapLocked) setIsMapLocked(false);
            soundFX.playCameraZoom();
            animateCameraTo(camRef.current.cx, camRef.current.cy, camRef.current.zoom / 1.45);
          }}
          aria-label="Zoom out"
          title={language === 'ar' ? 'تصغير' : 'Zoom Out'}
          className="w-9 h-9 flex items-center justify-center text-[#F0D99B] hover:bg-white/10 rounded transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        {!selectionMode && (
        <>
        <button
          type="button"
          onClick={handleToggle3DView}
          title={language === 'ar' ? 'الدخول للمدينة ثلاثية الأبعاد' : 'Enter 3D City View'}
          className="w-9 h-9 flex items-center justify-center text-[11px] font-bold font-mono-nums rounded vic-btn-gold"
        >
          3D
        </button>
        <button
          type="button"
          onClick={() => setIsMapLocked((v) => !v)}
          title={isMapLocked ? (language === 'ar' ? 'إلغاء تثبيت الخريطة' : 'Unlock Map') : language === 'ar' ? 'تثبيت الخريطة' : 'Lock Map'}
          className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${
            isMapLocked ? 'bg-[#7A232D] text-[#FFE69D]' : 'text-[#F0D99B] hover:bg-white/10'
          }`}
        >
          {isMapLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
        </button>
        </>
        )}
        <button
          type="button"
          onClick={focusEurope}
          title={language === 'ar' ? 'التركيز على أوروبا والشرق الأوسط' : 'Focus Europe & Levant'}
          className="w-9 h-9 flex items-center justify-center text-[#F0D99B] hover:bg-white/10 rounded transition-colors"
        >
          <Compass className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleMapTheme}
          title={mapTheme === 'paper' ? 'Relief Terrain Map' : 'Paper Atlas Map'}
          className="w-9 h-9 flex items-center justify-center text-[#F0D99B] hover:bg-white/10 rounded transition-colors"
        >
          <Layers className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetWorld}
          title={language === 'ar' ? 'الخريطة الكاملة' : 'Reset Full World'}
          className="w-9 h-9 flex items-center justify-center text-[#F0D99B] hover:bg-white/10 rounded transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Comfortable Responsive Map Mode Strip (clears mobile bottom dock cleanly) */}
      {!selectionMode && (
      <div className="vic-map-modes absolute bottom-[calc(max(4px,var(--sa-bottom))+60px)] lg:bottom-4 start-[62px] lg:start-[72px] z-10 flex flex-wrap items-center gap-1 vic-brass-bar rounded-md p-1 max-w-[calc(100%-74px)]">
        {(['political', 'gdp', 'sol', 'population', 'diplomatic'] as MapMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onSetMapMode(mode)}
            className={`px-2.5 lg:px-3 py-1.5 min-h-[34px] text-[10.5px] sm:text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 ${
              mapMode === mode
                ? 'vic-btn-gold'
                : 'text-[#D6CEB8] hover:text-white hover:bg-white/5'
            }`}
          >
            {copy.mapModes[mode]}
          </button>
        ))}
      </div>
      )}

      {/* Minor / Ambient 1836 Country Popup Card */}
      {selectedAmbient && selectedAmbientIso && !selectedState && (
        <div className="vic-ambient-card absolute inset-x-3 bottom-[calc(max(4px,var(--sa-bottom))+134px)] lg:inset-x-auto lg:bottom-24 lg:end-[266px] lg:w-76 z-20 vic-panel rounded-md overflow-hidden">
          <div className="vic-header-ribbon px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <HistoricalFlag nationId={selectedAmbientIso} className="w-9 h-6" />
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#F6EFE0] whitespace-normal break-normal">
                  {getAmbientCountryName(selectedAmbientIso)}
                </h3>
                <div className="text-[10.5px] text-[#DFC37E]">
                  {language === 'ar' ? 'قوة إقليمية مستقلة (١٨٣٦)' : 'Independent Power (1836)'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAmbientIso(null)}
              aria-label="Close"
              className="w-8 h-8 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] flex items-center justify-center text-[#F2EBDC] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 text-xs text-[#CFC6B2] space-y-3">
            <p className="leading-relaxed">
              {language === 'ar'
                ? 'دولة معاصرة لعام ١٨٣٦ ضمن الخريطة التاريخية. اضغط زر 3D لمشاهدة المدينة والأراضي والمباني.'
                : 'A historical 1836 polity on the world atlas. Tap 3D to inspect cities, terrain, and industry.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedAmbientIso(null);
                onOpenDiplomacy();
              }}
              className="vic-btn-gold w-full min-h-[38px] py-2 rounded text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Ship className="w-4 h-4" />
              <span>{copy.tabs.diplomacy}</span>
            </button>
          </div>
        </div>
      )}

      {/* Rich Country Hover Tooltip during Nation Selection */}
      {selectionMode && hoverNation && nations[hoverNation.nationId] && (() => {
        const hn = nations[hoverNation.nationId];
        const meta = PLAYABLE_NATION_META[hoverNation.nationId];
        const owned = Object.values(states).filter((s) => s.ownerId === hn.id);
        const cap = owned.find((s) => s.isCapital) || owned[0];
        const popTotal = owned.reduce((acc, s) => acc + s.population, 0);
        const rank = rankedNationIds.indexOf(hn.id) + 1;
        const leftPos = Math.min(hoverNation.x + 18, Math.max(8, (viewportRef.current?.clientWidth ?? 900) - 278));
        const topPos = Math.max(12, Math.min(hoverNation.y - 16, Math.max(12, (viewportRef.current?.clientHeight ?? 600) - 255)));
        return (
          <div
            className="pointer-events-none absolute z-30 w-[262px] rounded-md border border-[#C8A358]/90 bg-[#1E1813]/97 shadow-[0_14px_34px_rgba(0,0,0,0.84)] overflow-hidden text-[11px]"
            style={{ left: leftPos, top: topPos }}
          >
            <div className="vic-header-ribbon px-3 py-2 flex items-center gap-2.5">
              <HistoricalFlag nationId={hn.id} className="w-6 h-4 shrink-0 border border-[#C5A25C]/60" />
              <div className="min-w-0">
                <div className="font-display font-bold text-[#F5DC93] leading-tight">
                  {language === 'ar' ? hn.nameAr : hn.nameEn}
                </div>
                <div className="text-[10px] text-[#E6B873]">
                  {language === 'ar' ? hn.rankTitleAr : hn.rankTitleEn} (#{rank})
                </div>
              </div>
            </div>
            <div className="p-2.5 space-y-1.5 font-mono-nums text-[#E9E2D2]">
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{copy.gdp}:</span>
                  <span className="text-[#E5C785] font-bold">£{formatNumber(hn.gdp, true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{copy.population}:</span>
                  <span>{formatNumber(popTotal, true)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{copy.sol}:</span>
                  <span className="text-sky-300 font-bold">{hn.sol}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{copy.literacy}:</span>
                  <span>{hn.literacy}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{language === 'ar' ? 'الكتائب:' : 'Armies:'}</span>
                  <span>{hn.battalions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#AFA692]">{language === 'ar' ? 'الأساطيل:' : 'Fleets:'}</span>
                  <span className="text-sky-200">{hn.flotillas ?? meta?.flotillas ?? 0}</span>
                </div>
              </div>
              {meta && (
                <div className="pt-1.5 border-t border-white/10 space-y-0.5 text-[10px] font-sans">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#AFA692]">{language === 'ar' ? 'الحكم:' : 'Government:'}</span>
                    <span className="text-end text-[#F2E9D5]">{language === 'ar' ? meta.govTypeAr : meta.govTypeEn}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#AFA692]">{language === 'ar' ? 'الدين:' : 'Religion:'}</span>
                    <span className="text-end text-[#F2E9D5]">{language === 'ar' ? meta.religionAr : meta.religionEn}</span>
                  </div>
                  {cap && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#AFA692]">{language === 'ar' ? 'العاصمة:' : 'Capital:'}</span>
                      <span className="text-end text-[#F5DC93]">{language === 'ar' ? cap.nameAr : cap.nameEn}</span>
                    </div>
                  )}
                </div>
              )}
              <div className="pt-1 border-t border-[#C5A25C]/25 text-center text-[10px] font-sans italic text-[#DFC37E]">
                {language === 'ar'
                  ? `انقر لاختيار ${hn.nameAr}`
                  : `Click to select ${hn.nameEn}`}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Victoria 3 State Hover Tooltip */}
      {!selectionMode && hoverInfo && states[hoverInfo.stateId] && (() => {
        const hs = states[hoverInfo.stateId];
        const hn = nations[hs.ownerId];
        const isOwn = hs.ownerId === playerNationId;
        const rel = !isOwn ? nations[playerNationId]?.relations[hs.ownerId] : undefined;
        const relScore = rel?.score ?? 0;
        const att =
          relScore >= 40
            ? { ar: 'وديّ', en: 'Genial', cls: 'text-emerald-400' }
            : relScore >= 10
            ? { ar: 'متعاون', en: 'Cordial', cls: 'text-sky-300' }
            : relScore <= -25
            ? { ar: 'عدائي', en: 'Belligerent', cls: 'text-red-400' }
            : { ar: 'حذر', en: 'Cautious', cls: 'text-amber-300' };
        const pactLabel =
          rel?.pact === 'alliance'
            ? language === 'ar' ? '★ تحالف كامل' : '★ Alliance'
            : rel?.pact === 'defensive_pact'
            ? language === 'ar' ? '🛡 دفاع مشترك' : '🛡 Defensive Pact'
            : rel?.pact === 'trade_agreement'
            ? language === 'ar' ? '◆ اتفاقية تجارية' : '◆ Trade Agreement'
            : rel?.pact === 'rivalry'
            ? language === 'ar' ? '✕ خصومة' : '✕ Rivalry'
            : null;
        const sharePct = hn ? Math.round((hs.gdp / Math.max(1, hn.gdp)) * 100) : 0;
        const leftPos = Math.min(hoverInfo.x + 16, (viewportRef.current?.clientWidth ?? 1200) - 248);
        const topPos = Math.max(72, Math.min(hoverInfo.y - 12, (viewportRef.current?.clientHeight ?? 700) - 200));
        return (
          <div
            className="pointer-events-none hidden lg:block absolute z-30 w-[238px] rounded-md border border-[#C8A358]/90 bg-[#1E1813]/97 shadow-[0_12px_30px_rgba(0,0,0,0.8)] overflow-hidden text-[11px]"
            style={{ left: leftPos, top: topPos }}
          >
            <div className="vic-header-ribbon px-2.5 py-1.5 flex items-center gap-2">
              <HistoricalFlag nationId={hs.ownerId} className="w-5 h-3.5 shrink-0" />
              <div className="min-w-0">
                <div className="font-display font-bold text-[#F5DC93] whitespace-normal break-normal">
                  {language === 'ar' ? hs.nameAr : hs.nameEn}
                </div>
                <div className="text-[9.5px] text-[#BFB49E] whitespace-normal break-normal">
                  {language === 'ar' ? `ولاية في ${hn?.nameAr.split('(')[0].trim()}` : `State in ${hn?.nameEn}`}
                </div>
              </div>
            </div>
            <div className="p-2.5 space-y-1 font-mono-nums text-[#E9E2D2]">
              <div className="flex justify-between pb-1 mb-0.5 border-b border-white/10 text-[10.5px] font-sans">
                {isOwn ? (
                  <span className="text-[#E5C785] font-bold">
                    {pickText(language, { en: '★ Your Province', ar: '★ ولاية تابعة لك', es: '★ Tu provincia', zh: '★ 你的省份' })}
                  </span>
                ) : (
                  <>
                    <span className={`font-bold ${att.cls}`}>
                      {language === 'ar' ? att.ar : att.en}{' '}
                      <span className="font-mono-nums ltr-num">({relScore > 0 ? `+${relScore}` : relScore})</span>
                    </span>
                    {pactLabel && <span className="text-[#F5DC93] font-bold">{pactLabel}</span>}
                  </>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-[#AFA692]">{copy.gdp}:</span>
                <span className="text-[#E5C785] font-bold ltr-num">£{formatNumber(hs.gdp, true)} ({sharePct}%)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AFA692]">{copy.population}:</span>
                <span className="ltr-num">{formatNumber(hs.population, true)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AFA692]">{copy.sol}:</span>
                <span className="text-sky-300 font-bold ltr-num">{hs.sol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AFA692]">{copy.marketAccess}:</span>
                <span className="text-emerald-400 font-bold ltr-num">{Math.round(hs.marketAccess * 100)}%</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-white/10 text-[10px]">
                <span className="text-[#AFA692]">{pickText(language, { en: 'Arable Land:', ar: 'الأراضي الزراعية:', es: 'Tierra arable:', zh: '可耕地：' })}</span>
                <span className="ltr-num">{hs.arableLand}</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Responsive Victoria 3 State Inspector (5-Tab Layout) */}
      {!selectionMode && selectedState && (
        <div className="vic-state-drawer absolute inset-x-2 top-[88px] bottom-[56px] max-h-none lg:inset-x-auto lg:top-[76px] lg:end-[264px] lg:bottom-24 lg:max-h-[calc(100dvh-172px)] lg:w-[336px] z-20 rounded-md flex flex-col overflow-hidden border-2 border-[#B99852] shadow-[0_18px_48px_rgba(0,0,0,0.82)] bg-gradient-to-b from-[#2A373B] via-[#1C2528] to-[#13191B]">
          {/* Ornate Slate-Blue & Gold Header */}
          <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b border-[#B99852]/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <HistoricalFlag nationId={selectedState.ownerId} className="w-9 h-6 border border-[#C5A25C]/65 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-start gap-1">
                  {selectedState.isCapital && <Star className="w-3.5 h-3.5 text-[#E5C785] shrink-0 mt-0.5" />}
                  <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#F6EFE0] leading-tight">
                    {trState(selectedState.id, language, language === 'ar' ? selectedState.nameAr : selectedState.nameEn)}
                  </h3>
                </div>
                <div className="text-[10.5px] text-[#C4CED0] leading-tight mt-0.5">
                  {pickText(language, {
                    en: `State in ${trNation(selectedState.ownerId, 'en', nations[selectedState.ownerId]?.nameEn)}`,
                    ar: `ولاية في ${trNation(selectedState.ownerId, 'ar', nations[selectedState.ownerId]?.nameAr.split('(')[0].trim())}`,
                    es: `Estado en ${trNation(selectedState.ownerId, 'es', nations[selectedState.ownerId]?.nameEn)}`,
                    zh: `${trNation(selectedState.ownerId, 'zh', nations[selectedState.ownerId]?.nameEn)}省份`,
                  })}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectState(null)}
              aria-label="Close state inspector"
              className="w-8 h-8 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] hover:bg-[#2C3E40] flex items-center justify-center text-[#F2EBDC] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 5 Sub-Tabs: Overview | Buildings | Population | Local Prices | Decrees */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar bg-[#141D20] border-b border-[#C5A25C]/30 text-[10.5px] font-bold shrink-0">
            {(
              [
                { id: 'overview', en: 'Overview', ar: 'نظرة عامة', es: 'Resumen', zh: '概览' },
                { id: 'buildings', en: 'Buildings', ar: 'المباني', es: 'Edificios', zh: '建筑' },
                { id: 'pops', en: 'Population', ar: 'السكان', es: 'Población', zh: '人口' },
                { id: 'prices', en: 'Local Prices', ar: 'الأسعار', es: 'Precios', zh: '物价' },
                { id: 'decrees', en: 'Decrees', ar: 'المراسيم', es: 'Decretos', zh: '法令' },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setStateTab(tb.id)}
                className={`flex-1 min-w-fit py-2 px-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  stateTab === tb.id
                    ? 'border-[#E5C785] text-[#F5DC93] bg-[#213137]'
                    : 'border-transparent text-[#9FA9A9] hover:text-white'
                }`}
              >
                {pickText(language, tb)}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {/* TAB 1: Overview (matching Image 1 Guatemala layout) */}
            {stateTab === 'overview' && (
              <>
                {/* Scenic Climate Landscape Banner */}
                <div className="relative h-24 rounded overflow-hidden border border-[#C5A25C]/50 shadow-inner">
                  <StateLandscapeBanner state={selectedState} />
                  <div className="absolute top-2 start-2">
                    <HistoricalFlag nationId={selectedState.ownerId} className="w-6 h-4 border border-[#C5A25C]/75 shadow" />
                  </div>
                  <div className="absolute bottom-1.5 end-2 flex items-center gap-1">
                    {selectedState.isCapital && (
                      <span className="px-2 py-0.5 rounded bg-[#4A1C26]/90 border border-[#E5C785]/65 text-[9.5px] font-bold text-[#FFE8A3]">
                        {pickText(language, { en: 'Capital', ar: 'العاصمة', es: 'Capital', zh: '首都' })}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#152024]/85 border border-[#C5A25C]/45 text-[9.5px] font-bold text-[#E8DFC9]">
                      {pickText(language, { en: 'Incorporated State', ar: 'ولاية مدمجة', es: 'Estado incorporado', zh: '直辖省份' })}
                    </span>
                  </div>
                </div>

                {/* GDP & Market Access Row */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="vic-card p-2.5 rounded">
                    <div className="text-[10px] text-[#B8B09C] flex items-center gap-1">
                      <span>{copy.gdp}</span>
                      <InfoTooltip
                        title={copy.gdp}
                        text={pickText(language, {
                          en: 'Value added by active state buildings plus subsistence peasant output.',
                          ar: 'مجموع القيمة المضافة للمباني + الإنتاج الريفي للمزارعين في هذه الولاية.',
                          es: 'Valor añadido por los edificios activos más la producción campesina.',
                          zh: '本省建筑附加值与自耕农产出之和。',
                        })}
                        lines={[
                          { label: copy.population, value: formatNumber(selectedState.population, true) },
                          { label: copy.marketAccess, value: `${Math.round(selectedState.marketAccess * 100)}%`, tone: 'positive' },
                        ]}
                      />
                    </div>
                    <div className="font-mono-nums font-bold text-[#E5C785] text-sm mt-0.5 ltr-num">
                      £{formatNumber(selectedState.gdp, true)}
                    </div>
                  </div>
                  <div className="vic-card p-2.5 rounded">
                    <div className="text-[10px] text-[#B8B09C] flex items-center gap-1">
                      <span>{copy.marketAccess}</span>
                      <InfoTooltip
                        title={copy.marketAccess}
                        text={pickText(language, {
                          en: 'Higher Market Access blends local prices closer to the national market. Driven by infrastructure, railways, and road decrees.',
                          ar: 'كلما ارتفع نفاذ السوق اقتربت الأسعار المحلية من السعر الوطني. يتأثر بالبنية التحتية والسكك الحديدية والمراسيم.',
                          es: 'Un mayor acceso al mercado acerca los precios locales al mercado nacional.',
                          zh: '更高的市场准入使本地价格更接近全国市场，受基础设施和铁路影响。',
                        })}
                        lines={[
                          { label: pickText(language, { en: 'Infra Used', ar: 'البنية المستخدمة', es: 'Infra usada', zh: '已用基建' }), value: `${selectedState.infrastructureUsed}` },
                          { label: pickText(language, { en: 'Infra Base', ar: 'البنية الأساسية', es: 'Infra base', zh: '基建容量' }), value: `${selectedState.infrastructureBase}` },
                        ]}
                      />
                    </div>
                    <div className={`font-mono-nums font-bold text-sm mt-0.5 ltr-num ${selectedState.marketAccess >= 0.9 ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {Math.round(selectedState.marketAccess * 100)}%
                    </div>
                  </div>
                </div>

                {/* Population & SoL + 3 Stylized Victorian Pop Figures */}
                <div className="vic-card p-2.5 rounded flex items-center justify-between gap-2">
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <div className="text-[10px] text-[#B8B09C]">{copy.population}</div>
                      <div className="font-mono-nums font-bold text-[#F5EBD4] text-sm ltr-num">
                        {formatNumber(selectedState.population, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#B8B09C] flex items-center gap-1">
                        <span>{copy.sol}</span>
                        <InfoTooltip
                          title={copy.sol}
                          text={pickText(language, {
                            en: 'Average household living standard in this state, driven by staple prices, shortages, taxes, and welfare.',
                            ar: 'متوسط مستوى معيشة سكان الولاية؛ يتأثر بأسعار الحبوب والملابس والأثاث والضرائب والخدمات الصحية.',
                            es: 'Nivel de vida medio en este estado, influido por precios básicos e impuestos.',
                            zh: '本省平均生活水平，受基础商品价格、短缺、税收和福利影响。',
                          })}
                        />
                      </div>
                      <div className="font-mono-nums font-bold text-sky-300 text-sm ltr-num">
                        {selectedState.sol}
                      </div>
                    </div>
                  </div>
                  <PopFiguresRow />
                </div>

                {/* Enter 3D City View Button */}
                <button
                  type="button"
                  onClick={() => onEnterProvince3D(selectedState.id)}
                  className="vic-btn-gold w-full min-h-[40px] py-2.5 px-3 rounded text-xs font-bold flex items-center justify-center gap-2 shadow-md"
                >
                  <Building2 className="w-4 h-4" />
                  <span>
                    {pickText(language, {
                      en: 'Enter 3D City View',
                      ar: 'دخول للمدينة 3D (الشوارع والمباني)',
                      es: 'Entrar a Vista de Ciudad 3D',
                      zh: '进入 3D 城市视图',
                    })}
                  </span>
                </button>

                {/* Foreign State Diplomacy Box */}
                {selectedState.ownerId !== playerNationId && (
                  <div className="vic-card rounded p-3 space-y-2.5">
                    <p className="text-[11px] text-[#CFC6B2] leading-relaxed">{copy.foreignStateNote}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onImproveRelations(selectedState.ownerId)}
                        className="py-2 px-2.5 rounded bg-[#1E3A3C] hover:bg-[#285053] border border-[#C5A25C]/45 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1 transition-colors min-h-[38px]"
                      >
                        <Handshake className="w-3.5 h-3.5" />
                        <span className="whitespace-normal break-normal">
                          {pickText(language, { en: 'Improve', ar: 'تحسين العلاقات', es: 'Mejorar', zh: '改善关系' })}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchPlayFromState(selectedState.ownerId, selectedState.id)}
                        className="py-2 px-2.5 rounded bg-[#7A232D] hover:bg-[#962B38] border border-[#C5A25C]/65 text-[#F6EFE0] text-xs font-bold flex items-center justify-center gap-1 transition-colors min-h-[38px]"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span className="whitespace-normal break-normal">
                          {pickText(language, { en: 'Play', ar: 'مناورة حرب', es: 'Maniobra', zh: '外交博弈' })}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: Categorized Buildings (Urban / Resource / Agriculture / Gov) with Jobs, Inputs, Outputs & Profit */}
            {stateTab === 'buildings' && (
              <div className="space-y-3">
                {(
                  [
                    {
                      id: 'urban',
                      en: 'Urban & Manufacturing',
                      ar: 'حضري وصناعي',
                      es: 'Urbano e Industria',
                      zh: '城市与制造业',
                      match: (bt: BuildingTypeId) => BUILDINGS[bt]?.category === 'manufacturing',
                    },
                    {
                      id: 'agriculture',
                      en: 'Agriculture',
                      ar: 'زراعة',
                      es: 'Agricultura',
                      zh: '农业',
                      match: (bt: BuildingTypeId) => bt === 'farm',
                    },
                    {
                      id: 'resource',
                      en: 'Resources & Mines',
                      ar: 'موارد ومناجم',
                      es: 'Recursos y Minas',
                      zh: '资源与矿山',
                      match: (bt: BuildingTypeId) => bt !== 'farm' && BUILDINGS[bt]?.category === 'resource',
                    },
                    {
                      id: 'gov',
                      en: 'Government & Infrastructure',
                      ar: 'حكومة وبنية تحتية',
                      es: 'Gobierno e Infraestructura',
                      zh: '政府与基建',
                      match: (bt: BuildingTypeId) =>
                        BUILDINGS[bt]?.category === 'government' || BUILDINGS[bt]?.category === 'infrastructure',
                    },
                  ] as const
                ).map((group) => {
                  const groupBuildings = selectedState.buildings.filter((b) => group.match(b.typeId));
                  if (groupBuildings.length === 0) return null;
                  return (
                    <div key={group.id} className="space-y-1.5">
                      <div className={`text-[10.5px] font-bold text-[#DFC37E] border-b border-[#C5A25C]/20 pb-0.5 ${language === 'ar' ? '' : 'uppercase tracking-wider'}`}>
                        {pickText(language, group)}
                      </div>
                      {groupBuildings.map((b) => {
                        const def = BUILDINGS[b.typeId];
                        if (!def) return null;
                        const pm = def.methods[b.activeMethodIndex] || def.methods[0];
                        const resCap = def.requiresResourceCap ? getStateDepositCap(selectedState, def.requiresResourceCap) : Infinity;
                        const qCount =
                          playerNation?.constructionQueue.filter(
                            (c) => c.stateId === selectedState.id && c.buildingTypeId === b.typeId
                          ).length || 0;
                        const isAtCap = Number.isFinite(resCap) && b.level + qCount >= resCap;
                        const jobsFilled = b.jobsFilled ?? 0;
                        const jobsTotal = b.jobsTotal ?? 0;
                        const inputEntries = Object.entries(pm.inputs) as Array<[GoodId, number]>;
                        const outputEntries = Object.entries(pm.outputs) as Array<[GoodId, number]>;
                        const hasShortage = (b.inputShortages?.length || 0) > 0;
                        return (
                          <div key={b.typeId} className="vic-card px-2.5 py-2 rounded text-xs space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-bold text-[#F2EBDC] flex items-center gap-1 flex-wrap">
                                  <span className="whitespace-normal break-normal">{trBuilding(b.typeId, language, def.nameEn)}</span>
                                  {hasShortage && (
                                    <span
                                      className="inline-flex items-center gap-0.5 px-1 py-0 rounded bg-red-950/85 border border-red-500/50 text-[9px] text-red-300 ltr-num"
                                      title={pickText(language, {
                                        en: 'Input shortage reducing output',
                                        ar: 'نقص مدخلات يقلل الإنتاج',
                                        es: 'Escasez de insumos reduce la producción',
                                        zh: '原料短缺导致减产',
                                      })}
                                    >
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      -{Math.round((b.shortagePenalty || 0) * 100)}%
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-[#A8A18E] whitespace-normal break-normal">
                                  {trPM(pm.id, language, pm.nameEn)}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-nums font-bold text-[#DFC37E] text-[11px] ltr-num">
                                  Lv.{b.level}
                                  {Number.isFinite(resCap) ? `/${resCap}` : ''}
                                  {qCount > 0 ? <span className="text-emerald-300 ms-0.5">+{qCount}</span> : null}
                                </span>
                                {selectedState.ownerId === playerNationId && (
                                  <button
                                    type="button"
                                    disabled={isAtCap}
                                    onClick={() => onQueueBuilding(selectedState.id, b.typeId)}
                                    title={isAtCap ? pickText(language, { en: 'At deposit cap', ar: 'بلغ الحد الأقصى للموارد', es: 'Límite del depósito', zh: '已达矿藏上限' }) : undefined}
                                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                                      isAtCap
                                        ? 'bg-[#12191B] border border-white/15 text-[#5D6B6D] cursor-not-allowed'
                                        : 'vic-btn-gold'
                                    }`}
                                  >
                                    +
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Jobs & Weekly Profit row */}
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-nums pt-0.5 border-t border-white/5">
                              <span className="text-[#9FB4B8]">
                                {pickText(language, { en: 'Jobs:', ar: 'الوظائف:', es: 'Empleos:', zh: '岗位：' })}{' '}
                                <strong className="ltr-num text-[#EAE2CF]">
                                  {formatNumber(jobsFilled, true)}/{formatNumber(jobsTotal, true)}
                                </strong>{' '}
                                <span className="ltr-num">({Math.round(b.occupancy * 100)}%)</span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span className={`ltr-num ${b.weeklyProfit >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}`}>
                                  {formatMoney(b.weeklyProfit, false, true)}/{trUI('week', language)}
                                </span>
                                <InfoTooltip
                                  title={pickText(language, { en: 'Weekly Profit Breakdown', ar: 'تفصيل الربح الأسبوعي', es: 'Desglose de beneficio', zh: '每周利润明细' })}
                                  text={pickText(language, {
                                    en: 'Output value at local prices minus input costs and wages.',
                                    ar: 'المخرجات بالأسعار المحلية مطروحاً منها تكلفة المدخلات والأجور.',
                                    es: 'Valor de producción menos costos de insumos y salarios.',
                                    zh: '本地价格产出减去投入成本与工资。',
                                  })}
                                  lines={[
                                    { label: pickText(language, { en: 'Outputs', ar: 'المخرجات', es: 'Producción', zh: '产出' }), value: formatMoney(b.weeklyOutputValue ?? 0, false, true), tone: 'positive' },
                                    { label: pickText(language, { en: 'Inputs', ar: 'المدخلات', es: 'Insumos', zh: '投入' }), value: formatMoney(-(b.weeklyInputCost ?? 0), false), tone: 'negative' },
                                    { label: trUI('wages', language), value: formatMoney(-(b.weeklyWages ?? 0), false), tone: 'negative' },
                                    { label: trUI('profit', language), value: formatMoney(b.weeklyProfit, false, true), tone: b.weeklyProfit >= 0 ? 'positive' : 'negative' },
                                  ]}
                                />
                              </span>
                            </div>

                            {/* Inputs & Outputs pills */}
                            {(inputEntries.length > 0 || outputEntries.length > 0) && (
                              <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-mono-nums">
                                {inputEntries.map(([g, amt]) => {
                                  const isLow = b.inputShortages?.includes(g);
                                  const gDef = GOODS[g];
                                  return (
                                    <span
                                      key={`in-${g}`}
                                      className={`ltr-num px-1.5 py-0.5 rounded border ${
                                        isLow
                                          ? 'bg-red-950/75 border-red-500/60 text-red-200'
                                          : 'bg-[#12191C] border-white/10 text-[#C9C1AD]'
                                      }`}
                                    >
                                      -{Math.round(amt * b.level * b.occupancy)} {gDef.symbol}
                                    </span>
                                  );
                                })}
                                {outputEntries.length > 0 && <span className="text-[#8E9B9D]">→</span>}
                                {outputEntries.map(([g, amt]) => {
                                  const gDef = GOODS[g];
                                  return (
                                    <span
                                      key={`out-${g}`}
                                      className="ltr-num px-1.5 py-0.5 rounded border bg-emerald-950/45 border-emerald-500/30 text-emerald-200"
                                    >
                                      +{Math.round(amt * b.level * b.occupancy * (1 - (b.shortagePenalty || 0)))} {gDef.symbol}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {selectedState.ownerId === playerNationId && (
                  <div>
                    <div className="text-[11px] font-bold text-[#DFC37E] mb-1.5 flex items-center gap-1">
                      <Hammer className="w-3.5 h-3.5" />
                      <span>{copy.buildHere}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {buildableTypes.map((bt) => {
                        const def = BUILDINGS[bt];
                        const hasRailTech = bt !== 'railway' || playerNation?.unlockedTechs.includes('railways');
                        if (!hasRailTech) return null;
                        const resCap = def.requiresResourceCap ? getStateDepositCap(selectedState, def.requiresResourceCap) : Infinity;
                        const curLv = selectedState.buildings.find((b) => b.typeId === bt)?.level || 0;
                        const qCount =
                          playerNation?.constructionQueue.filter(
                            (c) => c.stateId === selectedState.id && c.buildingTypeId === bt
                          ).length || 0;
                        const blocked = Number.isFinite(resCap) && (resCap <= 0 || curLv + qCount >= resCap);
                        return (
                          <button
                            key={bt}
                            type="button"
                            disabled={blocked}
                            onClick={() => onQueueBuilding(selectedState.id, bt)}
                            className={`vic-card text-start px-2.5 py-2 rounded text-[11px] transition-colors min-h-[42px] ${
                              blocked ? 'opacity-45 cursor-not-allowed' : 'hover:border-[#E5C785]'
                            }`}
                          >
                            <div className="font-semibold text-[#F2EBDC] whitespace-normal break-normal">
                              {trBuilding(bt, language, def.nameEn)}
                            </div>
                            <div className="text-[10px] font-mono-nums text-[#B8B09C] flex items-center justify-between gap-1">
                              <span className="ltr-num">{def.cost} CP</span>
                              {Number.isFinite(resCap) && (
                                <span className={`ltr-num ${resCap <= 0 ? 'text-red-300' : 'text-[#DFC37E]'}`}>
                                  {resCap <= 0
                                    ? pickText(language, { en: 'None', ar: 'لا يوجد', es: 'Ninguno', zh: '无' })
                                    : `${curLv}/${resCap}`}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: State Population Professions, Wages, Needs, Culture & Religion */}
            {stateTab === 'pops' && (() => {
              const statePops = computeNationPops(
                selectedState.ownerId,
                states,
                nations[selectedState.ownerId],
                selectedState.id,
                language === 'ar' ? 'ar' : 'en'
              );
              const meta = PLAYABLE_NATION_META[selectedState.ownerId];
              return (
                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="vic-card p-2.5 rounded">
                      <div className="text-[10px] text-[#B8B09C]">{copy.literacy}</div>
                      <div className="font-mono-nums font-bold text-emerald-400 text-sm ltr-num">{selectedState.literacy}%</div>
                    </div>
                    <div className="vic-card p-2.5 rounded">
                      <div className="text-[10px] text-[#B8B09C]">{pickText(language, { en: 'Arable Land', ar: 'الأراضي الزراعية', es: 'Tierra arable', zh: '可耕地' })}</div>
                      <div className="font-mono-nums font-bold text-[#F5DC93] text-sm ltr-num">{selectedState.arableLand}</div>
                    </div>
                  </div>

                  {meta && (
                    <div className="vic-card p-2 rounded flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#CFC6B2]">
                      <span>{language === 'ar' ? meta.cultureAr : meta.cultureEn}</span>
                      <span className="text-[#C5A25C]">{language === 'ar' ? meta.religionAr : meta.religionEn}</span>
                    </div>
                  )}

                  <div className="vic-card rounded overflow-x-auto">
                    <table className="w-full min-w-[340px] text-[10.5px]">
                      <thead className="bg-[#233235] text-[#DFC37E] border-b border-[#C5A25C]/25">
                        <tr>
                          <th className="py-1.5 px-2 text-start whitespace-nowrap">{pickText(language, { en: 'Profession', ar: 'الفئة', es: 'Profesión', zh: '职业' })}</th>
                          <th className="py-1.5 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Size', ar: 'العدد', es: 'Tamaño', zh: '人数' })}</th>
                          <th className="py-1.5 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'W/N', ar: 'أجر/حاجة', es: 'S/N', zh: '薪/需' })}</th>
                          <th className="py-1.5 px-1.5 text-end whitespace-nowrap">SoL</th>
                          <th className="py-1.5 px-2 text-end whitespace-nowrap">{pickText(language, { en: 'Lit', ar: 'تعليم', es: 'Alf.', zh: '识字' })}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#C5A25C]/10 font-mono-nums">
                        {statePops.map((p) => (
                          <tr key={p.profession} className="hover:bg-white/[0.03]">
                            <td className="py-1.5 px-2 font-sans font-semibold text-[#EAE2CF] whitespace-nowrap">
                              {copy.professions[p.profession]}
                            </td>
                            <td className="py-1.5 px-1.5 text-end text-[#CFC6B2] ltr-num">{formatNumber(p.count, true)}</td>
                            <td className="py-1.5 px-1.5 text-end ltr-num">
                              <span className={(p.avgWage ?? 0) >= (p.weeklyNeeds ?? 0) ? 'text-emerald-300' : 'text-amber-300'}>
                                £{p.avgWage?.toFixed(1)}
                              </span>
                              <span className="text-[#7E8E90]">/{p.weeklyNeeds?.toFixed(1)}</span>
                            </td>
                            <td className="py-1.5 px-1.5 text-end text-[#E5C785] ltr-num">{p.sol}</td>
                            <td className="py-1.5 px-2 text-end text-emerald-300 ltr-num">{p.literacy}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="vic-card p-3 rounded space-y-2">
                    {[
                      { ar: 'المؤيدون للحكومة', en: 'Loyalists', es: 'Lealistas', zh: '效忠派', val: selectedState.loyalists, cls: 'text-emerald-400', bar: 'bg-emerald-500' },
                      { ar: 'المعارضون والمتطرفون', en: 'Radicals', es: 'Radicales', zh: '激进派', val: selectedState.radicals, cls: 'text-red-400', bar: 'bg-red-500' },
                    ].map((row) => {
                      const pct = Math.min(100, Math.round((row.val / Math.max(1, selectedState.population)) * 100));
                      return (
                        <div key={row.en} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-[#D4CCB8]">{pickText(language, row)}</span>
                            <span className={`font-mono-nums font-bold ltr-num ${row.cls}`}>
                              {formatNumber(row.val, true)} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#0F1417] rounded-full overflow-hidden">
                            <div className={`h-full ${row.bar}`} style={{ width: `${Math.max(3, pct)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="vic-card p-2.5 rounded grid grid-cols-3 gap-1.5 text-[10px] font-mono-nums">
                    <div><span className="text-[#9FB4B8]">{trGood('coal', language, 'Coal')}:</span> <strong className="text-[#F5EBD4] ltr-num">{selectedState.maxCoal}</strong></div>
                    <div><span className="text-[#9FB4B8]">{trGood('iron', language, 'Iron')}:</span> <strong className="text-[#F5EBD4] ltr-num">{selectedState.maxIron}</strong></div>
                    <div><span className="text-[#9FB4B8]">{trGood('wood', language, 'Wood')}:</span> <strong className="text-[#F5EBD4] ltr-num">{selectedState.maxWood}</strong></div>
                    <div><span className="text-[#9FB4B8]">{trGood('sulfur', language, 'Sulfur')}:</span> <strong className="text-yellow-300 ltr-num">{selectedState.maxSulfur ?? 0}</strong></div>
                    <div><span className="text-[#9FB4B8]">{trGood('lead', language, 'Lead')}:</span> <strong className="text-sky-300 ltr-num">{selectedState.maxLead ?? 0}</strong></div>
                    <div><span className="text-[#9FB4B8]">{trGood('gold', language, 'Gold')}:</span> <strong className="text-amber-300 ltr-num">{selectedState.maxGold ?? 0}</strong></div>
                  </div>
                </div>
              );
            })()}

            {/* TAB 4: State Local Prices (MAPI vs National Market) */}
            {stateTab === 'prices' && (
              <div className="space-y-2 text-xs">
                <div className="vic-card px-2.5 py-2 rounded flex items-center justify-between text-[10.5px]">
                  <span className="text-[#DFC37E] font-bold flex items-center gap-1">
                    {trUI('localPrices', language)}
                    <InfoTooltip
                      title={pickText(language, { en: 'Market Access Price Impact', ar: 'تأثير نفاذ السوق (MAPI)', es: 'Impacto de Acceso al Mercado', zh: '市场准入价格影响' })}
                      text={pickText(language, {
                        en: 'Local price = Market Access × National Price + (1 − Market Access) × Local Imbalance Price.',
                        ar: 'الأسعار المحلية تمزج السعر الوطني مع العرض والطلب المحلي بنسبة نفاذ السوق في الولاية.',
                        es: 'El precio local combina el precio nacional y el local según el acceso.',
                        zh: '本地价格由市场准入率加权国家价格与本地供需价构成。',
                      })}
                      lines={[
                        { label: trUI('access', language), value: `${Math.round(selectedState.marketAccess * 100)}%`, tone: 'accent' },
                      ]}
                    />
                  </span>
                  <span className="ltr-num font-mono-nums text-emerald-300">
                    {Math.round(selectedState.marketAccess * 100)}%
                  </span>
                </div>
                <div className="vic-card rounded overflow-x-auto">
                  <table className="w-full min-w-[300px] text-[10.5px]">
                    <thead className="bg-[#233235] text-[#DFC37E] border-b border-[#C5A25C]/25">
                      <tr>
                        <th className="py-1.5 px-2 text-start whitespace-nowrap">{trUI('goods', language)}</th>
                        <th className="py-1.5 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Local', ar: 'محلي', es: 'Local', zh: '本地' })}</th>
                        <th className="py-1.5 px-1.5 text-end whitespace-nowrap">{pickText(language, { en: 'Mkt', ar: 'وطني', es: 'Nac.', zh: '市场' })}</th>
                        <th className="py-1.5 px-2 text-end whitespace-nowrap">{pickText(language, { en: 'S/D', ar: 'عرض/طلب', es: 'O/D', zh: '供/需' })}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C5A25C]/10 font-mono-nums">
                      {(Object.keys(GOODS) as GoodId[]).map((gid) => {
                        const gDef = GOODS[gid];
                        const lp = selectedState.localPrices?.[gid];
                        const nat = nations[selectedState.ownerId]?.market[gid];
                        const price = lp?.price ?? nat?.currentPrice ?? gDef.basePrice;
                        const natPrice = lp?.nationalPrice ?? nat?.currentPrice ?? gDef.basePrice;
                        const dPct = lp?.deltaPct ?? nat?.priceDeltaPct ?? 0;
                        const isShort = Boolean(lp?.shortage || nat?.shortage);
                        return (
                          <tr key={gid} className={isShort ? 'bg-red-950/20' : 'hover:bg-white/[0.03]'}>
                            <td className="py-1.5 px-2 font-sans text-[#EAE2CF] whitespace-nowrap">
                              <span className="me-1">{gDef.symbol}</span>
                              {trGood(gid, language, gDef.nameEn)}
                              {isShort && <AlertTriangle className="w-2.5 h-2.5 text-red-400 inline ms-1" />}
                            </td>
                            <td className="py-1.5 px-1.5 text-end font-bold">
                              <span className={`ltr-num ${dPct > 15 ? 'text-amber-300' : dPct < -15 ? 'text-sky-300' : 'text-[#F2EBDC]'}`}>
                                £{price}
                              </span>
                            </td>
                            <td className="py-1.5 px-1.5 text-end text-[#9FB4B8]">
                              <span className="ltr-num">£{natPrice}</span>
                            </td>
                            <td className="py-1.5 px-2 text-end text-[#CFC6B2]">
                              <span className="ltr-num">{lp?.localSell ?? 0}/{lp?.localBuy ?? 0}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 5: State Decrees */}
            {stateTab === 'decrees' && (
              selectedState.ownerId === playerNationId && onToggleDecree ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#DFC37E]">
                      {trUI('decrees', language)}
                    </span>
                    <span className={`ltr-num font-mono-nums font-bold ${(playerNation?.authority ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {(playerNation?.authority ?? 0) >= 0 ? `+${playerNation?.authority}` : playerNation?.authority}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {DECREE_DEFS.map((dec) => {
                      const active = (selectedState.decrees || []).includes(dec.id);
                      return (
                        <button
                          key={dec.id}
                          type="button"
                          onClick={() => {
                            soundFX.playWaxSeal();
                            onToggleDecree(selectedState.id, dec.id);
                          }}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-start transition-colors ${
                            active
                              ? 'bg-[#451E28] border-[#E5C785] text-[#F5EBD4]'
                              : 'bg-[#141D1F] border-[#C5A25C]/25 text-[#CFC6B2] hover:border-[#C5A25C]/65'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm shrink-0">{dec.icon}</span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold whitespace-normal break-normal">
                                {trDecree(dec.id, language, 'name', dec.nameEn)}
                              </div>
                              <div className="text-[9.5px] text-[#B8B09C] whitespace-normal break-normal">
                                {trDecree(dec.id, language, 'effect', dec.effectEn)}
                              </div>
                            </div>
                          </div>
                          <span className="ltr-num text-[10px] font-mono-nums font-bold shrink-0 text-[#E5C785]">
                            {active ? '✓' : `-${dec.authorityCost}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="vic-card p-3 rounded text-xs text-[#C5BDA8] text-center">
                  {pickText(language, {
                    en: 'State decrees can only be issued in your own provinces.',
                    ar: 'يمكن إصدار المراسيم الإقليمية لولايات دولتك فقط.',
                    es: 'Los decretos solo pueden emitirse en tus propias provincias.',
                    zh: '省份法令仅限在本国领土颁布。',
                  })}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
