import { useEffect, useRef, useState } from 'react';

const ACCENT_ICONS = {
  blue: '📊',
  cyan: '▶',
  emerald: '✓',
  green: '✓',
  amber: '⏳',
  red: '✕',
  purple: '◆',
};

export default function StatCard({ label, value, accent = 'blue', sub }) {
  const [display, setDisplay] = useState(0);
  const targetRef = useRef(value);
  const rafRef = useRef(null);

  useEffect(() => {
    targetRef.current = value;
    const start = display;
    const diff = value - start;
    if (diff === 0) return;

    const duration = 500;
    const startTime = performance.now();

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + diff * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    }

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value]);

  return (
    <div className={`stat-card stat-card--${accent}`}>
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <span className="stat-card-icon">{ACCENT_ICONS[accent] || '•'}</span>
      </div>
      <div className="stat-card-value">{display}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  );
}
