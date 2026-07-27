import { Link } from 'react-router-dom';
import { useWorkflow } from '../contexts/WorkflowContext';
import DAGRenderer from '../components/DAGRenderer';
import StepDetailPanel from '../components/StepDetailPanel';
import StatusPill from '../components/StatusPill';
import ProgressRing from '../components/ProgressRing';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
    hour12: false,
  });
}

export default function WorkflowDetailPage() {
  const { workflow, steps, selectedStep, selectStep, clearSelection, loading, error } = useWorkflow();

  const doneCount = steps.filter((s) => s.status === 'done').length;

  return (
    <>
      <div className="page-header">
        <div className="breadcrumb">
          <Link to="/">Overview</Link>
          <span className="breadcrumb-sep">›</span>
          <span>{workflow?.name || 'Workflow'}</span>
        </div>
        <h1 className="page-title">{workflow?.name || 'Loading…'}</h1>
      </div>

      {error && (
        <div className="error-banner animate-in">
          <span>⚠</span> {error}
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <div className="loading-text">Loading workflow…</div>
        </div>
      ) : (
        <>
          {/* ── Workflow header ── */}
          <div className="workflow-header animate-in">
            <div className="workflow-header-left">
              <div className="workflow-header-meta">
                <span>Created {formatDate(workflow?.created_at)}</span>
                <span>•</span>
                <span>Updated {formatDate(workflow?.updated_at)}</span>
              </div>
            </div>
            <div className="workflow-header-right">
              <ProgressRing done={doneCount} total={steps.length} size={36} strokeWidth={3} />
              <StatusPill status={workflow?.status} />
            </div>
          </div>

          {/* ── DAG Visualization ── */}
          <div className="card animate-in animate-in-2" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon">🔀</span>
                DAG Pipeline
              </div>
              <span style={{ fontSize: '12px', color: '#6b7280', fontFamily: 'var(--font-mono)' }}>
                {steps.length} steps
              </span>
            </div>
            <div className="card-body" style={{ padding: '16px', overflow: 'auto', maxHeight: '450px' }}>
              <DAGRenderer
                steps={steps}
                onNodeClick={selectStep}
                selectedStepKey={selectedStep?.step_key}
              />
            </div>
          </div>

          {/* ── Step Detail Panel ── */}
          {selectedStep && (
            <StepDetailPanel step={selectedStep} onClose={clearSelection} />
          )}

          {/* ── Steps Table ── */}
          <div className="card animate-in animate-in-4" style={{ marginTop: 16 }}>
            <div className="card-header">
              <div className="card-title">
                <span className="card-title-icon">📝</span>
                All Steps
              </div>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Step Key</th>
                    <th>Status</th>
                    <th>Task Type</th>
                    <th>Dependencies</th>
                    <th>Email Job</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((step) => (
                    <tr
                      key={step.step_key}
                      onClick={() => selectStep(step.step_key)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="table-name" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                        {step.step_key}
                      </td>
                      <td><StatusPill status={step.status} /></td>
                      <td className="table-mono">{step.task_type}</td>
                      <td className="table-mono" style={{ fontSize: '11px' }}>
                        {step.depends_on?.length > 0 ? step.depends_on.join(', ') : '—'}
                      </td>
                      <td>
                        {step.email_job ? (
                          <StatusPill status={step.email_job.status} />
                        ) : (
                          <span style={{ color: '#6b7280', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
