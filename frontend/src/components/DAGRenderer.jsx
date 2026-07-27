import { useMemo, useState, useCallback } from 'react';

// ── Layout engine: Topological layering + horizontal positioning ──
function layoutDAG(steps) {
  const stepMap = new Map(steps.map(s => [s.step_key, s]));
  const layers = new Map(); // step_key -> layer index
  const visited = new Set();
  const tempVisited = new Set();

  function assignLayer(key) {
    if (layers.has(key)) return layers.get(key);
    if (tempVisited.has(key)) return 0;
    tempVisited.add(key);
    visited.add(key);

    const step = stepMap.get(key);
    if (!step || !step.depends_on || step.depends_on.length === 0) {
      layers.set(key, 0);
      tempVisited.delete(key);
      return 0;
    }

    let maxParent = 0;
    for (const dep of step.depends_on) {
      if (stepMap.has(dep)) {
        maxParent = Math.max(maxParent, assignLayer(dep) + 1);
      }
    }
    layers.set(key, maxParent);
    tempVisited.delete(key);
    return maxParent;
  }

  for (const step of steps) {
    assignLayer(step.step_key);
  }

  const layerGroups = new Map();
  for (const step of steps) {
    const layer = layers.get(step.step_key) || 0;
    if (!layerGroups.has(layer)) layerGroups.set(layer, []);
    layerGroups.get(layer).push(step.step_key);
  }

  const NODE_W = 160;
  const NODE_H = 48;
  const GAP_X = 50;
  const GAP_Y = 60;
  const PAD = 40;

  const maxLayer = Math.max(0, ...layerGroups.keys());

  const positions = new Map();
  let totalW = 0;
  let totalH = 0;

  for (let layer = 0; layer <= maxLayer; layer++) {
    const group = layerGroups.get(layer) || [];
    const rowWidth = group.length * NODE_W + (group.length - 1) * GAP_X;
    totalW = Math.max(totalW, rowWidth);
  }

  for (let layer = 0; layer <= maxLayer; layer++) {
    const group = layerGroups.get(layer) || [];
    const rowWidth = group.length * NODE_W + (group.length - 1) * GAP_X;
    const startX = PAD + (totalW - rowWidth) / 2;
    const y = PAD + layer * (NODE_H + GAP_Y);

    group.forEach((key, idx) => {
      positions.set(key, {
        x: startX + idx * (NODE_W + GAP_X),
        y,
        w: NODE_W,
        h: NODE_H,
      });
    });

    totalH = Math.max(totalH, y + NODE_H);
  }

  const edges = [];
  for (const step of steps) {
    if (step.depends_on) {
      for (const dep of step.depends_on) {
        if (positions.has(dep) && positions.has(step.step_key)) {
          edges.push({ from: dep, to: step.step_key });
        }
      }
    }
  }

  return {
    positions,
    edges,
    width: totalW + PAD * 2,
    height: totalH + PAD,
    stepMap,
  };
}

// ── Status colors ──
function getColor(status) {
  const s = (status || '').toLowerCase();
  if (['success', 'completed', 'done', 'sent'].includes(s)) return '#10b981';
  if (['running', 'processing'].includes(s)) return '#3b82f6';
  if (['failed', 'error', 'dead_letter'].includes(s)) return '#ef4444';
  if (['queued', 'pending', 'ready', 'dispatched'].includes(s)) return '#f59e0b';
  return '#9ca3af'; // skipped/default
}

