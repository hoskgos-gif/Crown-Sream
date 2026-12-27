import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ChevronRight,
  Crosshair,
  Flame,
  Shield,
  Skull,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { formatGameDate, formatNumber } from '../engine/simulation';
import { soundFX } from '../utils/audio';
import { HistoricalFlag } from './HistoricalFlag';
import {
  ActiveBattle,
  DiplomaticPlay,
  FrontOrder,
  Language,
  NationData,
} from '../types/game';

interface BattleViewModalProps {
  language: Language;
  currentWeek: number;
  currentDay?: number;
  playerNationId: string;
  play: DiplomaticPlay;
  battle: ActiveBattle;
  nations: Record<string, NationData>;
  onSetOrder: (playId: string, order: FrontOrder) => void;
  onReinforce: (playId: string) => void;
  onTriggerVolley: (playId: string) => void;
  onClose: () => void;
}

function getNationUniformPalette(nationId: string) {
  switch (nationId) {
    case 'gbr':
      return { coat: '#A82222', shade: '#6E1313', sash: '#E8C468', hat: 'bearskin', pants: '#232730', skin: '#D9A682' };
    case 'fra':
      return { coat: '#1D3566', shade: '#102042', sash: '#D93333', hat: 'kepi', pants: '#B83333', skin: '#DFAC88' };
    case 'pru':
      return { coat: '#1F2C3D', shade: '#111824', sash: '#D8B45B', hat: 'pickelhaube', pants: '#1D2229', skin: '#E0B28F' };
    case 'tur':
      return { coat: '#20313D', shade: '#121D26', sash: '#D4AF37', hat: 'fez', pants: '#1D232A', skin: '#C99068' };
    case 'egy':
      return { coat: '#2A3B2D', shade: '#18241A', sash: '#E0B956', hat: 'fez', pants: '#1E2421', skin: '#C28962' };
    case 'rus':
      return { coat: '#23422D', shade: '#132619', sash: '#E3C372', hat: 'shako', pants: '#202624', skin: '#DFB08E' };
    case 'aus':
      return { coat: '#DDD7C8', shade: '#AFA896', sash: '#C9A447', hat: 'shako', pants: '#3A4A64', skin: '#E0B08D' };
    case 'jap':
      return { coat: '#242A33', shade: '#13171D', sash: '#C41E22', hat: 'cap', pants: '#1A1E24', skin: '#DFB38A' };
    case 'usa':
    default:
      return { coat: '#1C2B42', shade: '#0E1726', sash: '#E5BE5C', hat: 'slouch', pants: '#294066', skin: '#DBA681' };
  }
}

