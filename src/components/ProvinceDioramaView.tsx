import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  Hammer,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Sun,
  Sunset,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GRAPHICS_ORDER, GRAPHICS_PRESETS } from '../data/graphicsConfig';
import { getCityProfile } from '../data/cityProfiles';
import { pickText } from '../data/i18n';
import { DISTRICT_TEXT, trBuilding, trState, trUI } from '../data/translations';
import { BUILDINGS } from '../data/world1836';
import { formatNumber } from '../engine/simulation';
import { soundFX } from '../utils/audio';
import { HistoricalFlag } from './HistoricalFlag';
import {
  BuildingTypeId,
  GraphicsQuality,
  Language,
  NationData,
  StateData,
} from '../types/game';

type LightingMode = 'day' | 'dusk' | 'night';
type DistrictId = 'palace' | 'industry' | 'market' | 'residential' | 'transit' | 'university' | 'barracks';

interface ProvinceDioramaViewProps {
  language: Language;
  state: StateData;
  nation: NationData;
  isPlayerOwned: boolean;
  graphicsQuality: GraphicsQuality;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onQueueBuilding: (stateId: string, buildingTypeId: BuildingTypeId) => void;
  onClose: () => void;
}

const COASTAL_STATES = new Set([
  'home_counties',
  'lancashire',
  'scotland',
  'normandy_north',
  'ingria_petersburg',
  'rumelia_istanbul',
  'lower_egypt',
  'new_york',
  'kanto_edo',
  'kyushu',
]);

const DESERT_STATES = new Set(['lower_egypt', 'upper_egypt', 'levant_syria', 'iraq']);
const HIGHLAND_STATES = new Set([
  'scotland',
  'rhone_south',
  'silesia',
  'austria_proper',
  'bohemia',
  'anatolia',
  'pennsylvania',
  'kansai_kyoto',
  'kyushu',
]);

interface SlotDef {
  gx: number;
  gy: number;
  kind: 'landmark' | 'factory' | 'farm' | 'mine' | 'uni' | 'barracks' | 'townhouse' | 'port' | 'crane';
  label?: BuildingTypeId;
}

/** Deterministic isometric projection helper (world grid -> screen px) */
function iso(gx: number, gy: number, gz: number, cx: number, cy: number, unit: number): [number, number] {
  return [cx + (gx - gy) * unit * 0.92, cy + (gx + gy) * unit * 0.46 - gz * unit * 0.85];
}

/** Draw an extruded isometric 3D box with shaded left/right walls + roof */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  w: number,
  d: number,
  h: number,
  colors: { top: string; left: string; right: string; stroke?: string },
  cx: number,
  cy: number,
  u: number,
  shadow = true
) {
  const p0 = iso(gx, gy, 0, cx, cy, u);
  const p1 = iso(gx + w, gy, 0, cx, cy, u);
  const p2 = iso(gx + w, gy + d, 0, cx, cy, u);
  const p3 = iso(gx, gy + d, 0, cx, cy, u);

  const t0 = iso(gx, gy, h, cx, cy, u);
  const t1 = iso(gx + w, gy, h, cx, cy, u);
  const t2 = iso(gx + w, gy + d, h, cx, cy, u);
  const t3 = iso(gx, gy + d, h, cx, cy, u);

  if (shadow) {
    const sh = h * 0.55;
    ctx.fillStyle = 'rgba(18, 16, 12, 0.22)';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p1[0] + sh * u * 0.65, p1[1] + sh * u * 0.22);
    ctx.lineTo(p2[0] + sh * u * 0.65, p2[1] + sh * u * 0.22);
    ctx.lineTo(p3[0] + sh * u * 0.45, p3[1] + sh * u * 0.16);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.closePath();
    ctx.fill();
  }

  // Right sunlit wall (gy + d side)
  ctx.fillStyle = colors.right;
  ctx.beginPath();
  ctx.moveTo(p3[0], p3[1]);
  ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(t2[0], t2[1]);
  ctx.lineTo(t3[0], t3[1]);
  ctx.closePath();
  ctx.fill();

  // Left shaded wall (gx + w side)
  ctx.fillStyle = colors.left;
  ctx.beginPath();
  ctx.moveTo(p2[0], p2[1]);
  ctx.lineTo(p1[0], p1[1]);
  ctx.lineTo(t1[0], t1[1]);
  ctx.lineTo(t2[0], t2[1]);
  ctx.closePath();
  ctx.fill();

  // Top roof
  ctx.fillStyle = colors.top;
  ctx.beginPath();
  ctx.moveTo(t0[0], t0[1]);
  ctx.lineTo(t1[0], t1[1]);
  ctx.lineTo(t2[0], t2[1]);
  ctx.lineTo(t3[0], t3[1]);
  ctx.closePath();
  ctx.fill();

  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(t0[0], t0[1]);
    ctx.lineTo(t1[0], t1[1]);
    ctx.lineTo(t2[0], t2[1]);
    ctx.lineTo(t3[0], t3[1]);
    ctx.closePath();
    ctx.stroke();
  }
  void p0;
}

