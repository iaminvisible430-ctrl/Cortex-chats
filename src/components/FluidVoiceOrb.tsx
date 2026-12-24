import React, { useRef, useEffect } from 'react';

interface FluidVoiceOrbProps {
  status: 'listening' | 'thinking' | 'speaking';
  audioLevel?: number; // 0 to 1
  size?: number;
  className?: string;
  isMuted?: boolean;
}

export const FluidVoiceOrb: React.FC<FluidVoiceOrbProps> = ({
  status,
  audioLevel = 0.25,
  size = 180,
  className = '',
  isMuted = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);

  // Keep animated states in refs so there is ZERO stutter or frame drops
  const stateRef = useRef({
    time: 0,
    currentScale: 1,
    currentWave: 0.15,
    targetScale: 1,
    targetWave: 0.15,
    rotation: 0,
    smoothedAudio: 0.1,
    hoverVortex: 0,
  });

  // Update target physics when props change
  useEffect(() => {
    const s = stateRef.current;
    if (isMuted) {
      s.targetScale = 0.94;
      s.targetWave = 0.08;
    } else if (status === 'listening') {
      s.targetScale = 1.0 + audioLevel * 0.18;
      s.targetWave = 0.15 + audioLevel * 0.35;
    } else if (status === 'thinking') {
      s.targetScale = 0.97;
      s.targetWave = 0.3;
    } else if (status === 'speaking') {
      s.targetScale = 1.06;
      s.targetWave = 0.45;
    }
  }, [status, audioLevel, isMuted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Set resolution for ultra-crisp render on Retina / mobile screens
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const displaySize = size;
    canvas.width = Math.floor(displaySize * dpr);
    canvas.height = Math.floor(displaySize * dpr);
    canvas.style.width = `${displaySize}px`;
    canvas.style.height = `${displaySize}px`;

    const cx = displaySize / 2;
    const cy = displaySize / 2;
    const baseRadius = (displaySize / 2 - 16);

    const render = () => {
      const s = stateRef.current;
      s.time += 0.02; // ultra-smooth stable increments
      s.rotation += 0.012;

      // Smooth interpolation (spring physics with no step jumps)
      s.smoothedAudio += (audioLevel - s.smoothedAudio) * 0.12;
      s.currentScale += (s.targetScale - s.currentScale) * 0.08;
      s.currentWave += (s.targetWave - s.currentWave) * 0.08;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      const rCurrent = baseRadius * s.currentScale;

      // 1. Soft atmospheric background light (Matches Screenshot 1 & 2)
      // Soft diffused blue/indigo radial glow
      const glowGrad = ctx.createRadialGradient(cx, cy, rCurrent * 0.35, cx, cy, rCurrent * 1.55);
      glowGrad.addColorStop(0, 'rgba(59, 130, 246, 0.45)');
      glowGrad.addColorStop(0.45, 'rgba(99, 102, 241, 0.22)');
      glowGrad.addColorStop(0.75, 'rgba(147, 197, 253, 0.08)');
      glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rCurrent * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // 2. Continuous Fluid Surface Boundary (Curved harmonic deformation without seams)
      const numPoints = 64;
      const points: { x: number; y: number }[] = [];

      for (let i = 0; i < numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        // Multi-frequency harmonic waves for natural organic fluid tension
        const w1 = Math.sin(theta * 2 + s.time * 2.1) * 3.5 * s.currentWave;
        const w2 = Math.cos(theta * 3 - s.time * 1.7) * 2.8 * s.currentWave;
        const w3 = Math.sin(theta * 5 + s.time * 3.2) * 1.8 * s.currentWave;
        const dynamicRadius = rCurrent + w1 + w2 + w3;

        points.push({
          x: cx + Math.cos(theta) * dynamicRadius,
          y: cy + Math.sin(theta) * dynamicRadius,
        });
      }

      // Draw seamless fluid contour using quadratic bezier smoothing
      ctx.beginPath();
      ctx.moveTo((points[0].x + points[numPoints - 1].x) / 2, (points[0].y + points[numPoints - 1].y) / 2);

      for (let i = 0; i < numPoints; i++) {
        const nextIdx = (i + 1) % numPoints;
        const midX = (points[i].x + points[nextIdx].x) / 2;
        const midY = (points[i].y + points[nextIdx].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
      }
      ctx.closePath();

      // Clip inside the liquid orb
      ctx.save();
      ctx.clip();

      // 3. Primary Liquid Base Fluid Mesh (Electric Indigo, Royal Blue, Periwinkle)
      // Exactly matching the blue fluid sphere in uploaded screenshot
      const baseGrad = ctx.createLinearGradient(
        cx - rCurrent * 0.9,
        cy - rCurrent * 0.9,
        cx + rCurrent * 0.9,
        cy + rCurrent * 0.9
      );
      baseGrad.addColorStop(0, '#1d4ed8'); // Deep vibrant royal
      baseGrad.addColorStop(0.3, '#3b82f6'); // Electric blue core
      baseGrad.addColorStop(0.65, '#6366f1'); // Soft indigo
      baseGrad.addColorStop(1, '#818cf8'); // Periwinkle rim
      ctx.fillStyle = baseGrad;
      ctx.fill();

      // 4. Living Internal Swirling Fluid Blooms (Gemini Live / ChatGPT Voice liquid currents)
      const blobs = [
        { angleOffset: 0, dist: 0.32, radius: 0.55, speed: 1.2, color: 'rgba(255, 255, 255, 0.75)' },
        { angleOffset: Math.PI * 0.65, dist: 0.36, radius: 0.5, speed: -0.9, color: 'rgba(147, 197, 253, 0.7)' },
        { angleOffset: Math.PI * 1.3, dist: 0.4, radius: 0.45, speed: 1.4, color: 'rgba(99, 102, 241, 0.65)' },
        { angleOffset: Math.PI * 1.85, dist: 0.25, radius: 0.6, speed: -1.1, color: 'rgba(191, 219, 254, 0.8)' },
      ];

      for (const b of blobs) {
        const ang = s.rotation * b.speed + b.angleOffset;
        const d = rCurrent * (b.dist + Math.sin(s.time * 2 + b.angleOffset) * 0.1);
        const bx = cx + Math.cos(ang) * d;
        const by = cy + Math.sin(ang) * d;
        const br = rCurrent * b.radius;

        const blobGrad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        blobGrad.addColorStop(0, b.color);
        blobGrad.addColorStop(0.5, b.color.replace(/[\d\.]+\)$/, '0.3)'));
        blobGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');

        ctx.fillStyle = blobGrad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Signature Fluid Light Sheen / Crescent Caustic Glare
      // Matches the bright white/sky reflection seen in Screenshot 1 & 2
      const crestAngle = -Math.PI * 0.3 + Math.sin(s.time * 1.3) * 0.12;
      const hx = cx + Math.cos(crestAngle) * (rCurrent * 0.48);
      const hy = cy + Math.sin(crestAngle) * (rCurrent * 0.48);
      const glareGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, rCurrent * 0.65);
      glareGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      glareGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.6)');
      glareGrad.addColorStop(0.6, 'rgba(219, 234, 254, 0.2)');
      glareGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = glareGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, rCurrent * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Lower subtle glass refraction
      const lowAngle = Math.PI * 0.65;
      const lx = cx + Math.cos(lowAngle) * (rCurrent * 0.5);
      const ly = cy + Math.sin(lowAngle) * (rCurrent * 0.5);
      const lowGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, rCurrent * 0.45);
      lowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      lowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lowGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, rCurrent * 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // end clip

      // 6. Delicate Liquid Glass Surface Rim
      ctx.beginPath();
      ctx.moveTo((points[0].x + points[numPoints - 1].x) / 2, (points[0].y + points[numPoints - 1].y) / 2);
      for (let i = 0; i < numPoints; i++) {
        const nextIdx = (i + 1) % numPoints;
        const midX = (points[i].x + points[nextIdx].x) / 2;
        const midY = (points[i].y + points[nextIdx].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [size]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <canvas
        ref={canvasRef}
        className="cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95"
        title="Live Fluid Voice Orb"
      />
    </div>
  );
};
