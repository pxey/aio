import React, { useEffect, useRef } from 'react';
import type { BackgroundConfig } from '../types/kanso';

interface BackgroundLayerProps {
  background: BackgroundConfig;
  isDark: boolean;
  motionEnabled: boolean;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  background,
  isDark,
  motionEnabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (background.type !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = !prefersReduced && motionEnabled;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = background.color || (isDark ? '#0f141b' : '#fafafa');
      ctx.fillRect(0, 0, w, h);

      const strokeColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;

      if (background.canvasPreset === 'calm-waves') {
        for (let row = 0; row < 6; row++) {
          ctx.beginPath();
          const baseY = (h / 7) * (row + 1);
          for (let x = 0; x <= w; x += 24) {
            const y = baseY + Math.sin(x * 0.004 + phase + row * 0.7) * 18;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else if (background.canvasPreset === 'constellation') {
        const step = 120;
        ctx.fillStyle = strokeColor;
        for (let x = 60; x < w; x += step) {
          for (let y = 60; y < h; y += step) {
            const dx = Math.sin(phase + y * 0.01) * 6;
            const dy = Math.cos(phase + x * 0.01) * 6;
            ctx.beginPath();
            ctx.arc(x + dx, y + dy, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const size = 64;
        for (let x = 0; x < w; x += size) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += size) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      if (animate) {
        phase += 0.008;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [background.type, background.canvasPreset, background.color, isDark, motionEnabled]);

  const patternBackground = () => {
    const stroke = isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.07)';
    if (background.pattern === 'dots') {
      return `radial-gradient(${stroke} 1px, transparent 1px)`;
    }
    if (background.pattern === 'grid') {
      return `linear-gradient(to right, ${stroke} 1px, transparent 1px), linear-gradient(to bottom, ${stroke} 1px, transparent 1px)`;
    }
    return `repeating-linear-gradient(45deg, ${stroke}, ${stroke} 1px, transparent 1px, transparent 16px)`;
  };

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{ backgroundColor: background.color }}
    >
      {background.type === 'gradient' && (
        <div className="w-full h-full" style={{ background: background.gradient }} />
      )}

      {background.type === 'image' && background.imageUrl && (
        <img
          src={background.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          style={{
            filter: background.blur > 0 ? `blur(${Math.round(background.blur / 3)}px)` : undefined,
            transform: background.blur > 0 ? 'scale(1.03)' : undefined,
          }}
        />
      )}

      {background.type === 'pattern' && (
        <div
          className="w-full h-full"
          style={{
            backgroundImage: patternBackground(),
            backgroundSize: background.pattern === 'diagonal' ? 'auto' : '24px 24px',
          }}
        />
      )}

      {background.type === 'video' && background.videoUrl && (
        <video
          src={background.videoUrl}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      )}

      {background.type === 'canvas' && (
        <canvas ref={canvasRef} data-testid="kanso-bg-canvas" className="w-full h-full block" />
      )}

      {background.type === 'svg' && (
        <svg
          className="w-full h-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {background.svgPreset === 'topographic' && (
            <g stroke={isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.07)'} strokeWidth="1">
              <path d="M-80 220 C 320 120, 640 340, 1520 160" />
              <path d="M-80 340 C 380 240, 740 460, 1520 290" />
              <path d="M-80 470 C 440 360, 820 590, 1520 420" />
              <path d="M-80 610 C 480 510, 900 720, 1520 560" />
            </g>
          )}
          {background.svgPreset === 'arch-lines' && (
            <g stroke={isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.07)'} strokeWidth="1">
              <circle cx="1150" cy="180" r="240" />
              <circle cx="1150" cy="180" r="380" />
              <line x1="0" y1="680" x2="1440" y2="680" />
            </g>
          )}
          {background.svgPreset === 'horizon' && (
            <g stroke={isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.07)'} strokeWidth="1">
              <line x1="0" y1="360" x2="1440" y2="360" />
              <line x1="0" y1="420" x2="1440" y2="420" />
              <line x1="0" y1="500" x2="1440" y2="500" />
              <line x1="0" y1="600" x2="1440" y2="600" />
            </g>
          )}
        </svg>
      )}

      {background.contrastOverlay > 0 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: isDark
              ? `rgba(10, 14, 20, ${background.contrastOverlay})`
              : `rgba(255, 255, 255, ${background.contrastOverlay})`,
          }}
        />
      )}
    </div>
  );
};
