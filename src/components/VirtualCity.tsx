import React, { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  DoorOpen,
  Flame,
  Heart,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { CITY_VENUES, CityVenue } from '../constants/gameData';
import { AppPage, CityPlayer, UserPublic } from '../types';

interface VirtualCityProps {
  profile: UserPublic;
  cityPlayers: CityPlayer[];
  onMove: (x: number, y: number, venue: string, sitting: boolean) => void;
  onEmote: (emote?: string, bubbleText?: string) => void;
  onNavigate: (page: AppPage) => void;
  onBackHome: () => void;
}

const WORLD_W = 2400;
const WORLD_H = 1600;

interface TreeSpot {
  x: number;
  y: number;
  r: number;
  kind: 'emerald' | 'blossom' | 'palm' | 'cypress';
}

interface CampfireSpot {
  x: number;
  y: number;
  scale: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

// Deterministic lush gardens, tree groves, and bonfires across the city
const GRASS_PATCHES = [
  { x: 180, y: 240, w: 620, h: 430, r: 90 },
  { x: 520, y: 980, w: 540, h: 410, r: 95 },
  { x: 920, y: 580, w: 560, h: 420, r: 100 },
  { x: 1420, y: 160, w: 780, h: 520, r: 90 },
  { x: 1520, y: 660, w: 790, h: 720, r: 95 },
  { x: 120, y: 680, w: 520, h: 380, r: 80 },
];

const TREES: TreeSpot[] = [
  // Park & Blossom Grove
  { x: 240, y: 310, r: 34, kind: 'blossom' },
  { x: 310, y: 270, r: 30, kind: 'emerald' },
  { x: 690, y: 390, r: 36, kind: 'blossom' },
  { x: 700, y: 530, r: 28, kind: 'cypress' },
  { x: 250, y: 550, r: 32, kind: 'emerald' },
  { x: 480, y: 630, r: 30, kind: 'blossom' },
  // Main Plaza & Boulevards
  { x: 980, y: 660, r: 32, kind: 'emerald' },
  { x: 1420, y: 660, r: 32, kind: 'emerald' },
  { x: 980, y: 940, r: 34, kind: 'blossom' },
  { x: 1420, y: 940, r: 34, kind: 'blossom' },
  { x: 860, y: 710, r: 26, kind: 'cypress' },
  { x: 1540, y: 710, r: 26, kind: 'cypress' },
  { x: 860, y: 890, r: 26, kind: 'cypress' },
  { x: 1540, y: 890, r: 26, kind: 'cypress' },
  // Flower Garden (باغ گل)
  { x: 560, y: 1060, r: 36, kind: 'emerald' },
  { x: 580, y: 1290, r: 32, kind: 'blossom' },
  { x: 990, y: 1120, r: 34, kind: 'blossom' },
  { x: 1000, y: 1320, r: 30, kind: 'emerald' },
  { x: 780, y: 1350, r: 34, kind: 'emerald' },
  // Restaurant & Mall greenery
  { x: 1390, y: 310, r: 28, kind: 'cypress' },
  { x: 1780, y: 290, r: 34, kind: 'emerald' },
  { x: 2210, y: 420, r: 36, kind: 'blossom' },
  { x: 1800, y: 630, r: 30, kind: 'emerald' },
  // Homes & Arcade greenery
  { x: 1870, y: 820, r: 32, kind: 'blossom' },
  { x: 2280, y: 790, r: 34, kind: 'emerald' },
  { x: 2260, y: 1010, r: 36, kind: 'emerald' },
  { x: 1560, y: 1140, r: 30, kind: 'cypress' },
  { x: 1990, y: 1340, r: 34, kind: 'emerald' },
  // Beach Palms
  { x: 1020, y: 1270, r: 34, kind: 'palm' },
  { x: 1510, y: 1260, r: 36, kind: 'palm' },
  { x: 1000, y: 1410, r: 32, kind: 'palm' },
  { x: 1540, y: 1410, r: 34, kind: 'palm' },
];

const CAMPFIRES: CampfireSpot[] = [
  { x: 1110, y: 740, scale: 1.05 }, // Plaza left brazier
  { x: 1290, y: 740, scale: 1.05 }, // Plaza right brazier
  { x: 1110, y: 880, scale: 1.0 },
  { x: 1290, y: 880, scale: 1.0 },
  { x: 500, y: 550, scale: 1.15 },  // Romantic Park cozy campfire
  { x: 800, y: 1265, scale: 1.1 },  // Flower Garden fire pit
  { x: 1265, y: 1335, scale: 1.35 }, // Beach Moonlight grand bonfire
  { x: 1590, y: 425, scale: 0.95 }, // Amethyst Restaurant fire lantern
  { x: 860, y: 435, scale: 0.95 },  // Star Cafe warm fire pit
  { x: 2080, y: 945, scale: 1.1 },  // User Homes garden hearth
];

const TORCHES = [
  { x: 1020, y: 740 },
  { x: 1380, y: 740 },
  { x: 1020, y: 865 },
  { x: 1380, y: 865 },
  { x: 740, y: 740 },
  { x: 740, y: 865 },
  { x: 1660, y: 740 },
  { x: 1660, y: 865 },
  { x: 1135, y: 540 },
  { x: 1265, y: 540 },
  { x: 1135, y: 1060 },
  { x: 1265, y: 1060 },
];

const FIREFLIES = Array.from({ length: 48 }, (_, i) => ({
  baseX: ((i * 397) % (WORLD_W - 200)) + 100,
  baseY: ((i * 613) % (WORLD_H - 200)) + 100,
  speed: 0.6 + (i % 5) * 0.25,
  phase: i * 1.3,
  gold: i % 3 === 0,
}));

const FLOWERS = Array.from({ length: 90 }, (_, i) => ({
  x: ((i * 251 + 130) % (WORLD_W - 220)) + 110,
  y: ((i * 419 + 190) % (WORLD_H - 280)) + 120,
  color: ['#f472b6', '#fb7185', '#fbbf24', '#c084fc', '#34d399'][i % 5],
  size: 4 + (i % 3) * 1.5,
}));

export const VirtualCity: React.FC<VirtualCityProps> = ({
  profile,
  cityPlayers,
  onMove,
  onEmote,
  onNavigate,
  onBackHome,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef({ x: 1200, y: 820, targetX: 1200, targetY: 820, sitting: false });
  const keysRef = useRef<Record<string, boolean>>({});
  const lastEmitRef = useRef(0);
  const playersRef = useRef<CityPlayer[]>(cityPlayers);
  const fireworksRef = useRef<FireworkParticle[]>([]);
  const lastAutoFireworkRef = useRef(0);

  const [currentVenue, setCurrentVenue] = useState<CityVenue>(CITY_VENUES[0]);
  const [sitting, setSitting] = useState(false);
  const [bubbleInput, setBubbleInput] = useState('');
  const [venueNotice, setVenueNotice] = useState('');

  useEffect(() => {
    playersRef.current = cityPlayers;
  }, [cityPlayers]);

  const spawnFireworkBurst = (cx: number, cy: number) => {
    const palette = ['#f472b6', '#fbbf24', '#34d399', '#38bdf8', '#fb923c', '#e879f9'];
    const color = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.2;
      const spd = 1.6 + Math.random() * 3.2;
      fireworksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 45 + Math.random() * 25,
        color,
      });
    }
  };

  // Initial join position
  useEffect(() => {
    onMove(1200, 820, 'میدان اصلی', false);
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Main render & movement loop
  useEffect(() => {
    let rafId = 0;

    const findVenue = (x: number, y: number): CityVenue | undefined => {
      return CITY_VENUES.find(
        (v) => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h
      );
    };

    const drawFlame = (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, t: number, seed: number) => {
      const flicker = Math.sin(t * 0.011 + seed) * 2.5 + Math.cos(t * 0.017 + seed * 2) * 1.5;
      const sway = Math.sin(t * 0.008 + seed) * 3.2;

      // Warm radial glow on ground
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 72 * scale);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
      glow.addColorStop(0.5, 'rgba(249, 115, 22, 0.18)');
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 72 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Stone fire pit ring
      ctx.fillStyle = '#475569';
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 16 * scale, y + 6 * scale + Math.sin(a) * 8 * scale, 4.5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crossed logs
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4.5 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 13 * scale, y + 8 * scale);
      ctx.lineTo(x + 13 * scale, y + 2 * scale);
      ctx.moveTo(x + 13 * scale, y + 8 * scale);
      ctx.lineTo(x - 13 * scale, y + 2 * scale);
      ctx.stroke();

      // Outer crimson-orange flame
      ctx.fillStyle = 'rgba(249, 115, 22, 0.92)';
      ctx.beginPath();
      ctx.moveTo(x - 13 * scale, y + 3 * scale);
      ctx.quadraticCurveTo(x - 16 * scale, y - 14 * scale, x + sway * scale, y - (32 + flicker) * scale);
      ctx.quadraticCurveTo(x + 16 * scale, y - 14 * scale, x + 13 * scale, y + 3 * scale);
      ctx.closePath();
      ctx.fill();

      // Middle golden-amber flame
      ctx.fillStyle = 'rgba(250, 204, 21, 0.95)';
      ctx.beginPath();
      ctx.moveTo(x - 8 * scale, y + 2 * scale);
      ctx.quadraticCurveTo(x - 9 * scale, y - 10 * scale, x + sway * 0.6 * scale, y - (22 + flicker * 0.7) * scale);
      ctx.quadraticCurveTo(x + 9 * scale, y - 10 * scale, x + 8 * scale, y + 2 * scale);
      ctx.closePath();
      ctx.fill();

      // White-hot inner core
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(x, y - 3 * scale, 4 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rising glowing embers
      for (let e = 0; e < 4; e++) {
        const prog = ((t * 0.04 + seed * 17 + e * 25) % 100) / 100;
        const ex = x + Math.sin(prog * 8 + e + seed) * 12 * scale;
        const ey = y - 12 * scale - prog * 48 * scale;
        ctx.fillStyle = `rgba(253, 186, 116, ${1 - prog})`;
        ctx.beginPath();
        ctx.arc(ex, ey, (2.4 - prog * 1.4) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawTorch = (ctx: CanvasRenderingContext2D, x: number, y: number, t: number, seed: number) => {
      // Glow
      const g = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, 36);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - 18, 36, 0, Math.PI * 2);
      ctx.fill();

      // Pole
      ctx.fillStyle = '#581c87';
      ctx.fillRect(x - 3, y - 16, 6, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 5, y - 18, 10, 4);

      // Flame tip
      const f = Math.sin(t * 0.015 + seed) * 2;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 18);
      ctx.quadraticCurveTo(x, y - 34 + f, x + 5, y - 18);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(x, y - 22, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawTree = (ctx: CanvasRenderingContext2D, tr: TreeSpot, t: number) => {
      const sway = Math.sin(t * 0.0018 + tr.x * 0.02) * 2.5;
      // Ground shadow
      ctx.fillStyle = 'rgba(2, 24, 16, 0.45)';
      ctx.beginPath();
      ctx.ellipse(tr.x + 4, tr.y + tr.r * 0.55, tr.r * 0.9, tr.r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(tr.x - 4, tr.y - 4, 8, tr.r * 0.65);

      if (tr.kind === 'palm') {
        // Curved trunk highlight
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y + 18);
        ctx.quadraticCurveTo(tr.x - 6, tr.y, tr.x + sway, tr.y - 24);
        ctx.stroke();

        // Lush tropical fronds
        const topX = tr.x + sway;
        const topY = tr.y - 24;
        for (let a = 0; a < 6; a++) {
          const ang = (Math.PI * 2 * a) / 6 + 0.25;
          ctx.strokeStyle = a % 2 === 0 ? '#10b981' : '#34d399';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(topX, topY);
          ctx.quadraticCurveTo(
            topX + Math.cos(ang) * tr.r * 0.7,
            topY + Math.sin(ang) * tr.r * 0.4 - 10,
            topX + Math.cos(ang) * tr.r * 1.15,
            topY + Math.sin(ang) * tr.r * 0.8 + 6
          );
          ctx.stroke();
        }
        return;
      }

      if (tr.kind === 'cypress') {
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.r * 0.65, tr.y + 4);
        ctx.lineTo(tr.x + sway * 0.7, tr.y - tr.r * 1.65);
        ctx.lineTo(tr.x + tr.r * 0.65, tr.y + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.r * 0.4, tr.y - 4);
        ctx.lineTo(tr.x + sway * 0.7, tr.y - tr.r * 1.45);
        ctx.lineTo(tr.x + tr.r * 0.35, tr.y - 4);
        ctx.closePath();
        ctx.fill();
        return;
      }

      const outerColor = tr.kind === 'blossom' ? '#db2777' : '#047857';
      const midColor = tr.kind === 'blossom' ? '#f472b6' : '#10b981';
      const topColor = tr.kind === 'blossom' ? '#fbcfe8' : '#6ee7b7';

      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.arc(tr.x + sway, tr.y - 12, tr.r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = midColor;
      ctx.beginPath();
      ctx.arc(tr.x - tr.r * 0.25 + sway, tr.y - 18, tr.r * 0.66, 0, Math.PI * 2);
      ctx.arc(tr.x + tr.r * 0.28 + sway, tr.y - 15, tr.r * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.arc(tr.x - tr.r * 0.1 + sway, tr.y - 24, tr.r * 0.36, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = () => {
      const p = posRef.current;
      const speed = 4.6;
      let moved = false;
      let dx = 0;
      let dy = 0;

      if (keysRef.current['arrowup'] || keysRef.current['w']) dy -= 1;
      if (keysRef.current['arrowdown'] || keysRef.current['s']) dy += 1;
      if (keysRef.current['arrowleft'] || keysRef.current['a']) dx -= 1;
      if (keysRef.current['arrowright'] || keysRef.current['d']) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        p.x = Math.max(50, Math.min(WORLD_W - 50, p.x + (dx / len) * speed));
        p.y = Math.max(50, Math.min(WORLD_H - 50, p.y + (dy / len) * speed));
        p.targetX = p.x;
        p.targetY = p.y;
        p.sitting = false;
        setSitting(false);
        moved = true;
      } else {
        const dist = Math.hypot(p.targetX - p.x, p.targetY - p.y);
        if (dist > 4) {
          p.x += ((p.targetX - p.x) / dist) * speed;
          p.y += ((p.targetY - p.y) / dist) * speed;
          p.sitting = false;
          setSitting(false);
          moved = true;
        }
      }

      const venue = findVenue(p.x, p.y);
      if (venue && venue.id !== currentVenue.id) {
        setCurrentVenue(venue);
      }

      const now = Date.now();
      if (moved && now - lastEmitRef.current > 90) {
        lastEmitRef.current = now;
        onMove(Math.round(p.x), Math.round(p.y), venue?.name || 'خیابان‌های شهر', p.sitting);
      }

      // Gentle ambient fireworks over the plaza & parks
      if (now - lastAutoFireworkRef.current > 4200) {
        lastAutoFireworkRef.current = now;
        spawnFireworkBurst(
          p.x + (Math.random() - 0.5) * 480,
          p.y - 120 + (Math.random() - 0.5) * 200
        );
      }

      // Draw Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;
          const camX = Math.max(0, Math.min(WORLD_W - cw, p.x - cw / 2));
          const camY = Math.max(0, Math.min(WORLD_H - ch, p.y - ch / 2));

          // Rich night emerald & deep twilight city ground
          const grad = ctx.createLinearGradient(0, 0, cw, ch);
          grad.addColorStop(0, '#071c1b');
          grad.addColorStop(0.5, '#120a2c');
          grad.addColorStop(1, '#081b1e');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, cw, ch);

          ctx.save();
          ctx.translate(-camX, -camY);

          // Lush Emerald & Teal Park Grasslands
          for (const gp of GRASS_PATCHES) {
            const gGrad = ctx.createRadialGradient(
              gp.x + gp.w / 2,
              gp.y + gp.h / 2,
              30,
              gp.x + gp.w / 2,
              gp.y + gp.h / 2,
              Math.max(gp.w, gp.h) * 0.72
            );
            gGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
            gGrad.addColorStop(0.65, 'rgba(5, 150, 105, 0.22)');
            gGrad.addColorStop(1, 'rgba(6, 78, 59, 0.06)');
            ctx.fillStyle = gGrad;
            ctx.beginPath();
            ctx.roundRect(gp.x, gp.y, gp.w, gp.h, gp.r);
            ctx.fill();

            ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Moonlit Beach Sand & Sparkling Ocean at bottom
          ctx.fillStyle = 'rgba(253, 230, 138, 0.16)';
          ctx.beginPath();
          ctx.roundRect(950, 1220, 640, 220, 48);
          ctx.fill();

          const seaGrad = ctx.createLinearGradient(0, 1380, 0, 1600);
          seaGrad.addColorStop(0, 'rgba(14, 165, 233, 0.45)');
          seaGrad.addColorStop(1, 'rgba(12, 74, 110, 0.85)');
          ctx.fillStyle = seaGrad;
          ctx.fillRect(920, 1390, 700, 210);

          // Animated Moonlight Water Ripples
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.lineWidth = 2;
          for (let w = 0; w < 6; w++) {
            const wy = 1420 + w * 28;
            const shift = Math.sin(now * 0.002 + w) * 18;
            ctx.beginPath();
            ctx.moveTo(960 + shift, wy);
            ctx.quadraticCurveTo(1270, wy + Math.cos(now * 0.003 + w) * 8, 1580 + shift, wy);
            ctx.stroke();
          }

          // Illuminated Stone Boulevards with Gold & Pink Trim
          ctx.fillStyle = 'rgba(30, 16, 56, 0.85)';
          ctx.fillRect(0, 755, WORLD_W, 96);
          ctx.fillRect(1148, 0, 104, WORLD_H);

          ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(0, 755, WORLD_W, 96);
          ctx.strokeRect(1148, 0, 104, WORLD_H);

          // Glowing dashed center lane
          ctx.setLineDash([22, 18]);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.beginPath();
          ctx.moveTo(0, 803);
          ctx.lineTo(WORLD_W, 803);
          ctx.moveTo(1200, 0);
          ctx.lineTo(1200, WORLD_H);
          ctx.stroke();
          ctx.setLineDash([]);

          // Scattered Vibrant Flowerbeds
          for (const fl of FLOWERS) {
            ctx.fillStyle = '#065f46';
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, fl.size + 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = fl.color;
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, fl.size, 0, Math.PI * 2);
            ctx.fill();
          }

          // Draw 11 Styled Luxury City Venues
          for (const v of CITY_VENUES) {
            ctx.save();
            // Soft outer aura
            ctx.shadowColor = v.color;
            ctx.shadowBlur = 18;
            ctx.fillStyle = 'rgba(18, 9, 38, 0.82)';
            ctx.strokeStyle = v.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(v.x, v.y, v.w, v.h, 24);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.stroke();

            // Lush rooftop green trim / lit windows header
            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            ctx.beginPath();
            ctx.roundRect(v.x + 8, v.y + 8, v.w - 16, 62, 16);
            ctx.fill();

            // Decorative lit facade dots
            for (let wx = v.x + 24; wx < v.x + v.w - 24; wx += 26) {
              ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
              ctx.fillRect(wx, v.y + v.h - 16, 10, 6);
            }

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 18px Vazirmatn, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(v.name, v.x + v.w / 2, v.y + 36);

            ctx.fillStyle = 'rgba(244, 208, 255, 0.85)';
            ctx.font = '12px Vazirmatn, sans-serif';
            ctx.fillText(v.subtitle, v.x + v.w / 2, v.y + 58);
            ctx.restore();
          }

          // Romantic Glowing Fountain & Neon Heart Arch in میدان اصلی
          const pulse = 0.85 + Math.sin(now / 420) * 0.16;
          ctx.beginPath();
          ctx.arc(1200, 800, 66 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(1200, 800, 38, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(236, 72, 153, 0.55)';
          ctx.fill();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Fountain center sparkling spray
          for (let d = 0; d < 8; d++) {
            const ang = (Math.PI * 2 * d) / 8 + now * 0.002;
            const r = 16 + Math.abs(Math.sin(now * 0.006 + d)) * 22;
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(1200 + Math.cos(ang) * r, 800 + Math.sin(ang) * r, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Neon Heart Archway in Romantic Park
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(500, 465, 36, Math.PI, 0);
          ctx.stroke();

          // Lush Trees & Blossom Groves
          for (const tr of TREES) {
            drawTree(ctx, tr, now);
          }

          // Warm Boulevard Fire Torches
          for (let i = 0; i < TORCHES.length; i++) {
            drawTorch(ctx, TORCHES[i].x, TORCHES[i].y, now, i * 7);
          }

          // Cozy Flickering Campfires & Embers
          for (let i = 0; i < CAMPFIRES.length; i++) {
            drawFlame(ctx, CAMPFIRES[i].x, CAMPFIRES[i].y, CAMPFIRES[i].scale, now, i * 11);
          }

          // Drifting Emerald & Golden Fireflies
          for (const ff of FIREFLIES) {
            const fx = ff.baseX + Math.sin(now * 0.0012 * ff.speed + ff.phase) * 35;
            const fy = ff.baseY + Math.cos(now * 0.0014 * ff.speed + ff.phase) * 28;
            const alpha = 0.4 + 0.55 * Math.abs(Math.sin(now * 0.003 + ff.phase));
            ctx.fillStyle = ff.gold
              ? `rgba(251, 191, 36, ${alpha})`
              : `rgba(110, 231, 183, ${alpha})`;
            ctx.beginPath();
            ctx.arc(fx, fy, 3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Update & Draw Fireworks Particles
          const aliveParticles: FireworkParticle[] = [];
          for (const pt of fireworksRef.current) {
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vy += 0.03;
            pt.life += 1;
            if (pt.life < pt.maxLife) {
              const alpha = 1 - pt.life / pt.maxLife;
              ctx.globalAlpha = alpha;
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
              ctx.fill();
              aliveParticles.push(pt);
            }
          }
          ctx.globalAlpha = 1;
          fireworksRef.current = aliveParticles;

          // Target marker if walking
          if (Math.hypot(p.targetX - p.x, p.targetY - p.y) > 8) {
            ctx.beginPath();
            ctx.arc(p.targetX, p.targetY, 11, 0, Math.PI * 2);
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }

          // Avatar Renderer
          const drawAvatar = (
            x: number,
            y: number,
            name: string,
            bodyColor: string,
            isSit: boolean,
            isCrown: boolean,
            emote?: string,
            bubble?: string
          ) => {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(x, y + 22, 18, 7, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fill();

            const yOff = isSit ? 6 : 0;
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.roundRect(x - 13, y - 6 + yOff, 26, isSit ? 20 : 26, 8);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(x, y - 16 + yOff, 13, 0, Math.PI * 2);
            ctx.fillStyle = '#f7cbb2';
            ctx.fill();
            ctx.stroke();

            if (isCrown) {
              ctx.fillStyle = '#fbbf24';
              ctx.font = '15px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('👑', x, y - 32 + yOff);
            }

            ctx.font = 'bold 12px Vazirmatn, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(13, 5, 26, 0.85)';
            const w = Math.max(64, ctx.measureText(name).width + 16);
            ctx.beginPath();
            ctx.roundRect(x - w / 2, y + 28, w, 20, 8);
            ctx.fill();
            ctx.fillStyle = '#f9a8d4';
            ctx.fillText(name, x, y + 42);

            if (bubble) {
              const bw = Math.min(200, Math.max(70, ctx.measureText(bubble).width + 20));
              ctx.fillStyle = 'rgba(255,255,255,0.95)';
              ctx.beginPath();
              ctx.roundRect(x - bw / 2, y - 68 + yOff, bw, 26, 12);
              ctx.fill();
              ctx.fillStyle = '#1e0b36';
              ctx.font = '12px Vazirmatn, sans-serif';
              ctx.fillText(bubble.slice(0, 28), x, y - 51 + yOff);
            } else if (emote) {
              ctx.font = '20px sans-serif';
              ctx.fillText(emote, x, y - 44 + yOff);
            }

            ctx.restore();
          };

          // Render other real online players
          for (const other of playersRef.current) {
            if (other.uid === profile.uid) continue;
            const bTime = other.bubbleAt && Date.now() - other.bubbleAt < 6500 ? other.bubbleText : undefined;
            drawAvatar(
              other.x,
              other.y,
              other.displayName,
              other.characterConfig?.outfitColor || '#a855f7',
              other.sitting,
              other.characterId === 'paria',
              other.emote,
              bTime
            );
          }

          // Render current user smoothly
          const selfRemote = playersRef.current.find((u) => u.uid === profile.uid);
          const selfBubble = selfRemote?.bubbleAt && Date.now() - selfRemote.bubbleAt < 6500 ? selfRemote.bubbleText : undefined;
          drawAvatar(
            p.x,
            p.y,
            profile.displayName,
            profile.characterConfig?.outfitColor || '#ec4899',
            p.sitting,
            profile.characterId === 'paria' || profile.username === 'paria',
            selfRemote?.emote,
            selfBubble
          );

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [profile, currentVenue.id, onMove]);

  // Handle responsive canvas sizing
  useEffect(() => {
    const resize = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = c.parentElement?.clientWidth || window.innerWidth;
      c.height = c.parentElement?.clientHeight || window.innerHeight - 140;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const p = posRef.current;
    const camX = Math.max(0, Math.min(WORLD_W - c.width, p.x - c.width / 2));
    const camY = Math.max(0, Math.min(WORLD_H - c.height, p.y - c.height / 2));
    p.targetX = Math.max(40, Math.min(WORLD_W - 40, cx + camX));
    p.targetY = Math.max(40, Math.min(WORLD_H - 40, cy + camY));
  };

  const stepDirection = (dx: number, dy: number) => {
    const p = posRef.current;
    p.x = Math.max(50, Math.min(WORLD_W - 50, p.x + dx));
    p.y = Math.max(50, Math.min(WORLD_H - 50, p.y + dy));
    p.targetX = p.x;
    p.targetY = p.y;
    p.sitting = false;
    setSitting(false);
    const venue = CITY_VENUES.find((v) => p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h);
    if (venue) setCurrentVenue(venue);
    onMove(Math.round(p.x), Math.round(p.y), venue?.name || 'خیابان‌های شهر', false);
  };

  const jumpToVenue = (v: CityVenue) => {
    const nx = v.x + v.w / 2;
    const ny = v.y + v.h / 2 + 20;
    posRef.current.x = nx;
    posRef.current.y = ny;
    posRef.current.targetX = nx;
    posRef.current.targetY = ny;
    posRef.current.sitting = false;
    setSitting(false);
    setCurrentVenue(v);
    spawnFireworkBurst(nx, ny - 60);
    onMove(Math.round(nx), Math.round(ny), v.name, false);
  };

  const toggleSit = () => {
    const next = !sitting;
    posRef.current.sitting = next;
    setSitting(next);
    onMove(Math.round(posRef.current.x), Math.round(posRef.current.y), currentVenue.name, next);
  };

  const triggerFireworks = () => {
    const p = posRef.current;
    spawnFireworkBurst(p.x - 90, p.y - 90);
    spawnFireworkBurst(p.x + 90, p.y - 110);
    spawnFireworkBurst(p.x, p.y - 140);
    onEmote('🎆');
  };

  const handleEnterVenue = () => {
    if (currentVenue.targetPage) {
      onNavigate(currentVenue.targetPage);
    } else {
      setVenueNotice(`شما وارد «${currentVenue.name}» شدید! کنار آتش‌دان بنشینید یا با دوستان گپ بزنید.`);
      setTimeout(() => setVenueNotice(''), 3500);
    }
  };

  return (
    <div className="min-h-screen bg-[#071618] flex flex-col" dir="rtl">
      {/* Top City HUD */}
      <div className="city-glass px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold min-h-[40px]"
          >
            بازگشت به لابی
          </button>
          <div>
            <div className="text-sm font-extrabold text-emerald-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-pink-400" />
              <span>{currentVenue.name}</span>
            </div>
            <div className="text-[11px] text-purple-200/75 hidden sm:block">{currentVenue.subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-emerald-300 flex items-center gap-1 px-2.5 py-1.5 bg-black/40 rounded-xl border border-emerald-400/30 tabular-nums">
            <Users className="w-3.5 h-3.5" />
            <span>{cityPlayers.length} نفر در شهر</span>
          </span>
          <button
            type="button"
            onClick={handleEnterVenue}
            className="neon-cta-pink px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 min-h-[40px]"
          >
            <DoorOpen className="w-4 h-4" />
            <span>ورود به {currentVenue.name}</span>
          </button>
        </div>
      </div>

      {/* Fast Venue Teleporter Strip */}
      <div className="bg-[#0e1b24]/90 border-b border-emerald-400/25 px-3 py-2 flex items-center gap-2 overflow-x-auto z-20">
        {CITY_VENUES.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => jumpToVenue(v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition min-h-[36px] ${
              currentVenue.id === v.id
                ? 'bg-gradient-to-r from-emerald-500 to-pink-500 text-white shadow'
                : 'bg-white/5 text-purple-100 hover:bg-white/15'
            }`}
          >
            {v.name}
          </button>
        ))}
      </div>

      {/* Interactive Lush & Fire-Lit 2.5D City Canvas */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full block cursor-crosshair touch-none"
        />

        {venueNotice && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 city-glass px-4 py-2.5 rounded-2xl text-xs font-bold text-amber-200 z-30">
            {venueNotice}
          </div>
        )}

        {/* Mobile/Touch D-Pad (Bottom Left) */}
        <div className="absolute bottom-4 left-4 grid grid-cols-3 gap-1.5 w-36 z-20">
          <div />
          <button
            type="button"
            onClick={() => stepDirection(0, -45)}
            aria-label="بالا"
            className="city-glass rounded-xl h-11 flex items-center justify-center active:scale-95"
          >
            <ArrowUp className="w-5 h-5 text-emerald-300" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => stepDirection(-45, 0)}
            aria-label="چپ"
            className="city-glass rounded-xl h-11 flex items-center justify-center active:scale-95"
          >
            <ArrowLeft className="w-5 h-5 text-emerald-300" />
          </button>
          <button
            type="button"
            onClick={toggleSit}
            aria-label="نشستن"
            className={`rounded-xl h-11 flex items-center justify-center active:scale-95 border ${
              sitting ? 'bg-pink-600 border-pink-300' : 'city-glass'
            }`}
          >
            <Armchair className="w-4 h-4 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={() => stepDirection(45, 0)}
            aria-label="راست"
            className="city-glass rounded-xl h-11 flex items-center justify-center active:scale-95"
          >
            <ArrowRight className="w-5 h-5 text-emerald-300" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => stepDirection(0, 45)}
            aria-label="پایین"
            className="city-glass rounded-xl h-11 flex items-center justify-center active:scale-95"
          >
            <ArrowDown className="w-5 h-5 text-emerald-300" />
          </button>
          <div />
        </div>

        {/* Emotes, Fireworks & Speech Bubble (Bottom Right) */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-2 max-w-xs z-20">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={triggerFireworks}
              className="city-glass px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[42px] border-amber-400/50 text-amber-200 hover:bg-amber-500/25"
            >
              <Flame className="w-4 h-4 text-orange-400" />
              <span>آتش‌بازی</span>
            </button>
            <button
              type="button"
              onClick={() => onEmote('❤️')}
              className="city-glass px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[42px]"
            >
              <Heart className="w-4 h-4 fill-pink-500 text-pink-400" />
              <span>قلب</span>
            </button>
            <button
              type="button"
              onClick={() => onEmote('🌿')}
              className="city-glass px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[42px]"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>سلام</span>
            </button>
            <button
              type="button"
              onClick={toggleSit}
              className="city-glass px-3 py-2 rounded-xl text-xs font-bold min-h-[42px]"
            >
              {sitting ? 'برخاستن' : 'نشستن'}
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bubbleInput.trim()) return;
              onEmote(undefined, bubbleInput.trim());
              setBubbleInput('');
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative flex-1">
              <MessageSquare className="w-3.5 h-3.5 text-pink-300 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bubbleInput}
                onChange={(e) => setBubbleInput(e.target.value)}
                placeholder="حباب پیام بالای سر..."
                maxLength={50}
                className="w-full bg-black/70 border border-pink-400/40 rounded-xl pr-8 pl-2 py-2 text-xs text-white outline-none min-h-[42px]"
              />
            </div>
            <button type="submit" className="neon-cta-pink p-2.5 rounded-xl min-h-[42px] min-w-[42px] flex items-center justify-center">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
