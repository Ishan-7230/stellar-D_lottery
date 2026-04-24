import { useEffect, useRef } from 'react';

// Generates a deterministic pastel color from an address string
const addrColor = (addr, alpha = 1) => {
  let hash = 0;
  for (let i = 0; i < addr.length; i++) hash = addr.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return `hsla(${hue}, 70%, 65%, ${alpha})`;
};

// Lightweight star field — rendered once on mount
export function StarField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width  = window.innerWidth;
    const H = canvas.height = window.innerHeight;

    const stars = Array.from({ length: 120 }, () => ({
      x:    Math.random() * W,
      y:    Math.random() * H,
      r:    Math.random() * 1.2 + 0.2,
      o:    Math.random() * 0.5 + 0.1,
    }));

    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${s.o})`;
      ctx.fill();
    });
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed', inset: 0,
        pointerEvents: 'none', zIndex: 0, opacity: 0.6,
      }}
      aria-hidden="true"
    />
  );
}

// Animated number that counts up on change
export function AnimatedNumber({ value, prefix = '', suffix = '', className }) {
  const spanRef  = useRef(null);
  const prevRef  = useRef(value);
  const rafRef   = useRef(null);

  useEffect(() => {
    const from = prevRef.current;
    const to   = value;
    if (from === to) return;

    const duration = 800;
    const start    = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased    = 1 - (1 - progress) ** 3;
      const current  = from + (to - from) * eased;
      if (spanRef.current) {
        spanRef.current.textContent = `${prefix}${formatNum(current)}${suffix}`;
      }
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
      else prevRef.current = to;
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, prefix, suffix]);

  return (
    <span ref={spanRef} className={className}>
      {prefix}{formatNum(value)}{suffix}
    </span>
  );
}

function formatNum(n) {
  return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export { addrColor };
