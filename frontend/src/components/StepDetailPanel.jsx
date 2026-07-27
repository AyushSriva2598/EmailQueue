import StatusPill from './StatusPill';

export default function StepDetailPanel({ step, onClose }) {
  if (!step) return null;

  return (
    <div className="step-panel animate-in">
      <div className="step-panel-header">
        <div className="step-panel-title">⬡ {step.step_key}</div>
        <button className="step-panel-close" onClick={onClose}>✕</button>
      </div>

      <div className="step-panel-grid">
        <div className="step-panel-field">
          <div className="step-panel-label">Status</div>
          <div><StatusPill status={step.status} /></div>
        </div>

        <div className="step-panel-field">
          <div className="step-panel-label">Task Type</div>
          <div className="step-panel-value">{step.task_type || '—'}</div>
        </div>

        <div className="step-panel-field">
          <div className="step-panel-label">Step ID</div>
          <div className="step-panel-value" style={{ fontSize: '11px', opacity: 0.7 }}>
            {step.id || '—'}
          </div>
        </div>

        <div className="step-panel-field">
          <div className="step-panel-label">Dependencies</div>
          <div className="step-panel-deps">
            {step.depends_on && step.depends_on.length > 0
              ? step.depends_on.map((dep) => (
                  <span key={dep} className="step-panel-dep-tag">{dep}</span>
                ))
              : <span className="step-panel-value" style={{ opacity: 0.5 }}>None (root)</span>
            }
          </div>
        </div>

        {step.email_job && (
          <>
            <div className="step-panel-field">
              <div className="step-panel-label">Email Job Status</div>
              <div><StatusPill status={step.email_job.status} /></div>
            </div>
            <div className="step-panel-field">
              <div className="step-panel-label">Attempts</div>
              <div className="step-panel-value">{step.email_job.attempts}</div>
            </div>
          </>
        )}

        {step.params && Object.keys(step.params).length > 0 && (
          <div className="step-panel-field" style={{ gridColumn: '1 / -1' }}>
            <div className="step-panel-label">Parameters</div>
            <div className="step-panel-value" style={{ fontSize: '11px', whiteSpace: 'pre-wrap', opacity: 0.8 }}>
              {JSON.stringify(step.params, null, 2)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
