const COLORS = {
  pending: '#9ca3af',
  running: '#3b82f6',
  completed: '#10b981',
  failed: '#ef4444',
};

const LABELS = {
  pending: 'Pending',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
};

export default function DonutChart({ stats }) {
  const entries = ['pending', 'running', 'completed', 'failed'];
  const values = entries.map((k) => stats[k] || 0);
  const total = values.reduce((a, b) => a + b, 0);

  const size = 120;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = entries.map((key, i) => {
    const value = values[i];
    const pct = total > 0 ? value / total : 0;
    const dash = circumference * pct;
    const gap = circumference - dash;
    const currentOffset = offset;
    offset += dash;

    return { key, value, color: COLORS[key], dash, gap, offset: -currentOffset };
  });

  return (
    <div className="donut-chart-container">
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#f3f4f6"
          strokeWidth={stroke}
        />
        {/* Segments */}
        {arcs.map((arc) =>
          arc.value > 0 ? (
            <circle
              key={arc.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={stroke}
              strokeDasharray={`${arc.dash} ${arc.gap}`}
              strokeDashoffset={arc.offset}
              strokeLinecap="butt"
              style={{ transition: 'stroke-dasharray 0.5s ease, stroke-dashoffset 0.5s ease' }}
            />
          ) : null
        )}
        {/* Center text */}
        <text
          x={size / 2}
          y={size / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#111827"
          fontSize="22"
          fontWeight="700"
          fontFamily="'JetBrains Mono', monospace"
          style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}
        >
          {total}
        </text>
      </svg>

      <div className="donut-legend">
        {entries.map((key) => (
          <div key={key} className="donut-legend-item">
            <span className="donut-legend-dot" style={{ background: COLORS[key] }} />
            <span>{LABELS[key]}</span>
            <span className="donut-legend-value">{stats[key] || 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
