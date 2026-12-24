import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Gauge,
  Globe,
  Info,
  Maximize2,
  Moon,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Thermometer,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  fetchEntityImages,
  getCachedImagesSync,
  markImageUrlFailed,
  CachedImageItem,
} from '../../images/imageCache';
import { sanitizeImageUrl } from '../../security/securityBoundary';

export interface ExplorerItem {
  id?: string;
  name: string;
  category?: string;
  subtitle?: string;
  color?: string;
  accentColor?: string;
  imageQuery?: string;
  imageSrc?: string;
  diameter?: string;
  diameterKm?: number;
  distance?: string;
  distanceAu?: number;
  distanceMillionKm?: number;
  gravity?: string;
  temperature?: string;
  moons?: string | number;
  moonNames?: string;
  composition?: string;
  dayLength?: string;
  yearLength?: string;
  fact?: string;
  rings?: boolean;
  ringColor?: string;
  radiusScale?: number;
  orbitScale?: number;
  orbitSpeed?: number;
  extraStats?: Array<{ label: string; value: string }>;
}

export const SOLAR_SYSTEM_PLANETS: ExplorerItem[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    category: 'Terrestrial planet',
    subtitle: 'Terrestrial planet · 0.39 AU from the Sun',
    color: '#A8A29E',
    accentColor: '#78716C',
    imageQuery: 'Mercury planet NASA Messenger photograph',
    diameter: '4,879 km',
    diameterKm: 4879,
    distance: '57.9M km (0.39 AU)',
    distanceAu: 0.39,
    distanceMillionKm: 57.9,
    gravity: '3.70 m/s² (0.38 g)',
    temperature: '167°C avg (−180 to 430°C)',
    moons: '0',
    moonNames: 'No known natural satellites',
    composition: 'Dense iron core (≈85% of radius) with thin silicate crust',
    dayLength: '58.6 Earth days',
    yearLength: '88 Earth days',
    fact: 'Mercury has the widest temperature swings in the solar system because it has virtually no atmosphere to trap heat at night.',
    radiusScale: 0.42,
    orbitScale: 0.19,
    orbitSpeed: 1.65,
  },
  {
    id: 'venus',
    name: 'Venus',
    category: 'Terrestrial planet',
    subtitle: 'Terrestrial planet · 0.72 AU from the Sun',
    color: '#E7C186',
    accentColor: '#C28B4E',
    imageQuery: 'Venus planet NASA Mariner Akatsuki photograph',
    diameter: '12,104 km',
    diameterKm: 12104,
    distance: '108.2M km (0.72 AU)',
    distanceAu: 0.72,
    distanceMillionKm: 108.2,
    gravity: '8.87 m/s² (0.90 g)',
    temperature: '464°C avg (867°F)',
    moons: '0',
    moonNames: 'No known natural satellites',
    composition: 'Rocky silicate body beneath thick CO₂ & sulfuric acid clouds',
    dayLength: '243 Earth days (retrograde)',
    yearLength: '225 Earth days',
    fact: 'A runaway greenhouse effect makes Venus hotter than Mercury, and it rotates backwards so the Sun rises in the west.',
    radiusScale: 0.68,
    orbitScale: 0.27,
    orbitSpeed: 1.2,
  },
  {
    id: 'earth',
    name: 'Earth',
    category: 'Terrestrial planet',
    subtitle: 'Terrestrial planet · 1.00 AU from the Sun',
    color: '#3B82F6',
    accentColor: '#10B981',
    imageQuery: 'Earth planet Blue Marble NASA Apollo photograph',
    diameter: '12,742 km',
    diameterKm: 12742,
    distance: '149.6M km (1.00 AU)',
    distanceAu: 1.0,
    distanceMillionKm: 149.6,
    gravity: '9.81 m/s² (1.00 g)',
    temperature: '15°C avg (59°F)',
    moons: '1',
    moonNames: 'The Moon (Luna)',
    composition: 'Iron-nickel core, silicate mantle, nitrogen-oxygen atmosphere',
    dayLength: '24 hours',
    yearLength: '365.25 days',
    fact: 'Earth is the only known world with stable surface liquid water, active plate tectonics, and a protective magnetosphere sustaining life.',
    radiusScale: 0.72,
    orbitScale: 0.36,
    orbitSpeed: 0.95,
  },
  {
    id: 'mars',
    name: 'Mars',
    category: 'Terrestrial planet',
    subtitle: 'Terrestrial planet · 1.52 AU from the Sun',
    color: '#D96B43',
    accentColor: '#B45309',
    imageQuery: 'Mars planet NASA Viking photograph',
    diameter: '6,779 km',
    diameterKm: 6779,
    distance: '227.9M km (1.52 AU)',
    distanceAu: 1.52,
    distanceMillionKm: 227.9,
    gravity: '3.72 m/s² (0.38 g)',
    temperature: '−65°C avg (−85°F)',
    moons: '2',
    moonNames: 'Phobos, Deimos',
    composition: 'Iron-rich rocky crust covered in oxidized iron dust, thin CO₂ air',
    dayLength: '24.6 hours',
    yearLength: '687 Earth days',
    fact: 'Mars is home to Olympus Mons, a shield volcano nearly three times taller than Mount Everest, and Valles Marineris canyon.',
    radiusScale: 0.52,
    orbitScale: 0.46,
    orbitSpeed: 0.72,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    category: 'Gas giant',
    subtitle: 'Gas giant · 5.20 AU from the Sun',
    color: '#D9A77C',
    accentColor: '#9A6340',
    imageQuery: 'Jupiter planet Great Red Spot NASA Juno photograph',
    diameter: '139,820 km',
    diameterKm: 139820,
    distance: '778.5M km (5.20 AU)',
    distanceAu: 5.2,
    distanceMillionKm: 778.5,
    gravity: '24.79 m/s² (2.53 g)',
    temperature: '−110°C avg (cloud tops)',
    moons: '95',
    moonNames: 'Io, Europa, Ganymede, Callisto + 91 more',
    composition: 'Hydrogen and helium atmosphere over liquid metallic hydrogen',
    dayLength: '9.9 hours (fastest spin)',
    yearLength: '11.9 Earth years',
    fact: 'Jupiter has more than twice the mass of all other planets combined, and its Great Red Spot storm is wider than Earth.',
    radiusScale: 1.75,
    orbitScale: 0.62,
    orbitSpeed: 0.42,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    category: 'Gas giant',
    subtitle: 'Gas giant · 9.58 AU from the Sun',
    color: '#E5CFA1',
    accentColor: '#B59B69',
    imageQuery: 'Saturn planet rings Cassini NASA photograph',
    diameter: '116,460 km',
    diameterKm: 116460,
    distance: '1.43B km (9.58 AU)',
    distanceAu: 9.58,
    distanceMillionKm: 1433.5,
    gravity: '10.44 m/s² (1.07 g)',
    temperature: '−140°C avg (cloud tops)',
    moons: '146',
    moonNames: 'Titan, Enceladus, Mimas, Rhea + 142 more',
    composition: 'Hydrogen and helium with vast icy ring system',
    dayLength: '10.7 hours',
    yearLength: '29.5 Earth years',
    fact: 'Saturn has the lowest average density of any planet — lower than liquid water — and its rings span 282,000 km yet are mostly under 100 m thick.',
    rings: true,
    ringColor: 'rgba(226, 207, 162, 0.72)',
    radiusScale: 1.48,
    orbitScale: 0.77,
    orbitSpeed: 0.3,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    category: 'Ice giant',
    subtitle: 'Ice giant · 19.2 AU from the Sun',
    color: '#7DD3DC',
    accentColor: '#38BDF8',
    imageQuery: 'Uranus planet Voyager NASA photograph',
    diameter: '50,724 km',
    diameterKm: 50724,
    distance: '2.87B km (19.2 AU)',
    distanceAu: 19.2,
    distanceMillionKm: 2872.5,
    gravity: '8.69 m/s² (0.89 g)',
    temperature: '−195°C avg (cloud tops)',
    moons: '28',
    moonNames: 'Titania, Oberon, Umbriel, Ariel, Miranda + 23 more',
    composition: 'Water, ammonia & methane ices under hydrogen-helium air',
    dayLength: '17.2 hours',
    yearLength: '84 Earth years',
    fact: 'Uranus rotates nearly on its side with a 98° axial tilt, causing each pole to experience 42 years of continuous sunlight or darkness.',
    rings: true,
    ringColor: 'rgba(150, 215, 225, 0.38)',
    radiusScale: 1.02,
    orbitScale: 0.89,
    orbitSpeed: 0.21,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    category: 'Ice giant',
    subtitle: 'Ice giant · 30.0 AU from the Sun',
    color: '#4F7DF3',
    accentColor: '#1D4ED8',
    imageQuery: 'Neptune planet Voyager 2 NASA photograph',
    diameter: '49,244 km',
    diameterKm: 49244,
    distance: '4.50B km (30.0 AU)',
    distanceAu: 30.0,
    distanceMillionKm: 4495.1,
    gravity: '11.15 m/s² (1.14 g)',
    temperature: '−200°C avg (cloud tops)',
    moons: '16',
    moonNames: 'Triton, Proteus, Nereid + 13 more',
    composition: 'Supercritical water, ammonia & methane mantle with H/He air',
    dayLength: '16.1 hours',
    yearLength: '165 Earth years',
    fact: 'Neptune drives the fastest sustained winds in the solar system, reaching speeds up to 2,100 km/h (1,300 mph).',
    radiusScale: 0.98,
    orbitScale: 1.0,
    orbitSpeed: 0.16,
  },
];