export const ProvinceDioramaView: React.FC<ProvinceDioramaViewProps> = ({
  language,
  state,
  nation,
  isPlayerOwned,
  graphicsQuality,
  onChangeGraphics,
  onQueueBuilding,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef({ x: 0, y: 0, zoom: 1.05 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const drawOnceRef = useRef<(() => void) | null>(null);
  const [zoomReadout, setZoomReadout] = useState(105);
  const [showGfxMenu, setShowGfxMenu] = useState(false);
  const [lighting, setLighting] = useState<LightingMode>('day');
  const [viewMode, setViewMode] = useState<'exterior' | 'interior'>('exterior');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictId>('palace');

  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const cityProfile = React.useMemo(() => getCityProfile(state.id), [state.id]);
  const isCoastal = Boolean(cityProfile.isCoastal) || COASTAL_STATES.has(state.id);
  const isDesert = cityProfile.climate === 'desert_nile' || cityProfile.climate === 'arid_canyon' || cityProfile.climate === 'river_desert' || DESERT_STATES.has(state.id);
  const isHighland = Boolean(cityProfile.hasMountains) || HIGHLAND_STATES.has(state.id);
  const hasRailway = state.buildings.some((b) => b.typeId === 'railway' && b.level > 0);
  const isConstructing = nation.constructionQueue.some((c) => c.stateId === state.id);

  const slots = React.useMemo<SlotDef[]>(() => {
    const list: SlotDef[] = [
      { gx: -1.55, gy: -3.45, kind: 'landmark' },
      // Charming surrounding urban townhouses & blocks
      { gx: -2.6, gy: -0.2, kind: 'townhouse' },
      { gx: 1.3, gy: -1.9, kind: 'townhouse' },
      { gx: -2.5, gy: 1.5, kind: 'townhouse' },
      { gx: 1.9, gy: 0.9, kind: 'townhouse' },
      { gx: 1.65, gy: -3.35, kind: 'townhouse' },
    ];

    const factoryTypes: BuildingTypeId[] = [
      'textile', 'steel_mill', 'tooling', 'motor_works', 'furniture_workshop',
      'paper_mill', 'arms_factory', 'artillery_foundry',
    ];
    let fIdx = 0;
    const fCoords: Array<[number, number]> = [
      [2.6, -0.5],
      [3.9, 0.8],
      [2.1, 2.4],
      [-3.8, 0.6],
      [-1.1, 2.6],
      [4.2, -1.9],
    ];
    state.buildings.forEach((b) => {
      if (factoryTypes.includes(b.typeId) && b.level > 0 && fIdx < fCoords.length) {
        const [gx, gy] = fCoords[fIdx++];
        list.push({ gx, gy, kind: 'factory', label: b.typeId });
      }
    });
    if (state.buildings.some((b) => b.typeId === 'farm' && b.level > 0)) {
      list.push({ gx: -5.2, gy: -2.6, kind: 'farm', label: 'farm' });
      list.push({ gx: -3.6, gy: -4.2, kind: 'farm', label: 'farm' });
    }
    if (
      state.buildings.some(
        (b) =>
          (b.typeId === 'coal_mine' ||
            b.typeId === 'iron_mine' ||
            b.typeId === 'sulfur_mine' ||
            b.typeId === 'lead_mine' ||
            b.typeId === 'gold_mine' ||
            b.typeId === 'oil_rig') &&
          b.level > 0
      )
    ) {
      list.push({ gx: 4.8, gy: -3.6, kind: 'mine', label: 'coal_mine' });
    }
    if (state.buildings.some((b) => b.typeId === 'university' && b.level > 0)) {
      list.push({ gx: -3.2, gy: -2.0, kind: 'uni', label: 'university' });
    }
    if (state.buildings.some((b) => b.typeId === 'barracks' && b.level > 0)) {
      list.push({ gx: 0.4, gy: 3.1, kind: 'barracks', label: 'barracks' });
    }
    if (isCoastal) {
      list.push({ gx: -5.4, gy: 3.1, kind: 'port' });
    }
    if (isConstructing || state.buildings.some((b) => b.typeId === 'construction_sector')) {
      list.push({ gx: 2.8, gy: 3.5, kind: 'crane' });
    }
    return list;
  }, [state.buildings, isCoastal, isConstructing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, preset.canvasDprCap);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const t = (now - startTime) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const u = Math.max(22, Math.min(46, Math.min(w, h) / 16)) * camRef.current.zoom;
      const cx = w / 2 + camRef.current.x;
      const cy = h * 0.56 + camRef.current.y;

      // 1. Sky / Time-of-Day + Unique City Climate Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (lighting === 'night') {
        skyGrad.addColorStop(0, '#0D1522');
        skyGrad.addColorStop(0.38, '#1A2639');
        skyGrad.addColorStop(1, '#121922');
      } else if (lighting === 'dusk') {
        skyGrad.addColorStop(0, '#2C2847');
        skyGrad.addColorStop(0.36, '#A35A4A');
        skyGrad.addColorStop(0.7, '#D98E54');
        skyGrad.addColorStop(1, '#3B3028');
      } else {
        skyGrad.addColorStop(0, cityProfile.skyTop);
        skyGrad.addColorStop(0.36, cityProfile.skyMid);
        skyGrad.addColorStop(1, cityProfile.skyBot);
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle twinkling stars in night mode
      if (lighting === 'night') {
        ctx.fillStyle = 'rgba(255, 244, 210, 0.72)';
        for (let i = 0; i < 36; i++) {
          const sx = ((i * 197 + 41) % w);
          const sy = ((i * 89 + 17) % (h * 0.42));
          const sr = i % 3 === 0 ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Massive Sunlit Isometric Terrain Slab (Landmass + Elevation Edge)
      const G = 8.4;
      const baseTop = cityProfile.groundTop;
      const baseMid = cityProfile.groundMid;
      const baseDark = cityProfile.groundDark;
      const slabThickness = 1.6;

      // Thick earthen side walls so it reads like a tangible 3D Victoria 3 diorama block!
      const c1 = iso(G, -G, 0, cx, cy, u);
      const c2 = iso(G, G, 0, cx, cy, u);
      const c3 = iso(-G, G, 0, cx, cy, u);
      const c0 = iso(-G, -G, 0, cx, cy, u);
      const b1 = iso(G, -G, -slabThickness, cx, cy, u);
      const b2 = iso(G, G, -slabThickness, cx, cy, u);
      const b3 = iso(-G, G, -slabThickness, cx, cy, u);

      ctx.fillStyle = '#52402C';
      ctx.beginPath();
      ctx.moveTo(c3[0], c3[1]);
      ctx.lineTo(c2[0], c2[1]);
      ctx.lineTo(b2[0], b2[1]);
      ctx.lineTo(b3[0], b3[1]);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3B2D1F';
      ctx.beginPath();
      ctx.moveTo(c2[0], c2[1]);
      ctx.lineTo(c1[0], c1[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.lineTo(b2[0], b2[1]);
      ctx.closePath();
      ctx.fill();

      // Climate-tinted ground gradient
      const groundGrad = ctx.createLinearGradient(c0[0], c0[1], c2[0], c2[1]);
      groundGrad.addColorStop(0, baseTop);
      groundGrad.addColorStop(0.55, baseMid);
      groundGrad.addColorStop(1, baseDark);
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.moveTo(c0[0], c0[1]);
      ctx.lineTo(c1[0], c1[1]);
      ctx.lineTo(c2[0], c2[1]);
      ctx.lineTo(c3[0], c3[1]);
      ctx.closePath();
      ctx.fill();

      // 3. Coastal Sea Corner OR Winding Nile/Thames/Seine/Danube River
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c0[0], c0[1]);
      ctx.lineTo(c1[0], c1[1]);
      ctx.lineTo(c2[0], c2[1]);
      ctx.lineTo(c3[0], c3[1]);
      ctx.closePath();
      ctx.clip();

      if (isCoastal) {
        const seaPts = [
          iso(-8.4, 2.2, 0, cx, cy, u),
          iso(-4.1, 2.8, 0, cx, cy, u),
          iso(-3.2, 5.2, 0, cx, cy, u),
          iso(-2.2, 8.4, 0, cx, cy, u),
          iso(-8.4, 8.4, 0, cx, cy, u),
        ];
        const seaGrad = ctx.createLinearGradient(seaPts[0][0], seaPts[0][1], seaPts[4][0], seaPts[4][1]);
        seaGrad.addColorStop(0, '#4E8CA3');
        seaGrad.addColorStop(1, '#1E526E');
        ctx.fillStyle = seaGrad;
        ctx.beginPath();
        seaPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();

        // Shoreline foam
        ctx.strokeStyle = 'rgba(235, 245, 248, 0.55)';
        ctx.lineWidth = Math.max(1.2, u * 0.08);
        ctx.beginPath();
        ctx.moveTo(seaPts[0][0], seaPts[0][1]);
        ctx.lineTo(seaPts[1][0], seaPts[1][1]);
        ctx.lineTo(seaPts[2][0], seaPts[2][1]);
        ctx.lineTo(seaPts[3][0], seaPts[3][1]);
        ctx.stroke();

        // Animated water shimmer ripples (High / Ultra)
        if (preset.enableWaterRipples) {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1;
          for (let i = 0; i < 6; i++) {
            const rx = -7.2 + (i % 3) * 1.4 + Math.sin(t * 1.2 + i) * 0.2;
            const ry = 4.2 + Math.floor(i / 3) * 1.8;
            const rp = iso(rx, ry, 0, cx, cy, u);
            ctx.beginPath();
            ctx.moveTo(rp[0] - 10, rp[1]);
            ctx.lineTo(rp[0] + 10, rp[1]);
            ctx.stroke();
          }
        }
      }

      // Winding fertile River running diagonally through the city
      const riverPts = [
        iso(-8.4, 1.3, 0, cx, cy, u),
        iso(-4.5, 0.9, 0, cx, cy, u),
        iso(-1.2, 1.8, 0, cx, cy, u),
        iso(2.1, 1.3, 0, cx, cy, u),
        iso(6.0, 2.2, 0, cx, cy, u),
        iso(8.4, 1.9, 0, cx, cy, u),
      ];
      // Lush fertile riverbanks (snowy banks in northern Russia!)
      const isSnowy = cityProfile.weather === 'snow';
      ctx.strokeStyle = isSnowy ? '#B3C3CE' : isDesert ? '#6A9754' : '#587E46';
      ctx.lineWidth = u * 1.55;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      riverPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();

      ctx.strokeStyle = cityProfile.riverColor;
      ctx.lineWidth = u * 0.95;
      ctx.beginPath();
      riverPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();

      ctx.strokeStyle = cityProfile.riverHighlight;
      ctx.lineWidth = u * 0.42;
      ctx.beginPath();
      riverPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();

      // Outer Countryside Terraced Farmland Rows & Stone Hedgerows (exterior realism!)
      const fieldPlots: Array<[number, number, number, number, string]> = [
        [4.1, 3.6, 2.5, 1.8, isDesert ? '#C8A566' : isSnowy ? '#C8D3DC' : '#95A85C'],
        [4.3, 5.7, 2.2, 1.5, isDesert ? '#B99252' : isSnowy ? '#BAC8D4' : '#C9AE57'],
        [-6.9, -6.2, 2.4, 1.7, isDesert ? '#C19D5E' : isSnowy ? '#C4D0DA' : '#A8A658'],
      ];
      fieldPlots.forEach(([fx, fy, fw, fh, col], fIdx) => {
        const fp = [
          iso(fx, fy, 0.015, cx, cy, u),
          iso(fx + fw, fy, 0.015, cx, cy, u),
          iso(fx + fw, fy + fh, 0.015, cx, cy, u),
          iso(fx, fy + fh, 0.015, cx, cy, u),
        ];
        ctx.fillStyle = col;
        ctx.beginPath();
        fp.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isSnowy ? '#8EA3B3' : '#6A5B36';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        // Furrowed swaying crop rows
        ctx.strokeStyle = isSnowy ? 'rgba(255,255,255,0.45)' : 'rgba(92,76,34,0.34)';
        for (let r = 0.28; r < fh - 0.12; r += 0.34) {
          const sway = Math.sin(t * 1.4 + fIdx + r) * 0.05;
          const a = iso(fx + 0.12, fy + r + sway, 0.02, cx, cy, u);
          const b = iso(fx + fw - 0.12, fy + r - sway, 0.02, cx, cy, u);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      });

      // Distant Giza Desert Plateau Pyramids (STRICTLY Egypt — Lower Egypt only)
      if (state.id === 'lower_egypt' && cityProfile.landmark === 'pyramids_citadel') {
        const drawDistantPyr = (px: number, py: number, sz: number, ph: number) => {
          const pL = iso(px, py + sz, 0, cx, cy, u);
          const pF = iso(px + sz, py + sz, 0, cx, cy, u);
          const pR = iso(px + sz, py, 0, cx, cy, u);
          const pT = iso(px + sz / 2, py + sz / 2, ph, cx, cy, u);
          // Soft desert cast shadow
          ctx.fillStyle = 'rgba(110, 82, 42, 0.18)';
          ctx.beginPath();
          ctx.moveTo(pF[0], pF[1]);
          ctx.lineTo(pR[0], pR[1]);
          ctx.lineTo(pR[0] + sz * u * 0.65, pR[1] - sz * u * 0.12);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#E8C57E';
          ctx.beginPath(); ctx.moveTo(pL[0], pL[1]); ctx.lineTo(pF[0], pF[1]); ctx.lineTo(pT[0], pT[1]); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#B88E4A';
          ctx.beginPath(); ctx.moveTo(pF[0], pF[1]); ctx.lineTo(pR[0], pR[1]); ctx.lineTo(pT[0], pT[1]); ctx.closePath(); ctx.fill();
        };
        drawDistantPyr(2.2, -7.2, 1.55, 2.05);
        drawDistantPyr(4.1, -6.5, 1.15, 1.52);
        drawDistantPyr(5.55, -5.85, 0.72, 0.96);
      }

      // Tiny River Steamboat + Trailing Water Wake + Sailboat (High / Ultra)
      if (preset.enableCarriages) {
        const bp = (t * 0.075) % 1;
        const bx = -7.2 + bp * 14.4;
        const by = 1.45 + Math.sin(bx * 0.5) * 0.35;
        const bPt = iso(bx, by, 0.05, cx, cy, u);
        // Trailing white water wake
        ctx.strokeStyle = 'rgba(240, 250, 255, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bPt[0] - u * 0.25, bPt[1] + u * 0.08);
        ctx.lineTo(bPt[0] - u * 0.95, bPt[1] + u * 0.35);
        ctx.stroke();
        // Hull & paddlehouse
        ctx.fillStyle = '#523424';
        ctx.beginPath();
        ctx.ellipse(bPt[0], bPt[1], u * 0.34, u * 0.14, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F2EBDC';
        ctx.fillRect(bPt[0] - u * 0.12, bPt[1] - u * 0.15, u * 0.24, u * 0.11);
        ctx.fillStyle = '#2B2B2E';
        ctx.fillRect(bPt[0] + u * 0.02, bPt[1] - u * 0.28, u * 0.06, u * 0.15);
        if (preset.enableSmoke) {
          ctx.fillStyle = 'rgba(245,244,240,0.5)';
          ctx.beginPath();
          ctx.arc(bPt[0] - u * 0.05, bPt[1] - u * 0.34, u * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Opposite tiny coastal sailboat if coastal
        if (isCoastal) {
          const sp = (1 - (t * 0.05) % 1);
          const sPt = iso(-6.6 + sp * 2.4, 5.2 + Math.sin(t + sp) * 0.25, 0.06, cx, cy, u);
          ctx.fillStyle = '#6A3F25';
          ctx.beginPath();
          ctx.ellipse(sPt[0], sPt[1], u * 0.26, u * 0.1, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FAF6EB';
          ctx.beginPath();
          ctx.moveTo(sPt[0], sPt[1] - u * 0.04);
          ctx.lineTo(sPt[0], sPt[1] - u * 0.52);
          ctx.lineTo(sPt[0] + u * 0.22, sPt[1] - u * 0.12);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4. Cobblestone Boulevards, Street Grid & Town Plaza
      const drawRoad = (pts: Array<[number, number]>, widthMult: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = u * widthMult;
        ctx.lineCap = 'round';
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          const p = iso(x, y, 0.01, cx, cy, u);
          if (i === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        });
        ctx.stroke();
      };

      // Dirt shoulders + warm cobblestone avenues
      const mainNS: Array<[number, number]> = [[-0.2, -8.2], [-0.2, 8.2]];
      const mainEW: Array<[number, number]> = [[-8.2, -0.6], [8.2, -0.6]];
      const southStreet: Array<[number, number]> = [[-5.0, 2.9], [5.8, 2.9]];
      const eastStreet: Array<[number, number]> = [[2.9, -4.5], [2.9, 4.8]];

      drawRoad(mainNS, 0.72, '#8F7A5B');
      drawRoad(mainEW, 0.68, '#8F7A5B');
      drawRoad(southStreet, 0.42, '#9A8464');
      drawRoad(eastStreet, 0.42, '#9A8464');

      drawRoad(mainNS, 0.48, '#D8C7A4');
      drawRoad(mainEW, 0.45, '#D8C7A4');
      drawRoad(southStreet, 0.28, '#CFC09D');
      drawRoad(eastStreet, 0.28, '#CFC09D');

      // Arched Stone Bridges over the river
      [[-0.2, 1.55], [2.9, 1.45]].forEach(([bx, by]) => {
        drawIsoBox(
          ctx,
          bx - 0.38,
          by - 0.55,
          0.76,
          1.1,
          0.16,
          { top: '#DCD2BE', left: '#9F947E', right: '#B8AD95', stroke: '#5C503E' },
          cx,
          cy,
          u,
          false
        );
      });

      // Central Grand Town Square / Plaza with Stone Fountain, Bazaar Stalls & National Flag!
      const pz = [
        iso(-1.6, -1.6, 0.02, cx, cy, u),
        iso(0.9, -1.6, 0.02, cx, cy, u),
        iso(0.9, 0.2, 0.02, cx, cy, u),
        iso(-1.6, 0.2, 0.02, cx, cy, u),
      ];
      ctx.fillStyle = '#DED3BA';
      ctx.beginPath();
      pz.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9C8A67';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Ornate Circular Plaza Fountain with Sparkling Animated Water Jet
      const fCenter = iso(-0.35, -0.7, 0.05, cx, cy, u);
      ctx.fillStyle = '#B8AD97';
      ctx.beginPath();
      ctx.ellipse(fCenter[0], fCenter[1], u * 0.48, u * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6E634F';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#4B96B0';
      ctx.beginPath();
      ctx.ellipse(fCenter[0], fCenter[1] - 1, u * 0.36, u * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fountain spray pulse
      const jet = Math.sin(t * 5.2) * u * 0.05;
      ctx.strokeStyle = 'rgba(235, 250, 255, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fCenter[0], fCenter[1] - 1);
      ctx.lineTo(fCenter[0], fCenter[1] - u * 0.34 - jet);
      ctx.stroke();
      ctx.fillStyle = 'rgba(220, 246, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(fCenter[0] - u * 0.12, fCenter[1] - u * 0.22 + jet * 0.5, 1.5, 0, Math.PI * 2);
      ctx.arc(fCenter[0] + u * 0.12, fCenter[1] - u * 0.20 - jet * 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Colorful Plaza Bazaar / Market Stalls with Striped Awnings
      const stalls: Array<[number, number, string]> = [
        [-1.35, -1.35, '#9E3130'],
        [-0.9, -1.42, '#2B6E5B'],
        [0.42, -1.36, '#B87A2A'],
        [0.52, -0.1, '#7B3455'],
      ];
      stalls.forEach(([sx, sy, roofCol]) => {
        drawIsoBox(ctx, sx, sy, 0.34, 0.26, 0.22, { top: roofCol, left: '#6E5034', right: '#8E6A44', stroke: '#3B2818' }, cx, cy, u, false);
        const cr = iso(sx + 0.15, sy + 0.34, 0.05, cx, cy, u);
        ctx.fillStyle = '#C99E57';
        ctx.fillRect(cr[0] - 2, cr[1] - 2, 4, 4);
      });

      // Waving National Banner on the Plaza Mast
      const mf = iso(-1.42, 0.02, 0.04, cx, cy, u);
      ctx.strokeStyle = '#3B2B1C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mf[0], mf[1]);
      ctx.lineTo(mf[0], mf[1] - u * 0.92);
      ctx.stroke();
      const fw = Math.sin(t * 4.5) * u * 0.05;
      ctx.fillStyle = nation.flagColors[0];
      ctx.beginPath();
      ctx.moveTo(mf[0], mf[1] - u * 0.92);
      ctx.lineTo(mf[0] + u * 0.44, mf[1] - u * 0.92 + fw);
      ctx.lineTo(mf[0] + u * 0.44, mf[1] - u * 0.66 + fw);
      ctx.lineTo(mf[0], mf[1] - u * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = nation.flagColors[1];
      ctx.fillRect(mf[0] + 1, mf[1] - u * 0.84 + fw * 0.4, u * 0.42, u * 0.09);

      // Exterior Rotating Countryside Windmill beside the Outer Fields
      const extWmBase = iso(4.15, 3.55, 0.02, cx, cy, u);
      drawIsoBox(ctx, 3.98, 3.38, 0.34, 0.34, 1.05, { top: '#5D4029', left: '#C8B894', right: '#EDE2C8', stroke: '#4A3826' }, cx, cy, u, preset.enableShadows);
      const extWmHub = iso(4.15, 3.55, 0.96, cx, cy, u);
      ctx.save();
      ctx.translate(extWmHub[0], extWmHub[1]);
      ctx.rotate(t * 1.15);
      ctx.strokeStyle = '#F7EFE0';
      ctx.lineWidth = 2.1;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(u * 0.44, 0);
        ctx.stroke();
        ctx.fillStyle = 'rgba(245, 232, 200, 0.72)';
        ctx.fillRect(u * 0.14, 1, u * 0.28, u * 0.09);
      }
      ctx.restore();
      void extWmBase;

      // 5. Iron Railway Line + Animated Steam Locomotive!
      const railPts: Array<[number, number]> = [
        [-8.0, -3.5],
        [-3.0, -3.2],
        [1.2, -3.2],
        [4.5, -2.5],
        [8.0, -1.2],
      ];
      drawRoad(railPts, hasRailway ? 0.38 : 0.24, hasRailway ? '#4E4B45' : '#9B8360');
      if (hasRailway) {
        ctx.save();
        ctx.strokeStyle = '#2A2E33';
        ctx.lineWidth = u * 0.18;
        ctx.setLineDash([u * 0.16, u * 0.14]);
        ctx.beginPath();
        railPts.forEach(([x, y], i) => {
          const p = iso(x, y, 0.02, cx, cy, u);
          if (i === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        });
        ctx.stroke();
        ctx.restore();

        // Moving steam train pulling 3 wooden carriages!
        if (preset.enableTrains) {
          const progress = (t * 0.14) % 1;
          for (let car = 0; car < 4; car++) {
            const cp = (progress - car * 0.04 + 1) % 1;
            const tx = -7.8 + cp * 15.6;
            const ty = -3.35 + (cp > 0.5 ? (cp - 0.5) * 3.8 : 0);
            drawIsoBox(
              ctx,
              tx - 0.24,
              ty - 0.16,
              0.48,
              0.32,
              car === 0 ? 0.38 : 0.26,
              car === 0
                ? { top: '#24272B', left: '#191C1F', right: '#383C42', stroke: '#D4B05A' }
                : { top: '#8C4E32', left: '#5C3220', right: '#A85F3C' },
              cx,
              cy,
              u,
              preset.enableShadows
            );
            if (car === 0 && preset.enableSmoke) {
              const sm = iso(tx, ty, 0.55, cx, cy, u);
              for (let s = 0; s < 3; s++) {
                const ph = (t * 1.4 + s * 0.33) % 1;
                ctx.fillStyle = `rgba(235,232,226,${(1 - ph) * 0.65})`;
                ctx.beginPath();
                ctx.arc(sm[0] + ph * 8, sm[1] - ph * 18, u * (0.14 + ph * 0.18), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }

      // Detailed Horse-Drawn Victorian Carriages with Trotting Horses & Lanterns!
      if (preset.enableCarriages) {
        const drawCarriage = (px: number, py: number, bodyCol: string, dirX: number) => {
          const p = iso(px, py, 0.06, cx, cy, u);
          // Ground shadow
          ctx.fillStyle = 'rgba(18,14,10,0.28)';
          ctx.beginPath();
          ctx.ellipse(p[0], p[1] + 2, 10, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          // Horse silhouette ahead of carriage
          ctx.fillStyle = '#4E311E';
          ctx.beginPath();
          ctx.ellipse(p[0] + dirX * 9, p[1] - 2, 4.2, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(p[0] + dirX * 11.5 - 1, p[1] - 6, 2, 4);
          // Carriage cab body & arched roof
          ctx.fillStyle = bodyCol;
          ctx.fillRect(p[0] - 5, p[1] - 8, 10, 6);
          ctx.fillStyle = '#1E1A16';
          ctx.fillRect(p[0] - 5.5, p[1] - 9, 11, 2);
          // Spoked brass wheels
          ctx.strokeStyle = '#2B2118';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p[0] - 3, p[1] - 1, 2.3, 0, Math.PI * 2);
          ctx.arc(p[0] + 3, p[1] - 1, 2.3, 0, Math.PI * 2);
          ctx.stroke();
          // Warm carriage lantern at dusk/night
          if (lighting !== 'day') {
            ctx.fillStyle = '#FFE38A';
            ctx.beginPath();
            ctx.arc(p[0] + dirX * 5.5, p[1] - 6.5, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        };
        const cp1 = (t * 0.11) % 1;
        drawCarriage(-7.4 + cp1 * 14.8, -0.58, '#3B281B', 1);
        const cp2 = 1 - ((t * 0.085) % 1);
        drawCarriage(-0.22, -6.8 + cp2 * 13.6, '#6E2B2E', -1);
        const cp3 = (t * 0.095 + 0.4) % 1;
        drawCarriage(-4.8 + cp3 * 10.2, 2.88, '#28454C', 1);
      }

      // 6. Regional Distant Terrain (NO sharp pyramid-shaped cones outside Egypt!)
      if (isDesert) {
        // Sweeping wind-carved dunes and flat-topped sandstone mesas
        const mesas: Array<[number, number, number, number]> = [
          [-6.4, -6.2, 2.3, 0.95],
          [4.3, -6.1, 2.7, 1.1],
        ];
        mesas.forEach(([mx, my, mw, mh]) => {
          const bl = iso(mx - mw * 0.55, my + 0.7, 0, cx, cy, u);
          const br = iso(mx + mw * 0.55, my + 0.7, 0, cx, cy, u);
          const tl = iso(mx - mw * 0.34, my + 0.15, mh, cx, cy, u);
          const tr = iso(mx + mw * 0.34, my + 0.15, mh, cx, cy, u);
          ctx.fillStyle = '#B8925A';
          ctx.beginPath();
          ctx.moveTo(bl[0], bl[1]);
          ctx.lineTo(tl[0], tl[1]);
          ctx.lineTo(tr[0], tr[1]);
          ctx.lineTo(br[0], br[1]);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#CFA96D';
          ctx.beginPath();
          ctx.moveTo(tl[0], tl[1]);
          ctx.lineTo(tr[0], tr[1]);
          ctx.lineTo(tr[0] + u * 0.45, tr[1] - u * 0.18);
          ctx.lineTo(tl[0] + u * 0.45, tl[1] - u * 0.18);
          ctx.closePath();
          ctx.fill();
        });
        // Smooth rolling dunes behind the oasis
        const dunePts: Array<[number, number, number]> = [
          [-7.2, -5.0, 0.55],
          [-2.8, -6.5, 0.62],
          [1.8, -6.7, 0.5],
          [6.3, -4.4, 0.58],
        ];
        dunePts.forEach(([dx, dy, dh]) => {
          const dL = iso(dx - 2.1, dy + 0.7, 0, cx, cy, u);
          const dC = iso(dx, dy - 0.1, dh, cx, cy, u);
          const dR = iso(dx + 2.1, dy + 0.7, 0, cx, cy, u);
          ctx.fillStyle = '#C9A164';
          ctx.beginPath();
          ctx.moveTo(dL[0], dL[1]);
          ctx.quadraticCurveTo(dC[0], dC[1] - u * 0.28, dR[0], dR[1]);
          ctx.closePath();
          ctx.fill();
        });
      } else if (isHighland && !cityProfile.hasSnowCaps && cityProfile.landmark !== 'fuji_pagoda') {
        // Soft rolling coastal/Mediterranean hills (natural rounded silhouettes, never pyramid cones)
        const hills: Array<[number, number, number, number]> = [
          [-6.2, -6.0, 2.7, 1.15],
          [-3.1, -6.6, 2.4, 0.95],
          [2.8, -6.4, 2.8, 1.25],
          [5.9, -5.4, 2.3, 1.0],
        ];
        hills.forEach(([hx, hy, hw, hh], hi) => {
          const hL = iso(hx - hw * 0.65, hy + 0.9, 0, cx, cy, u);
          const hC = iso(hx, hy, hh, cx, cy, u);
          const hR = iso(hx + hw * 0.65, hy + 0.9, 0, cx, cy, u);
          ctx.fillStyle = hi % 2 === 0 ? '#5D7750' : '#4E6746';
          ctx.beginPath();
          ctx.moveTo(hL[0], hL[1]);
          ctx.bezierCurveTo(
            hL[0] + (hC[0] - hL[0]) * 0.4, hC[1] - u * 0.12,
            hC[0] + (hR[0] - hC[0]) * 0.4, hC[1] - u * 0.1,
            hR[0], hR[1]
          );
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(235, 224, 185, 0.14)';
          ctx.beginPath();
          ctx.moveTo(hL[0], hL[1]);
          ctx.quadraticCurveTo(hC[0] - u * 0.2, hC[1], hC[0], hC[1] + u * 0.1);
          ctx.lineTo(hL[0] + (hR[0] - hL[0]) * 0.42, hL[1]);
          ctx.closePath();
          ctx.fill();
        });
      } else if (isHighland) {
        // Multi-vertex jagged alpine ridges / Mt. Fuji volcanic silhouette (asymmetric, organic)
        const ridges: Array<[number, number, number, number]> = [
          [-6.4, -6.4, 2.5, 1.85],
          [-3.8, -6.9, 2.1, 1.55],
          [3.6, -6.5, 2.8, 2.15],
          [6.1, -5.5, 2.2, 1.55],
        ];
        ridges.forEach(([rx, ry, rw, rh]) => {
          const rL = iso(rx - rw * 0.65, ry + 0.85, 0, cx, cy, u);
          const rS1 = iso(rx - rw * 0.28, ry + 0.3, rh * 0.64, cx, cy, u);
          const rT = iso(rx - rw * 0.04, ry, rh, cx, cy, u);
          const rS2 = iso(rx + rw * 0.32, ry + 0.25, rh * 0.56, cx, cy, u);
          const rR = iso(rx + rw * 0.65, ry + 0.85, 0, cx, cy, u);
          const rM = iso(rx + rw * 0.08, ry + 0.88, 0, cx, cy, u);

          // Sunlit western slope
          ctx.fillStyle = cityProfile.landmark === 'fuji_pagoda' ? '#5A697A' : '#73746A';
          ctx.beginPath();
          ctx.moveTo(rL[0], rL[1]);
          ctx.lineTo(rS1[0], rS1[1]);
          ctx.lineTo(rT[0], rT[1]);
          ctx.lineTo(rM[0], rM[1]);
          ctx.closePath();
          ctx.fill();

          // Shaded eastern slope
          ctx.fillStyle = cityProfile.landmark === 'fuji_pagoda' ? '#3E4B59' : '#4E5049';
          ctx.beginPath();
          ctx.moveTo(rT[0], rT[1]);
          ctx.lineTo(rS2[0], rS2[1]);
          ctx.lineTo(rR[0], rR[1]);
          ctx.lineTo(rM[0], rM[1]);
          ctx.closePath();
          ctx.fill();

          if (cityProfile.hasSnowCaps || cityProfile.landmark === 'fuji_pagoda') {
            ctx.fillStyle = '#F2F5F7';
            ctx.beginPath();
            ctx.moveTo(rT[0], rT[1]);
            ctx.lineTo((rT[0] + rS1[0]) * 0.55, (rT[1] + rS1[1]) * 0.55);
            ctx.lineTo(rT[0] - u * 0.14, rT[1] + rh * u * 0.36);
            ctx.lineTo(rT[0] + u * 0.18, rT[1] + rh * u * 0.28);
            ctx.lineTo((rT[0] + rS2[0]) * 0.52, (rT[1] + rS2[1]) * 0.52);
            ctx.closePath();
            ctx.fill();
          }
        });
      }

      // 7. Depth-Sorted Trees & Real 3D Buildings!
      const drawables: Array<{ depth: number; fn: () => void }> = [];

      // Climate-appropriate trees (pine / palm / sakura / oak / cypress)
      const baseTreeCount = Math.round(28 * preset.treeDensity);
      for (let i = 0; i < baseTreeCount; i++) {
        const angle = (i * 2.3999) + (state.id.charCodeAt(0) % 5);
        const rad = 2.8 + (i % 5) * 1.15;
        const tx = Math.cos(angle) * rad;
        const ty = Math.sin(angle) * rad;
        if (Math.abs(tx + 0.2) < 0.9 || Math.abs(ty + 0.6) < 0.9) continue;
        if (isCoastal && tx < -2.6 && ty > 2.4) continue;
        if (Math.abs(ty - 1.55) < 0.95) continue;

        drawables.push({
          depth: tx + ty,
          fn: () => {
            const p = iso(tx, ty, 0, cx, cy, u);
            if (cityProfile.treeStyle === 'palm') {
              ctx.strokeStyle = '#6E4E2E';
              ctx.lineWidth = Math.max(1.5, u * 0.08);
              ctx.beginPath();
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(p[0], p[1] - u * 0.45);
              ctx.stroke();
              ctx.strokeStyle = '#3F7A38';
              ctx.lineWidth = Math.max(1.4, u * 0.07);
              for (let f = -2; f <= 2; f++) {
                ctx.beginPath();
                ctx.moveTo(p[0], p[1] - u * 0.45);
                ctx.lineTo(p[0] + f * u * 0.14, p[1] - u * 0.34);
                ctx.stroke();
              }
            } else if (cityProfile.treeStyle === 'sakura') {
              ctx.strokeStyle = '#523A30';
              ctx.lineWidth = Math.max(1.4, u * 0.07);
              ctx.beginPath();
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(p[0], p[1] - u * 0.3);
              ctx.stroke();
              ctx.fillStyle = i % 2 === 0 ? '#F2B6C6' : '#E89AB0';
              ctx.beginPath();
              ctx.arc(p[0], p[1] - u * 0.42, u * 0.22, 0, Math.PI * 2);
              ctx.fill();
            } else if (cityProfile.treeStyle === 'cypress') {
              ctx.fillStyle = i % 2 === 0 ? '#274E31' : '#356341';
              ctx.beginPath();
              ctx.ellipse(p[0], p[1] - u * 0.38, u * 0.11, u * 0.38, 0, 0, Math.PI * 2);
              ctx.fill();
            } else if (cityProfile.treeStyle === 'oak') {
              ctx.strokeStyle = '#563D27';
              ctx.lineWidth = Math.max(1.3, u * 0.07);
              ctx.beginPath();
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(p[0], p[1] - u * 0.26);
              ctx.stroke();
              ctx.fillStyle = i % 2 === 0 ? '#3E6E3B' : '#4E8248';
              ctx.beginPath();
              ctx.arc(p[0], p[1] - u * 0.38, u * 0.2, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Pine (with snowy tips in Russia!)
              ctx.fillStyle = preset.enableShadows ? 'rgba(18,16,12,0.2)' : 'transparent';
              ctx.beginPath();
              ctx.ellipse(p[0] + 3, p[1] + 2, u * 0.2, u * 0.1, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = i % 2 === 0 ? '#2E5C32' : '#3C7540';
              ctx.beginPath();
              ctx.moveTo(p[0] - u * 0.2, p[1]);
              ctx.lineTo(p[0], p[1] - u * 0.68);
              ctx.lineTo(p[0] + u * 0.2, p[1]);
              ctx.closePath();
              ctx.fill();
              if (cityProfile.weather === 'snow') {
                ctx.fillStyle = '#ECF3F7';
                ctx.beginPath();
                ctx.moveTo(p[0] - u * 0.1, p[1] - u * 0.35);
                ctx.lineTo(p[0], p[1] - u * 0.68);
                ctx.lineTo(p[0] + u * 0.1, p[1] - u * 0.35);
                ctx.closePath();
                ctx.fill();
              }
            }
          },
        });
      }

      // 3D Province Buildings
      slots.forEach((slot, idx) => {
        drawables.push({
          depth: slot.gx + slot.gy,
          fn: () => {
            const { gx, gy, kind } = slot;
            if (kind === 'landmark') {
              const lm = cityProfile.landmark;
              if (lm === 'big_ben') {
                // Palace of Westminster + Clock Tower (Big Ben)
                drawIsoBox(ctx, gx, gy, 1.5, 1.1, 0.72, { top: '#5D666E', left: '#B3A68D', right: '#D9CDB4', stroke: '#4A4336' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 1.25, gy + 0.1, 0.42, 0.42, 2.35, { top: '#3D4852', left: '#B09D78', right: '#E0CDA2', stroke: '#4A4336' }, cx, cy, u, false);
                const clockP = iso(gx + 1.46, gy + 0.52, 1.85, cx, cy, u);
                ctx.fillStyle = '#FFF0B8';
                ctx.beginPath();
                ctx.arc(clockP[0], clockP[1], u * 0.14, 0, Math.PI * 2);
                ctx.fill();
                const tipP = iso(gx + 1.46, gy + 0.31, 2.85, cx, cy, u);
                ctx.fillStyle = '#36414B';
                ctx.beginPath();
                ctx.moveTo(tipP[0], tipP[1]);
                ctx.lineTo(clockP[0] - u * 0.2, clockP[1] - u * 0.35);
                ctx.lineTo(clockP[0] + u * 0.2, clockP[1] - u * 0.35);
                ctx.closePath();
                ctx.fill();
              } else if (lm === 'pyramids_citadel') {
                // Compact Alabaster Citadel Mosque of Muhammad Ali (Great Pyramids rest cleanly on the distant Giza plateau)
                drawIsoBox(ctx, gx, gy, 1.28, 1.15, 0.78, { top: '#DFD2B8', left: '#C2B08F', right: '#EFE4CE', stroke: '#5C4A30' }, cx, cy, u, preset.enableShadows);
                const domeC = iso(gx + 0.64, gy + 0.57, 0.78, cx, cy, u);
                ctx.fillStyle = '#D8CCB4';
                ctx.beginPath();
                ctx.arc(domeC[0], domeC[1], u * 0.42, Math.PI, 0);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#9C7B32';
                ctx.lineWidth = 1.1;
                ctx.stroke();
                // Twin slender Ottoman-Egyptian minarets
                drawIsoBox(ctx, gx - 0.08, gy + 0.05, 0.14, 0.14, 1.85, { top: '#E8C464', left: '#C9B28B', right: '#F4E8CF' }, cx, cy, u, false);
                drawIsoBox(ctx, gx + 1.18, gy + 0.96, 0.14, 0.14, 1.85, { top: '#E8C464', left: '#C9B28B', right: '#F4E8CF' }, cx, cy, u, false);
              } else if (lm === 'karnak_obelisk') {
                drawIsoBox(ctx, gx, gy, 1.4, 0.9, 0.6, { top: '#C7A063', left: '#B58D52', right: '#E0BC80', stroke: '#5C4426' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.65, gy + 0.35, 0.22, 0.22, 2.25, { top: '#F5D376', left: '#C79B59', right: '#EAD09B' }, cx, cy, u, false);
              } else if (lm === 'hagia_sophia' || lm === 'dome_levant') {
                drawIsoBox(ctx, gx, gy, 1.5, 1.5, 0.95, { top: '#DFD2B8', left: '#B8A88A', right: '#F2EAD9', stroke: '#5C4C35' }, cx, cy, u, preset.enableShadows);
                const dm = iso(gx + 0.75, gy + 0.75, 0.95, cx, cy, u);
                ctx.fillStyle = lm === 'dome_levant' ? '#E6B945' : '#D9CBB0';
                ctx.beginPath();
                ctx.arc(dm[0], dm[1], u * 0.54, Math.PI, 0);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#9C7B32';
                ctx.lineWidth = 1.1;
                ctx.stroke();
                [[gx - 0.12, gy - 0.12], [gx + 1.55, gy + 1.55], [gx - 0.12, gy + 1.55]].forEach(([mx, my]) => {
                  drawIsoBox(ctx, mx, my, 0.18, 0.18, 1.95, { top: '#D8B45B', left: '#B5A88F', right: '#F5EFE2' }, cx, cy, u, false);
                });
              } else if (lm === 'baghdad_round') {
                const bc = iso(gx + 0.75, gy + 0.75, 0.1, cx, cy, u);
                ctx.fillStyle = '#D9BE8A';
                ctx.beginPath(); ctx.ellipse(bc[0], bc[1], u * 0.98, u * 0.52, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#8C6B3B'; ctx.lineWidth = 2; ctx.stroke();
                const dm = iso(gx + 0.75, gy + 0.75, 0.55, cx, cy, u);
                ctx.fillStyle = '#2B7D72';
                ctx.beginPath(); ctx.arc(dm[0], dm[1], u * 0.36, Math.PI, 0); ctx.closePath(); ctx.fill();
              } else if (lm === 'paris_arc') {
                // Grand Arc de Triomphe
                drawIsoBox(ctx, gx, gy + 0.2, 0.45, 0.7, 1.55, { top: '#EAE0CC', left: '#C4B79C', right: '#F4EDE0', stroke: '#5C503E' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 1.05, gy + 0.2, 0.45, 0.7, 1.55, { top: '#EAE0CC', left: '#C4B79C', right: '#F4EDE0', stroke: '#5C503E' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx, gy + 0.2, 1.5, 0.7, 0.55, { top: '#F0E6D3', left: '#CFC2A8', right: '#FAF4E8', stroke: '#5C503E' }, cx, cy, u, false);
              } else if (lm === 'brandenburg') {
                drawIsoBox(ctx, gx, gy + 0.3, 1.75, 0.65, 0.42, { top: '#DFD2B8', left: '#BDB197', right: '#F2E8D5' }, cx, cy, u, false);
                [0, 0.4, 0.8, 1.2, 1.55].forEach((ox) => {
                  drawIsoBox(ctx, gx + ox, gy + 0.45, 0.16, 0.16, 1.35, { top: '#B5A88F', left: '#B8AC92', right: '#F5EFE2' }, cx, cy, u, false);
                });
                drawIsoBox(ctx, gx - 0.05, gy + 0.25, 1.85, 0.75, 0.25, { top: '#C7B89C', left: '#A89B82', right: '#E6D9C0', stroke: '#594D3B' }, cx, cy, u, false);
                const qd = iso(gx + 0.88, gy + 0.55, 1.65, cx, cy, u);
                ctx.fillStyle = '#538C76';
                ctx.beginPath(); ctx.arc(qd[0], qd[1], u * 0.18, 0, Math.PI * 2); ctx.fill();
              } else if (lm === 'kremlin_domes') {
                drawIsoBox(ctx, gx, gy, 1.6, 1.15, 0.9, { top: '#A83232', left: '#8C2524', right: '#C94442', stroke: '#3B1817' }, cx, cy, u, preset.enableShadows);
                const onion = [
                  [gx + 0.4, gy + 0.55, '#E5BE4E'],
                  [gx + 0.85, gy + 0.4, '#D93B32'],
                  [gx + 1.25, gy + 0.65, '#2A7A58'],
                ] as const;
                onion.forEach(([ox, oy, col]) => {
                  const p = iso(ox, oy, 1.25, cx, cy, u);
                  ctx.fillStyle = col;
                  ctx.beginPath(); ctx.arc(p[0], p[1], u * 0.22, 0, Math.PI * 2); ctx.fill();
                  ctx.beginPath(); ctx.moveTo(p[0] - u * 0.1, p[1] - u * 0.12); ctx.lineTo(p[0], p[1] - u * 0.48); ctx.lineTo(p[0] + u * 0.1, p[1] - u * 0.12); ctx.closePath(); ctx.fill();
                });
              } else if (lm === 'winter_palace') {
                drawIsoBox(ctx, gx, gy, 1.9, 1.1, 0.95, { top: '#3D6E73', left: '#6DA4A8', right: '#91C4C7', stroke: '#2F4D50' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.72, gy + 0.35, 0.42, 0.42, 1.55, { top: '#F0CA60', left: '#5C9397', right: '#85B8BC' }, cx, cy, u, false);
              } else if (lm === 'fuji_pagoda' || lm === 'sakura_shrine') {
                const bodyColor = lm === 'sakura_shrine' ? '#A63329' : '#D4CFC3';
                drawIsoBox(ctx, gx, gy, 1.5, 1.5, 0.65, { top: '#323C47', left: bodyColor, right: '#FAF7F0' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.22, gy + 0.22, 1.06, 1.06, 1.25, { top: '#26303A', left: bodyColor, right: '#F5EFE2' }, cx, cy, u, false);
                drawIsoBox(ctx, gx + 0.4, gy + 0.4, 0.7, 0.7, 1.9, { top: '#1E262E', left: bodyColor, right: '#FFFBF2' }, cx, cy, u, false);
                const tp = iso(gx + 0.75, gy + 0.75, 1.95, cx, cy, u);
                ctx.strokeStyle = '#E5BE5C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tp[0], tp[1]); ctx.lineTo(tp[0], tp[1] - u * 0.55); ctx.stroke();
              } else if (lm === 'prague_spires' || lm === 'edinburgh_crag' || lm === 'buda_castle' || lm === 'volcano_fort') {
                drawIsoBox(ctx, gx, gy, 1.55, 1.25, 0.95, { top: cityProfile.houseRoofA, left: '#91897D', right: '#C9C0B0', stroke: '#4A4338' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.15, gy + 0.15, 0.35, 0.35, 1.95, { top: '#3B424A', left: '#857C70', right: '#BFB5A5' }, cx, cy, u, false);
                drawIsoBox(ctx, gx + 1.05, gy + 0.15, 0.35, 0.35, 1.75, { top: '#3B424A', left: '#857C70', right: '#BFB5A5' }, cx, cy, u, false);
              } else if (lm === 'ruhr_furnace') {
                drawIsoBox(ctx, gx, gy, 1.55, 1.2, 0.85, { top: '#3A3E44', left: '#6E3629', right: '#9E4D3B', stroke: '#2B1B17' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.25, gy + 0.25, 0.32, 0.32, 2.2, { top: '#2B2F34', left: '#52291F', right: '#70382A' }, cx, cy, u, false);
                drawIsoBox(ctx, gx + 0.95, gy + 0.25, 0.32, 0.32, 1.9, { top: '#2B2F34', left: '#52291F', right: '#70382A' }, cx, cy, u, false);
              } else if (lm === 'lighthouse_port') {
                drawIsoBox(ctx, gx + 0.35, gy + 0.35, 0.55, 0.55, 2.15, { top: '#B8332E', left: '#D9D4C5', right: '#FFFFFF', stroke: '#5C503E' }, cx, cy, u, preset.enableShadows);
                const lp = iso(gx + 0.62, gy + 0.62, 2.18, cx, cy, u);
                ctx.fillStyle = '#FFEFA8';
                ctx.beginPath(); ctx.arc(lp[0], lp[1], u * 0.2, 0, Math.PI * 2); ctx.fill();
              } else if (lm === 'terracotta_abbey') {
                // Sun-baked Provençal stone basilica & Roman aqueduct arches
                drawIsoBox(ctx, gx, gy + 0.25, 1.85, 0.9, 0.72, { top: '#C25F3C', left: '#D6C4A5', right: '#F2E5CE', stroke: '#6E5038' }, cx, cy, u, preset.enableShadows);
                drawIsoBox(ctx, gx + 0.12, gy + 0.05, 0.44, 0.44, 1.78, { top: '#B85432', left: '#C9B798', right: '#EADCC2', stroke: '#6E5038' }, cx, cy, u, false);
                drawIsoBox(ctx, gx + 1.32, gy + 0.4, 0.34, 0.34, 1.38, { top: '#A64A2C', left: '#C2B091', right: '#E5D5BA', stroke: '#6E5038' }, cx, cy, u, false);
                // Side Roman stone arches
                const ac = iso(gx + 0.85, gy + 1.18, 0.28, cx, cy, u);
                ctx.fillStyle = '#524032';
                for (let k = -1; k <= 1; k++) {
                  ctx.beginPath();
                  ctx.arc(ac[0] + k * u * 0.34, ac[1] + k * u * 0.14, u * 0.11, Math.PI, 0);
                  ctx.fill();
                }
              } else if (lm === 'golden_gate_bay') {
                // California coastal harbor customs hall & twin vermilion suspension bluff towers
                drawIsoBox(ctx, gx, gy + 0.4, 1.45, 0.95, 0.62, { top: '#9B4D36', left: '#CFC1A5', right: '#F0E5CE', stroke: '#544332' }, cx, cy, u, preset.enableShadows);
                // Twin rust-red Pacific harbor towers + sweeping cable arc
                const t1 = iso(gx + 0.2, gy + 0.15, 0, cx, cy, u);
                const t1Top = iso(gx + 0.2, gy + 0.15, 1.95, cx, cy, u);
                const t2 = iso(gx + 1.55, gy + 0.15, 0, cx, cy, u);
                const t2Top = iso(gx + 1.55, gy + 0.15, 1.95, cx, cy, u);
                ctx.strokeStyle = '#B83C2C';
                ctx.lineWidth = Math.max(2.2, u * 0.14);
                ctx.beginPath();
                ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t1Top[0], t1Top[1]);
                ctx.moveTo(t2[0], t2[1]); ctx.lineTo(t2Top[0], t2Top[1]);
                ctx.stroke();
                // Suspension cable
                ctx.strokeStyle = '#8C2C20';
                ctx.lineWidth = Math.max(1.2, u * 0.06);
                ctx.beginPath();
                ctx.moveTo(t1Top[0] - u * 0.3, t1Top[1] + u * 0.4);
                ctx.lineTo(t1Top[0], t1Top[1]);
                ctx.quadraticCurveTo((t1Top[0] + t2Top[0]) / 2, Math.max(t1Top[1], t2Top[1]) + u * 0.52, t2Top[0], t2Top[1]);
                ctx.lineTo(t2Top[0] + u * 0.3, t2Top[1] + u * 0.4);
                ctx.stroke();
              } else {
                // Capitol Dome / Imperial Vienna
                drawIsoBox(ctx, gx, gy, 1.7, 1.4, 0.88, { top: lm === 'vienna_dome' ? '#4B6B64' : '#9B4237', left: '#C7BDA9', right: '#F4EFE2', stroke: '#4A3D2E' }, cx, cy, u, preset.enableShadows);
                const dm = iso(gx + 0.85, gy + 0.7, 0.9, cx, cy, u);
                ctx.fillStyle = lm === 'vienna_dome' ? '#6B998E' : '#EFE9DA';
                ctx.beginPath();
                ctx.arc(dm[0], dm[1], u * 0.48, Math.PI, 0);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#6B5C41';
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.strokeStyle = '#E5BE5C';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(dm[0], dm[1] - u * 0.48);
                ctx.lineTo(dm[0], dm[1] - u * 0.85);
                ctx.stroke();
              }
            } else if (kind === 'factory') {
              // Red-brick industrial factory with glowing windows & tall smokestack
              drawIsoBox(ctx, gx, gy, 1.15, 0.95, 0.72, { top: '#434C54', left: '#7B3426', right: '#A84B37', stroke: '#2B1B17' }, cx, cy, u, preset.enableShadows);
              // Glowing workshop windows
              const wp = iso(gx + 0.35, gy + 0.96, 0.35, cx, cy, u);
              ctx.fillStyle = '#FFD77A';
              ctx.fillRect(wp[0] - 3, wp[1] - 3, 5, 5);
              ctx.fillRect(wp[0] + 5, wp[1] + 1, 5, 5);
              // Tall brick chimney
              drawIsoBox(ctx, gx + 0.85, gy + 0.1, 0.22, 0.22, 1.68, { top: '#2B2F33', left: '#5C2C21', right: '#7C3C2D' }, cx, cy, u, false);
              if (preset.enableSmoke) {
                const sp = iso(gx + 0.96, gy + 0.21, 1.76, cx, cy, u);
                for (let s = 0; s < 3; s++) {
                  const ph = (t * 0.8 + s * 0.33 + idx * 0.17) % 1;
                  ctx.fillStyle = `rgba(235, 232, 224, ${(1 - ph) * 0.65})`;
                  ctx.beginPath();
                  ctx.arc(sp[0] + ph * u * 0.7, sp[1] - ph * u * 1.1, u * (0.16 + ph * 0.24), 0, Math.PI * 2);
                  ctx.fill();
                }
                // Warm foundry embers floating above smokestack at dusk/night
                if (lighting !== 'day') {
                  for (let e = 0; e < 2; e++) {
                    const ep = (t * 1.7 + e * 0.5 + idx * 0.3) % 1;
                    ctx.fillStyle = `rgba(255, 168, 58, ${1 - ep})`;
                    ctx.beginPath();
                    ctx.arc(sp[0] + Math.sin(t * 5 + e) * 4, sp[1] - ep * u * 0.95, 1.6, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              }
            } else if (kind === 'farm') {
              // Golden furrowed wheat fields + rotating windmill + red barn
              const fp = [
                iso(gx - 0.9, gy - 0.7, 0.02, cx, cy, u),
                iso(gx + 1.1, gy - 0.7, 0.02, cx, cy, u),
                iso(gx + 1.1, gy + 0.9, 0.02, cx, cy, u),
                iso(gx - 0.9, gy + 0.9, 0.02, cx, cy, u),
              ];
              ctx.fillStyle = '#D6B351';
              ctx.beginPath();
              fp.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#9E7D28';
              ctx.lineWidth = 0.9;
              ctx.stroke();
              drawIsoBox(ctx, gx - 0.4, gy - 0.2, 0.65, 0.5, 0.48, { top: '#6D4B33', left: '#8C3328', right: '#B54537' }, cx, cy, u, preset.enableShadows);
              // Spinning wooden windmill
              const wm = iso(gx + 0.65, gy + 0.2, 0.75, cx, cy, u);
              drawIsoBox(ctx, gx + 0.5, gy + 0.05, 0.3, 0.3, 0.85, { top: '#5D4029', left: '#C9B996', right: '#ECE2C8' }, cx, cy, u, false);
              ctx.save();
              ctx.translate(wm[0], wm[1]);
              ctx.rotate(preset.enableClouds ? t * 1.1 + idx : 0.4);
              ctx.strokeStyle = '#F2EAD9';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(-u * 0.35, 0);
              ctx.lineTo(u * 0.35, 0);
              ctx.moveTo(0, -u * 0.35);
              ctx.lineTo(0, u * 0.35);
              ctx.stroke();
              ctx.restore();
            } else if (kind === 'mine') {
              const qp = iso(gx, gy, 0.02, cx, cy, u);
              ctx.fillStyle = '#3B3E40';
              ctx.beginPath();
              ctx.ellipse(qp[0], qp[1], u * 0.85, u * 0.42, 0, 0, Math.PI * 2);
              ctx.fill();
              drawIsoBox(ctx, gx - 0.2, gy - 0.2, 0.45, 0.45, 1.05, { top: '#2E3236', left: '#5C4328', right: '#856039' }, cx, cy, u, preset.enableShadows);
            } else if (kind === 'uni') {
              drawIsoBox(ctx, gx, gy, 1.15, 0.9, 0.68, { top: '#4B5E6E', left: '#C8C1B2', right: '#F2EDE2', stroke: '#4A4336' }, cx, cy, u, preset.enableShadows);
              const ud = iso(gx + 0.58, gy + 0.45, 0.7, cx, cy, u);
              ctx.fillStyle = '#4E7087';
              ctx.beginPath();
              ctx.arc(ud[0], ud[1], u * 0.28, Math.PI, 0);
              ctx.closePath();
              ctx.fill();
            } else if (kind === 'barracks') {
              drawIsoBox(ctx, gx, gy, 1.05, 1.05, 0.58, { top: '#8E8473', left: '#756C5C', right: '#A89E8B', stroke: '#3B352C' }, cx, cy, u, preset.enableShadows);
              // Tiny fluttering 1836 nation flag pole on the fort!
              const fp = iso(gx + 0.52, gy + 0.52, 0.58, cx, cy, u);
              ctx.strokeStyle = '#3B2D1F';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(fp[0], fp[1]);
              ctx.lineTo(fp[0], fp[1] - u * 0.65);
              ctx.stroke();
              const wave = Math.sin(t * 4.2 + idx) * u * 0.05;
              ctx.fillStyle = nation.flagColors[0];
              ctx.beginPath();
              ctx.moveTo(fp[0], fp[1] - u * 0.65);
              ctx.lineTo(fp[0] + u * 0.36, fp[1] - u * 0.65 + wave);
              ctx.lineTo(fp[0] + u * 0.36, fp[1] - u * 0.45 + wave);
              ctx.lineTo(fp[0], fp[1] - u * 0.45);
              ctx.closePath();
              ctx.fill();
            } else if (kind === 'port') {
              // Wooden pier + tall-masted steamship!
              drawIsoBox(ctx, gx, gy, 1.6, 0.45, 0.14, { top: '#A68356', left: '#6E5232', right: '#8C6B42' }, cx, cy, u, false);
              // Lighthouse with animated sweeping beam!
              drawIsoBox(ctx, gx + 1.35, gy - 0.55, 0.3, 0.3, 1.35, { top: '#B8332E', left: '#D4CFC2', right: '#FFFFFF' }, cx, cy, u, preset.enableShadows);
              const lhTop = iso(gx + 1.5, gy - 0.4, 1.38, cx, cy, u);
              const beamAng = Math.sin(t * 0.9) * 0.55 + Math.PI * 0.85;
              ctx.save();
              ctx.fillStyle = lighting === 'day' ? 'rgba(255, 240, 170, 0.22)' : 'rgba(255, 232, 138, 0.38)';
              ctx.beginPath();
              ctx.moveTo(lhTop[0], lhTop[1]);
              ctx.lineTo(lhTop[0] + Math.cos(beamAng - 0.12) * u * 2.4, lhTop[1] + Math.sin(beamAng - 0.12) * u * 1.1);
              ctx.lineTo(lhTop[0] + Math.cos(beamAng + 0.12) * u * 2.4, lhTop[1] + Math.sin(beamAng + 0.12) * u * 1.1);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
              ctx.fillStyle = '#FFF4B8';
              ctx.beginPath();
              ctx.arc(lhTop[0], lhTop[1], u * 0.1, 0, Math.PI * 2);
              ctx.fill();
              const bob = preset.enableWaterRipples ? Math.sin(t * 2.1) * 2.2 : 0;
              const sp = iso(gx - 0.1, gy + 0.9, 0.08, cx, cy, u);
              ctx.fillStyle = '#4A2C1D';
              ctx.beginPath();
              ctx.ellipse(sp[0], sp[1] + bob, u * 0.58, u * 0.22, -0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#D8C7A4';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(sp[0], sp[1] + bob);
              ctx.lineTo(sp[0], sp[1] - u * 0.72 + bob);
              ctx.stroke();
              ctx.fillStyle = '#F7F3E8';
              ctx.beginPath();
              ctx.moveTo(sp[0], sp[1] - u * 0.7 + bob);
              ctx.lineTo(sp[0] + u * 0.32, sp[1] - u * 0.28 + bob);
              ctx.lineTo(sp[0], sp[1] - u * 0.25 + bob);
              ctx.closePath();
              ctx.fill();
            } else if (kind === 'crane') {
              drawIsoBox(ctx, gx, gy, 0.9, 0.8, 0.45, { top: '#C7A15C', left: '#8C6635', right: '#A87D44', stroke: '#4A361C' }, cx, cy, u, preset.enableShadows);
              const cr = iso(gx + 0.45, gy + 0.4, 0.45, cx, cy, u);
              ctx.strokeStyle = '#E0B866';
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              ctx.moveTo(cr[0], cr[1]);
              ctx.lineTo(cr[0], cr[1] - u * 1.15);
              ctx.lineTo(cr[0] + Math.sin(t * 0.7) * u * 0.6 + u * 0.35, cr[1] - u * 1.0);
              ctx.stroke();
            } else {
              // Regional Townhouse Block matching country & climate palette with lit windows!
              const th = 0.48 + (idx % 2) * 0.14;
              drawIsoBox(ctx, gx, gy, 0.85, 0.72, th, {
                top: idx % 2 === 0 ? cityProfile.houseRoofA : cityProfile.houseRoofB,
                left: cityProfile.houseWallL,
                right: cityProfile.houseWallR,
                stroke: '#524432',
              }, cx, cy, u, preset.enableShadows);
              const winCol = lighting === 'day' ? 'rgba(62,74,84,0.62)' : '#FFE28D';
              const w1 = iso(gx + 0.24, gy + 0.72, th * 0.56, cx, cy, u);
              const w2 = iso(gx + 0.56, gy + 0.72, th * 0.56, cx, cy, u);
              ctx.fillStyle = winCol;
              ctx.fillRect(w1[0] - 1.5, w1[1] - 2, 3, 4);
              ctx.fillRect(w2[0] - 1.5, w2[1] - 2, 3, 4);
            }
          },
        });
      });

      drawables.sort((a, b) => a.depth - b.depth);
      drawables.forEach((d) => d.fn());

      ctx.restore();

      // 8. Victorian Gas Streetlamps & Strolling Citizens on the Grand Boulevards
      const lampCoords: Array<[number, number]> = [
        [-2.8, -0.35], [-1.3, -0.35], [0.9, -0.35], [2.4, -0.35],
        [-0.45, -2.2], [-0.45, 0.5], [-0.45, 2.3], [2.6, 2.55],
      ];
      lampCoords.forEach(([lx, ly]) => {
        const lp = iso(lx, ly, 0.02, cx, cy, u);
        ctx.strokeStyle = '#2A2D30';
        ctx.lineWidth = Math.max(1.2, u * 0.06);
        ctx.beginPath();
        ctx.moveTo(lp[0], lp[1]);
        ctx.lineTo(lp[0], lp[1] - u * 0.48);
        ctx.stroke();
        const isLit = lighting !== 'day';
        if (isLit) {
          const glow = ctx.createRadialGradient(lp[0], lp[1] - u * 0.5, 1, lp[0], lp[1] - u * 0.5, u * (lighting === 'night' ? 0.9 : 0.65));
          glow.addColorStop(0, 'rgba(255, 214, 118, 0.85)');
          glow.addColorStop(0.45, 'rgba(255, 180, 72, 0.25)');
          glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lp[0], lp[1] - u * 0.5, u * (lighting === 'night' ? 0.9 : 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isLit ? '#FFE99D' : '#CFC7B0';
        ctx.beginPath();
        ctx.arc(lp[0], lp[1] - u * 0.5, Math.max(1.5, u * 0.065), 0, Math.PI * 2);
        ctx.fill();
      });

      // Strolling Victorian Citizens, Merchants & Workers across the city!
      const citizenCount = preset.enableCarriages ? 18 : 8;
      const coatPalette = ['#2B3B4D', '#6E322C', '#3A5344', '#6E5A36', '#4E394F', '#C7B89A'];
      for (let i = 0; i < citizenCount; i++) {
        const lane = i % 3;
        const speed = 0.055 + (i % 5) * 0.012;
        const dir = i % 2 === 0 ? 1 : -1;
        const rawP = ((t * speed + i * 0.19) % 1);
        const p = dir === 1 ? rawP : 1 - rawP;
        let wx = 0;
        let wy = 0;
        if (lane === 0) {
          wx = -5.6 + p * 11.2;
          wy = -0.35 + (i % 2 === 0 ? -0.18 : 0.18);
        } else if (lane === 1) {
          wx = -0.05 + (i % 2 === 0 ? -0.18 : 0.16);
          wy = -4.8 + p * 9.6;
        } else {
          // Strolling around the central plaza fountain
          const ang = t * (0.45 + (i % 3) * 0.1) + i * 1.1;
          wx = -0.35 + Math.cos(ang) * 0.78;
          wy = -0.7 + Math.sin(ang) * 0.55;
        }
        const bob = Math.abs(Math.sin(t * 7 + i * 1.7)) * 1.4;
        const cp = iso(wx, wy, 0.04, cx, cy, u);
        ctx.fillStyle = 'rgba(15,12,8,0.22)';
        ctx.beginPath();
        ctx.ellipse(cp[0], cp[1] + 1, 2.2, 1.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coatPalette[i % coatPalette.length];
        ctx.fillRect(cp[0] - 1.6, cp[1] - 5.5 - bob, 3.2, 5.2);
        ctx.fillStyle = '#E8C6A2';
        ctx.beginPath();
        ctx.arc(cp[0], cp[1] - 6.8 - bob, 1.45, 0, Math.PI * 2);
        ctx.fill();
        // Tiny top hat / headscarf on alternating figures
        if (i % 3 === 0) {
          ctx.fillStyle = '#1B1A18';
          ctx.fillRect(cp[0] - 1.4, cp[1] - 9.4 - bob, 2.8, 1.8);
        }
      }

      // Ambient twilight / night grading wash over the diorama
      if (lighting === 'night') {
        ctx.fillStyle = 'rgba(14, 24, 46, 0.36)';
        ctx.fillRect(0, 0, w, h);
      } else if (lighting === 'dusk') {
        ctx.fillStyle = 'rgba(168, 86, 48, 0.14)';
        ctx.fillRect(0, 0, w, h);
      }

      // Soft Drifting Clouds & Golden Sunlight Glow (High / Ultra)
      if (preset.enableClouds && lighting !== 'night') {
        for (let i = 0; i < 4; i++) {
          const cxPos = ((t * 14 + i * 310) % (w + 260)) - 130;
          const cyPos = h * 0.14 + (i % 2) * h * 0.16;
          ctx.fillStyle = lighting === 'dusk' ? 'rgba(255, 196, 152, 0.2)' : 'rgba(255, 250, 236, 0.18)';
          ctx.beginPath();
          ctx.ellipse(cxPos, cyPos, 78, 26, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (preset.enableBloomGlow && lighting !== 'night') {
        const sun = ctx.createRadialGradient(w * 0.18, h * 0.12, 10, w * 0.18, h * 0.12, w * 0.55);
        sun.addColorStop(0, lighting === 'dusk' ? 'rgba(255, 172, 102, 0.3)' : 'rgba(255, 236, 178, 0.24)');
        sun.addColorStop(1, 'rgba(255, 236, 178, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, w, h);
      }

      // Gliding coastal seagulls / sky birds for lively atmosphere
      if (isCoastal && lighting !== 'night') {
        ctx.strokeStyle = 'rgba(248, 244, 232, 0.72)';
        ctx.lineWidth = 1.4;
        for (let b = 0; b < 4; b++) {
          const bx = ((t * (22 + b * 5) + b * 170) % (w + 80)) - 40;
          const by = h * 0.16 + b * 22 + Math.sin(t * 2.2 + b) * 7;
          const flap = Math.sin(t * 7.5 + b * 1.3) * 4;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by + flap);
          ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
          ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + flap);
          ctx.stroke();
        }
      }

      // Lightweight Animated Weather Particles per city climate (capped at 32 items)
      const weather = cityProfile.weather;
      if (weather !== 'none') {
        if (weather === 'rain') {
          ctx.strokeStyle = 'rgba(186, 222, 240, 0.45)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let i = 0; i < 32; i++) {
            const rx = ((i * 97 + t * 180) % (w + 60)) - 30;
            const ry = ((i * 71 + t * 440) % (h + 40)) - 20;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 5, ry + 14);
          }
          ctx.stroke();
        } else if (weather === 'snow') {
          ctx.fillStyle = 'rgba(244, 249, 255, 0.78)';
          for (let i = 0; i < 30; i++) {
            const sx = ((i * 113 + Math.sin(t * 0.9 + i) * 24) % w + w) % w;
            const sy = ((i * 67 + t * (48 + (i % 4) * 14)) % h);
            ctx.beginPath();
            ctx.arc(sx, sy, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (weather === 'sakura') {
          ctx.fillStyle = 'rgba(255, 198, 214, 0.85)';
          for (let i = 0; i < 24; i++) {
            const px = ((i * 127 + t * 38 + Math.sin(t + i) * 18) % w + w) % w;
            const py = ((i * 83 + t * 36) % h);
            ctx.beginPath();
            ctx.ellipse(px, py, 3.2, 1.7, t * 1.4 + i, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (weather === 'dust') {
          ctx.fillStyle = 'rgba(232, 196, 128, 0.25)';
          for (let i = 0; i < 18; i++) {
            const dx = ((i * 149 + t * 72) % (w + 120)) - 60;
            const dy = (i * 53 + h * 0.25) % h;
            ctx.beginPath();
            ctx.ellipse(dx, dy, 26, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (weather === 'smog') {
          ctx.fillStyle = 'rgba(85, 82, 74, 0.12)';
          ctx.fillRect(0, 0, w, h);
        }
      }

      if (preset.enableSmoke || preset.enableTrains || preset.enableClouds || preset.enableWaterRipples || preset.enableCarriages || weather !== 'none') {
        animId = window.requestAnimationFrame(draw);
      }
    };

    drawOnceRef.current = () => {
      if (!preset.enableSmoke && !preset.enableTrains && !preset.enableClouds && !preset.enableWaterRipples && !preset.enableCarriages && cityProfile.weather === 'none') {
        window.cancelAnimationFrame(animId);
        animId = window.requestAnimationFrame(draw);
      }
    };

    animId = window.requestAnimationFrame(draw);

    return () => {
      drawOnceRef.current = null;
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [state, nation, slots, preset, cityProfile, isCoastal, isDesert, isHighland, hasRailway, lighting]);

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    const next = Math.max(0.75, Math.min(2.1, camRef.current.zoom + delta));
    camRef.current.zoom = next;
    setZoomReadout(Math.round(next * 100));
    drawOnceRef.current?.();
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    camRef.current.x = Math.max(-280, Math.min(280, camRef.current.x + dx));
    camRef.current.y = Math.max(-180, Math.min(180, camRef.current.y + dy));
    drawOnceRef.current?.();
  };
  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const buildableQuick: BuildingTypeId[] = ['textile', 'steel_mill', 'farm', 'coal_mine', 'iron_mine', 'sulfur_mine', 'gold_mine', 'oil_rig', 'university', 'barracks', 'railway'];

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 bg-[#1B1712] flex flex-col overflow-hidden select-none"
    >
      {/* Top Ornate Bar */}
      <header className="vic-diorama-header relative z-10 vic-header-ribbon px-2.5 sm:px-5 py-1.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1 basis-[210px]">
          <HistoricalFlag nationId={nation.id} className="w-8 h-5 sm:w-10 sm:h-6 border border-[#E5C785] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {state.isCapital && <Star className="w-3.5 h-3.5 text-[#F5DC93] shrink-0" />}
              <h2 className="font-display text-sm sm:text-lg font-bold text-[#F5DC93] whitespace-normal break-normal leading-tight">
                {trState(state.id, language, language === 'ar' ? state.nameAr : state.nameEn)}
              </h2>
            </div>
            <div className="text-[10px] sm:text-xs text-[#DFC37E] font-mono-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
              <span className="ltr-num">{formatNumber(state.population, true)}</span>
              <span>·</span>
              <span className="ltr-num">£{formatNumber(state.gdp, true)}</span>
              <span>·</span>
              <span className="ltr-num">{trUI('sol', language)} {state.sol}</span>
              {(language === 'ar' || language === 'en') && (
                <span className="hidden md:inline text-[#B8D4E0]">
                  · {language === 'ar' ? cityProfile.labelAr : cityProfile.labelEn}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Exterior / Interior Cutaway Switch */}
          <div className="vic-brass-bar rounded p-0.5 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playTab();
                setViewMode('exterior');
              }}
              className={`px-2 py-1 rounded text-[10.5px] font-bold flex items-center gap-1 transition-colors ${
                viewMode === 'exterior' ? 'vic-btn-gold' : 'text-[#DFC37E] hover:bg-white/10'
              }`}
              title={pickText(language, { en: 'Exterior', ar: 'من الخارج', es: 'Exterior', zh: '外部' })}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{pickText(language, { en: 'Exterior', ar: 'خارجي', es: 'Exterior', zh: '外部' })}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playTab();
                setViewMode('interior');
              }}
              className={`px-2 py-1 rounded text-[10.5px] font-bold flex items-center gap-1 transition-colors ${
                viewMode === 'interior' ? 'vic-btn-gold' : 'text-[#DFC37E] hover:bg-white/10'
              }`}
              title={pickText(language, { en: 'Interior Districts', ar: 'من الداخل (الأحياء)', es: 'Distritos Interiores', zh: '内部街区' })}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{pickText(language, { en: 'Interior', ar: 'داخلي', es: 'Interior', zh: '内部' })}</span>
            </button>
          </div>

          {/* Day / Dusk / Gaslit Night Switch */}
          <div className="vic-brass-bar rounded p-0.5 hidden sm:flex items-center gap-0.5">
            {([
              { id: 'day', icon: Sun, title: pickText(language, { en: 'Day', ar: 'نهار', es: 'Día', zh: '白天' }) },
              { id: 'dusk', icon: Sunset, title: pickText(language, { en: 'Dusk', ar: 'غسق', es: 'Atardecer', zh: '黄昏' }) },
              { id: 'night', icon: Moon, title: pickText(language, { en: 'Gaslit Night', ar: 'ليل مضاء بالغاز', es: 'Noche de Gas', zh: '煤气灯夜晚' }) },
            ] as const).map(({ id, icon: Icon, title }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setLighting(id);
                }}
                title={title}
                className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                  lighting === id ? 'bg-[#C5A25C] text-[#16110B]' : 'text-[#DFC37E] hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          {/* Graphics Quality Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setShowGfxMenu((v) => !v);
              }}
              className="vic-brass-bar px-2.5 py-1.5 rounded text-[11px] font-bold text-[#F5DC93] flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {language === 'ar' ? preset.shortAr : preset.shortEn}
              </span>
            </button>
            {showGfxMenu && (
              <div className="absolute end-0 top-10 w-48 vic-panel rounded-md p-1.5 space-y-1 z-30 shadow-2xl">
                {GRAPHICS_ORDER.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      onChangeGraphics(q);
                      setShowGfxMenu(false);
                    }}
                    className={`w-full text-start px-2.5 py-1.5 rounded text-xs font-bold ${
                      graphicsQuality === q
                        ? 'bg-[#C5A25C] text-[#16110B]'
                        : 'text-[#EAE2CF] hover:bg-white/10'
                    }`}
                  >
                    {language === 'ar' ? GRAPHICS_PRESETS[q].labelAr : GRAPHICS_PRESETS[q].labelEn}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playCityGate();
              onClose();
            }}
            className="vic-btn-gold px-2.5 sm:px-3 py-1.5 rounded text-[11px] sm:text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>{trUI('worldMap', language)}</span>
          </button>
        </div>
      </header>

      {/* Main City Viewport + Side Building List (800px+ / desktop) / Bottom Bar (narrow mobile) */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
      {/* Interactive 3D Isometric City Canvas */}
      <div
        className="relative flex-1 min-h-0 min-w-0 cursor-grab active:cursor-grabbing touch-none overflow-hidden"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Mini Zoom Controls */}
        <div className="vic-diorama-zoom absolute top-3 start-3 vic-brass-bar rounded-md p-1 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              camRef.current.zoom = Math.min(2.1, camRef.current.zoom + 0.22);
              setZoomReadout(Math.round(camRef.current.zoom * 100));
              drawOnceRef.current?.();
            }}
            className="w-8 h-8 flex items-center justify-center text-[#F5DC93] hover:bg-white/10 rounded"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              camRef.current.zoom = Math.max(0.75, camRef.current.zoom - 0.22);
              setZoomReadout(Math.round(camRef.current.zoom * 100));
              drawOnceRef.current?.();
            }}
            className="w-8 h-8 flex items-center justify-center text-[#F5DC93] hover:bg-white/10 rounded"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              camRef.current = { x: 0, y: 0, zoom: 1.05 };
              setZoomReadout(105);
              drawOnceRef.current?.();
            }}
            className="w-8 h-8 flex items-center justify-center text-[#F5DC93] hover:bg-white/10 rounded"
            aria-label="Reset camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <div className="text-[9px] text-center font-mono-nums text-[#DFC37E] py-0.5">{zoomReadout}%</div>
        </div>

        {/* Interactive District Quick Selector Bar */}
        <div className="vic-diorama-districts absolute top-3 end-3 flex flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible justify-start sm:justify-end gap-1 max-w-[calc(100%-64px)] sm:max-w-[68%] pointer-events-auto no-scrollbar">
          {(['palace', 'industry', 'market', 'residential', 'transit', 'university', 'barracks'] as DistrictId[]).map((dId) => (
            <button
              key={dId}
              type="button"
              onClick={() => {
                if (dId === 'transit') {
                  if (isCoastal) {
                    soundFX.playHarborBell();
                  } else {
                    soundFX.playTrainWhistle();
                  }
                } else if (dId === 'industry') {
                  soundFX.playHammerBuild();
                } else if (dId === 'palace') {
                  soundFX.playClockChime();
                } else if (dId === 'market') {
                  soundFX.playMarketBustle();
                } else if (dId === 'university') {
                  soundFX.playUniversityBell();
                } else if (dId === 'barracks') {
                  soundFX.playBugleCall();
                } else {
                  soundFX.playTab();
                }
                setSelectedDistrict(dId);
                setViewMode('interior');
              }}
              className={`px-2 py-1 rounded text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'interior' && selectedDistrict === dId
                  ? 'vic-btn-gold shadow-lg'
                  : 'vic-brass-bar text-[#EAE2CF] hover:text-[#FFE7A0]'
              }`}
            >
              {pickText(language, DISTRICT_TEXT[dId].short)}
            </button>
          ))}
        </div>

        {/* Architectural Interior Cutaway Drawer */}
        {viewMode === 'interior' && (() => {
          const isEastern = nation.id === 'tur' || nation.id === 'egy';
          const factoryLevels = state.buildings
            .filter((b) =>
              ['textile', 'steel_mill', 'tooling', 'motor_works', 'furniture_workshop', 'arms_factory', 'artillery_foundry', 'paper_mill'].includes(
                b.typeId
              )
            )
            .reduce((s, b) => s + b.level, 0);
          const railLv = state.buildings.find((b) => b.typeId === 'railway')?.level || 0;
          const uniLv = state.buildings.find((b) => b.typeId === 'university')?.level || 0;
          const barLv = state.buildings.find((b) => b.typeId === 'barracks')?.level || 0;
          const buildTarget: BuildingTypeId =
            selectedDistrict === 'industry'
              ? 'textile'
              : selectedDistrict === 'transit'
                ? 'railway'
                : selectedDistrict === 'university'
                  ? 'university'
                  : selectedDistrict === 'barracks'
                    ? 'barracks'
                    : 'farm';

          const litPct = `${Math.round(nation.literacy > 1 ? nation.literacy : nation.literacy * 100)}%`;
          const infoMap: Record<DistrictId, { title: string; desc: string; statA: string; statB: string; accent: string }> = {
            palace: {
              title: pickText(language, isEastern ? DISTRICT_TEXT.palace.titleEastern! : DISTRICT_TEXT.palace.title),
              desc: pickText(language, DISTRICT_TEXT.palace.desc),
              statA: `SoL ${state.sol}`,
              statB: `£${formatNumber(state.gdp, true)}`,
              accent: '#C99E48',
            },
            industry: {
              title: pickText(language, DISTRICT_TEXT.industry.title),
              desc: pickText(language, DISTRICT_TEXT.industry.desc),
              statA: `Lv.${factoryLevels}`,
              statB: `${Math.round(state.infrastructureBase)} ${pickText(language, { en: 'Infra', ar: 'بنية', es: 'Infra.', zh: '基建' })}`,
              accent: '#D16A3F',
            },
            market: {
              title: pickText(language, isEastern ? DISTRICT_TEXT.market.titleEastern! : DISTRICT_TEXT.market.title),
              desc: pickText(language, DISTRICT_TEXT.market.desc),
              statA: `${Math.round(state.marketAccess * 100)}%`,
              statB: `${formatNumber(state.population, true)}`,
              accent: '#68B07C',
            },
            residential: {
              title: pickText(language, DISTRICT_TEXT.residential.title),
              desc: pickText(language, DISTRICT_TEXT.residential.desc),
              statA: `SoL ${state.sol}`,
              statB: `${litPct} ${trUI('literacy', language)}`,
              accent: '#C5A25C',
            },
            transit: {
              title: pickText(language, isCoastal ? DISTRICT_TEXT.transit.titleCoastal! : DISTRICT_TEXT.transit.title),
              desc: pickText(language, DISTRICT_TEXT.transit.desc),
              statA: `Rail Lv.${railLv}`,
              statB: isCoastal
                ? pickText(language, { en: 'Port', ar: 'ساحلي', es: 'Puerto', zh: '港口' })
                : pickText(language, { en: 'Inland', ar: 'بري', es: 'Interior', zh: '内陆' }),
              accent: '#59A1C9',
            },
            university: {
              title: pickText(language, DISTRICT_TEXT.university.title),
              desc: pickText(language, DISTRICT_TEXT.university.desc),
              statA: `Uni Lv.${uniLv}`,
              statB: litPct,
              accent: '#6C98C6',
            },
            barracks: {
              title: pickText(language, DISTRICT_TEXT.barracks.title),
              desc: pickText(language, DISTRICT_TEXT.barracks.desc),
              statA: `Lv.${barLv}`,
              statB: `${nation.armyPower} ${pickText(language, { en: 'Str', ar: 'قوة', es: 'Fza.', zh: '军力' })}`,
              accent: '#C9544F',
            },
          };
          const d = infoMap[selectedDistrict];
          const canQuickBuild = isPlayerOwned && (buildTarget !== 'railway' || nation.unlockedTechs.includes('railways'));

          return (
            <div className="vic-diorama-interior absolute inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-4 sm:start-14 sm:w-[360px] z-20 vic-panel rounded-md overflow-hidden shadow-2xl border border-[#C5A25C]/80">
              <div className="vic-header-ribbon px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
                <h3 className="font-display text-xs sm:text-sm font-bold text-[#F5DC93] whitespace-normal break-normal">
                  {d.title}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setViewMode('exterior');
                  }}
                  aria-label="Close interior view"
                  className="w-8 h-8 rounded-full border border-[#C5A25C]/65 bg-[#1B2628] flex items-center justify-center text-[#F2EBDC] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Stylized SVG Architectural Interior Cutaway */}
              <div className="vic-diorama-interior-svg relative h-28 bg-[#161B1D] border-b border-[#C5A25C]/40 overflow-hidden shrink-0">
                <svg viewBox="0 0 360 112" className="w-full h-full">
                  <rect x="0" y="0" width="360" height="112" fill={lighting === 'night' ? '#121822' : '#24211D'} />
                  {/* Warm interior wall lighting */}
                  <radialGradient id="vicLamp" cx="50%" cy="22%" r="65%">
                    <stop offset="0%" stopColor={d.accent} stopOpacity={lighting === 'night' ? '0.45' : '0.32'} />
                    <stop offset="100%" stopColor="#14181A" stopOpacity="0" />
                  </radialGradient>
                  <rect x="0" y="0" width="360" height="112" fill="url(#vicLamp)" />
                  {/* Perspective floor */}
                  <polygon points="0,84 360,84 360,112 0,112" fill="#3A2F24" />
                  <line x1="0" y1="84" x2="360" y2="84" stroke="#C5A25C" strokeOpacity="0.45" />
                  {/* Vaulted Arches / Columns */}
                  {[48, 128, 208, 288].map((ax) => (
                    <g key={ax}>
                      <rect x={ax - 6} y="14" width="12" height="72" fill="#5E5243" />
                      <rect x={ax - 8} y="12" width="16" height="5" fill="#C5A25C" fillOpacity="0.7" />
                      <path d={`M ${ax + 6} 34 Q ${ax + 40} 4 ${ax + 74} 34`} fill="none" stroke="#8C7754" strokeWidth="2.5" />
                    </g>
                  ))}
                  {/* District centerpiece */}
                  {selectedDistrict === 'industry' ? (
                    <g>
                      <circle cx="105" cy="60" r="18" fill="none" stroke="#D16A3F" strokeWidth="4" strokeDasharray="7 4" />
                      <rect x="165" y="34" width="46" height="50" fill="#46342D" stroke="#8C5B42" />
                      <rect x="176" y="54" width="24" height="30" rx="10" fill="#FF9A3C" fillOpacity="0.85" />
                      <rect x="242" y="42" width="44" height="42" fill="#3E474D" />
                    </g>
                  ) : selectedDistrict === 'market' ? (
                    <g>
                      {[70, 155, 240].map((sx, idx) => (
                        <g key={sx}>
                          <rect x={sx} y="56" width="52" height="28" fill="#5A422B" />
                          <polygon points={`${sx - 4},56 ${sx + 56},56 ${sx + 48},40 ${sx + 4},40`} fill={idx % 2 === 0 ? '#8E2A32' : '#2D5A52'} />
                          <circle cx={sx + 16} cy="52" r="4" fill="#E8C268" />
                          <circle cx={sx + 32} cy="52" r="4" fill="#D5734E" />
                        </g>
                      ))}
                    </g>
                  ) : selectedDistrict === 'university' ? (
                    <g>
                      {[60, 145, 230].map((bx) => (
                        <rect key={bx} x={bx} y="24" width="60" height="60" fill="#3C281E" stroke="#8C6C42" />
                      ))}
                      <rect x="68" y="34" width="44" height="6" fill="#C9544F" />
                      <rect x="153" y="46" width="44" height="6" fill="#59A1C9" />
                      <rect x="238" y="58" width="44" height="6" fill="#D8B665" />
                    </g>
                  ) : selectedDistrict === 'barracks' ? (
                    <g>
                      {[90, 180, 270].map((rx) => (
                        <g key={rx}>
                          <line x1={rx} y1="30" x2={rx} y2="82" stroke="#9AA3A8" strokeWidth="3" />
                          <line x1={rx - 14} y1="38" x2={rx + 14} y2="74" stroke="#C5A25C" strokeWidth="2.5" />
                        </g>
                      ))}
                    </g>
                  ) : selectedDistrict === 'residential' ? (
                    <g>
                      {/* Warm Victorian parlor hearth fireplace & bay window */}
                      <rect x="64" y="24" width="68" height="44" rx="4" fill="#2A445C" stroke="#C5A25C" strokeWidth="2" />
                      <line x1="98" y1="24" x2="98" y2="68" stroke="#C5A25C" strokeWidth="1.5" />
                      <line x1="64" y1="46" x2="132" y2="46" stroke="#C5A25C" strokeWidth="1.5" />
                      <rect x="155" y="42" width="62" height="42" fill="#6E4636" stroke="#C5A25C" />
                      <rect x="169" y="54" width="34" height="30" rx="14" fill="#1F1612" />
                      <path d="M178,84 Q186,62 194,84 Z" fill="#FF9838" />
                      <rect x="242" y="34" width="48" height="50" fill="#463225" stroke="#8C6C42" />
                      <rect x="248" y="42" width="36" height="6" fill="#B5503B" />
                      <rect x="248" y="54" width="36" height="6" fill="#4F7B8F" />
                    </g>
                  ) : selectedDistrict === 'transit' ? (
                    <g>
                      {/* Arched iron train shed & steam locomotive nose */}
                      <path d="M 60 84 Q 180 -6 300 84" fill="none" stroke="#8CA0AD" strokeWidth="4" />
                      <path d="M 90 84 Q 180 14 270 84" fill="none" stroke="#597080" strokeWidth="2" />
                      <rect x="136" y="40" width="88" height="40" rx="8" fill="#2C3840" stroke="#C5A25C" />
                      <circle cx="180" cy="58" r="14" fill="#1A2228" stroke="#D9B66A" strokeWidth="2.5" />
                      <circle cx="180" cy="58" r="5" fill="#FFE696" />
                      <rect x="172" y="24" width="16" height="16" fill="#252E34" />
                      <line x1="80" y1="86" x2="280" y2="86" stroke="#9AA5AD" strokeWidth="3" />
                    </g>
                  ) : (
                    <g>
                      {/* Domed Palace / Divan hall with arched windows & royal dais */}
                      <rect x="108" y="46" width="144" height="38" fill="#4E3F30" stroke="#C5A25C" />
                      <path d="M 128 46 A 52 34 0 0 1 232 46 Z" fill={d.accent} fillOpacity="0.82" stroke="#E5C785" strokeWidth="1.5" />
                      <rect x="148" y="56" width="18" height="28" rx="9" fill="#2B3E4A" stroke="#D9B66A" />
                      <rect x="194" y="56" width="18" height="28" rx="9" fill="#2B3E4A" stroke="#D9B66A" />
                      <rect x="172" y="52" width="16" height="32" rx="8" fill="#7D262D" stroke="#F0D288" />
                      <line x1="180" y1="12" x2="180" y2="4" stroke="#FFE69A" strokeWidth="2" />
                    </g>
                  )}
                  {/* Warm chandeliers */}
                  {[88, 180, 272].map((lx) => (
                    <g key={lx}>
                      <line x1={lx} y1="0" x2={lx} y2="18" stroke="#C5A25C" strokeWidth="1.2" />
                      <circle cx={lx} cy="20" r="4.5" fill="#FFE599" />
                    </g>
                  ))}
                </svg>
                <div className="absolute bottom-1.5 end-2 flex items-center gap-1.5">
                  <span className="ltr-num px-2 py-0.5 rounded bg-black/75 border border-[#C5A25C]/50 text-[10px] font-mono-nums font-bold text-[#F5DC93]">
                    {d.statA}
                  </span>
                  <span className="ltr-num px-2 py-0.5 rounded bg-black/75 border border-[#C5A25C]/50 text-[10px] font-mono-nums font-bold text-emerald-300">
                    {d.statB}
                  </span>
                </div>
              </div>

              <div className="p-2.5 sm:p-3 space-y-2 text-xs overflow-y-auto">
                <p className="text-[#CFC6B2] leading-relaxed">{d.desc}</p>
                {canQuickBuild && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedDistrict === 'transit' && isCoastal) {
                        soundFX.playShipHorn();
                      }
                      onQueueBuilding(state.id, buildTarget);
                    }}
                    className="vic-btn-gold w-full py-2 rounded text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>
                      {trUI('expand', language)}: {trBuilding(buildTarget, language, BUILDINGS[buildTarget].nameEn)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Building List: Side panel on desktop/laptop (md+ including 800x450), compact strip on narrow mobile */}
      <aside className="vic-diorama-bottom relative z-10 bg-gradient-to-b from-[#1F2B2E] via-[#192325] to-[#141A1C] border-t-2 md:border-t-0 md:border-s-2 border-[#C5A25C]/65 px-3 py-2 md:p-2.5 lg:p-3 flex md:flex-col items-center md:items-stretch gap-2 md:w-[235px] lg:w-[275px] xl:w-[295px] overflow-x-auto md:overflow-x-hidden md:overflow-y-auto no-scrollbar shrink-0">
        <div className="flex items-center justify-between gap-1.5 text-[11px] lg:text-xs font-bold text-[#F5DC93] shrink-0 pe-2 md:pe-0 md:pb-2 border-e md:border-e-0 md:border-b border-[#C5A25C]/30">
          <span className="flex items-center gap-1.5">
            <Hammer className="w-3.5 h-3.5" />
            <span>{trUI('buildings', language)}</span>
          </span>
          <span className="hidden md:inline font-mono-nums text-[10px] text-[#C5BDA8]">{state.buildings.length}</span>
        </div>

        <div className="flex md:flex-col gap-2 shrink-0 md:shrink">
        {state.buildings.map((b) => {
          const def = BUILDINGS[b.typeId];
          return (
            <div
              key={b.typeId}
              className="vic-card px-2.5 py-1.5 md:py-2 rounded flex items-center justify-between gap-2 shrink-0 text-[11px]"
            >
              <div className="min-w-0">
                <div className="font-bold text-[#F5EBD4] whitespace-normal break-normal">
                  {trBuilding(b.typeId, language, def.nameEn)}
                </div>
                <div className="text-[9.5px] font-mono-nums text-[#DFC37E] flex items-center gap-1.5">
                  <span className="ltr-num">Lv.{b.level}</span>
                  <span className={`ltr-num ${b.weeklyProfit >= 0 ? 'text-emerald-400 hidden md:inline' : 'text-red-400 hidden md:inline'}`}>
                    {b.weeklyProfit >= 0 ? `+£${formatNumber(b.weeklyProfit, false)}` : `-£${formatNumber(Math.abs(b.weeklyProfit), false)}`}
                  </span>
                </div>
              </div>
              {isPlayerOwned && (
                <button
                  type="button"
                  onClick={() => onQueueBuilding(state.id, b.typeId)}
                  className="vic-btn-gold w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0"
                  title={trUI('expand', language)}
                >
                  +
                </button>
              )}
            </div>
          );
        })}
        </div>

        {isPlayerOwned && (
          <>
            <div className="h-6 w-px md:h-px md:w-full bg-[#C5A25C]/30 shrink-0 mx-1 md:mx-0 md:my-1" />
            <div className="hidden md:block text-[10px] font-bold text-[#C5BDA8] uppercase tracking-wider">
              {pickText(language, { en: 'Construct New', ar: 'إنشاء سريع', es: 'Construir Nuevo', zh: '新建建筑' })}
            </div>
            <div className="flex md:flex-col gap-1.5 shrink-0 md:shrink">
            {buildableQuick
              .filter((bt) => !state.buildings.some((b) => b.typeId === bt))
              .filter((bt) => bt !== 'railway' || nation.unlockedTechs.includes('railways'))
              .map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => onQueueBuilding(state.id, bt)}
                  className="vic-brass-bar px-2.5 py-1.5 rounded text-[10.5px] font-bold text-[#F5DC93] hover:border-[#FFE69D] shrink-0 whitespace-nowrap md:text-start flex items-center justify-between gap-2"
                >
                  <span>+ {trBuilding(bt, language, BUILDINGS[bt].nameEn)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </aside>
      </div>
    </div>
  );
};
