// dashboard/static/dashboard/dag_graph.js — SOLUTION

function renderDAG(steps, container) {
    const statusColors = {
        pending: "#999",
        ready: "#0066cc",
        dispatched: "#cc9900",
        done: "#009900",
        failed: "#cc0000",
        skipped: "#cccccc",
    };

    const stepById = Object.fromEntries(steps.map(s => [s.id, s]));

    function computeDepth(step, visited = new Set()) {
        if (step.depends_on.length === 0) return 0;
        if (visited.has(step.id)) return 0;

        visited.add(step.id);
        const depDepths = step.depends_on.map(depId => {
            const depStep = stepById[depId];
            return depStep ? computeDepth(depStep, visited) + 1 : 0;
        });
        return Math.max(...depDepths);
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "400");
    container.appendChild(svg);

    const positions = {};
    const colWidth = 160;
    const rowHeight = 70;
    const depthCounts = {};

    steps.forEach(step => {
        const depth = computeDepth(step);
        const row = depthCounts[depth] || 0;
        depthCounts[depth] = row + 1;
        positions[step.id] = { x: depth * colWidth + 20, y: row * rowHeight + 20 };
    });

    steps.forEach(step => {
        step.depends_on.forEach(depId => {
            const from = positions[depId];
            const to = positions[step.id];
            if (!from || !to) return;

            const line = document.createElementNS(svgNS, "line");
            line.setAttribute("x1", from.x + 60);
            line.setAttribute("y1", from.y + 20);
            line.setAttribute("x2", to.x);
            line.setAttribute("y2", to.y + 20);
            line.setAttribute("stroke", "#ccc");
            line.setAttribute("stroke-width", "2");
            svg.appendChild(line);
        });
    });

    steps.forEach(step => {
        const pos = positions[step.id];

        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", pos.x);
        rect.setAttribute("y", pos.y);
        rect.setAttribute("width", "120");
        rect.setAttribute("height", "40");
        rect.setAttribute("rx", "6");
        rect.setAttribute("fill", statusColors[step.status] || "#666");
        svg.appendChild(rect);

        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", pos.x + 60);
        text.setAttribute("y", pos.y + 25);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("fill", "#fff");
        text.setAttribute("font-size", "12");
        text.textContent = step.step_key;
        svg.appendChild(text);
    });
}