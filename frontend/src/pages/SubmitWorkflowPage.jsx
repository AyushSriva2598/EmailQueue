import { useState, useRef, useCallback, useMemo } from 'react';
import DAGPreview from '../components/DAGPreview';

const SAMPLE_DAG = {
  name: "onboarding-emails",
  steps: [
    {
      step_key: "welcome",
      depends_on: [],
      task_type: "send_email",
      params: { to: "user@example.com", subject: "Welcome aboard!", body: "Thanks for signing up." }
    },
    {
      step_key: "verify",
      depends_on: ["welcome"],
      task_type: "send_email",
      params: { to: "user@example.com", subject: "Verify your email", body: "Click the link to verify." }
    },
    {
      step_key: "onboard-guide",
      depends_on: ["verify"],
      task_type: "send_email",
      params: { to: "user@example.com", subject: "Getting started", body: "Here are some tips." }
    },
    {
      step_key: "feedback-request",
      depends_on: ["verify"],
      task_type: "send_email",
      params: { to: "user@example.com", subject: "How's it going?", body: "We'd love your feedback." }
    },
    {
      step_key: "wrap-up",
      depends_on: ["onboard-guide", "feedback-request"],
      task_type: "send_email",
      params: { to: "user@example.com", subject: "You're all set!", body: "Onboarding complete." }
    }
  ]
};

function validateJSON(text) {
  if (!text.trim()) return { valid: false, error: 'JSON is empty', parsed: null };
  try {
    const obj = JSON.parse(text);
    if (!obj.name || typeof obj.name !== 'string')
      return { valid: false, error: 'Missing required field: "name" (string)', parsed: null };
    if (!Array.isArray(obj.steps) || obj.steps.length === 0)
      return { valid: false, error: '"steps" must be a non-empty array', parsed: null };
    for (const step of obj.steps) {
      if (!step.step_key) return { valid: false, error: `Step missing "step_key"`, parsed: null };
      if (!step.task_type) return { valid: false, error: `Step "${step.step_key}" missing "task_type"`, parsed: null };
    }
    return { valid: true, parsed: obj, error: null };
  } catch (e) {
    return { valid: false, error: e.message, parsed: null };
  }
}

