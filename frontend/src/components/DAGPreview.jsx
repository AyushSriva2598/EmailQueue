import { useMemo, useCallback } from 'react';

// ── Layout engine: Topological layering + horizontal positioning ──
function layoutDAG(steps) {
  const stepMap = new Map(steps.map(s => [s.step_key, s]));
  const layers = new Map(); // step_key -> layer index
  const visited = new Set();
  const tempVisited = new Set();

  // Topological DFS to assign layers
  function assignLayer(key) {
    if (layers.has(key)) return layers.get(key);
    if (tempVisited.has(key)) return 0; // cycle protection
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

  // Group steps by layer
  const layerGroups = new Map();
  for (const step of steps) {
    const layer = layers.get(step.step_key) || 0;
    if (!layerGroups.has(layer)) layerGroups.set(layer, []);
    layerGroups.get(layer).push(step.step_key);
  }

  const NODE_W = 150;
  const NODE_H = 44;
  const GAP_X = 50;
  const GAP_Y = 80;
  const PAD = 40;

  const maxLayer = Math.max(0, ...layerGroups.keys());

  // Position nodes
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

  // Build edges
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

// ── Status/Task colors ──
function getColor(status) {
  const s = (status || '').toLowerCase();
  if (['success', 'completed', 'done', 'sent'].includes(s)) return '#10b981';
  if (['running', 'processing'].includes(s)) return '#3b82f6';
  if (['failed', 'error', 'dead_letter'].includes(s)) return '#ef4444';
  if (['queued', 'pending'].includes(s)) return '#f59e0b';
  return '#94a3b8'; // default gray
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

// ── Component ──
export default function DAGPreview({ steps, workflowName, selectedNode, onSelectNode }) {
  const layout = useMemo(() => layoutDAG(steps), [steps]);

  const handleNodeClick = useCallback((key) => {
    onSelectNode(prev => prev === key ? null : key);
  }, [onSelectNode]);

  const { positions, edges, width, height, stepMap } = layout;

  // Highlight edges connected to the selected node
  const isEdgeHighlighted = (from, to) =>
    selectedNode && (from === selectedNode || to === selectedNode);

  return (
    <svg
      className="dag-preview-svg"
      viewBox={`0 0 ${Math.max(width, 300)} ${Math.max(height, 200)}`}
      preserveAspectRatio="xMidYMid meet"
      width="100%"
      height="100%"
    >
      <defs>
        {/* Arrowhead marker */}
        <marker
          id="dag-arrow"
          viewBox="0 0 10 8"
          refX="10"
          refY="4"
          markerWidth="8"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 0 0 L 10 4 L 0 8 Z" fill="#94a3b8" />
        </marker>
        <marker
          id="dag-arrow-active"
          viewBox="0 0 10 8"
          refX="10"
          refY="4"
          markerWidth="8"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 0 0 L 10 4 L 0 8 Z" fill="#3b82f6" />
        </marker>

        {/* Glow filter */}
        <filter id="node-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#3b82f6" floodOpacity="0.15" />
        </filter>
        <filter id="node-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.06" />
        </filter>
      </defs>

      {/* Workflow name badge */}
      <text x={width / 2} y={20} textAnchor="middle" className="dag-preview-title">
        {workflowName}
      </text>

      {/* Edges */}
      {edges.map(({ from, to }, i) => {
        const fromPos = positions.get(from);
        const toPos = positions.get(to);
        const highlighted = isEdgeHighlighted(from, to);
        const dimmed = selectedNode && !highlighted;

        return (
          <g key={`edge-${i}`}>
            <path
              d={edgePath(fromPos, toPos)}
              fill="none"
              stroke={highlighted ? '#3b82f6' : '#d1d5db'}
              strokeWidth={highlighted ? 2.5 : 1.5}
              strokeDasharray={highlighted ? '6 10' : 'none'}
              markerEnd={highlighted ? 'url(#dag-arrow-active)' : 'url(#dag-arrow)'}
              opacity={dimmed ? 0.2 : 1}
              className={highlighted ? 'dag-preview-edge--animated' : ''}
            />
            {/* Animated particle on highlighted edges */}
            {highlighted && (
              <circle r="3" fill="#3b82f6" opacity="0.8">
                <animateMotion dur="1.5s" repeatCount="indefinite" path={edgePath(fromPos, toPos)} />
              </circle>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {steps.map(step => {
        const pos = positions.get(step.step_key);
        if (!pos) return null;
        const color = getColor(step.status);
        const isSelected = selectedNode === step.step_key;
        const isDimmed = selectedNode && !isSelected
          && !edges.some(e =>
            (e.from === selectedNode && e.to === step.step_key) ||
            (e.to === selectedNode && e.from === step.step_key)
          );

        return (
          <g
            key={step.step_key}
            className="dag-preview-node"
            onClick={() => handleNodeClick(step.step_key)}
            style={{ cursor: 'pointer', opacity: isDimmed ? 0.3 : 1 }}
          >
            {/* Card Background */}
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
            
            {/* Colored Left Border */}
            <path
              d={`M ${pos.x + 4} ${pos.y} L ${pos.x + 4} ${pos.y + pos.h} A 0 0 0 0 1 ${pos.x} ${pos.y + pos.h} L ${pos.x} ${pos.y} Z`}
              fill={color}
              className="node-left-border"
              style={{
                clipPath: `inset(0px 0px 0px 0px round 6px 0px 0px 6px)`
              }}
            />
            {/* Simplified colored bar for left edge (works better across SVGs) */}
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

            {/* Step key title */}
            <text
              x={pos.x + 16}
              y={pos.y + 18}
              fontFamily="var(--font-sans)"
              fontSize="13"
              fontWeight="600"
              fill="#111827"
            >
              {step.step_key.length > 16 ? step.step_key.slice(0, 15) + '…' : step.step_key}
            </text>
            
            {/* Task type subtitle */}
            <text
              x={pos.x + 16}
              y={pos.y + 34}
              fontFamily="var(--font-mono)"
              fontSize="11"
              fill="#6b7280"
            >
            </text>
          </g>
        );
      })}
    </svg>
  );
}