/* -------- Shaded thumbnail with real web photo -------- */

const EntityThumbPhoto: React.FC<{
  item: ExplorerItem;
  sizeClass?: string;
  round?: boolean;
  onImageReady?: (img: CachedImageItem) => void;
}> = ({ item, sizeClass = 'h-12 w-12', round = false, onImageReady }) => {
  const direct = sanitizeImageUrl(item.imageSrc);
  const query = (item.imageQuery || `${item.name} NASA space photo`).trim();

  const [fetched, setFetched] = useState<CachedImageItem[]>(() =>
    !direct ? getCachedImagesSync(query) || [] : []
  );
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (direct) {
      onImageReady?.({ src: direct, alt: item.name });
      return;
    }
    const cached = getCachedImagesSync(query);
    if (cached && cached.length > 0) {
      setFetched(cached);
      onImageReady?.(cached[0]);
      return;
    }
    const controller = new AbortController();
    fetchEntityImages(query, 6, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted && list.length > 0) {
          setFetched(list);
          onImageReady?.(list[0]);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [direct, query, item.name]);

  const useDirect = Boolean(direct && !directFailed);
  const candidate = !useDirect ? fetched[candidateIdx] : undefined;
  const imgSrc = useDirect ? direct : candidate?.src;
  const baseColor = item.color || '#64748B';
  const accentColor = item.accentColor || '#1E293B';

  if (!imgSrc) {
    return (
      <div
        className={`${sizeClass} ${round ? 'rounded-full' : 'rounded-xl'} shrink-0 relative overflow-hidden border border-white/15`}
        style={{
          background: `radial-gradient(circle at 32% 28%, ${baseColor}, ${accentColor} 78%, #090D16 100%)`,
        }}
        aria-hidden="true"
      >
        {item.rings && (
          <div
            className="absolute left-1/2 top-1/2 h-[32%] w-[145%] -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-full border-2 opacity-75"
            style={{ borderColor: item.ringColor || 'rgba(230,210,170,0.65)' }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${round ? 'rounded-full' : 'rounded-xl'} shrink-0 overflow-hidden bg-slate-950 border border-white/15`}
    >
      <img
        src={imgSrc}
        alt={item.name}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (useDirect) {
            setDirectFailed(true);
          } else {
            markImageUrlFailed(imgSrc);
            const nextIdx = candidateIdx + 1;
            setCandidateIdx(nextIdx);
            if (fetched[nextIdx]) {
              onImageReady?.(fetched[nextIdx]);
            }
          }
        }}
        className="h-full w-full object-cover object-center"
      />
    </div>
  );
};

/* -------- Interactive 3D Orbital Canvas -------- */

interface Orbit3DCanvasProps {
  items: ExplorerItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  showSun?: boolean;
  initialMode?: 'balanced' | 'size' | 'distance';
}

interface ProjectedBody {
  idx: number;
  x: number;
  y: number;
  z: number;
  r: number;
  name: string;
}

const Orbit3DCanvas: React.FC<Orbit3DCanvasProps> = ({
  items,
  selectedIndex,
  onSelect,
  showSun = true,
  initialMode = 'balanced',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const projectedRef = useRef<ProjectedBody[]>([]);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });
  const cameraRef = useRef({ yaw: 0.45, pitch: 0.42, zoom: 1 });
  const timeRef = useRef(0);

  const [playing, setPlaying] = useState(true);
  const [viewMode, setViewMode] = useState<'balanced' | 'size' | 'distance'>(initialMode);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [zoomUi, setZoomUi] = useState(1);

  const playingRef = useRef(playing);
  const selectedRef = useRef(selectedIndex);
  const hoveredRef = useRef(hoveredIdx);
  const modeRef = useRef(viewMode);

  playingRef.current = playing;
  selectedRef.current = selectedIndex;
  hoveredRef.current = hoveredIdx;
  modeRef.current = viewMode;

  const stars = useMemo(() => {
    const out: Array<{ x: number; y: number; r: number; a: number }> = [];
    for (let i = 0; i < 120; i++) {
      // Deterministic pseudo-random stars
      const sx = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const sy = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const sr = Math.sin(i * 419.2 + 74.1) * 43758.5453;
      out.push({
        x: sx - Math.floor(sx),
        y: sy - Math.floor(sy),
        r: 0.6 + (sr - Math.floor(sr)) * 1.4,
        a: 0.25 + ((sr * 7) % 1) * 0.65,
      });
    }
    return out;
  }, []);

  // Fixed initial phase angles so all planets are well-spread on first frame
  const baseAngles = useMemo(
    () => items.map((_, i) => i * 0.92 + 0.35),
    [items.length]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (playingRef.current && modeRef.current !== 'size') {
        timeRef.current += dt * 0.55;
      }

      const rect = container.getBoundingClientRect();
      const width = Math.max(260, Math.floor(rect.width));
      const height = Math.max(220, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep space background
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      bg.addColorStop(0, '#11192E');
      bg.addColorStop(0.55, '#090E1A');
      bg.addColorStop(1, '#05070D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.75 + 0.25 * Math.sin(now * 0.0014 + i);
        ctx.fillStyle = `rgba(226, 232, 240, ${(s.a * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = width / 2;
      const cy = height / 2 + 4;
      const cam = cameraRef.current;
      const mode = modeRef.current;
      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);
      const maxOrbitPx = Math.min(width, height) * 0.44 * cam.zoom * 1.15;
      const focal = 620;

      const project3D = (wx: number, wy: number, wz: number) => {
        // Rotate yaw around Y, pitch around X
        const rx = wx * cosY - wz * sinY;
        const rz1 = wx * sinY + wz * cosY;
        const ry = wy * cosP - rz1 * sinP;
        const rz = wy * sinP + rz1 * cosP;
        const scale = focal / (focal + rz + 120);
        return { sx: cx + rx * scale, sy: cy + ry * scale, z: rz, scale };
      };

      const renderList: Array<{ z: number; drawFn: () => void }> = [];
      const hitList: ProjectedBody[] = [];

      if (mode === 'size') {
        // Side-by-side relative diameter lineup in 3D shaded spheres
        const maxDiam = Math.max(...items.map((it) => it.diameterKm || 10000), 1);
        const totalW = width * 0.86 * Math.min(1.5, Math.max(0.75, cam.zoom));
        const startX = cx - totalW / 2;
        const step = items.length > 1 ? totalW / (items.length - 1) : 0;

        items.forEach((item, idx) => {
          const frac = (item.diameterKm || 10000) / maxDiam;
          const r = Math.max(4.5, Math.sqrt(frac) * Math.min(width, height) * 0.145 * Math.min(1.3, cam.zoom));
          const sx = items.length === 1 ? cx : startX + idx * step;
          const sy = cy - 6;
          const isSel = selectedRef.current === idx;
          const isHov = hoveredRef.current === idx;

          hitList.push({ idx, x: sx, y: sy, z: 0, r: Math.max(r + 8, 18), name: item.name });

          renderList.push({
            z: idx,
            drawFn: () => {
              if (item.rings) {
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(-0.24);
                ctx.strokeStyle = item.ringColor || 'rgba(226,207,162,0.72)';
                ctx.lineWidth = Math.max(2, r * 0.24);
                ctx.beginPath();
                ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
              const grad = ctx.createRadialGradient(
                sx - r * 0.35,
                sy - r * 0.35,
                r * 0.08,
                sx,
                sy,
                r
              );
              grad.addColorStop(0, '#FFFFFF');
              grad.addColorStop(0.28, item.color || '#94A3B8');
              grad.addColorStop(1, item.accentColor || '#0F172A');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(sx, sy, r, 0, Math.PI * 2);
              ctx.fill();

              if (isSel || isHov) {
                ctx.strokeStyle = isSel ? '#38BDF8' : 'rgba(255,255,255,0.75)';
                ctx.lineWidth = isSel ? 2.2 : 1.5;
                ctx.beginPath();
                ctx.arc(sx, sy, r + 5, 0, Math.PI * 2);
                ctx.stroke();
              }

              ctx.fillStyle = isSel ? '#F8FAFC' : 'rgba(226,232,240,0.82)';
              ctx.font = `${isSel ? '600' : '500'} 10.5px Inter, system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(item.name, sx, sy + Math.max(r + 18, 34) + (idx % 2 === 1 && width < 480 ? 12 : 0));
            },
          });
        });

        ctx.fillStyle = 'rgba(148,163,184,0.75)';
        ctx.font = '500 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Relative planetary diameters (to scale) · Click any world to inspect', cx, height - 14);
      } else {
        // 3D Orbital mode (Balanced or True Distance Scale)
        const maxAu = Math.max(...items.map((it) => it.distanceAu || 1), 1);

        const getOrbitRadius = (item: ExplorerItem, idx: number) => {
          if (mode === 'distance') {
            const frac = (item.distanceAu || idx + 1) / maxAu;
            return (0.12 + frac * 0.96) * maxOrbitPx * 1.12;
          }
          const frac = item.orbitScale ?? (idx + 1) / Math.max(items.length, 1);
          return (0.13 + frac * 0.92) * maxOrbitPx * 1.12;
        };

        // Draw orbit ellipses first
        items.forEach((item, idx) => {
          const orbR = getOrbitRadius(item, idx);
          const isSel = selectedRef.current === idx;
          ctx.beginPath();
          const segs = 64;
          for (let s = 0; s <= segs; s++) {
            const a = (s / segs) * Math.PI * 2;
            const p = project3D(Math.cos(a) * orbR, 0, Math.sin(a) * orbR);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = isSel
            ? 'rgba(56, 189, 248, 0.75)'
            : 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = isSel ? 1.6 : 1;
          ctx.stroke();
        });

        // Sun at origin
        if (showSun) {
          const sunP = project3D(0, 0, 0);
          const sunR = Math.max(13, 21 * sunP.scale * Math.min(1.4, cam.zoom));
          renderList.push({
            z: sunP.z,
            drawFn: () => {
              const halo = ctx.createRadialGradient(sunP.sx, sunP.sy, sunR * 0.3, sunP.sx, sunP.sy, sunR * 2.8);
              halo.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
              halo.addColorStop(0.45, 'rgba(249, 115, 22, 0.22)');
              halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(sunP.sx, sunP.sy, sunR * 2.8, 0, Math.PI * 2);
              ctx.fill();

              const core = ctx.createRadialGradient(
                sunP.sx - sunR * 0.2,
                sunP.sy - sunR * 0.2,
                sunR * 0.1,
                sunP.sx,
                sunP.sy,
                sunR
              );
              core.addColorStop(0, '#FEF9C3');
              core.addColorStop(0.55, '#FACC15');
              core.addColorStop(1, '#EA580C');
              ctx.fillStyle = core;
              ctx.beginPath();
              ctx.arc(sunP.sx, sunP.sy, sunR, 0, Math.PI * 2);
              ctx.fill();
            },
          });
        }

        // Planets / bodies
        items.forEach((item, idx) => {
          const orbR = getOrbitRadius(item, idx);
          const speed = item.orbitSpeed ?? Math.max(0.15, 1.1 / (idx + 1));
          const angle = baseAngles[idx] + timeRef.current * speed;
          const wx = Math.cos(angle) * orbR;
          const wz = Math.sin(angle) * orbR;
          const p = project3D(wx, 0, wz);
          const baseScale = item.radiusScale ?? 0.8;
          const r = Math.max(4.5, 9.5 * baseScale * p.scale * Math.min(1.4, cam.zoom));
          const isSel = selectedRef.current === idx;
          const isHov = hoveredRef.current === idx;

          hitList.push({ idx, x: p.sx, y: p.sy, z: p.z, r: Math.max(r + 7, 16), name: item.name });

          renderList.push({
            z: p.z,
            drawFn: () => {
              // Back half ring
              if (item.rings) {
                ctx.save();
                ctx.translate(p.sx, p.sy);
                ctx.rotate(-0.22);
                ctx.strokeStyle = item.ringColor || 'rgba(226,207,162,0.68)';
                ctx.lineWidth = Math.max(1.8, r * 0.28);
                ctx.beginPath();
                ctx.ellipse(0, 0, r * 1.95, r * 0.56, 0, Math.PI, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }

              // Light direction roughly from Sun towards planet
              const sunScreen = project3D(0, 0, 0);
              const ldx = sunScreen.sx - p.sx;
              const ldy = sunScreen.sy - p.sy;
              const lLen = Math.hypot(ldx, ldy) || 1;
              const lx = p.sx + (ldx / lLen) * r * 0.42;
              const ly = p.sy + (ldy / lLen) * r * 0.42;

              const grad = ctx.createRadialGradient(lx, ly, r * 0.08, p.sx, p.sy, r);
              grad.addColorStop(0, '#FFFFFF');
              grad.addColorStop(0.28, item.color || '#94A3B8');
              grad.addColorStop(0.95, item.accentColor || '#0F172A');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
              ctx.fill();

              // Front half ring
              if (item.rings) {
                ctx.save();
                ctx.translate(p.sx, p.sy);
                ctx.rotate(-0.22);
                ctx.strokeStyle = item.ringColor || 'rgba(226,207,162,0.78)';
                ctx.lineWidth = Math.max(1.8, r * 0.28);
                ctx.beginPath();
                ctx.ellipse(0, 0, r * 1.95, r * 0.56, 0, 0, Math.PI);
                ctx.stroke();
                ctx.restore();
              }

              // Subtle orbiting moon indicator for Earth/Jupiter/Saturn
              const moonCount = Number(item.moons) || 0;
              if (moonCount > 0 && r > 5) {
                const mAngle = timeRef.current * 4.2 + idx;
                const mx = p.sx + Math.cos(mAngle) * (r + 5);
                const my = p.sy + Math.sin(mAngle) * (r * 0.55 + 3);
                ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
                ctx.beginPath();
                ctx.arc(mx, my, moonCount > 10 ? 1.8 : 1.4, 0, Math.PI * 2);
                ctx.fill();
              }

              if (isSel || isHov) {
                ctx.strokeStyle = isSel ? '#38BDF8' : 'rgba(255,255,255,0.8)';
                ctx.lineWidth = isSel ? 2.2 : 1.4;
                ctx.beginPath();
                ctx.arc(p.sx, p.sy, r + 5, 0, Math.PI * 2);
                ctx.stroke();
              }

              // Label
              ctx.fillStyle = isSel
                ? '#F8FAFC'
                : isHov
                ? '#FFFFFF'
                : 'rgba(226, 232, 240, 0.78)';
              ctx.font = `${isSel ? '600' : '500'} ${isSel ? '11.5px' : '10px'} Inter, system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(item.name, p.sx, p.sy - r - 7);
            },
          });
        });
      }

      // Painter's algorithm depth sort (back to front)
      renderList.sort((a, b) => (mode === 'size' ? a.z - b.z : b.z - a.z));
      renderList.forEach((entry) => entry.drawFn());
      projectedRef.current = hitList;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [items, showSun, stars, baseAngles]);

  const hitTest = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    for (const b of projectedRef.current) {
      const dist = Math.hypot(x - b.x, y - b.y);
      if (dist <= b.r && dist < bestDist) {
        bestDist = dist;
        bestIdx = b.idx;
      }
    }
    return bestIdx;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.hypot(dx, dy) > 3) dragRef.current.moved = true;
      cameraRef.current.yaw += dx * 0.008;
      cameraRef.current.pitch = Math.max(0.08, Math.min(1.42, cameraRef.current.pitch + dy * 0.007));
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    } else {
      setHoveredIdx(hitTest(e.clientX, e.clientY));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasTap = !dragRef.current.moved;
    dragRef.current.active = false;
    if (wasTap) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit !== null) onSelect(hit);
    }
  };

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.65, Math.min(2.1, cameraRef.current.zoom + delta));
    cameraRef.current.zoom = next;
    setZoomUi(next);
  };

  const resetCamera = () => {
    cameraRef.current = { yaw: 0.45, pitch: 0.42, zoom: 1 };
    setZoomUi(1);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
          {(
            [
              { id: 'balanced', label: '3D Orbits' },
              { id: 'size', label: 'Size Scale' },
              { id: 'distance', label: 'Distance Scale' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors whitespace-nowrap ${
                viewMode === m.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {viewMode !== 'size' && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause orbits' : 'Play orbits'}
              title={playing ? 'Pause orbits' : 'Play orbits'}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)] cursor-pointer"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => adjustZoom(0.2)}
            aria-label="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)] cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.2)}
            aria-label="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)] cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset 3D view"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative h-[260px] sm:h-[320px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#05070D] select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            setHoveredIdx(null);
            dragRef.current.active = false;
          }}
          className={`h-full w-full touch-none ${hoveredIdx !== null ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
        />

        <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[10.5px] font-medium text-white/85 backdrop-blur-md border border-white/10">
          <Orbit className="h-3 w-3 text-sky-400" />
          <span>Drag to rotate · Click a planet</span>
        </div>

        <div className="pointer-events-none absolute bottom-2 right-3 font-mono text-[10px] text-white/50">
          {Math.round(zoomUi * 100)}%
        </div>
      </div>
    </div>
  );
};

/* -------- Main Interactive Explorer 3D Widget -------- */

export const Explorer3DWidget: React.FC<{
  title?: string;
  subtitle?: string;
  badge?: string;
  preset?: string;
  items?: ExplorerItem[];
  show3D?: boolean;
  showSun?: boolean;
  headingFontFamily?: string;
}> = ({
  title,
  subtitle,
  badge,
  preset,
  items: propItems,
  show3D = true,
  showSun = true,
  headingFontFamily,
}) => {
  const isSolarSystem =
    preset === 'solar-system' ||
    preset === 'planets' ||
    !Array.isArray(propItems) ||
    propItems.length === 0 ||
    /solar|planet/i.test(title || '');

  const items = useMemo<ExplorerItem[]>(() => {
    if (Array.isArray(propItems) && propItems.length > 0) {
      return propItems.slice(0, 16).map((it, idx) => ({
        ...it,
        name: String(it.name || `Item ${idx + 1}`),
      }));
    }
    return SOLAR_SYSTEM_PLANETS;
  }, [propItems]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [heroImages, setHeroImages] = useState<Record<number, CachedImageItem>>({});
  const [lightboxImg, setLightboxImg] = useState<CachedImageItem | null>(null);

  const safeIdx = Math.min(selectedIdx, Math.max(0, items.length - 1));
  const active = items[safeIdx];

  useEffect(() => {
    if (!lightboxImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImg(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImg]);

  if (!active) return null;

  const activeHero = heroImages[safeIdx];
  const moonLabel =
    active.moons !== undefined && active.moons !== null ? String(active.moons) : undefined;

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 dark:bg-[#0B0F17] p-4 sm:p-5 space-y-4 text-[var(--foreground)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Compass className="h-3.5 w-3.5" />
            <span>{title || 'SOLAR SYSTEM EXPLORER'}</span>
          </div>
          {subtitle && (
            <p className="text-[12.5px] text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
        <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--background)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
          {badge || `${items.length} ${isSolarSystem ? 'planets' : 'items'}`}
        </span>
      </div>

      {/* Interactive 3D Canvas (default on for orbital/solar-system explorers only) */}
      {show3D && isSolarSystem && (
        <Orbit3DCanvas
          items={items}
          selectedIndex={safeIdx}
          onSelect={setSelectedIdx}
          showSun={showSun && isSolarSystem}
        />
      )}

      {/* Planetary Overview Horizontal Quick Strip */}
      <div className="rounded-xl border border-white/10 bg-[#070B14] px-3 py-2.5 overflow-x-auto">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span>{isSolarSystem ? 'Planetary Overview' : 'Quick Selector'}</span>
          <span className="text-slate-500">Tap any world</span>
        </div>
        <div className="flex items-center gap-2.5 min-w-max">
          {isSolarSystem && showSun && (
            <div className="flex flex-col items-center gap-1 pr-1.5 border-r border-white/10">
              <div
                className="h-7 w-7 rounded-full"
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #FEF9C3, #FACC15 55%, #EA580C 100%)',
                  boxShadow: '0 0 14px rgba(250,204,21,0.45)',
                }}
              />
              <span className="text-[10px] text-amber-300/90 font-medium">Sun</span>
            </div>
          )}
          {items.map((item, idx) => {
            const isSel = idx === safeIdx;
            const dotSize = Math.round(14 + (item.radiusScale ?? 0.7) * 8);
            return (
              <button
                key={item.id || item.name}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1 cursor-pointer transition-all ${
                  isSel
                    ? 'bg-sky-500/20 ring-1 ring-sky-400/70'
                    : 'hover:bg-white/5 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex h-7 items-center justify-center">
                  <div
                    className="rounded-full shrink-0"
                    style={{
                      width: `${Math.min(26, Math.max(11, dotSize))}px`,
                      height: `${Math.min(26, Math.max(11, dotSize))}px`,
                      background: `radial-gradient(circle at 32% 28%, #FFFFFF, ${item.color || '#94A3B8'} 32%, ${item.accentColor || '#0F172A'} 100%)`,
                    }}
                  />
                </div>
                <span className={`text-[10px] font-medium whitespace-nowrap ${isSel ? 'text-sky-300' : 'text-slate-300'}`}>
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2x4 Grid of Selectable Cards with Real Photos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {items.map((item, idx) => {
          const isSel = idx === safeIdx;
          return (
            <button
              key={`${item.id || item.name}-card`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`group flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all cursor-pointer min-w-0 ${
                isSel
                  ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/35'
                  : 'border-[var(--border)] bg-[var(--background)] hover:bg-[var(--surface-secondary)]'
              }`}
            >
              <EntityThumbPhoto
                item={item}
                sizeClass="h-10 w-10"
                round
                onImageReady={(img) =>
                  setHeroImages((prev) => (prev[idx]?.src === img.src ? prev : { ...prev, [idx]: img }))
                }
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-semibold text-[var(--foreground)]">
                  {item.name}
                </div>
                {item.distanceAu !== undefined ? (
                  <div className="truncate text-[10.5px] text-[var(--muted)] tabular-nums">
                    {item.distanceAu} AU
                  </div>
                ) : item.category ? (
                  <div className="truncate text-[10.5px] text-[var(--muted)]">
                    {item.category}
                  </div>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Entity Detail Panel */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          {/* Selected Entity Real Hero Photo */}
          <button
            type="button"
            onClick={() => activeHero && setLightboxImg(activeHero)}
            className={`group relative h-[140px] w-full sm:h-[124px] sm:w-[144px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#070B14] ${
              activeHero ? 'cursor-pointer' : 'cursor-default'
            }`}
            aria-label={`Inspect photo of ${active.name}`}
          >
            {activeHero ? (
              <>
                <img
                  src={activeHero.src}
                  alt={active.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="h-3 w-3" />
                </span>
              </>
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{
                  background: `radial-gradient(circle at 38% 32%, ${active.color || '#64748B'}, ${active.accentColor || '#0F172A'} 70%, #05070D 100%)`,
                }}
              >
                <Globe className="h-8 w-8 text-white/50" />
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-2 w-full">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3
                  className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--foreground)] leading-tight"
                  style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
                >
                  {active.name}
                </h3>
                {(active.subtitle || active.category) && (
                  <p className="text-[12.5px] text-[var(--muted)] mt-0.5">
                    {active.subtitle || active.category}
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)] tabular-nums">
                {safeIdx + 1} of {items.length}
              </span>
            </div>

            {active.composition && (
              <p className="text-[12.5px] leading-relaxed text-[var(--foreground)]/85">
                <span className="font-semibold text-[var(--foreground)]">Composition: </span>
                {active.composition}
              </p>
            )}

            {(active.dayLength || active.yearLength) && (
              <div className="flex flex-wrap gap-2 text-[11.5px] text-[var(--muted)]">
                {active.dayLength && (
                  <span className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5">
                    Day: <strong className="text-[var(--foreground)]">{active.dayLength}</strong>
                  </span>
                )}
                {active.yearLength && (
                  <span className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5">
                    Orbit: <strong className="text-[var(--foreground)]">{active.yearLength}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 2x2 Stats Grid with Icons */}
        <div className="grid grid-cols-2 gap-2.5">
          {active.diameter && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted)]">
                <Ruler className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                <span className="truncate">Equatorial diameter</span>
              </div>
              <div className="mt-1 text-[14px] sm:text-[15px] font-bold text-[var(--foreground)] tabular-nums break-words">
                {active.diameter}
              </div>
            </div>
          )}

          {active.distance && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted)]">
                <Orbit className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Distance from Sun</span>
              </div>
              <div className="mt-1 text-[14px] sm:text-[15px] font-bold text-[var(--foreground)] tabular-nums break-words">
                {active.distance}
              </div>
            </div>
          )}

          {active.gravity && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted)]">
                <Gauge className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">Surface gravity</span>
              </div>
              <div className="mt-1 text-[14px] sm:text-[15px] font-bold text-[var(--foreground)] tabular-nums break-words">
                {active.gravity}
              </div>
            </div>
          )}

          {active.temperature && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted)]">
                <Thermometer className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span className="truncate">Mean temperature</span>
              </div>
              <div className="mt-1 text-[14px] sm:text-[15px] font-bold text-[var(--foreground)] tabular-nums break-words">
                {active.temperature}
              </div>
            </div>
          )}

          {Array.isArray(active.extraStats) &&
            active.extraStats.slice(0, 4).map((st, idx) => (
              <div key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 min-w-0">
                <div className="text-[11px] font-medium text-[var(--muted)] truncate">
                  {st.label}
                </div>
                <div className="mt-1 text-[14px] sm:text-[15px] font-bold text-[var(--foreground)] break-words">
                  {st.value}
                </div>
              </div>
            ))}
        </div>

        {/* Natural Satellites Section */}
        {moonLabel !== undefined && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--foreground)]">
                <Moon className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                <span>Natural satellites</span>
              </div>
              <p className="text-[12px] text-[var(--muted)] leading-snug">
                {active.moonNames || (moonLabel === '0' ? 'No known natural satellites' : `${moonLabel} confirmed moons`)}
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-indigo-500/25 bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 tabular-nums whitespace-nowrap">
              {moonLabel} known
            </span>
          </div>
        )}

        {/* Did You Know Callout */}
        {active.fact && (
          <div className="rounded-xl border border-sky-500/20 bg-sky-500/8 p-3 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
            <div className="min-w-0 text-[12.5px] leading-relaxed text-[var(--foreground)]/90">
              <span className="font-semibold text-[var(--foreground)]">Did you know? </span>
              {active.fact}
            </div>
          </div>
        )}
      </div>

      {/* Previous / Next Navigation Footer */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setSelectedIdx((prev) => (prev - 1 + items.length) % items.length)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-secondary)] cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <span className="text-[11.5px] text-[var(--muted)] hidden sm:inline">
          Explore {items[(safeIdx + 1) % items.length]?.name} next
        </span>

        <button
          type="button"
          onClick={() => setSelectedIdx((prev) => (prev + 1) % items.length)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/12 px-3.5 py-2 text-[12.5px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer transition-colors"
        >
          <span>Next {isSolarSystem ? 'planet' : 'item'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Lightbox */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-w-4xl flex-col items-center gap-2.5"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Close photo"
              className="absolute -top-2 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImg.src}
              alt={active.name}
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
            />
            <div className="text-[12px] text-white/80 text-center">
              {active.name}
              {lightboxImg.attribution ? ` · ${lightboxImg.attribution}` : ''}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