export default function SubmitWorkflowPage() {
  const [jsonText, setJsonText] = useState(JSON.stringify(SAMPLE_DAG, null, 2));
  const [validation, setValidation] = useState(() => validateJSON(JSON.stringify(SAMPLE_DAG, null, 2)));
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const textareaRef = useRef(null);

  const handleChange = useCallback((e) => {
    const val = e.target.value;
    setJsonText(val);
    setValidation(validateJSON(val));
    setResult(null);
    setSelectedNode(null);
  }, []);

  const handleLoadSample = useCallback(() => {
    const sample = JSON.stringify(SAMPLE_DAG, null, 2);
    setJsonText(sample);
    setValidation(validateJSON(sample));
    setResult(null);
    setSelectedNode(null);
  }, []);

  const handleFormat = useCallback(() => {
    try {
      const parsed = JSON.parse(jsonText);
      const formatted = JSON.stringify(parsed, null, 2);
      setJsonText(formatted);
      setValidation(validateJSON(formatted));
    } catch { /* ignore */ }
  }, [jsonText]);

  const handleClear = useCallback(() => {
    setJsonText('');
    setValidation({ valid: false, error: 'JSON is empty', parsed: null });
    setResult(null);
    setSelectedNode(null);
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!validation.valid) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch('/workflows/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonText,
      });
      const data = await res.json();
      setResult({ success: res.ok, data });
    } catch (err) {
      setResult({ success: false, data: { detail: err.message } });
    } finally {
      setSubmitting(false);
    }
  }, [jsonText, validation]);

  const lineCount = useMemo(() => jsonText.split('\n').length, [jsonText]);

  const selectedStep = useMemo(() => {
    if (!selectedNode || !validation.parsed) return null;
    return validation.parsed.steps.find(s => s.step_key === selectedNode) || null;
  }, [selectedNode, validation.parsed]);

  return (
    <div className="submit-page animate-in">
      {/* Header */}
      <div className="submit-header">
        <div>
          <h1 className="page-title">Submit Workflow</h1>
          <p className="page-subtitle">Define your DAG as JSON — preview the graph in real time</p>
        </div>
        <div className="submit-header-actions">
          <button
            id="submit-workflow-btn"
            className={`submit-btn ${submitting ? 'submit-btn--loading' : ''}`}
            onClick={handleSubmit}
            disabled={!validation.valid || submitting}
          >
            {submitting ? (
              <><span className="submit-btn-spinner" />Submitting…</>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 14L14 2M14 2H5M14 2V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Submit Workflow
              </>
            )}
          </button>
        </div>
      </div>

      {/* Result toast */}
      {result && (
        <div className={`submit-toast animate-in ${result.success ? 'submit-toast--success' : 'submit-toast--error'}`}>
          <span className="submit-toast-icon">{result.success ? '✓' : '✕'}</span>
          <div className="submit-toast-content">
            <strong>{result.success ? 'Workflow Created' : 'Submission Failed'}</strong>
            <span className="submit-toast-detail">
              {result.success
                ? `ID: ${result.data?.id}`
                : (result.data?.detail || JSON.stringify(result.data))
              }
            </span>
          </div>
          {result.success && result.data?.id && (
            <a href={`/workflow/${result.data.id}`} className="submit-toast-link">View →</a>
          )}
          <button className="submit-toast-close" onClick={() => setResult(null)}>✕</button>
        </div>
      )}

      {/* Split Pane */}
      <div className="submit-split">
        {/* Left — Editor */}
        <div className="submit-editor-pane">
          <div className="editor-toolbar">
            <div className="editor-toolbar-left">
              <span className="editor-toolbar-label">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{opacity: 0.5}}>
                  <path d="M4 1L1 7L4 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10 1L13 7L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M8.5 1L5.5 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                JSON
              </span>
              <span className="editor-toolbar-meta">{lineCount} lines</span>
              {validation.valid && (
                <span className="editor-toolbar-valid">
                  <span className="editor-toolbar-valid-dot" />
                  {validation.parsed.steps.length} steps
                </span>
              )}
            </div>
            <div className="editor-toolbar-actions">
              <button className="editor-btn" onClick={handleLoadSample} title="Load sample">Sample</button>
              <button className="editor-btn" onClick={handleFormat} disabled={!validation.valid} title="Format">Format</button>
              <button className="editor-btn" onClick={handleClear} title="Clear">Clear</button>
            </div>
          </div>

          <div className={`editor-body ${!validation.valid && jsonText.trim() ? 'editor-body--error' : ''}`}>
            <div className="editor-gutter" aria-hidden="true">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i} className="editor-gutter-line">{i + 1}</div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              id="dag-json-input"
              className="editor-textarea"
              value={jsonText}
              onChange={handleChange}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
            />
          </div>

          {/* Validation bar */}
          <div className="editor-validation">
            {validation.valid ? (
              <span className="editor-valid-msg">
                <span className="editor-valid-check">✓</span>
                Valid — ready to submit
              </span>
            ) : jsonText.trim() ? (
              <span className="editor-error-msg">
                <span className="editor-error-x">✕</span>
                {validation.error}
              </span>
            ) : (
              <span className="editor-empty-msg">Paste or type your workflow JSON</span>
            )}
          </div>
        </div>

        {/* Right — DAG Preview */}
        <div className="submit-preview-pane">
          <div className="preview-toolbar">
            <span className="preview-toolbar-label">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{opacity: 0.5}}>
                <circle cx="3" cy="3" r="2" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="11" cy="3" r="2" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="7" cy="11" r="2" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M4.5 4.5L6 9.5" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M9.5 4.5L8 9.5" stroke="currentColor" strokeWidth="1.2"/>
              </svg>
              DAG Preview
            </span>
            {validation.valid && (
              <span className="preview-toolbar-badge">Live</span>
            )}
          </div>
          <div className="preview-canvas">
            {validation.valid && validation.parsed ? (
              <DAGPreview
                steps={validation.parsed.steps}
                workflowName={validation.parsed.name}
                selectedNode={selectedNode}
                onSelectNode={setSelectedNode}
              />
            ) : (
              <div className="preview-empty">
                <div className="preview-empty-icon">
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                    <circle cx="14" cy="14" r="5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3"/>
                    <circle cx="34" cy="14" r="5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3"/>
                    <circle cx="24" cy="36" r="5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3"/>
                    <path d="M17 18L22 32" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3"/>
                    <path d="M31 18L26 32" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3"/>
                  </svg>
                </div>
                <p className="preview-empty-text">
                  {jsonText.trim() ? 'Fix JSON errors to see the DAG' : 'Enter valid JSON to preview'}
                </p>
              </div>
            )}
          </div>

          {/* Selected node detail */}
          {selectedStep && (
            <div className="preview-detail animate-in">
              <div className="preview-detail-header">
                <span className="preview-detail-key">{selectedStep.step_key}</span>
                <span className="preview-detail-type">{selectedStep.task_type}</span>
                <button className="preview-detail-close" onClick={() => setSelectedNode(null)}>✕</button>
              </div>
              {selectedStep.depends_on?.length > 0 && (
                <div className="preview-detail-deps">
                  <span className="preview-detail-label">Depends on</span>
                  {selectedStep.depends_on.map(d => (
                    <span key={d} className="preview-detail-dep-tag" onClick={() => setSelectedNode(d)}>
                      {d}
                    </span>
                  ))}
                </div>
              )}
              {selectedStep.params && Object.keys(selectedStep.params).length > 0 && (
                <div className="preview-detail-params">
                  <span className="preview-detail-label">Params</span>
                  <pre className="preview-detail-params-code">
                    {JSON.stringify(selectedStep.params, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
