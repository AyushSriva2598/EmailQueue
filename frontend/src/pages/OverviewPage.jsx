import { useDashboard } from '../contexts/DashboardContext';
import StatCard from '../components/StatCard';
import QueueDepthBar from '../components/QueueDepthBar';
import DonutChart from '../components/DonutChart';
import WorkflowTable from '../components/WorkflowTable';

export default function OverviewPage() {
  const { stats, queueDepth, workflows, loading, error } = useDashboard();

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Overview</h1>
        <p className="page-subtitle">Real-time workflow engine monitoring</p>
      </div>

      {error && (
        <div className="error-banner animate-in">
          <span>⚠</span> {error}
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <div className="loading-text">Loading dashboard…</div>
        </div>
      ) : (
        <>
          {/* ── Stats ── */}
          <div className="stats-grid animate-in">
            <StatCard label="Total Workflows" value={stats.total} accent="blue" />
            <StatCard label="Running" value={stats.running} accent="cyan" sub="Active pipelines" />
            <StatCard label="Completed" value={stats.completed} accent="emerald" />
            <StatCard label="Failed" value={stats.failed} accent="red" />
          </div>

          {/* ── Charts Row (2-column) ── */}
          <div className="charts-grid animate-in animate-in-2">
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-title-icon">📊</span>
                  Status Distribution
                </div>
              </div>
              <div className="card-body">
                <DonutChart stats={stats} />
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <span className="card-title-icon">📨</span>
                  Email Queue Depth
                </div>
                <span style={{ fontSize: '12px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>
                  {(queueDepth.pending || 0) + (queueDepth.processing || 0) + (queueDepth.sent || 0) + (queueDepth.dead_letter || 0)} total
                </span>
              </div>
              <div className="card-body">
                <QueueDepthBar data={queueDepth} />
              </div>
            </div>
          </div>

          {/* ── Recent Workflows ── */}
          <div className="card animate-in animate-in-4">
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon">📋</span>
                Recent Workflows
              </div>
              <span style={{ fontSize: '12px', color: '#5c5c6e', fontFamily: 'var(--font-mono)' }}>
                {workflows.length} total
              </span>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <WorkflowTable workflows={workflows} />
            </div>
          </div>
        </>
      )}
    </>
  );
}