/** Live HiDPI Canvas 2D Naval Battle (matching Image 1: dreadnoughts, coal smoke, broadside splashes & lighthouse) */
const LiveNavalSkirmishCanvas: React.FC<{
  attackerId: string;
  defenderId: string;
  progress: number;
  volleyPulse: number;
}> = ({ attackerId, defenderId, progress, volleyPulse }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(volleyPulse);
  const progressRef = useRef(progress);

  useEffect(() => { pulseRef.current = volleyPulse; }, [volleyPulse]);
  useEffect(() => { progressRef.current = progress; }, [progress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const attPal = getNationUniformPalette(attackerId);
    const defPal = getNationUniformPalette(defenderId);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    type Fx = { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; kind: 'smoke' | 'splash' | 'fire' };
    type Shell = { x0: number; y0: number; x1: number; y1: number; t: number; dur: number };
    const fx: Fx[] = [];
    const shells: Shell[] = [];
    let lastPulse = pulseRef.current;
    let lastShotAt = 0;
    let rafId = 0;
    const t0 = performance.now();

    const spawn = (x: number, y: number, n: number, kind: Fx['kind']) => {
      for (let i = 0; i < n; i++) {
        fx.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * (kind === 'splash' ? 28 : kind === 'fire' ? 32 : 16),
          vy: -(kind === 'splash' ? 34 + Math.random() * 28 : 14 + Math.random() * 22),
          r: kind === 'smoke' ? 6 + Math.random() * 8 : 3 + Math.random() * 4.5,
          life: 0,
          maxLife: kind === 'smoke' ? 1.5 : 0.65,
          kind,
        });
      }
    };

    const drawShip = (x: number, y: number, facingRight: boolean, hullColor: string, flagColor: string, t: number, scale = 1) => {
      const dir = facingRight ? 1 : -1;
      const bob = Math.sin(t * 2.2 + x * 0.04) * 2.2;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.scale(dir * scale, scale);

      // Wake foam
      ctx.fillStyle = 'rgba(230,245,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(-8, 7, 34, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ironclad / Dreadnought hull
      ctx.fillStyle = hullColor;
      ctx.strokeStyle = '#121820';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-30, -4);
      ctx.lineTo(32, -5);
      ctx.lineTo(25, 6);
      ctx.lineTo(-26, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deck & superstructure
      ctx.fillStyle = '#505A64';
      ctx.fillRect(-16, -12, 28, 7);
      // Armored funnels
      ctx.fillStyle = '#2B3038';
      ctx.fillRect(-10, -23, 5.5, 11);
      ctx.fillRect(2, -23, 5.5, 11);
      // Brass funnel stripe
      ctx.fillStyle = '#D9B45B';
      ctx.fillRect(-10, -21, 5.5, 2);
      ctx.fillRect(2, -21, 5.5, 2);
      // Main turret & barrel
      ctx.fillStyle = '#38404A';
      ctx.fillRect(11, -10, 9, 5);
      ctx.strokeStyle = '#1E242B';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(19, -8);
      ctx.lineTo(29, -10);
      ctx.stroke();
      // Mast & ensign flag
      ctx.strokeStyle = '#C9C4B6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-14, -30);
      ctx.stroke();
      ctx.fillStyle = flagColor;
      ctx.fillRect(-24, -29, 10, 6);

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const t = (now - t0) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      // Rich English Channel deep ocean gradient
      const ocean = ctx.createLinearGradient(0, 0, 0, h);
      ocean.addColorStop(0, '#3D6F91');
      ocean.addColorStop(0.28, '#2C5C7D');
      ocean.addColorStop(0.65, '#1D4663');
      ocean.addColorStop(1, '#123047');
      ctx.fillStyle = ocean;
      ctx.fillRect(0, 0, w, h);

      // Subtle animated wave crests
      ctx.strokeStyle = 'rgba(220, 240, 255, 0.2)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 16; i++) {
        const wy = h * 0.34 + (i % 8) * (h * 0.082);
        const wx = ((i * 93 + t * (16 + (i % 3) * 6)) % (w + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(wx - 14, wy);
        ctx.quadraticCurveTo(wx, wy - 2.5, wx + 14, wy);
        ctx.stroke();
      }

      // Coastal sandy cape + striped lighthouse (just like Image 1!)
      ctx.fillStyle = '#8F8264';
      ctx.beginPath();
      ctx.moveTo(w * 0.38, h);
      ctx.quadraticCurveTo(w * 0.5, h * 0.72, w * 0.62, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4F6948';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h);
      ctx.quadraticCurveTo(w * 0.5, h * 0.77, w * 0.58, h);
      ctx.closePath();
      ctx.fill();
      // Striped lighthouse tower
      const lhx = w * 0.5;
      const lhy = h * 0.84;
      ctx.fillStyle = '#F2EFE6';
      ctx.fillRect(lhx - 4, lhy - 28, 8, 28);
      ctx.fillStyle = '#C4382D';
      ctx.fillRect(lhx - 4, lhy - 22, 8, 5);
      ctx.fillRect(lhx - 4, lhy - 11, 8, 5);
      ctx.fillStyle = '#FFE89D';
      ctx.beginPath();
      ctx.arc(lhx, lhy - 30, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic ship positions shifting slightly with battle.progress
      const shift = Math.max(-24, Math.min(24, progressRef.current * 0.24));
      const lx1 = w * 0.24 + shift * 0.5;
      const ly1 = h * 0.62;
      const rx1 = w * 0.76 + shift * 0.5;
      const ry1 = h * 0.62;

      drawShip(lx1 - 24, ly1 - 28, true, '#3E4954', attPal.coat, t, 0.76);
      drawShip(lx1, ly1, true, '#2C3742', attPal.coat, t + 1, 1.0);
      drawShip(rx1 + 24, ry1 - 28, false, '#464C54', defPal.coat, t + 2, 0.76);
      drawShip(rx1, ry1, false, '#323A42', defPal.coat, t + 3, 1.0);

      // Gentle coal smoke from ship funnels
      if (Math.random() < 0.28) {
        spawn(lx1 - 6, ly1 - 24, 1, 'smoke');
        spawn(rx1 + 6, ry1 - 24, 1, 'smoke');
      }

      const manual = pulseRef.current !== lastPulse;
      if (manual) lastPulse = pulseRef.current;

      if (manual || t - lastShotAt > 1.75) {
        lastShotAt = t;
        shells.push({ x0: lx1 + 26, y0: ly1 - 9, x1: rx1 - 6 + (Math.random() - 0.5) * 34, y1: ry1 + 4, t: 0, dur: 0.72 });
        if (manual || Math.random() > 0.35) {
          shells.push({ x0: rx1 - 26, y0: ry1 - 9, x1: lx1 + 6 + (Math.random() - 0.5) * 34, y1: ly1 + 4, t: 0, dur: 0.78 });
        }
        spawn(lx1 + 28, ly1 - 10, 4, 'fire');
      }

      // Arcing broadside shells & tall water splashes!
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.t += 0.016;
        const p = Math.min(1, s.t / s.dur);
        const sx = s.x0 + (s.x1 - s.x0) * p;
        const sy = s.y0 + (s.y1 - s.y0) * p - Math.sin(p * Math.PI) * 46;
        ctx.fillStyle = '#FFE39C';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
        ctx.fill();
        if (p >= 1) {
          spawn(s.x1, s.y1, 10, 'splash');
          spawn(s.x1, s.y1 - 3, 5, 'fire');
          shells.splice(i, 1);
        }
      }

      // Smoke, splashes & fiery hits
      for (let i = fx.length - 1; i >= 0; i--) {
        const m = fx[i];
        m.life += 0.016;
        if (m.life >= m.maxLife) { fx.splice(i, 1); continue; }
        m.x += m.vx * 0.016;
        m.y += m.vy * 0.016;
        const a = 1 - m.life / m.maxLife;
        ctx.fillStyle =
          m.kind === 'splash'
            ? `rgba(235,248,255,${a * 0.85})`
            : m.kind === 'fire'
            ? `rgba(255,${Math.round(120 + a * 120)},40,${a * 0.9})`
            : `rgba(45,48,54,${a * 0.36})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (m.kind === 'smoke' ? 1.5 - a * 0.5 : 1), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [attackerId, defenderId]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-[5]" />;
};

/** Lightweight HiDPI Canvas 2D live battlefield showing soldiers marching, firing volleys, artillery shells, cavalry & smoke */
const LiveSkirmishCanvas: React.FC<{
  attackerId: string;
  defenderId: string;
  progress: number;
  attackerCurrent: number;
  defenderCurrent: number;
  hasArtillery: boolean;
  volleyPulse: number;
  terrainKind: string;
}> = ({
  attackerId,
  defenderId,
  progress,
  attackerCurrent,
  defenderCurrent,
  hasArtillery,
  volleyPulse,
  terrainKind,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef<number>(volleyPulse);
  const progressRef = useRef<number>(progress);
  const countsRef = useRef<{ a: number; d: number }>({ a: attackerCurrent, d: defenderCurrent });

  useEffect(() => {
    pulseRef.current = volleyPulse;
  }, [volleyPulse]);

  useEffect(() => {
    progressRef.current = progress;
    countsRef.current = { a: attackerCurrent, d: defenderCurrent };
  }, [progress, attackerCurrent, defenderCurrent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const attPal = getNationUniformPalette(attackerId);
    const defPal = getNationUniformPalette(defenderId);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    type Smoke = { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; fiery?: boolean };
    type Shell = { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; fromLeft: boolean };
    type Bullet = { x: number; y: number; vx: number; vy: number; life: number };

    const smokes: Smoke[] = [];
    const shells: Shell[] = [];
    const bullets: Bullet[] = [];
    let lastPulseSeen = pulseRef.current;
    let lastVolleyAt = 0;
    let lastShellAt = 0;
    let rafId = 0;
    const t0 = performance.now();

    const spawnBurst = (x: number, y: number, count: number, fiery = false) => {
      for (let i = 0; i < count; i++) {
        smokes.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * (fiery ? 44 : 18),
          vy: -(12 + Math.random() * (fiery ? 38 : 22)),
          r: fiery ? 4 + Math.random() * 6 : 6 + Math.random() * 9,
          life: 0,
          maxLife: fiery ? 0.55 + Math.random() * 0.45 : 1.1 + Math.random() * 0.9,
          fiery,
        });
      }
    };

    const drawSoldier = (
      x: number,
      y: number,
      facingRight: boolean,
      coat: string,
      pants: string,
      hatColor: string,
      phase: number,
      firing: boolean
    ) => {
      const bob = Math.sin(phase) * 1.4;
      const dir = facingRight ? 1 : -1;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 5.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Marching legs
      const stride = Math.sin(phase) * 2.8;
      ctx.strokeStyle = pants;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 7 + bob);
      ctx.lineTo(x - 1 + stride, y + 1);
      ctx.moveTo(x + 1, y - 7 + bob);
      ctx.lineTo(x + 1 - stride, y + 1);
      ctx.stroke();

      // Tunic torso
      ctx.fillStyle = coat;
      ctx.fillRect(x - 3.1, y - 16 + bob, 6.2, 10);

      // Cross-belt sash
      ctx.strokeStyle = '#E8DEC3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 2.6, y - 15.5 + bob);
      ctx.lineTo(x + 2.6, y - 8.5 + bob);
      ctx.stroke();

      // Head + hat
      ctx.fillStyle = '#D9A682';
      ctx.beginPath();
      ctx.arc(x, y - 18.8 + bob, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hatColor;
      ctx.fillRect(x - 3, y - 23.8 + bob, 6, 3.8);

      // Musket rifle + recoil
      const recoil = firing ? -dir * 2.2 : 0;
      ctx.strokeStyle = '#4A311E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + recoil, y - 12 + bob);
      ctx.lineTo(x + dir * 10 + recoil, y - 13.5 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#C9CFD4';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x + dir * 7 + recoil, y - 13.1 + bob);
      ctx.lineTo(x + dir * 14 + recoil, y - 13.9 + bob);
      ctx.stroke();

      // Bright muzzle flash when firing!
      if (firing) {
        const fx = x + dir * 15;
        const fy = y - 13.9 + bob;
        ctx.fillStyle = '#FFF3B0';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF9029';
        ctx.beginPath();
        ctx.ellipse(fx + dir * 3, fy, 4.5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawCannon = (x: number, y: number, facingRight: boolean) => {
      const dir = facingRight ? 1 : -1;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 10, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Carriage & barrel
      ctx.strokeStyle = '#3B281A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - dir * 8, y + 1);
      ctx.lineTo(x + dir * 4, y - 5);
      ctx.stroke();
      ctx.strokeStyle = '#2B2F33';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x - dir * 4, y - 6);
      ctx.lineTo(x + dir * 11, y - 8.5);
      ctx.stroke();
      // Spoked wheel
      ctx.strokeStyle = '#6E4C2D';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y - 3, 5.2, 0, Math.PI * 2);
      ctx.stroke();
    };

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Subtle rolling battlefield ground line
      const groundY = h * 0.88;
      ctx.fillStyle = terrainKind === 'desert' ? 'rgba(130,96,48,0.45)' : terrainKind === 'urban' ? 'rgba(54,46,38,0.52)' : 'rgba(58,68,42,0.52)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, groundY - 22);
      ctx.quadraticCurveTo(w * 0.5, groundY - 34, w, groundY - 20);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Dynamic battle midline driven by real combat progress!
      const shift = Math.max(-0.14, Math.min(0.14, progressRef.current * 0.0014));
      const leftFront = w * (0.37 + shift);
      const rightFront = w * (0.63 + shift);

      // Extra burst on player clicking Fire Volley!
      const manualPulse = pulseRef.current !== lastPulseSeen;
      if (manualPulse) {
        lastPulseSeen = pulseRef.current;
        spawnBurst(leftFront + 12, groundY - 14, 7, false);
        spawnBurst(rightFront - 12, groundY - 14, 7, false);
        shells.push({
          x0: w * 0.22,
          y0: groundY - 10,
          x1: rightFront + (Math.random() - 0.5) * 26,
          y1: groundY - 4,
          t: 0,
          dur: 0.72,
          fromLeft: true,
        });
        shells.push({
          x0: w * 0.78,
          y0: groundY - 10,
          x1: leftFront + (Math.random() - 0.5) * 26,
          y1: groundY - 4,
          t: 0,
          dur: 0.78,
          fromLeft: false,
        });
      }

      // Autonomous rifle volleys every ~0.85s
      const volleyWindow = (t - lastVolleyAt) > 0.85;
      const isFiringNow = manualPulse || (t - lastVolleyAt) < 0.16;
      if (volleyWindow) {
        lastVolleyAt = t;
        for (let i = 0; i < 4; i++) {
          bullets.push({
            x: leftFront + 14,
            y: groundY - 14 - Math.random() * 20,
            vx: 250 + Math.random() * 80,
            vy: (Math.random() - 0.5) * 14,
            life: 0,
          });
          bullets.push({
            x: rightFront - 14,
            y: groundY - 14 - Math.random() * 20,
            vx: -(250 + Math.random() * 80),
            vy: (Math.random() - 0.5) * 14,
            life: 0,
          });
        }
        spawnBurst(leftFront + 12, groundY - 22, 2, false);
        spawnBurst(rightFront - 12, groundY - 22, 2, false);
      }

      // Autonomous arcing artillery shells
      if (hasArtillery && (t - lastShellAt) > 2.2) {
        lastShellAt = t;
        const fromLeft = Math.random() > 0.45;
        shells.push({
          x0: fromLeft ? w * 0.24 : w * 0.76,
          y0: groundY - 8,
          x1: fromLeft ? rightFront + (Math.random() - 0.5) * 32 : leftFront + (Math.random() - 0.5) * 32,
          y1: groundY - 4,
          t: 0,
          dur: 0.88,
          fromLeft,
        });
      }

      // Tiny field cannons flanking behind the firing lines
      if (hasArtillery) {
        drawCannon(w * 0.26, groundY - 4, true);
        drawCannon(w * 0.74, groundY - 4, false);
      }

      // Opposing cavalry riders darting across the center ground
      const cavX = w * 0.5 + Math.sin(t * 1.15) * (w * 0.085);
      const cavY = groundY - 28 + Math.cos(t * 4.2) * 1.6;
      ctx.fillStyle = Math.cos(t * 1.15) > 0 ? attPal.coat : defPal.coat;
      ctx.beginPath();
      ctx.ellipse(cavX, cavY + 5, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cavX - 2, cavY - 3, 4, 6);

      // Render soldiers scaled to remaining army strength (3..8 per side in two crisp ranks)
      const attSoldiers = Math.max(3, Math.min(8, Math.round(countsRef.current.a / 3) + 2));
      const defSoldiers = Math.max(3, Math.min(8, Math.round(countsRef.current.d / 3) + 2));

      for (let i = 0; i < attSoldiers; i++) {
        const row = i % 2;
        const col = Math.floor(i / 2);
        const sx = leftFront - col * 14 - row * 5 + Math.sin(t * 1.8 + i) * 2.2;
        const sy = groundY - row * 12;
        drawSoldier(sx, sy, true, attPal.coat, attPal.pants, attPal.hat === 'fez' ? '#A61C24' : '#1E2226', t * 5 + i, isFiringNow && i % 2 === 0);
      }
      for (let i = 0; i < defSoldiers; i++) {
        const row = i % 2;
        const col = Math.floor(i / 2);
        const sx = rightFront + col * 14 + row * 5 + Math.cos(t * 1.8 + i) * 2.2;
        const sy = groundY - row * 12;
        drawSoldier(sx, sy, false, defPal.coat, defPal.pants, defPal.hat === 'fez' ? '#A61C24' : '#1E2226', t * 5 + i + 1, isFiringNow && i % 2 === 1);
      }

      // Render tracer streaks
      ctx.strokeStyle = 'rgba(255, 236, 168, 0.8)';
      ctx.lineWidth = 1.4;
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.life += 0.016;
        b.x += b.vx * 0.016;
        b.y += b.vy * 0.016;
        if (b.life > 0.35 || b.x < 0 || b.x > w) {
          bullets.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - Math.sign(b.vx) * 9, b.y);
        ctx.stroke();
      }

      // Render arcing artillery shells + ground explosions
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.t += 0.016;
        const p = Math.min(1, s.t / s.dur);
        const sx = s.x0 + (s.x1 - s.x0) * p;
        const sy = s.y0 + (s.y1 - s.y0) * p - Math.sin(p * Math.PI) * 58;
        ctx.fillStyle = '#FFE09A';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.7, 0, Math.PI * 2);
        ctx.fill();
        if (p >= 1) {
          spawnBurst(s.x1, s.y1, 9, true);
          spawnBurst(s.x1, s.y1 - 4, 5, false);
          shells.splice(i, 1);
        }
      }

      // Render rising gunpowder smoke & explosion embers
      for (let i = smokes.length - 1; i >= 0; i--) {
        const m = smokes[i];
        m.life += 0.016;
        if (m.life >= m.maxLife) {
          smokes.splice(i, 1);
          continue;
        }
        m.x += m.vx * 0.016;
        m.y += m.vy * 0.016;
        const alpha = 1 - m.life / m.maxLife;
        ctx.fillStyle = m.fiery
          ? `rgba(255, ${Math.round(110 + alpha * 120)}, 36, ${alpha * 0.9})`
          : `rgba(225, 220, 210, ${alpha * 0.34})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (1 + (1 - alpha) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [attackerId, defenderId, hasArtillery, terrainKind]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
    />
  );
};

/** Crisp illustrated Victorian-era general facing left or right with period uniform & headgear */
const VictorianGeneralPortrait: React.FC<{
  nationId: string;
  side: 'left' | 'right';
}> = ({ nationId, side }) => {
  const isLeft = side === 'left';
  const palette = getNationUniformPalette(nationId);

  return (
    <svg
      viewBox="0 0 140 185"
      className="h-full w-auto max-h-[210px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)] select-none"
      style={{ transform: isLeft ? 'none' : 'scaleX(-1)' }}
    >
      {/* Subtle rim backlight */}
      <ellipse cx="68" cy="110" rx="52" ry="70" fill={isLeft ? 'rgba(92,148,214,0.16)' : 'rgba(220,92,72,0.18)'} />

      {/* Torso / Double-breasted Tunic */}
      <path
        d="M36 92 C34 78, 52 70, 68 70 C84 70, 98 80, 100 96 L104 166 L32 166 Z"
        fill={palette.coat}
        stroke="#120E0B"
        strokeWidth="1.6"
      />
      <path
        d="M68 70 C84 70, 98 80, 100 96 L104 166 L68 166 Z"
        fill={palette.shade}
        opacity="0.38"
      />

      {/* Pointing Forward Arm (Victoria 3 iconic pose!) */}
      <path
        d="M84 82 L116 98 L128 84 L132 88 L119 108 C116 112, 111 112, 107 109 L80 96 Z"
        fill={palette.coat}
        stroke="#120E0B"
        strokeWidth="1.3"
      />
      {/* Leather/Gloved Hand */}
      <circle cx="131" cy="83" r="6" fill={isLeft ? '#C96828' : '#E0B28F'} stroke="#120E0B" strokeWidth="1" />
      <rect x="132" y="74" width="4" height="9" rx="2" fill={isLeft ? '#C96828' : '#E0B28F'} />

      {/* Rear Arm on Hip */}
      <path
        d="M42 84 L20 116 L36 140 L46 134 L34 115 L52 94 Z"
        fill={palette.shade}
        stroke="#120E0B"
        strokeWidth="1.2"
      />
      <circle cx="40" cy="139" r="6.5" fill={isLeft ? '#C96828' : '#E0B28F'} stroke="#120E0B" strokeWidth="1" />

      {/* Gold Epaulettes */}
      <ellipse cx="42" cy="79" rx="12" ry="5.5" fill={palette.sash} stroke="#5E4618" strokeWidth="1" />
      <ellipse cx="90" cy="79" rx="11" ry="5.5" fill={palette.sash} stroke="#5E4618" strokeWidth="1" />

      {/* Cross Sash & Brass Buttons */}
      <path d="M46 78 L92 146 L82 150 L38 82 Z" fill={palette.sash} opacity="0.88" />
      {[92, 104, 116, 128].map((by) => (
        <React.Fragment key={by}>
          <circle cx="63" cy={by} r="2.2" fill="#F2D480" />
          <circle cx="77" cy={by} r="2.2" fill="#F2D480" />
        </React.Fragment>
      ))}
      {/* Waist Belt & Brass Buckle */}
      <rect x="33" y="138" width="69" height="8" fill="#E6E1D5" stroke="#181410" strokeWidth="1" />
      <rect x="64" y="137" width="12" height="10" rx="1.5" fill="#E5BE5C" stroke="#5A4216" strokeWidth="1" />

      {/* Brass Sabre Hilt */}
      <path d="M84 146 L94 180 L88 182 L78 148 Z" fill="#C9A252" stroke="#2B2112" strokeWidth="1" />
      <path d="M76 150 C76 141, 88 141, 90 150" fill="none" stroke="#F0D07D" strokeWidth="2.4" />

      {/* Medals */}
      <circle cx="56" cy="96" r="3.4" fill="#F5D376" stroke="#7A5B1F" strokeWidth="0.7" />
      <circle cx="50" cy="100" r="2.8" fill="#C42B2B" stroke="#F2D480" strokeWidth="0.7" />

      {/* Neck & Collar */}
      <rect x="57" y="61" width="22" height="14" rx="4" fill={palette.skin} />
      <rect x="56" y="66" width="24" height="8" rx="2" fill={palette.shade} stroke="#E5BE5C" strokeWidth="1" />

      {/* Head & Period Beard/Mustache */}
      <ellipse cx="69" cy="48" rx="15" ry="18" fill={palette.skin} stroke="#3B291B" strokeWidth="1" />
      {/* Ear */}
      <circle cx="54" cy="48" r="3.5" fill={palette.skin} stroke="#3B291B" strokeWidth="0.8" />
      {/* Eye & Brow */}
      <ellipse cx="76" cy="45" rx="2.4" ry="1.8" fill="#1C1510" />
      <path d="M72 41 L81 42" stroke="#2C2017" strokeWidth="2" strokeLinecap="round" />
      {/* Nose */}
      <path d="M82 46 L86 52 L80 54" fill="none" stroke="#8C6245" strokeWidth="1.4" />
      {/* Distinguished Victorian Beard & Mustache */}
      <path
        d="M55 50 C55 68, 72 72, 83 61 C84 57, 81 55, 75 56 C67 57, 61 54, 58 49 Z"
        fill="#3A2B20"
      />
      <path d="M68 55 Q77 52 84 58 Q77 59 68 57 Z" fill="#2A1F17" />

      {/* Culturally Authentic 1836 Headgear */}
      {palette.hat === 'bearskin' && (
        <g>
          <path d="M51 37 C50 8, 86 8, 86 37 Z" fill="#211C18" stroke="#0F0C09" strokeWidth="1.4" />
          <path d="M53 33 L84 33" stroke="#E5C26C" strokeWidth="2.4" />
          <path d="M62 12 C68 2, 78 6, 80 18" fill="none" stroke="#EFEBE0" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
      {palette.hat === 'fez' && (
        <g>
          <path d="M54 37 L58 17 L79 17 L83 37 Z" fill="#A61C24" stroke="#4D0A0E" strokeWidth="1.2" />
          <path d="M68 17 L72 28 L70 37" stroke="#1E1C1A" strokeWidth="2.4" fill="none" />
          <circle cx="70" cy="36" r="2.2" fill="#1E1C1A" />
        </g>
      )}
      {palette.hat === 'pickelhaube' && (
        <g>
          <path d="M51 37 C52 20, 86 20, 85 37 Z" fill="#181C21" stroke="#0B0D10" strokeWidth="1.2" />
          <path d="M68 20 L70 5 L72 20 Z" fill="#E5C26C" />
          <circle cx="70" cy="29" r="3" fill="#E5C26C" />
          <rect x="50" y="36" width="38" height="4" rx="1.5" fill="#12151A" />
        </g>
      )}
      {palette.hat === 'shako' && (
        <g>
          <path d="M52 36 L55 15 L82 15 L85 36 Z" fill="#20252C" stroke="#0D1014" strokeWidth="1.2" />
          <path d="M54 19 L83 19" stroke="#E5C26C" strokeWidth="2.2" />
          <circle cx="76" cy="13" r="4" fill="#EFEBE0" />
          <rect x="52" y="35" width="35" height="4" rx="1.5" fill="#121417" />
        </g>
      )}
      {palette.hat === 'kepi' && (
        <g>
          <path d="M53 36 L56 22 L83 22 L85 36 Z" fill="#1D3566" stroke="#0E1B36" strokeWidth="1.2" />
          <path d="M55 26 L84 26" stroke="#CE1126" strokeWidth="3.2" />
          <rect x="53" y="35" width="37" height="4" rx="1.5" fill="#14181F" />
        </g>
      )}
      {palette.hat === 'cap' && (
        <g>
          <path d="M52 36 L56 22 L84 22 L86 36 Z" fill="#222730" />
          <path d="M55 30 L85 30" stroke="#E5C26C" strokeWidth="2.5" />
          <rect x="52" y="35" width="38" height="4" rx="1.5" fill="#12151A" />
        </g>
      )}
      {palette.hat === 'slouch' && (
        <g>
          <path d="M41 37 L96 37 L90 32 L47 32 Z" fill="#262A30" stroke="#101214" strokeWidth="1.2" />
          <path d="M54 33 C55 18, 82 18, 83 33 Z" fill="#2B3038" stroke="#101214" strokeWidth="1.2" />
          <path d="M54 30 L83 30" stroke="#D9B25A" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
};

export const BattleViewModal: React.FC<BattleViewModalProps> = ({
  language,
  currentWeek,
  currentDay = 0,
  playerNationId,
  play,
  battle,
  nations,
  onSetOrder,
  onReinforce,
  onTriggerVolley,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'details'>('overview');
  const [battleMode, setBattleMode] = useState<'land' | 'naval'>(
    battle.terrainKind === 'coastal' ? 'naval' : 'land'
  );
  const [volleyPulse, setVolleyPulse] = useState(0);

  const attacker = nations[battle.attackerId];
  const defender = nations[battle.defenderId];
  const isPlayerAttacker = battle.attackerId === playerNationId;
  const isPlayerDefender = battle.defenderId === playerNationId;
  const isPlayerInvolved = isPlayerAttacker || isPlayerDefender;

  // Realistic combat difficulty badge based on offense/defense & troop ratio from the player's viewpoint
  const playerPower = isPlayerAttacker
    ? battle.attackerOffense * Math.max(1, battle.attackerCurrent)
    : battle.defenderDefense * Math.max(1, battle.defenderCurrent);
  const foePower = isPlayerAttacker
    ? battle.defenderDefense * Math.max(1, battle.defenderCurrent)
    : battle.attackerOffense * Math.max(1, battle.attackerCurrent);
  const oddsRatio = playerPower / Math.max(1, foePower);
  const difficultyMeta =
    oddsRatio >= 1.38
      ? { ar: 'معركة سهلة', en: 'Favorable Battle', cls: 'bg-[#1D4A35]/90 border-emerald-400/70 text-emerald-200' }
      : oddsRatio >= 0.92
      ? { ar: 'معركة متكافئة', en: 'Even Battle', cls: 'bg-[#4E3D1C]/90 border-[#E5C785]/70 text-[#FFE69D]' }
      : oddsRatio >= 0.65
      ? { ar: 'معركة صعبة', en: 'Hard Battle', cls: 'bg-[#5E2C1B]/90 border-amber-400/70 text-amber-200' }
      : { ar: 'معركة صعبة جداً', en: 'Very Hard Battle', cls: 'bg-[#5E1A1A]/90 border-red-400/80 text-red-200' };

  const currentOrder: FrontOrder = isPlayerAttacker
    ? play.frontOrderInitiator || 'advance'
    : play.frontOrderTarget || 'defend';

  // Progress bar fill: 0% left (defender wins), 100% right (attacker wins), 50% tied
  const attBarPct = Math.max(8, Math.min(92, 50 + battle.progress * 0.42));

  const skyBg = (() => {
    switch (battle.terrainKind) {
      case 'desert':
        return 'linear-gradient(180deg, #52738F 0%, #9E9F8B 52%, #B58F56 76%, #7C5C33 100%)';
      case 'mountains':
        return 'linear-gradient(180deg, #435A6B 0%, #7C929C 52%, #596054 78%, #3A3D34 100%)';
      case 'coastal':
        return 'linear-gradient(180deg, #3D627A 0%, #789EAD 54%, #4D7485 78%, #3E5442 100%)';
      case 'urban':
        return 'linear-gradient(180deg, #474F59 0%, #8E8473 54%, #615445 78%, #382F26 100%)';
      default:
        return 'linear-gradient(180deg, #47687D 0%, #98A39B 54%, #6F7B58 78%, #474E38 100%)';
    }
  })();

  const playerTreasury = nations[playerNationId]?.treasury ?? 0;

  return (
    <aside
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="vic-battle-panel fixed inset-x-0 top-[66px] bottom-[60px] lg:inset-x-auto lg:top-[74px] lg:start-[64px] lg:bottom-16 lg:w-[440px] xl:w-[470px] z-40 vic-panel lg:rounded-t-2xl lg:rounded-b-md overflow-hidden flex flex-col shadow-[0_18px_50px_rgba(0,0,0,0.82)]"
    >
      {/* Ornate Burgundy Header Ribbon (matching Victoria 3 screenshot!) */}
      <div className="vic-header-ribbon px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFX.playTab();
            onClose();
          }}
          aria-label="Back"
          className="w-8 h-8 rounded-full bg-[#1C2A2C] border border-[#C5A25C]/65 flex items-center justify-center text-[#E5C785] hover:bg-[#2B3E41] shrink-0"
        >
          <ArrowLeft className={`w-4 h-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
        </button>

        <div className="min-w-0 text-center flex-1">
          <h2 className="font-display text-base sm:text-lg font-bold text-[#F5E6C2] tracking-wide whitespace-normal break-normal">
            {battleMode === 'naval'
              ? language === 'ar' ? `معركة بحرية — ${battle.stateNameAr}` : `Naval Battle: ${battle.stateNameEn}`
              : language === 'ar' ? `معركة ${battle.stateNameAr}` : `Battle in ${battle.stateNameEn}`}
          </h2>
          <div className="text-[11px] text-[#DFC896] flex items-center justify-center gap-1 whitespace-normal break-normal">
            <span>{language === 'ar' ? battle.frontNameAr : battle.frontNameEn}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${language === 'ar' ? 'rotate-180' : ''}`} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playClick();
            onClose();
          }}
          aria-label="Close battle view"
          className="w-8 h-8 rounded-full bg-[#1F352E] border border-[#C5A25C]/70 flex items-center justify-center text-[#E5F2EA] hover:bg-[#2D4D43] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Overview / Details + Land/Naval Battle Switch (matching Image 1!) */}
      <div className="flex items-center bg-[#162123] border-b border-[#C5A25C]/45 shrink-0 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            soundFX.playTab();
            setActiveTab('overview');
          }}
          className={`flex-1 min-h-[38px] py-2 border-b-2 transition-colors ${
            activeTab === 'overview'
              ? 'border-[#E5C785] text-[#F5DC93] bg-[#223235]'
              : 'border-transparent text-[#B8B09C] hover:text-white'
          }`}
        >
          {language === 'ar' ? 'نظرة عامة' : 'Overview'}
        </button>
        <button
          type="button"
          onClick={() => {
            soundFX.playTab();
            setActiveTab('details');
          }}
          className={`flex-1 min-h-[38px] py-2 border-b-2 transition-colors ${
            activeTab === 'details'
              ? 'border-[#E5C785] text-[#F5DC93] bg-[#223235]'
              : 'border-transparent text-[#B8B09C] hover:text-white'
          }`}
        >
          {language === 'ar' ? 'سجل المعركة' : 'Battle Log'}
        </button>
        <div className="flex items-center gap-0.5 px-1.5 border-s border-[#C5A25C]/25">
          <button
            type="button"
            title={language === 'ar' ? 'قتال بري' : 'Land Battle'}
            onClick={() => {
              soundFX.playTab();
              setBattleMode('land');
            }}
            className={`w-7 h-7 rounded flex items-center justify-center ${
              battleMode === 'land' ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] text-[#FFE69D] border border-[#E5C785]/70' : 'text-[#9FB0B3] hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={language === 'ar' ? 'معركة بحرية' : 'Naval Battle'}
            onClick={() => {
              soundFX.playHarborBell();
              window.setTimeout(() => soundFX.playShipHorn(), 220);
              setBattleMode('naval');
            }}
            className={`w-7 h-7 rounded flex items-center justify-center ${
              battleMode === 'naval' ? 'bg-[#1D425C] text-[#FFE69D] border border-[#E5C785]/70' : 'text-[#9FB0B3] hover:text-white'
            }`}
          >
            <Anchor className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'overview' ? (
          <div className="flex flex-col">
            {/* Battlefield Panorama with Opposing Victorian Generals! */}
            <div
              className="vic-battle-hero relative h-[205px] sm:h-[225px] w-full overflow-hidden border-b border-[#C5A25C]/55 shrink-0"
              style={{ background: skyBg }}
            >
              {/* Distant cannon smoke wisps */}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#191512]/65 to-transparent pointer-events-none" />
              <div className="absolute left-1/4 bottom-8 w-24 h-12 rounded-full bg-white/15 blur-xl pointer-events-none" />
              <div className="absolute right-1/4 bottom-10 w-28 h-12 rounded-full bg-white/15 blur-xl pointer-events-none" />

              {/* Corner Flags */}
              <div className="absolute top-2.5 start-2.5 z-10">
                <HistoricalFlag
                  nationId={battle.attackerId}
                  title={language === 'ar' ? attacker?.nameAr : attacker?.nameEn}
                  className="w-10 h-6 border border-[#E5C785] shadow-md"
                />
              </div>
              <div className="absolute top-2.5 end-2.5 z-10">
                <HistoricalFlag
                  nationId={battle.defenderId}
                  title={language === 'ar' ? defender?.nameAr : defender?.nameEn}
                  className="w-10 h-6 border border-[#E5C785] shadow-md"
                />
              </div>

              {/* Date, Terrain & Realistic Battle Difficulty Badge */}
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none flex flex-col items-center gap-0.5">
                <div className="text-[11px] font-display font-bold text-[#FFF3D1] drop-shadow">
                  {formatGameDate(currentWeek, language, currentDay ?? 0)}
                </div>
                <div className="text-[10px] font-bold text-[#E5D3A8] drop-shadow">
                  {language === 'ar' ? `التضاريس: ${battle.terrainAr}` : `Terrain: ${battle.terrainEn}`}
                </div>
                {isPlayerInvolved && (
                  <span className={`px-2 py-0.5 rounded border text-[9.5px] font-bold shadow ${difficultyMeta.cls}`}>
                    {language === 'ar' ? difficultyMeta.ar : difficultyMeta.en}
                  </span>
                )}
              </div>

              {/* Live Animated Soldiers OR Dreadnought Naval Duel! */}
              {battleMode === 'naval' ? (
                <LiveNavalSkirmishCanvas
                  attackerId={battle.attackerId}
                  defenderId={battle.defenderId}
                  progress={battle.progress}
                  volleyPulse={volleyPulse}
                />
              ) : (
                <LiveSkirmishCanvas
                  attackerId={battle.attackerId}
                  defenderId={battle.defenderId}
                  progress={battle.progress}
                  attackerCurrent={battle.attackerCurrent}
                  defenderCurrent={battle.defenderCurrent}
                  hasArtillery={battle.attackerUnits.artillery > 0 || battle.defenderUnits.artillery > 0}
                  volleyPulse={volleyPulse}
                  terrainKind={battle.terrainKind}
                />
              )}

              {/* Naval Flagship Morale Strip (matching Image 1: green bars & HP!) */}
              {battleMode === 'naval' && (
                <div className="absolute inset-x-2 bottom-2 z-20 grid grid-cols-2 gap-3 pointer-events-none">
                  <div className="bg-[#0F1B24]/85 border border-[#C5A25C]/55 rounded px-2 py-1 text-[10px]">
                    <div className="flex justify-between text-[#9FC8F0] font-mono-nums font-bold">
                      <span>{battle.attackerMorale}%</span>
                      <span>{(battle.attackerCurrent * 240).toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 bg-[#0A1116] rounded-full overflow-hidden mt-0.5">
                      <div className="h-full bg-emerald-400" style={{ width: `${battle.attackerMorale}%` }} />
                    </div>
                  </div>
                  <div className="bg-[#0F1B24]/85 border border-[#C5A25C]/55 rounded px-2 py-1 text-[10px]">
                    <div className="flex justify-between text-[#F2A39E] font-mono-nums font-bold">
                      <span>{(battle.defenderCurrent * 260).toLocaleString()}</span>
                      <span>{battle.defenderMorale}%</span>
                    </div>
                    <div className="h-1.5 bg-[#0A1116] rounded-full overflow-hidden mt-0.5">
                      <div className="h-full bg-emerald-400" style={{ width: `${battle.defenderMorale}%` }} />
                    </div>
                  </div>
                </div>
              )}

              {/* Two Opposing Generals/Admirals Facing Each Other */}
              <div className="absolute inset-x-0 bottom-0 top-10 flex items-end justify-between px-0 pointer-events-none opacity-95">
                <div className="h-[82%] -ms-3">
                  <VictorianGeneralPortrait nationId={battle.attackerId} side="left" />
                </div>
                <div className="h-[82%] -me-3">
                  <VictorianGeneralPortrait nationId={battle.defenderId} side="right" />
                </div>
              </div>
            </div>

            {/* Naval Battle Condition Banner (matching Image 1!) */}
            {battleMode === 'naval' && (
              <div className="bg-[#182732] border-b border-[#C5A25C]/45 px-3 py-1 flex items-center justify-between text-[10.5px]">
                <span className="text-[#9FD0EB] font-bold">
                  ⚓ {language === 'ar' ? 'حالة البحر: مياه هادئة' : 'Naval Battle Condition: Calm Waters'}
                </span>
                <span className="text-[#DFC37E] font-mono-nums">
                  {language === 'ar' ? 'الأسطول ضد الأسطول' : 'Fleet Engagement'}
                </span>
              </div>
            )}

            {/* Iconic Tug-of-War Progress Bar with Crossed-Swords Brass Medallion */}
            <div className="relative h-6 w-full bg-[#131A1B] border-b border-[#C5A25C]/60 flex overflow-hidden shrink-0">
              <div
                className="h-full bg-gradient-to-r from-[#1D3E6B] via-[#2F609E] to-[#3B77BD] transition-all duration-300"
                style={{ width: `${attBarPct}%` }}
              />
              <div className="flex-1 h-full bg-gradient-to-r from-[#A6352E] via-[#8F2822] to-[#6B1915]" />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full vic-medallion-active flex items-center justify-center text-[#FFE69D] shadow-lg transition-all duration-300"
                style={{ left: `${attBarPct}%` }}
              >
                <Swords className="w-4 h-4" />
              </div>
            </div>

            {/* Side-by-Side Combat Comparison Table */}
            <div className="p-3.5 space-y-3 bg-[#172224]">
              {/* Offense vs Defense + Buff Pips */}
              <div className="grid grid-cols-2 gap-3 pb-2.5 border-b border-[#C5A25C]/25">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-display font-bold text-[#9FC8F0]">
                    {language === 'ar' ? 'هجوم' : 'Offense'}{' '}
                    <span className="font-mono-nums text-white">{battle.attackerOffense}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className={`w-2.5 h-2.5 rounded-sm border ${
                          i < battle.attackerPips
                            ? 'bg-[#3B77BD] border-[#9FC8F0]'
                            : 'bg-[#121A1B] border-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-s border-[#C5A25C]/20 ps-3">
                  <div className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className={`w-2.5 h-2.5 rounded-sm border ${
                          i < battle.defenderPips
                            ? 'bg-[#B83B33] border-[#F2A39E]'
                            : 'bg-[#121A1B] border-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-xs sm:text-sm font-display font-bold text-[#F2A39E]">
                    <span className="font-mono-nums text-white">{battle.defenderDefense}</span>{' '}
                    {language === 'ar' ? 'دفاع' : 'Defense'}
                  </div>
                </div>
              </div>

              {/* Stance & General Names */}
              <div className="grid grid-cols-2 gap-3 text-center text-xs pb-2 border-b border-[#C5A25C]/20">
                <div>
                  <div className="font-bold text-[#DFC37E]">{language === 'ar' ? 'متقدّم' : 'Advancing'}</div>
                  <div className="font-display text-sm font-bold text-[#F5EBD4] mt-0.5 whitespace-normal break-normal">
                    {language === 'ar' ? battle.attackerGeneralAr : battle.attackerGeneralEn}
                  </div>
                </div>
                <div className="border-s border-[#C5A25C]/20 ps-3">
                  <div className="font-bold text-[#DFC37E]">{language === 'ar' ? 'مدافع' : 'Defending'}</div>
                  <div className="font-display text-sm font-bold text-[#F5EBD4] mt-0.5 whitespace-normal break-normal">
                    {language === 'ar' ? battle.defenderGeneralAr : battle.defenderGeneralEn}
                  </div>
                </div>
              </div>

              {/* Battalions & Casualties Rows */}
              <div className="grid grid-cols-2 gap-3 text-xs divide-x divide-transparent">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#CFC6B2]">{language === 'ar' ? 'الحالي' : 'Current'}</span>
                    <span className="font-mono-nums font-bold text-sm text-[#F5EBD4]">{battle.attackerCurrent}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9E9683]">{language === 'ar' ? 'بداية المعركة' : 'Start of Battle'}</span>
                    <span className="font-mono-nums text-[#CFC6B2]">{battle.attackerStart}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-white/5">
                    <span className="text-red-300 flex items-center gap-1">
                      <Skull className="w-3 h-3" /> {language === 'ar' ? 'القتلى' : 'Dead'}
                    </span>
                    <span className="font-mono-nums font-bold text-red-300">{formatNumber(battle.attackerDead)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-amber-200">{language === 'ar' ? 'الجرحى' : 'Wounded'}</span>
                    <span className="font-mono-nums text-amber-200">{formatNumber(battle.attackerWounded)}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border-s border-[#C5A25C]/20 ps-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[#CFC6B2]">{language === 'ar' ? 'الحالي' : 'Current'}</span>
                    <span className="font-mono-nums font-bold text-sm text-[#F5EBD4]">{battle.defenderCurrent}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9E9683]">{language === 'ar' ? 'بداية المعركة' : 'Start of Battle'}</span>
                    <span className="font-mono-nums text-[#CFC6B2]">{battle.defenderStart}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-white/5">
                    <span className="text-red-300 flex items-center gap-1">
                      <Skull className="w-3 h-3" /> {language === 'ar' ? 'القتلى' : 'Dead'}
                    </span>
                    <span className="font-mono-nums font-bold text-red-300">{formatNumber(battle.defenderDead)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-amber-200">{language === 'ar' ? 'الجرحى' : 'Wounded'}</span>
                    <span className="font-mono-nums text-amber-200">{formatNumber(battle.defenderWounded)}</span>
                  </div>
                </div>
              </div>

              {/* Under Command / Ship Class Breakdown (matching Image 1!) */}
              <div className="pt-2 border-t border-[#C5A25C]/25">
                <div className="text-[11px] font-display font-bold text-center text-[#DFC37E] mb-2">
                  {battleMode === 'naval'
                    ? language === 'ar' ? 'السفن الحربية تحت القيادة' : 'Fleets & Ship Classes'
                    : language === 'ar' ? 'القوات تحت القيادة' : 'Under Command'}
                </div>
                {battleMode === 'naval' ? (
                  <div className="grid grid-cols-2 gap-2.5 text-[10.5px]">
                    <div className="vic-card p-2 rounded space-y-1">
                      <div className="flex justify-between font-bold text-[#9FC8F0]">
                        <span>{language === 'ar' ? 'فرقاطة حديدية' : 'Iron Frigate'}</span>
                        <span className="font-mono-nums">{Math.max(1, Math.round(battle.attackerCurrent * 0.45))}</span>
                      </div>
                      <div className="flex justify-between text-[#CFC6B2]">
                        <span>{language === 'ar' ? 'مدمرة بخارية' : 'Dreadnought'}</span>
                        <span className="font-mono-nums">{Math.max(1, Math.round(battle.attackerCurrent * 0.2))}</span>
                      </div>
                      <div className="flex justify-between text-[#CFC6B2]">
                        <span>{language === 'ar' ? 'ضرر الهيكل / الدرع' : 'Hull / Armor'}</span>
                        <span className="font-mono-nums text-[#E5C785]">{battle.attackerOffense * 6} / {battle.attackerOffense * 5}</span>
                      </div>
                    </div>
                    <div className="vic-card p-2 rounded space-y-1">
                      <div className="flex justify-between font-bold text-[#F2A39E]">
                        <span>{language === 'ar' ? 'فرقاطة حديدية' : 'Iron Frigate'}</span>
                        <span className="font-mono-nums">{Math.max(1, Math.round(battle.defenderCurrent * 0.45))}</span>
                      </div>
                      <div className="flex justify-between text-[#CFC6B2]">
                        <span>{language === 'ar' ? 'مدمرة بخارية' : 'Dreadnought'}</span>
                        <span className="font-mono-nums">{Math.max(1, Math.round(battle.defenderCurrent * 0.2))}</span>
                      </div>
                      <div className="flex justify-between text-[#CFC6B2]">
                        <span>{language === 'ar' ? 'ضرر الهيكل / الدرع' : 'Hull / Armor'}</span>
                        <span className="font-mono-nums text-[#E5C785]">{battle.defenderDefense * 6} / {battle.defenderDefense * 7}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <div className="vic-card p-2 rounded flex items-center justify-around font-mono-nums text-[#F5EBD4]">
                      <span title="Infantry">🪖 {battle.attackerUnits.infantry}</span>
                      <span title="Artillery">💣 {battle.attackerUnits.artillery}</span>
                      <span title="Cavalry">🐎 {battle.attackerUnits.cavalry}</span>
                    </div>
                    <div className="vic-card p-2 rounded flex items-center justify-around font-mono-nums text-[#F5EBD4]">
                      <span title="Infantry">🪖 {battle.defenderUnits.infantry}</span>
                      <span title="Artillery">💣 {battle.defenderUnits.artillery}</span>
                      <span title="Cavalry">🐎 {battle.defenderUnits.cavalry}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Front Command Actions */}
              {isPlayerInvolved && (
                <div className="pt-2 border-t border-[#C5A25C]/25 space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'advance', ar: 'تقدّم وهجوم', en: 'Advance', icon: Swords },
                        { id: 'defend', ar: 'دفاع وتحصين', en: 'Defend', icon: Shield },
                        { id: 'stand_fast', ar: 'ثبات', en: 'Stand Fast', icon: Crosshair },
                      ] as const
                    ).map(({ id, ar, en, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSetOrder(play.id, id)}
                        className={`min-h-[36px] px-2 py-1.5 rounded text-[11px] font-bold border flex items-center justify-center gap-1 transition-colors ${
                          currentOrder === id
                            ? 'bg-gradient-to-b from-[#314B66] to-[#1D2F42] border-[#E5C785] text-[#FFE69D]'
                            : 'vic-card text-[#CFC6B2] hover:text-white border-[#C5A25C]/25'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="whitespace-normal break-normal">{language === 'ar' ? ar : en}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setVolleyPulse((p) => p + 1);
                        onTriggerVolley(play.id);
                      }}
                      className="min-h-[40px] px-3 py-2 rounded font-display font-bold text-xs bg-gradient-to-b from-[#9E2A25] to-[#631714] border border-[#E5C785]/70 text-[#FFF2CC] hover:brightness-110 flex items-center justify-center gap-1.5"
                    >
                      <Flame className="w-4 h-4" />
                      <span>{language === 'ar' ? 'إطلاق جولة قتال!' : 'Fire Volley!'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={playerTreasury < 18000}
                      onClick={() => {
                        if (playerTreasury < 18000) {
                          soundFX.playError();
                          return;
                        }
                        onReinforce(play.id);
                      }}
                      className="vic-btn-gold min-h-[40px] px-3 py-2 rounded font-display font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-4 h-4" />
                      <span>{language === 'ar' ? 'تعزيزات (£18K)' : 'Reinforce (£18K)'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* DETAILS TAB: Morale, Conditions, Combat Modifiers & Live Dispatch Log */
          <div className="p-4 space-y-4 bg-[#172224] text-xs">
            {/* Morale Comparison */}
            <div className="vic-card p-3 rounded space-y-2.5">
              <div className="font-display font-bold text-[#E5C785]">
                {language === 'ar' ? 'معنويات الجيشين' : 'Army Morale'}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#9FC8F0] font-bold">
                    {language === 'ar' ? attacker?.nameAr.split('(')[0].trim() : attacker?.nameEn}
                  </span>
                  <span className="font-mono-nums font-bold">{battle.attackerMorale}%</span>
                </div>
                <div className="w-full h-2 bg-[#111819] rounded-full overflow-hidden">
                  <div className="h-full bg-[#3B77BD]" style={{ width: `${battle.attackerMorale}%` }} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#F2A39E] font-bold">
                    {language === 'ar' ? defender?.nameAr.split('(')[0].trim() : defender?.nameEn}
                  </span>
                  <span className="font-mono-nums font-bold">{battle.defenderMorale}%</span>
                </div>
                <div className="w-full h-2 bg-[#111819] rounded-full overflow-hidden">
                  <div className="h-full bg-[#B83B33]" style={{ width: `${battle.defenderMorale}%` }} />
                </div>
              </div>
            </div>

            {/* Active Terrain & Tactical Modifiers */}
            <div className="vic-card p-3 rounded space-y-2">
              <div className="font-display font-bold text-[#E5C785]">
                {language === 'ar' ? 'شروط المعركة والمؤثرات' : 'Battle Conditions & Modifiers'}
              </div>
              <ul className="space-y-1.5 text-[#DED6C4]">
                {(language === 'ar' ? battle.modifiersAr : battle.modifiersEn).map((m, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E5C785] shrink-0" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* War Support & Battles Won */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="vic-card p-3 rounded">
                <div className="text-[#B8B09C] text-[10.5px]">
                  {language === 'ar' ? 'دعم الحرب (المهاجم)' : 'Attacker War Support'}
                </div>
                <div className="text-lg font-mono-nums font-bold text-[#9FC8F0] mt-0.5">
                  {Math.round(play.initiatorWarSupport)}
                </div>
                <div className="text-[10px] text-[#DFC37E] mt-1">
                  {language === 'ar'
                    ? `انتصارات: ${play.battlesWonInitiator || 0}`
                    : `Won: ${play.battlesWonInitiator || 0}`}
                </div>
              </div>
              <div className="vic-card p-3 rounded">
                <div className="text-[#B8B09C] text-[10.5px]">
                  {language === 'ar' ? 'دعم الحرب (المدافع)' : 'Defender War Support'}
                </div>
                <div className="text-lg font-mono-nums font-bold text-[#F2A39E] mt-0.5">
                  {Math.round(play.targetWarSupport)}
                </div>
                <div className="text-[10px] text-[#DFC37E] mt-1">
                  {language === 'ar'
                    ? `انتصارات: ${play.battlesWonTarget || 0}`
                    : `Won: ${play.battlesWonTarget || 0}`}
                </div>
              </div>
            </div>

            {/* Live Battlefield Chronicle */}
            <div className="vic-card p-3 rounded space-y-2">
              <div className="font-display font-bold text-[#E5C785]">
                {language === 'ar' ? 'برقيات الميدان' : 'Battlefield Dispatches'}
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {battle.log.map((entry) => (
                  <div
                    key={entry.id}
                    className={`p-2 rounded border text-[11px] leading-snug ${
                      entry.tone === 'attacker'
                        ? 'bg-[#172838] border-[#3B77BD]/40 text-[#D7E8F8]'
                        : entry.tone === 'defender'
                        ? 'bg-[#331B1B] border-[#B83B33]/40 text-[#F8DCD9]'
                        : 'bg-[#131C1E] border-white/10 text-[#DED6C4]'
                    }`}
                  >
                    <div className="text-[9.5px] font-mono-nums text-[#DFC37E] mb-0.5">
                      {formatGameDate(entry.week, language)}
                    </div>
                    {language === 'ar' ? entry.textAr : entry.textEn}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
