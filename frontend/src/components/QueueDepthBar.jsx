const SEGMENTS = [
  { key: 'pending', label: 'Pending', color: '#9ca3af' },
  { key: 'processing', label: 'Processing', color: '#f59e0b' },
  { key: 'sent', label: 'Sent', color: '#10b981' },
  { key: 'dead_letter', label: 'Dead Letter', color: '#ef4444' },
];

export default function QueueDepthBar({ data }) {
  const total = SEGMENTS.reduce((sum, s) => sum + (data[s.key] || 0), 0);

  return (
    <div className="queue-bar-container">
      <div className="queue-bar">
        {SEGMENTS.map((seg) => {
          const count = data[seg.key] || 0;
          const pct = total > 0 ? (count / total) * 100 : 0;
          if (pct === 0) return null;
          return (
            <div
              key={seg.key}
              className={`queue-bar-segment queue-bar-segment--${seg.key}`}
              style={{ flexBasis: `${pct}%` }}
              title={`${seg.label}: ${count}`}
            >
              {pct > 8 ? count : ''}
            </div>
          );
        })}
        {total === 0 && (
          <div style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            color: '#6b7280',
          }}>
            No email jobs
          </div>
        )}
      </div>
      <div className="queue-bar-legend">
        {SEGMENTS.map((seg) => (
          <div key={seg.key} className="queue-legend-item">
            <span className="queue-legend-dot" style={{ background: seg.color }} />
            <span>{seg.label}</span>
            <span className="queue-legend-count">{data[seg.key] || 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