// ── Curved edge path ──
function edgePath(from, to) {
  const x1 = from.x + from.w / 2;
  const y1 = from.y + from.h;
  const x2 = to.x + to.w / 2;
  const y2 = to.y;
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

export default function DAGRenderer({ steps, onNodeClick, selectedStepKey }) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const layout = useMemo(() => layoutDAG(steps), [steps]);
  const { positions, edges, width, height, stepMap } = layout;

  const connectedKeys = useMemo(() => {
    if (!hoveredKey) return null;
    const set = new Set([hoveredKey]);
    edges.forEach((e) => {
      if (e.from === hoveredKey || e.to === hoveredKey) {
        set.add(e.from);
        set.add(e.to);
      }
    });
    return set;
  }, [hoveredKey, edges]);

  const handleNodeClick = useCallback((key) => {
    if (onNodeClick) onNodeClick(key);
  }, [onNodeClick]);

  if (!steps || steps.length === 0) {
    return (
      <div className="dag-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
        <div className="empty-state">
          <div className="empty-state-icon">◇</div>
          <div className="empty-state-text">No steps to visualize</div>
        </div>
      </div>
    );
  }

  return (
    <div className="dag-wrapper" style={{ width: '100%', overflowX: 'auto', display: 'flex', justifyContent: 'center' }}>
      <svg
        className="dag-svg"
        width={Math.max(width, 400)}
        height={Math.max(height, 300)}
        viewBox={`0 0 ${Math.max(width, 400)} ${Math.max(height, 300)}`}
      >
        <defs>
          <marker id="dag-arrow-normal" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="8" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 4 L 0 8 Z" fill="#d1d5db" />
          </marker>
          <marker id="dag-arrow-active" viewBox="0 0 10 8" refX="10" refY="4" markerWidth="8" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 4 L 0 8 Z" fill="#3b82f6" />
          </marker>
          <filter id="node-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.05" />
          </filter>
        </defs>

        {/* ── Grid dots ── */}
        {Array.from({ length: Math.ceil(Math.max(width, 400) / 30) }).map((_, i) =>
          Array.from({ length: Math.ceil(Math.max(height, 300) / 30) }).map((_, j) => (
            <circle key={`g-${i}-${j}`} cx={i * 30} cy={j * 30} r={0.6} fill="rgba(0,0,0,0.06)" />
          ))
        )}

        {/* ── Edges ── */}
        {edges.map((edge, i) => {
          const from = positions.get(edge.from);
          const to = positions.get(edge.to);
          if (!from || !to) return null;

          const isConnected = connectedKeys ? connectedKeys.has(edge.from) && connectedKeys.has(edge.to) : true;
          const isHighlighted = hoveredKey && isConnected;
          const isDimmed = hoveredKey && !isConnected;

          // Default state based on source/target
          const sourceDone = ['done', 'completed', 'success'].includes(stepMap.get(edge.from)?.status?.toLowerCase());
          const targetActive = ['ready', 'dispatched', 'running'].includes(stepMap.get(edge.to)?.status?.toLowerCase());
          const isActivePath = sourceDone && targetActive;

          return (
            <g key={`edge-${i}`}>
              <path
                d={edgePath(from, to)}
                fill="none"
                stroke={isHighlighted || isActivePath ? '#3b82f6' : '#d1d5db'}
                strokeWidth={isHighlighted || isActivePath ? 2.5 : 1.5}
                strokeDasharray={isActivePath && !isHighlighted ? '6 6' : 'none'}
                markerEnd={isHighlighted || isActivePath ? 'url(#dag-arrow-active)' : 'url(#dag-arrow-normal)'}
                opacity={isDimmed ? 0.2 : 1}
                style={{ transition: 'all 0.2s' }}
              />
              {isActivePath && !isDimmed && (
                <circle r="3" fill="#3b82f6" opacity="0.8">
                  <animateMotion dur="2s" repeatCount="indefinite" path={edgePath(from, to)} />
                </circle>
              )}
            </g>
          );
        })}

        {/* ── Nodes ── */}
        {steps.map((step) => {
          const pos = positions.get(step.step_key);
          if (!pos) return null;
          
          const color = getColor(step.status);
          const isSelected = selectedStepKey === step.step_key;
          const isDimmed = hoveredKey && connectedKeys && !connectedKeys.has(step.step_key);

          return (
            <g
              key={step.step_key}
              className="dag-node"
              onClick={() => handleNodeClick(step.step_key)}
              onMouseEnter={() => setHoveredKey(step.step_key)}
              onMouseLeave={() => setHoveredKey(null)}
              style={{ cursor: 'pointer', opacity: isDimmed ? 0.3 : 1, transition: 'all 0.2s' }}
            >
              {/* Card Base */}
              <rect
                x={pos.x}
                y={pos.y}
                width={pos.w}
                height={pos.h}
                rx={6}
                ry={6}
                fill="#ffffff"
                stroke={isSelected ? '#3b82f6' : '#e5e7eb'}
                strokeWidth={isSelected ? 2 : 1}
                filter="url(#node-shadow)"
              />
              
              {/* Left Color Border */}
              <rect
                x={pos.x}
                y={pos.y}
                width={4}
                height={pos.h}
                rx={4}
                fill={color}
              />
              <rect
                x={pos.x + 2}
                y={pos.y}
                width={2}
                height={pos.h}
                fill={color}
              />

              {/* Step Key (Title) */}
              <text
                x={pos.x + 14}
                y={pos.y + 20}
                fontFamily="var(--font-sans)"
                fontSize="13"
                fontWeight="600"
                fill="#111827"
              >
                {step.step_key.length > 16 ? step.step_key.slice(0, 15) + '…' : step.step_key}
              </text>
              
              {/* Task Type (Subtitle) */}
              <text
                x={pos.x + 14}
                y={pos.y + 36}
                fontFamily="var(--font-mono)"
                fontSize="11"
                fill="#6b7280"
              >
                {step.task_type || step.status || 'unknown'}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
